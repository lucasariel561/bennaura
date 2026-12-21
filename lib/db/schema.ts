import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  date,
  datetime,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const usuarios = mysqlTable("usuarios", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 190 }).notNull().unique(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  fallos: int("fallos").notNull().default(0),
  bloqueadoHasta: datetime("bloqueado_hasta"),
  creado: timestamp("creado").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const tipos = mysqlTable("tipos", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull().unique(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  orden: int("orden").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
});

export const colecciones = mysqlTable("colecciones", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  descripcion: text("descripcion"),
  visible: boolean("visible").notNull().default(true),
  orden: int("orden").notNull().default(0),
});

export const aromas = mysqlTable("aromas", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull().unique(),
  personalidad: varchar("personalidad", { length: 160 }),
  color: char("color", { length: 7 }).notNull(),
  orden: int("orden").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
});

export const productos = mysqlTable("productos", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  tipoId: int("tipo_id")
    .notNull()
    .references(() => tipos.id),
  descripcion: text("descripcion").notNull(),
  loQueTrae: text("lo_que_trae").notNull(),
  precioVenta: decimal("precio_venta", {
    precision: 12,
    scale: 2,
    mode: "number",
  }).notNull(),
  margenObjetivo: decimal("margen_objetivo", {
    precision: 5,
    scale: 4,
    mode: "number",
  })
    .notNull()
    .default(0.5),
  stock: int("stock").notNull().default(0),
  // Lugar en el catálogo: se cambia con las flechas de la lista de productos.
  orden: int("orden").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  sinStock: mysqlEnum("sin_stock", ["agotado", "por_encargo"])
    .notNull()
    .default("por_encargo"),
  activo: boolean("activo").notNull().default(true),
  creado: timestamp("creado").notNull().default(sql`CURRENT_TIMESTAMP`),
  actualizado: timestamp("actualizado")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .onUpdateNow(),
});

export const productoColecciones = mysqlTable(
  "producto_colecciones",
  {
    productoId: int("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    coleccionId: int("coleccion_id")
      .notNull()
      .references(() => colecciones.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productoId, t.coleccionId] })]
);

export const fotos = mysqlTable("fotos", {
  id: int("id").autoincrement().primaryKey(),
  url: varchar("url", { length: 500 }).notNull(),
  productoId: int("producto_id").references(() => productos.id, {
    onDelete: "cascade",
  }),
  coleccionId: int("coleccion_id").references(() => colecciones.id, {
    onDelete: "cascade",
  }),
  orden: int("orden").notNull().default(0),
  alt: varchar("alt", { length: 255 }).notNull().default(""),
});

export const insumos = mysqlTable("insumos", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull().unique(),
  unidad: varchar("unidad", { length: 20 }).notNull(),
  categoria: mysqlEnum("categoria", ["material", "packaging"]).notNull(),
  stock: decimal("stock", {
    precision: 12,
    scale: 2,
    mode: "number",
  })
    .notNull()
    .default(0),
  stockMinimo: decimal("stock_minimo", {
    precision: 12,
    scale: 2,
    mode: "number",
  })
    .notNull()
    .default(0),
  activo: boolean("activo").notNull().default(true),
});

export const recetaItems = mysqlTable(
  "receta_items",
  {
    id: int("id").autoincrement().primaryKey(),
    productoId: int("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    insumoId: int("insumo_id")
      .notNull()
      .references(() => insumos.id),
    cantidad: decimal("cantidad", {
      precision: 12,
      scale: 3,
      mode: "number",
    }).notNull(),
  },
  (t) => [
    uniqueIndex("receta_items_producto_insumo_unique").on(
      t.productoId,
      t.insumoId
    ),
  ]
);

export const comprasInsumos = mysqlTable("compras_insumos", {
  id: int("id").autoincrement().primaryKey(),
  fecha: date("fecha", { mode: "string" }).notNull(),
  insumoId: int("insumo_id")
    .notNull()
    .references(() => insumos.id),
  cantidad: decimal("cantidad", {
    precision: 12,
    scale: 2,
    mode: "number",
  }).notNull(),
  precioTotal: decimal("precio_total", {
    precision: 12,
    scale: 2,
    mode: "number",
  }).notNull(),
  notas: text("notas"),
});

export const clientes = mysqlTable("clientes", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 160 }).notNull(),
  telefono: varchar("telefono", { length: 40 }),
  notas: text("notas"),
  activo: boolean("activo").notNull().default(true),
});

export const mediosPago = mysqlTable("medios_pago", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull().unique(),
  orden: int("orden").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
});

export const zonasEntrega = mysqlTable("zonas_entrega", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  costo: decimal("costo", { precision: 12, scale: 2, mode: "number" }),
  orden: int("orden").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
});

export const promociones = mysqlTable("promociones", {
  id: int("id").autoincrement().primaryKey(),
  titulo: varchar("titulo", { length: 160 }).notNull(),
  descripcion: text("descripcion").notNull(),
  tipo: mysqlEnum("tipo", ["combo", "descuento"]).notNull(),
  precio: decimal("precio", { precision: 12, scale: 2, mode: "number" }),
  porcentaje: decimal("porcentaje", { precision: 5, scale: 2, mode: "number" }),
  desde: date("desde", { mode: "string" }).notNull(),
  hasta: date("hasta", { mode: "string" }).notNull(),
  activa: boolean("activa").notNull().default(true),
});

export const promocionProductos = mysqlTable(
  "promocion_productos",
  {
    promocionId: int("promocion_id")
      .notNull()
      .references(() => promociones.id, { onDelete: "cascade" }),
    productoId: int("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.promocionId, t.productoId] })]
);

export const ventas = mysqlTable("ventas", {
  id: int("id").autoincrement().primaryKey(),
  nPedido: int("n_pedido").notNull().unique(),
  fecha: date("fecha", { mode: "string" }).notNull(),
  clienteId: int("cliente_id").references(() => clientes.id),
  medioPagoId: int("medio_pago_id").references(() => mediosPago.id),
  zonaEntregaId: int("zona_entrega_id").references(() => zonasEntrega.id),
  promocionId: int("promocion_id").references(() => promociones.id),
  estado: mysqlEnum("estado", [
    "pendiente",
    "pago_recibido",
    "enviado",
    "entregado",
    "cancelado",
  ])
    .notNull()
    .default("pendiente"),
  notas: text("notas"),
  creado: timestamp("creado").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const ventaItems = mysqlTable("venta_items", {
  id: int("id").autoincrement().primaryKey(),
  ventaId: int("venta_id")
    .notNull()
    .references(() => ventas.id, { onDelete: "cascade" }),
  productoId: int("producto_id").references(() => productos.id),
  productoTexto: varchar("producto_texto", { length: 200 }),
  aromaId: int("aroma_id").references(() => aromas.id),
  cantidad: int("cantidad").notNull(),
  precioUnitario: decimal("precio_unitario", {
    precision: 12,
    scale: 2,
    mode: "number",
  }).notNull(),
  costoUnitario: decimal("costo_unitario", {
    precision: 14,
    scale: 4,
    mode: "number",
  }),
  costoDerivado: boolean("costo_derivado").notNull().default(false),
});

export const gastos = mysqlTable("gastos", {
  id: int("id").autoincrement().primaryKey(),
  fecha: date("fecha", { mode: "string" }).notNull(),
  concepto: varchar("concepto", { length: 200 }).notNull(),
  categoria: varchar("categoria", { length: 100 }).notNull(),
  monto: decimal("monto", {
    precision: 12,
    scale: 2,
    mode: "number",
  }).notNull(),
});

export const opiniones = mysqlTable("opiniones", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  texto: text("texto").notNull(),
  publicada: boolean("publicada").notNull().default(false),
  fecha: date("fecha", { mode: "string" }).notNull(),
});

export const ajustes = mysqlTable("ajustes", {
  clave: varchar("clave", { length: 60 }).primaryKey(),
  valor: text("valor").notNull(),
});

export type EstadoVenta = (typeof ventas.estado.enumValues)[number];
