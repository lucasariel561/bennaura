import { existsSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import {
  ajustes,
  aromas,
  colecciones,
  insumos,
  mediosPago,
  productoColecciones,
  productos,
  tipos,
} from "@/lib/db/schema";

if (existsSync(".env.local")) {
  process.loadEnvFile?.(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile?.(".env");
}

function slugificar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const TIPOS_INICIALES = [
  "Velas aromáticas",
  "Velas decorativas",
  "Boxes y regalos",
  "Velas con intención",
] as const;

const COLECCIONES_INICIALES: {
  nombre: string;
  descripcion: string | null;
}[] = [
  {
    nombre: "Navidad",
    descripcion:
      "Detalles para regalar: boxes, velas largas y figuras navideñas.",
  },
  {
    nombre: "Intenciones",
    descripcion: "Velas que guardan un deseo: paz, amor, salud, prosperidad.",
  },
  {
    nombre: "Primavera",
    descripcion: null,
  },
  {
    nombre: "Un momento para vos",
    descripcion: null,
  },
];

const AROMAS_INICIALES: { nombre: string; color: string }[] = [
  { nombre: "Coco limón", color: "#cfd98f" },
  { nombre: "Manzana canela", color: "#c98a6b" },
  { nombre: "Mango maracuyá", color: "#f0b26a" },
  { nombre: "Reina de la noche", color: "#b9a6cf" },
  { nombre: "Flores blancas y pera", color: "#cfdcb4" },
  { nombre: "Vainilla café", color: "#a98063" },
  { nombre: "Coco vainilla", color: "#eadcc0" },
  { nombre: "Lavanda", color: "#b7a9d6" },
  { nombre: "Caramelo", color: "#d6a15c" },
  { nombre: "Naranja pimienta", color: "#e59a5b" },
];

const MEDIOS_PAGO_INICIALES = ["Transferencia", "Efectivo"] as const;

const INSUMOS_INICIALES: {
  nombre: string;
  unidad: string;
  categoria: "material" | "packaging";
}[] = [
  { nombre: "Cera", unidad: "gramos", categoria: "material" },
  { nombre: "Esencia", unidad: "gramos", categoria: "material" },
  { nombre: "Colorante", unidad: "gramos", categoria: "material" },
  { nombre: "Pabilo", unidad: "cm", categoria: "material" },
  { nombre: "Bolsa", unidad: "unidades", categoria: "packaging" },
  { nombre: "Brochet", unidad: "unidades", categoria: "packaging" },
  { nombre: "Sticker", unidad: "unidades", categoria: "packaging" },
  { nombre: "Papel Madera", unidad: "unidades", categoria: "packaging" },
  { nombre: "Cinta Bebé", unidad: "unidades", categoria: "packaging" },
];

const PRODUCTOS_NAVIDAD: {
  nombre: string;
  descripcion: string;
  precioVenta: number;
  tipo: (typeof TIPOS_INICIALES)[number];
}[] = [
  {
    nombre: "Box Encanto",
    descripcion: "Caja con copo, arbolito y galletita.",
    precioVenta: 15000,
    tipo: "Boxes y regalos",
  },
  {
    nombre: "Dúo Encanto",
    descripcion: "Arbolito y galletita.",
    precioVenta: 10000,
    tipo: "Boxes y regalos",
  },
  {
    nombre: "Aura Abundancia",
    descripcion: "Caja con 3 frascos: Paz, Amor, Salud.",
    precioVenta: 15000,
    tipo: "Boxes y regalos",
  },
  {
    nombre: "Aura Deseos",
    descripcion:
      'Frasco grande (210 cc) con etiqueta "Paz, Amor, Salud, Felicidad, Prosperidad".',
    precioVenta: 15000,
    tipo: "Velas con intención",
  },
  {
    nombre: "Navidad Encantada x3",
    descripcion: "3 velas largas (trenzadas/acanaladas, rojo, verde, blanco).",
    precioVenta: 5000,
    tipo: "Velas decorativas",
  },
  {
    nombre: "Margarita Encantada x3",
    descripcion: "3 margaritas en bolsita con moño.",
    precioVenta: 9000,
    tipo: "Velas decorativas",
  },
  {
    nombre: "Box Arcoíris",
    descripcion: "3 velas arcoíris.",
    precioVenta: 15000,
    tipo: "Boxes y regalos",
  },
  {
    nombre: "Mood Navidad x unidad",
    descripcion: "Vela navideña suelta (galletita, copo, arbolito).",
    precioVenta: 5500,
    tipo: "Velas decorativas",
  },
];

const AJUSTES_INICIALES: { clave: string; valor: string }[] = [
  { clave: "whatsapp_numero", valor: "" },
  { clave: "instagram", valor: "benn.aura" },
  { clave: "pie_esencia", valor: "" },
  { clave: "pie_cuidados", valor: "" },
  { clave: "pie_preguntas", valor: "" },
  { clave: "pie_envios", valor: "" },
  { clave: "pie_medios_pago", valor: "" },
];

async function main() {
  const { db } = await import("@/lib/db");

  const tipoIdPorNombre = new Map<string, number>();
  for (let i = 0; i < TIPOS_INICIALES.length; i++) {
    const nombre = TIPOS_INICIALES[i];
    const slug = slugificar(nombre);
    const existente = await db
      .select({ id: tipos.id })
      .from(tipos)
      .where(eq(tipos.nombre, nombre))
      .limit(1);

    if (existente.length > 0) {
      tipoIdPorNombre.set(nombre, existente[0].id);
    } else {
      await db.insert(tipos).values({
        nombre,
        slug,
        orden: i + 1,
        activo: true,
      });
      const creado = await db
        .select({ id: tipos.id })
        .from(tipos)
        .where(eq(tipos.nombre, nombre))
        .limit(1);
      tipoIdPorNombre.set(nombre, creado[0].id);
    }
  }

  const coleccionIdPorNombre = new Map<string, number>();
  for (let i = 0; i < COLECCIONES_INICIALES.length; i++) {
    const item = COLECCIONES_INICIALES[i];
    const slug = slugificar(item.nombre);
    const existente = await db
      .select({ id: colecciones.id })
      .from(colecciones)
      .where(eq(colecciones.slug, slug))
      .limit(1);

    if (existente.length > 0) {
      coleccionIdPorNombre.set(item.nombre, existente[0].id);
    } else {
      await db.insert(colecciones).values({
        nombre: item.nombre,
        slug,
        descripcion: item.descripcion,
        visible: true,
        orden: i + 1,
      });
      const creada = await db
        .select({ id: colecciones.id })
        .from(colecciones)
        .where(eq(colecciones.slug, slug))
        .limit(1);
      coleccionIdPorNombre.set(item.nombre, creada[0].id);
    }
  }

  for (let i = 0; i < AROMAS_INICIALES.length; i++) {
    const item = AROMAS_INICIALES[i];
    const existente = await db
      .select({ id: aromas.id })
      .from(aromas)
      .where(eq(aromas.nombre, item.nombre))
      .limit(1);

    if (existente.length === 0) {
      await db.insert(aromas).values({
        nombre: item.nombre,
        personalidad: null,
        color: item.color,
        orden: i + 1,
        activo: true,
      });
    }
  }

  for (let i = 0; i < MEDIOS_PAGO_INICIALES.length; i++) {
    const nombre = MEDIOS_PAGO_INICIALES[i];
    const existente = await db
      .select({ id: mediosPago.id })
      .from(mediosPago)
      .where(eq(mediosPago.nombre, nombre))
      .limit(1);

    if (existente.length === 0) {
      await db.insert(mediosPago).values({
        nombre,
        orden: i + 1,
        activo: true,
      });
    }
  }

  for (const item of INSUMOS_INICIALES) {
    const existente = await db
      .select({ id: insumos.id })
      .from(insumos)
      .where(eq(insumos.nombre, item.nombre))
      .limit(1);

    if (existente.length === 0) {
      await db.insert(insumos).values({
        nombre: item.nombre,
        unidad: item.unidad,
        categoria: item.categoria,
        stock: 0,
        stockMinimo: 0,
        activo: true,
      });
    }
  }

  const navidadId = coleccionIdPorNombre.get("Navidad");
  if (!navidadId) {
    throw new Error("No se encontró la colección Navidad tras la carga inicial");
  }

  for (const item of PRODUCTOS_NAVIDAD) {
    const slug = slugificar(item.nombre);
    const tipoId = tipoIdPorNombre.get(item.tipo);
    if (!tipoId) {
      throw new Error(`No se encontró el tipo "${item.tipo}"`);
    }

    const existente = await db
      .select({ id: productos.id })
      .from(productos)
      .where(eq(productos.slug, slug))
      .limit(1);

    let productoId: number;
    if (existente.length > 0) {
      productoId = existente[0].id;
    } else {
      await db.insert(productos).values({
        nombre: item.nombre,
        slug,
        tipoId,
        descripcion: item.descripcion,
        loQueTrae: "",
        precioVenta: item.precioVenta,
        margenObjetivo: 0.5,
        stock: 0,
        visible: true,
        sinStock: "por_encargo",
        activo: true,
      });
      const creado = await db
        .select({ id: productos.id })
        .from(productos)
        .where(eq(productos.slug, slug))
        .limit(1);
      productoId = creado[0].id;
    }

    const vinculo = await db
      .select({ productoId: productoColecciones.productoId })
      .from(productoColecciones)
      .where(
        and(
          eq(productoColecciones.productoId, productoId),
          eq(productoColecciones.coleccionId, navidadId)
        )
      )
      .limit(1);

    if (vinculo.length === 0) {
      await db.insert(productoColecciones).values({
        productoId,
        coleccionId: navidadId,
      });
    }
  }

  for (const item of AJUSTES_INICIALES) {
    const existente = await db
      .select({ clave: ajustes.clave })
      .from(ajustes)
      .where(eq(ajustes.clave, item.clave))
      .limit(1);

    if (existente.length === 0) {
      await db.insert(ajustes).values(item);
    }
  }

  const [totalTipos, totalColecciones, totalAromas, totalInsumos, totalProductos] =
    await Promise.all([
      db.select({ id: tipos.id }).from(tipos),
      db.select({ id: colecciones.id }).from(colecciones),
      db.select({ id: aromas.id }).from(aromas),
      db.select({ id: insumos.id }).from(insumos),
      db.select({ id: productos.id }).from(productos),
    ]);

  console.log(
    `Carga inicial completada: ${totalTipos.length} tipos, ${totalColecciones.length} colecciones, ${totalAromas.length} aromas, ${totalInsumos.length} insumos, ${totalProductos.length} productos.`
  );
}

main().catch((err) => {
  console.error("Error en la carga inicial:", err);
  process.exit(1);
});
