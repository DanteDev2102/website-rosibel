# Worker del formulario de contacto (Cloudflare + Resend)

Recibe el formulario de la web y lo envía por correo con Resend a `rosibelcordero60@gmail.com`.
La API key de Resend vive solo en el Worker (como secreto), nunca en el sitio.

## Puesta en marcha
1. Crea una API key en https://resend.com/api-keys.
2. Despliega el Worker:
   ```powershell
   cd worker
   npx wrangler login
   npx wrangler secret put RESEND_API_KEY   # pega la API key
   npx wrangler deploy                      # imprime la URL, p. ej. https://rosibel-contacto.<cuenta>.workers.dev
   ```
3. En GitHub: Settings → Secrets and variables → Actions → **Variables** → New repository variable
   `CONTACT_ENDPOINT` = la URL del Worker. Luego relanza el workflow «Deploy a GitHub Pages».

## Remitente / destinatario
- Con `FROM_EMAIL = onboarding@resend.dev` (por defecto) Resend **solo entrega al correo con el que creaste la cuenta de Resend**.
  Si esa cuenta no es `rosibelcordero60@gmail.com`, verifica un dominio en Resend y cambia `FROM_EMAIL` en `wrangler.toml`.
- Para pruebas locales del sitio, define `PUBLIC_CONTACT_ENDPOINT` en un `.env` (ya está permitido `http://localhost:4321` en `ALLOWED_ORIGINS`).

## Pruebas
`node test.mjs` (valida reglas, CORS, honeypot y escape de HTML con Resend simulado).
