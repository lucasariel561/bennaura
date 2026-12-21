<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Benn Aura: instrucciones para agentes (Codex, Antigravity, etc.)

## Qué es
Web de Benn Aura, una marca de velas artesanales de Mendoza (Argentina). Tiene dos partes:
- Un catálogo público que lleva a WhatsApp. No hay carrito ni pagos online.
- Un panel privado en `/panel` donde las dueñas editan todo.

El stack es Next.js 16 (App Router) + TypeScript + Drizzle + TiDB (`@tidbcloud/serverless`) y se publica en Vercel. Todo el texto visible está en español rioplatense.

## Leé esto antes de tocar nada
1. `docs/superpowers/specs/2026-12-20-benn-aura-web-design.md`: el diseño, con el qué y el porqué.
2. `docs/superpowers/plans/2026-12-20-benn-aura.md`: **el plan, con 22 tareas**. Las casillas `[x]` son lo que ya está hecho. Las secciones "Restricciones globales" y "Contratos que comparten varias tareas" son obligatorias.
3. `docs/bocetos/*.html`: la referencia visual obligatoria para las pantallas.

## Cómo se trabaja
- **Una sola tarea por vez, en orden.** Al terminarla: `npm test`, `npm run lint` y `npm run build` sin errores, marcar las casillas en el plan, hacer **un commit** con el mensaje que indica el plan y **parar**. Lucas y Claude revisan cada tarea antes de la siguiente.
- Pruebas primero: se escribe la prueba, se comprueba que falla, se implementa y se comprueba que pasa.
- Si el plan choca con el código o no se puede cumplir, frená y explicá. No improvises.
- Next 16 es distinto a lo que conocés: leé la guía en `node_modules/next/dist/docs/` antes de usar una API. `middleware.ts` ahora se llama `proxy.ts`. **No** activar Cache Components; se usa `export const revalidate` + `revalidatePath`.
- Los pasos marcados **(Lucas)** necesitan sus credenciales: dejá todo listo, explicale qué correr y pará.
- Sistema operativo: Windows, terminal PowerShell.

## Seguridad (no negociable)
- Nunca muestres, imprimas ni copies valores de `.env.local` (`DATABASE_URL`, `SESSION_SECRET`, etc.). Nunca los pongas en código, pruebas, commits ni resúmenes.
- Nunca uses datos reales de clientes (nombres, teléfonos) en pruebas o ejemplos: usá datos inventados, como `261 555-1234`.
- Prohibido subir `respaldo_completo.sql` y cualquier backup.
- No corras comandos que escriban en la base (`db:migrate`, `db:seed`, scripts de migración) sin que Lucas lo pida.
- No hagas `git push` ni cambies la configuración de git.

## Estado actual (actualizar al terminar cada tarea)
- Hechas y revisadas: **Tareas 1 a 15** (con fotos en Vercel Blob: `lib/fotos.ts` + `lib/fotos-reglas.ts`, sección Fotos en editar producto).
- **Sitio público hecho** (sin login): Inicio, Catálogo, detalle, Aromas (tiras), Colecciones, Promociones (etiqueta colgante), Contacto, Nuestra esencia y Medios de pago. Menú pedido por Sabrina: Inicio, Catálogo, Aromas, Colecciones, Promociones, Contacto (sin Personalizados). Pie: Nuestra esencia, Medios de pago, Instagram.
- **Panel hecho además:** Ajustes (WhatsApp, Instagram, textos del pie) y Promociones (crear, editar, desactivar).
- **Listas del panel** en `/panel/ajustes/{tipos,aromas,colecciones,medios-de-pago,zonas}`: reglas en `lib/negocio/listas.ts`; componentes compartidos en `components/panel/` (`ControlesFilaLista`, `GestorFotosPanel`). El slug de tipos y colecciones no cambia al editar.
- **Portada por temporada:** la foto grande del inicio es la primera foto de la colección elegida en Ajustes (`portada_coleccion`). Si no hay ninguna, se usa la del primer producto con foto.
- **Colecciones = destacadas de Instagram:** en el formulario de la colección se tocan las velas que van; en el inicio y el catálogo salen como círculos (`components/sitio/Destacadas.tsx`) si tienen al menos una vela visible.
- **Orden del catálogo:** `productos.orden`, con flechas en la lista de productos del panel (solo sin filtros). El sitio y las colecciones muestran ese orden; los productos nuevos van al final.
- **Panel escondido:** sin la cookie `puerta`, todo `/panel` responde "no encontrada". La cookie se obtiene abriendo `/llave/<PANEL_SECRETO>` (variable de entorno, nunca en el código). Sin `PANEL_SECRETO`, el panel solo abre en desarrollo.
- **Hosting decidido: Netlify** (plan gratis). Vercel gratis no permite uso comercial, así que las fotos salen de Vercel Blob en la Tarea 22.
- **Tarea 21:** el script `npm run migrar` está escrito y probado con bases falsas. Falta correrlo con las bases reales, y eso solo lo decide Lucas. Los agentes no lo corren.
- **Siguiente: Tarea 22** (publicar). Opiniones no se hace: las dueñas sacaron esa página.
- `lib/db/index.ts` usa a propósito el `fetch` original de Next. No lo cambies: sin eso, el build falla según el orden de carga.
- El depósito de Blob tiene que ser **público**: uno privado rechaza las subidas.
- Los estilos compartidos del panel están en `app/panel/(privado)/comun.module.css`. El slug se arma con `slugificar` de `lib/negocio/texto.ts`.
- Escribí el código formateado (una instrucción por línea, JSX indentado) y pará antes de cada verificación manual.
- Los campos numéricos usan `step="any"` (cantidades) o `step="1"` (precios en pesos), nunca `step="0.01"`. Las fechas se muestran como DD/MM/AAAA.
- Limitaciones conocidas que se aceptan: cambiar la contraseña no cierra las sesiones abiertas en otros dispositivos; un producto desactivado no se puede reactivar desde el panel.
