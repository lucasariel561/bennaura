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
- Hechas y revisadas: **Tareas 1 a 6.** Ya existe la base `benn_aura` con sus 20 tablas y la carga inicial.
- **En curso: Tarea 7** (login, sesión y bloqueo). La empezó otro agente y se cortó a mitad de camino, así que **todo está sin commitear**:
  - `lib/auth/` (bloqueo, sesión, index), `proxy.ts` y `tests/bloqueo.test.ts`.
  - `app/panel/login/*`, `app/panel/(privado)/cuenta/*` y `app/panel/(privado)/page.tsx`.
  - `jose` en `package.json`. `SESSION_SECRET` ya está en `.env.local`.
  - **Claude revisó el código y los Pasos 1 a 8 están completos y bien hechos.** `npm test` (15 pruebas), `tsc`, `npm run lint` y `npm run build` pasan. No reescribas lo que hay.
  - **Lo que falta de la Tarea 7:**
    1. Marcar `[x]` en los Pasos 1 a 8 de la Tarea 7 en el plan.
    2. **Paso 9 (verificación manual):** explicale a Lucas que cree un usuario de prueba con `npm run usuario:crear -- prueba@bennaura.test Prueba` (la contraseña la escribe él, mínimo 10 caracteres) y que levante `npm run dev`. Después guialo para comprobar, en `http://localhost:3000`:
       - `/panel` sin sesión redirige a `/panel/login`.
       - Una contraseña mal muestra "Email o contraseña incorrectos".
       - Al 5.º error seguido aparece "Demasiados intentos. Probá de nuevo en unos minutos.". Para desbloquear sin esperar 15 minutos, no toques la base: esperá o usá otro usuario de prueba.
       - Con la contraseña correcta entra a `/panel`. "Cerrar sesión" vuelve al login.
       - En `/panel/cuenta`, cambiar la contraseña hace que la vieja deje de andar y la nueva sí.
    3. Si todo da bien, marcá los Pasos 9 y 10 y hacé el commit `feat(auth): login con bloqueo, sesión y cambio de contraseña`. Incluí también `AGENTS.md` y `docs/pendientes-lucas.md`. Después pará.
  - `app/panel/(privado)/page.tsx` es una página provisoria; la reemplaza el Resumen en la Tarea 8.
  - Una limitación conocida, que se acepta por ahora: cambiar la contraseña no cierra las sesiones abiertas en otros dispositivos (la cookie es un JWT que dura 30 días).
  - Antes del Paso 9 (verificación manual), pará y explicale a Lucas cómo crear un usuario de prueba con `npm run usuario:crear -- <email> <nombre>`. Lo corre él.
