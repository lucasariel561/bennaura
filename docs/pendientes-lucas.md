# Pendientes de Lucas

## Cambiar la contraseña de la base (TiDB)

**Por qué:** la contraseña actual quedó escrita en el chat con Claude. Hay que cambiarla por una nueva que nadie haya visto.

**Ojo:** esa misma contraseña la usa el Streamlit que usan hoy las chicas. Si la cambiás en TiDB y no en Streamlit, el Streamlit deja de andar. Por eso hay que cambiarla **en los tres lugares** donde está guardada. Hacelo cuando ellas no estén cargando nada: se corta un ratito.

| Dónde está la contraseña | Para qué |
|---|---|
| TiDB Cloud | Es la base de datos. Ahí se genera la contraseña. |
| Streamlit Cloud → Secrets → `DB_PASSWORD` | Para que el Streamlit viejo siga entrando a la base. |
| `.env.local` en `C:\Antigravity Projects\bennaura` | Para que la app nueva entre a la base desde tu compu. |

**Pasos** (Claude te los explica de nuevo, de a uno):

1. **TiDB Cloud:** Overview → botón **Connect** → **Reset password**. Copiá la contraseña nueva.
2. **Streamlit Cloud** (share.streamlit.io): tu app → **⋮** → **Settings** → **Secrets**. En la línea `DB_PASSWORD = "..."`, cambiá lo que está entre comillas por la nueva y guardá. La app se reinicia sola.
3. **`.env.local`:** abrilo con `notepad .env.local` desde la carpeta `bennaura` y cambiá la contraseña vieja por la nueva. Va entre `root:` y `@`, sin espacios. Guardá.
4. **Probar que todo siga andando:**
   - Abrí el Streamlit y fijate que cargue los datos.
   - En la terminal, desde `bennaura`, corré `npm run db:migrate`. Tiene que terminar sin error.

La contraseña nueva no se le pasa a nadie, tampoco a Claude.

## Estado del proyecto

- Tareas 1 a 6: hechas y revisadas por Claude (base creada, carga inicial hecha, reglas de negocio con pruebas).
- Tarea 7 (login): en curso. Antigravity dejó archivos sin commitear. Codex la sigue usando `AGENTS.md`.
- Pendiente: subir los commits a GitHub (`git push`). Todavía no se subió nada.
- Pendiente de Sabrina: si el aroma se elige por pedido, si fabrican por tandas, qué son los pedidos viejos con el mismo número, de qué lado va el logo, la personalidad de cada aroma y las fotos originales.
