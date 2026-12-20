# Benn Aura: sitio público y panel de gestión. Diseño

Fecha: 2026-12-20 · Estado: aprobado por Lucas como punto de partida, sujeto a cambios

## Por qué

Benn Aura es un emprendimiento de velas artesanales de Mendoza, con dos dueñas (una es Sabrina). Hoy usan un panel en Streamlit que se cae seguido: el plan gratis de Streamlit Cloud duerme la app y la conexión se corta en el celular. Además, los insumos y las columnas de costo están escritos en el código, así que ellas no pueden cambiar cómo arman una vela.

El proyecto nuevo tiene que:
1. No caerse nunca, y seguir gratis.
2. Tener un **catálogo público precioso**: una vidriera, no una tienda.
3. Tener un **panel privado completo** para las dueñas, donde ellas cambian todo sin un programador.
4. Ser el primer proyecto de portafolio del desarrollador (Lucas), que aprende mientras se construye. Por eso la prolijidad y la estética importan, y al final se escribe una guía de estudio.

## Objetivos

- El sitio público muestra lo que hay y lleva a WhatsApp. Nada se compra en el sitio.
- El panel reemplaza al Streamlit con todo lo que hacía, más lo que faltaba.
- Productos, recetas, insumos, packaging, tipos, colecciones, promociones, medios de pago y número de WhatsApp: todo es dato editable.
- **Todo lo que se ve en el catálogo lo cambian ellas desde el panel, sin tocar código:** fotos (subir, ordenar, borrar), nombre, precio, descripción, "lo que trae", tipo, colección, visible u oculto, agotado o por encargo. Lo mismo para aromas (nombre, personalidad y color de la tira), colecciones (nombre, descripción y fotos) y promociones (texto, productos, precio y vigencia).
- Los datos actuales de TiDB se conservan.

## No objetivos

- Pago online, carrito, cupones, facturación ARCA/AFIP.
- Venta online o checkout. Por eso tampoco hace falta botón de arrepentimiento.
- Cuentas para clientes.

## Anti-objetivos (fallaría aunque funcione)

- Que el catálogo muestre costos, márgenes o datos de clientes.
- Que se duerma o tarde segundos en abrir, como pasa hoy.
- Opiniones, precios o datos inventados presentados como reales.
- Que agregar un insumo, un tipo de producto o una colección requiera tocar código.

## Restricciones

- Hosting gratis que no duerma.
- Base existente: TiDB Cloud Starter (compatible con MySQL), base `benaura_db`. Tablas actuales: `ventas`, `productos`, `compras_insumos`, `config_insumos` (ver `setup_db.sql` del repo viejo `benaura-finanzas`).
- Mobile first: los clientes llegan desde Instagram y WhatsApp, y las dueñas también usan el celular.
- Repo nuevo, separado de `benaura-finanzas`. El Streamlit sigue andando hasta que el nuevo lo reemplace.

## Enfoques considerados

| Opción | A favor | En contra | Decisión |
|---|---|---|---|
| **A. Next.js en Vercel + TiDB** | No duerme (funciones serverless), un solo repo, sin migrar datos, Lucas ya usó Next.js + TS | El back queda en TypeScript, no en Java | **Elegida** |
| B. Next.js + Spring Boot en Render | Muestra Java | Render gratis duerme el backend (~50 s para despertar): el mismo problema de hoy | Descartada |
| C. Next.js + Supabase | Login y storage resueltos | Hay que migrar los datos a Postgres, y el plan gratis pausa con una semana sin uso | Descartada |

## Decisiones tomadas

### Stack
- Next.js (App Router) + TypeScript, desplegado en Vercel gratis.
- TiDB Cloud como base, usando la misma base `benaura_db`. El esquema nuevo se arma con migraciones versionadas, nunca con `ALTER TABLE` desde la app.
- Las fotos de productos se suben desde el panel a un storage gratis. La elección (Vercel Blob o Cloudinary) queda para quien construye.
- Login del panel: un usuario por dueña, con la contraseña guardada con hash. Sesión en cookie segura.

### Sitio público
- **Nombre:** **Benn Aura**.
- **Menú (definitivo, de Sabrina):** Inicio | Catálogo | Aromas | Colecciones | Promociones | Personalizados | Contacto.
- **Logo:** en la esquina. Falta decidir izquierda o derecha (el boceto tiene un botón para probar las dos). Falta el archivo original del logo.
- **Botón global:** "Escribinos por WhatsApp" en la cabecera. Cada producto tiene además "Consultar por WhatsApp", que abre `wa.me/<número>?text=<mensaje con el nombre del producto>`. El número se configura en el panel.
- **Pie:** Nuestra esencia, Cuidados de las velas, Preguntas frecuentes, Opiniones, Medios de pago, Envíos y entregas, Instagram (@benn.aura).
- **Inicio, en este orden y con los textos de Sabrina:**
  1. "El arte de crear momentos." / "Aromas · Intenciones · Regalos" / "Velas artesanales creadas para acompañar tus espacios, despertar emociones y transformar pequeños momentos en experiencias especiales." / botón "Explorá Benn Aura". Con una foto grande real.
  2. "Explorá Benn Aura": Velas aromáticas, Velas decorativas, Boxes y regalos, Velas con intención.
  3. **Velas con intención, en modo candelario:** velas apagadas que se encienden despacio (llama, halo y aroma visible) al pasar el mouse, tocarlas o enfocarlas con el teclado.
  4. **Boxes y regalos, en modo caja:** la tapa se desliza y muestra qué trae el box.
  5. "Encontrá tu aroma. Cada fragancia tiene una personalidad. Elegí la que acompañe tu momento.": aromas con su personalidad, que llevan al catálogo filtrado.
- **Catálogo:** grilla de productos visibles con foto, nombre, tipo, aroma y precio de venta, y filtros por tipo, aroma y colección. Detalle de producto con fotos, descripción, aroma, "lo que lleva" sin cantidades ni costos, precio y botón de WhatsApp. Los productos sin stock se muestran como agotados o por encargo, según lo que marquen ellas.
- **Aromas / Colecciones / Promociones:** páginas que listan lo que ellas cargan. Si una sección está vacía, muestra un texto que invita a escribir por WhatsApp, nunca una página rota.
- **Personalizados:** un formulario corto (qué quiere, para cuándo, aroma y comentario) que termina abriendo WhatsApp con el mensaje armado. No se guarda nada en el servidor.
- **Opiniones:** solo las que las dueñas cargan y marcan como publicadas.
- **Páginas del pie:** textos editables desde el panel.

### Identidad visual (definida por Sabrina)
- **Paleta:** Arena `#E9DFD0`, Crema `#F6F1E9`, Chocolate `#72513F`, Oliva `#92947A`, Rosa `#D8BFC0`. Fondo predominante blanco cálido y arena, con detalles en chocolate y oliva.
- **Contraste:** el texto chico usa variantes más oscuras del oliva y el marrón (por ejemplo `#666850` y `#6A5444`), para cumplir WCAG AA sobre el arena.
- **Tipografía:** serif elegante para títulos y sans limpia para la información. En el boceto se usaron Gilda Display y Figtree, alojadas en el propio proyecto.
- **Fotos:** reales, grandes, luminosas, con fondos neutros, luz cálida y poco texto encima.
- **Estilo:** mucho espacio en blanco, botones discretos (con borde y sin colores estridentes), animaciones suaves y pocas. Se respeta `prefers-reduced-motion`.
- **Bocetos aprobados:** en `docs/bocetos/` (ver "Proceso de trabajo").

### Panel de las dueñas (privado)
- **Productos:** nombre, tipo, colección(es), aroma, descripción, fotos, precio de venta, margen objetivo, stock, visible sí o no, agotado o por encargo, y **receta** (lista libre de insumo + cantidad). Muestra el costo calculado y el precio sugerido (`costo / (1 − margen)`).
- **Insumos:** nombre, unidad (gramos, cm, unidades…), categoría (material o packaging) y stock. Su costo por unidad sale de **la compra más reciente**, igual que hoy.
- **Compras de insumos:** fecha, insumo, cantidad y precio total. Suman al stock del insumo y actualizan su costo.
- **Ventas:** carga manual con fecha, n.º de pedido automático, cliente, productos y cantidades (una venta puede tener varios productos), precio, medio de pago, estado y notas. **El costo se congela al vender**, para que la ganancia histórica no cambie. Estados fijos: Pendiente → Pago recibido → Enviado → Entregado, más Cancelado. Una venta descuenta el stock del producto y, al cancelarla o borrarla, se devuelve.
- **Clientes:** nombre, teléfono y notas, con su historial de compras.
- **Gastos:** fecha, concepto, categoría y monto, para que la ganancia sea la real.
- **Listas configurables:** tipos de producto, colecciones, aromas (con su "personalidad"), medios de pago, zonas de entrega, número de WhatsApp y textos del pie.
- **Promociones:** título, descripción, productos incluidos, precio o descuento, y fechas de vigencia. Se muestran en el sitio solo mientras estén vigentes.
- **Opiniones:** texto, nombre y publicada sí o no.
- **Aumento masivo de precios:** subir un % a todos, a un tipo o a una colección, mostrando antes cómo queda.
- **Reportes:** ventas y ganancia por mes (descontando gastos), los productos más vendidos y los insumos con stock bajo.
- **Exportar a Excel:** ventas, productos y gastos.

### Datos existentes
- Hay que **migrar sin perder nada** desde las tablas actuales: `ventas.producto` es texto y tiene que pasar a referenciar un producto por id (cuando no coincida con ninguno, queda como texto histórico). Los clientes salen de `ventas.cliente` + `ventas.telefono`. Los insumos salen de los nombres que hoy están fijos en el código (Cera, Esencia, Colorante, Pabilo, Bolsa, Brochet, Sticker, Papel Madera, Cinta Bebé). Las columnas fijas de `productos` (`gramos_cera`, etc.) pasan a ser filas de receta.
- Antes de migrar se hace un backup. `respaldo_completo.sql` contiene datos reales de clientes y nunca se sube al repo.

### Datos reales que mandó Sabrina (para cargar al arrancar)
Referencia: `docs/referencias/catalogo-navidad-2026.webp` (su "Propuesta Navideña 2026").

- **Aromas (10):** Coco limón, Manzana canela, Mango maracuyá, Reina de la noche, Flores blancas y pera, Vainilla café, Coco vainilla, Lavanda, Caramelo, Naranja pimienta. Falta la "personalidad" de cada uno para la sección "Encontrá tu aroma".
- **Colecciones:** Primavera, Un momento para vos, Intenciones. El catálogo navideño sugiere una cuarta de temporada: Navidad.
- **Catálogo navideño:**

| Producto | Qué es | Precio |
|---|---|---|
| Box Encanto | caja con copo, arbolito y galletita | $15.000 |
| Dúo Encanto | arbolito y galletita | $10.000 |
| Aura Abundancia | caja con 3 frascos: Paz, Amor, Salud | $15.000 |
| Aura Deseos | frasco grande (210 cc) con etiqueta "Paz, Amor, Salud, Felicidad, Prosperidad" | $15.000 |
| Navidad Encantada x3 | 3 velas largas (trenzadas/acanaladas, rojo, verde, blanco) | $5.000 |
| Margarita Encantada x3 | 3 margaritas en bolsita con moño | $9.000 |
| Box Arcoíris | 3 velas arcoíris | $15.000 |
| Mood Navidad x unidad | vela navideña suelta (galletita, copo, arbolito) | $5.500 |

- **Lo que esto confirma del modelo:** se venden packs ("x3", "box", "dúo") y unidades sueltas, así que un producto es lo que se vende con su precio, y su receta puede llevar varias velas más el packaging (caja, viruta, bolsita, moño, etiqueta). Los productos no nombran aroma, y los aromas son una lista aparte: todo indica que el aroma se elige por pedido (pregunta 3, a confirmar).

### Decisiones de Claude tras la revisión (corregibles)
- **Convivencia con Streamlit:** la app nueva usa una **base nueva** (`benn_aura`) en el mismo cluster de TiDB. Se carga con una copia única desde `benaura_db` y se vuelve a sincronizar el día del cambio. Streamlit no se toca y sigue andando hasta entonces.
- **Costo histórico:** para las ventas viejas, costo unitario = `(total − ganancia) / cantidad`, marcado como "derivado".
- **Usuarios:** un script crea las dos cuentas iniciales. Cada dueña cambia su contraseña desde el panel. El login bloquea por unos minutos después de varios intentos fallidos.
- **Dominio:** sin dominio propio; se usa el subdominio gratis de Vercel (`*.vercel.app`). La cuenta de Vercel la crea Lucas.
- **Promociones:** en el sitio son informativas. Pueden ser un combo de varios productos a un precio, o un % de descuento. Al cargar una venta se puede elegir la promo para usar su precio.
- **Conexión a la base:** queda para quien construye, siempre que sea gratis y aguante serverless (driver HTTP o pool de TiDB).

## Proceso de trabajo (pedido de Lucas)
- **Bocetos aprobados** (referencia visual, se copian al repo nuevo en `docs/bocetos/`): `home-v1.html` (inicio en compu), `home-mobile.html` (inicio en celular), `paginas-v1.html` (Catálogo, Detalle, Aromas con tiras de papel secante, Colecciones, Promociones con etiqueta colgante, Personalizados con mensaje en vivo, Contacto) y `panel-v1.html` (panel de las dueñas). En celular, la vela y la caja se animan al tocar y recién después navegan; en compu se animan con el hover y el clic navega directo.
- **Quién construye:** las tareas se delegan a agentes de Antigravity. Por eso el plan va en tareas chicas y autocontenidas, cada una con su forma de comprobar que anda, y Claude revisa cada entrega antes de seguir.
- Claude escribe el código y lo explica a medida que avanza, por etapas cortas que se puedan ver funcionando.
- Al final, Claude arma una **guía de estudio** del proyecto, como la de Atlas Gym: fundamentos, stack, reglas de negocio de Benn Aura y plan de estudio.

## Queda para quien construye
- La estructura de carpetas, las librerías de UI y formularios, y el ORM o cliente de base (con la condición de que ande con TiDB en serverless).
- El storage de fotos, entre Vercel Blob y Cloudinary.
- El diseño visual del panel: en el mismo mundo que el sitio, pero priorizando que sea rápido de usar (modo Operate).
- Cómo se organiza el responsive del candelario y la caja en el celular. Tienen que funcionar con un toque.

## Supuestos mientras Sabrina no conteste (se corrigen antes de la tarea que los usa)
- El aroma se elige en cada pedido: el producto no tiene aroma fijo y la línea de venta guarda el aroma.
- Las filas viejas con el mismo `n_pedido` son un mismo pedido con varios productos.
- El stock de producto se descuenta al vender y se devuelve al cancelar.
- El logo va a la izquierda.

## Pendiente de las dueñas
- Logo a la izquierda o a la derecha, y el archivo original del logo.
- Las fotos reales de los productos (ya hay algunas en el catálogo navideño).
- La "personalidad" de cada aroma.
- Los textos de Nuestra esencia, Cuidados, Preguntas frecuentes, Envíos y Medios de pago (se pueden cargar después, desde el panel).
