# Benn Aura

Sitio público y panel privado de gestión para **Benn Aura** (velas artesanales, Mendoza, Argentina).

- **Sitio público:** catálogo de productos, aromas, colecciones, promociones y pedidos personalizados con consulta directa por WhatsApp (sin carrito ni pagos en línea).
- **Panel privado (`/panel`):** gestión de productos y recetas, insumos y compras, ventas, clientes, gastos, promociones, opiniones y reportes.

## Requisitos

- Node.js 22+
- Base de datos MySQL / TiDB Cloud

## Cómo correrlo en local

1. Instalar dependencias:

```bash
npm install
```

2. Copiar `.env.example` a `.env.local` y completar las variables de entorno.

3. Iniciar el servidor de desarrollo:

```bash
npm run dev
```

Abrir `http://localhost:3000` en el navegador.

## Comandos principales

- `npm run dev` — servidor de desarrollo.
- `npm test` — pruebas unitarias con Vitest.
- `npm run lint` — verificación con ESLint.
- `npm run build` — compilación de producción.

## Variables de entorno

Definidas en `.env.local` (ver `.env.example`):

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Cadena de conexión a la base `benn_aura` en TiDB Cloud. |
| `DATABASE_URL_VIEJA` | Cadena de conexión de solo lectura a `benaura_db` (usada únicamente por el script de migración desde Streamlit). |
| `SESSION_SECRET` | Secreto aleatorio (mínimo 32 caracteres) para firmar la cookie de sesión del panel. |
| `BLOB_READ_WRITE_TOKEN` | Token de Vercel Blob para subir y borrar fotos de productos y colecciones. |
