// Cloudflare Worker: recibe el formulario de contacto y lo envía por correo con Resend.

const NAME_RE = /^[\p{L}][\p{L}\p{M}' .-]{1,79}$/u;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9 ()-]{6,19}$/;

const clean = (t, multiline = false) =>
  String(t ?? '')
    .normalize('NFKC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(multiline ? /[ \t]{2,}/g : /\s+/g, ' ')
    .trim();

const esc = (t) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const ok = allowed.includes(origin);
  return {
    ok,
    headers: {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  };
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export function validate(data) {
  if (data.web) return { silent: true }; // honeypot
  const nombre = clean(data.nombre);
  const correo = clean(data.correo).toLowerCase();
  const telefono = clean(data.telefono);
  const mensaje = clean(data.mensaje, true).slice(0, 1000);
  if (!correo && !telefono) return { error: 'Debes escribir al menos tu correo o tu teléfono.' };
  if (nombre && !NAME_RE.test(nombre)) return { error: 'El nombre no es válido.' };
  if (correo && (correo.length > 254 || !EMAIL_RE.test(correo))) return { error: 'El correo no es válido.' };
  if (telefono && (!PHONE_RE.test(telefono) || telefono.replace(/\D/g, '').length < 7)) return { error: 'El teléfono no es válido.' };
  if (mensaje.length < 5) return { error: 'Escribe tu mensaje.' };
  return { value: { nombre, correo, telefono, mensaje } };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const { ok, headers } = corsHeaders(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers });
    if (request.method !== 'POST') return json({ error: 'Método no permitido' }, 405, headers);
    if (!ok) return json({ error: 'Origen no permitido' }, 403, headers);
    if (!env.RESEND_API_KEY) return json({ error: 'Servicio no configurado' }, 500, headers);

    const len = Number(request.headers.get('Content-Length') || 0);
    if (len > 10_000) return json({ error: 'Solicitud demasiado grande' }, 413, headers);

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ error: 'Solicitud inválida' }, 400, headers);
    }

    const r = validate(data || {});
    if (r.silent) return json({ ok: true }, 200, headers);
    if (r.error) return json({ error: r.error }, 400, headers);
    const { nombre, correo, telefono, mensaje } = r.value;

    const html = `
      <h2>Nuevo mensaje desde la web</h2>
      <p><strong>Nombre:</strong> ${esc(nombre || '-')}</p>
      <p><strong>Correo:</strong> ${esc(correo || '-')}</p>
      <p><strong>Teléfono:</strong> ${esc(telefono || '-')}</p>
      <p><strong>Mensaje:</strong></p>
      <p>${esc(mensaje).replace(/\n/g, '<br>')}</p>`;
    const text = `Nombre: ${nombre || '-'}\nCorreo: ${correo || '-'}\nTeléfono: ${telefono || '-'}\n\n${mensaje}`;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: [env.TO_EMAIL],
        subject: 'Contacto desde la web' + (nombre ? ` - ${nombre}` : ''),
        html,
        text,
        ...(correo ? { reply_to: correo } : {}),
      }),
    });

    if (!res.ok) {
      console.error('Resend error', res.status, await res.text());
      return json({ error: 'No se pudo enviar el mensaje. Inténtalo de nuevo.' }, 502, headers);
    }
    return json({ ok: true }, 200, headers);
  },
};
