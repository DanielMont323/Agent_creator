# Agentes IA — tu propio "CreaTuAgente"

Plataforma para crear asistentes virtuales con IA para negocios (clínicas dentales, estéticas, etc.):

- **Generador de demos**: pones nombre + web + info del negocio → la IA lee su página y arma el agente (personalidad, base de conocimiento, bienvenida, preguntas sugeridas, color).
- **Página del negocio** en `/demo/<slug>`: logo, portada, servicios con precios, horario, mapa, contacto, galería y chat integrado.
- **Imágenes**: se toman de la web del negocio o se suben desde el panel (Supabase Storage, bucket `agent-assets`).
- **Agente** con memoria de conversación que agenda citas (herramienta `registrar_cita`) y las guarda como prospectos.
- **Panel** `/admin`: editar agentes, ver citas (con link directo a WhatsApp), estados y conversaciones.
- **Widget** para la web del cliente: una línea `<script>`.
- **Mensaje de prospección** listo para copiar con el link de la demo.

Stack: Next.js 16 · Supabase (Postgres) · IA multi-proveedor (Gemini, Groq, OpenRouter o Claude, con respaldo automático) · Vercel.

## Puesta en marcha (≈15 min)

1. **Supabase**: crea un proyecto en supabase.com → *SQL Editor* → ejecuta `supabase/schema.sql` y después `supabase/migrations/002_pagina_negocio.sql` (página del negocio e imágenes).
   Copia `Project URL` y la `service_role key` (Project Settings → API).
2. **IA (gratis)**: saca una key de Gemini en aistudio.google.com/apikey y otra de Groq en console.groq.com/keys.
   Con las dos, si una se queda sin cuota la app usa la otra. Para clientes reales puedes agregar Claude (`ANTHROPIC_API_KEY`).
   Ojo: en el plan gratis de Gemini, Google puede usar los datos para mejorar sus productos; para clínicas con pacientes reales usa un plan de paga.
3. **Variables**: `cp .env.example .env.local` y llénalo.
4. **Local**:
   ```bash
   npm install
   npm run dev
   ```
   Abre http://localhost:3000/admin, entra con `ADMIN_PASSWORD` y crea tu primer agente.
5. **Producción (Vercel)**: sube el repo a GitHub → importa en Vercel → pega las mismas variables de entorno
   (`APP_URL` es opcional) → Deploy.

## Flujo para prospectar

1. Crea el agente con la web de la clínica y pega en "Información adicional" lo que veas en su Instagram/Google Maps (servicios, horarios, dirección, precios publicados).
2. **Revisa la base de conocimiento** antes de compartir: el agente solo dice lo que está ahí.
3. Prueba la demo tú mismo (pide una cita).
4. Copia el mensaje de prospección y mándalo por Instagram.
5. Cuando cierres el cliente: desmarca "Es demo" y conecta sus canales.

## Costos aproximados

- Gemini, Groq y OpenRouter tienen niveles gratuitos con límites diarios (revisa los tuyos en cada consola).
  Con Claude, conversar usa `claude-haiku-5-5` y generar agentes `claude-sonnet-5-5`.
- Las demos están limitadas a `DEMO_MAX_MESSAGES_PER_CONVERSATION` mensajes por conversación para cuidar tu saldo.
- Supabase y Vercel tienen plan gratis suficiente para empezar.

## Estructura

```
lib/agent.ts          Motor del agente (prompt, memoria, herramientas). Reutilizable para cualquier canal.
lib/generator.ts      Genera el perfil del agente con IA a partir de la web/info.
lib/scrape.ts         Lee la web del negocio (home + páginas de servicios/contacto).
app/api/chat          Endpoint del chat web.
app/admin             Panel.
app/demo/[slug]       Página de demo para el prospecto.
app/embed/[slug]      Chat dentro del widget.
public/widget.js      Botón flotante para la web del cliente.
supabase/schema.sql   Tablas.
```

## Siguientes fases

1. **WhatsApp (Cloud API de Meta)**: endpoint `app/api/webhooks/whatsapp` que reciba el mensaje, llame a
   `getOrCreateConversation({ channel: 'whatsapp', externalUserId: numero })` + `runAgent(...)` y responda por la Graph API.
   Requiere app en Meta for Developers, negocio verificado y un número dedicado por cliente.
2. **Instagram / Messenger**: mismo patrón con el webhook de Messenger Platform. Instagram requiere revisión de app de Meta
   (`instagram_manage_messages`) para usarlo con cuentas de clientes; tarda semanas, inicia el trámite pronto.
3. **Notificaciones**: avisar por correo/WhatsApp al negocio cuando entra una cita.
4. **Google Calendar**: que `registrar_cita` consulte disponibilidad real y cree el evento.
5. **Base de conocimiento grande (RAG)**: si un negocio tiene muchos documentos, pasar a embeddings con pgvector.
   Para clínicas, el texto completo en el prompt alcanza y es más preciso.
6. **Multiusuario**: login por cliente para que cada negocio vea sus propias citas.
