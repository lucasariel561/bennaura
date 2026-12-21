import { existsSync } from "node:fs";
import { connect } from "@tidbcloud/serverless";
import { asc, eq, ne, sql } from "drizzle-orm";
import {
  clientes,
  comprasInsumos,
  insumos,
  mediosPago,
  productos,
  recetaItems,
  tipos,
  ventaItems,
  ventas,
} from "@/lib/db/schema";
import {
  agruparPedidosConInforme,
  type CompraVieja,
  estadoViejo,
  type FilaVentaVieja,
  normalizarFechaIso,
  normalizarTextoClave,
  type ProductoViejo,
  recetaDesdeColumnas,
  sonMismaBase,
  type TotalesMigracion,
  verificarTotalesMigracion,
} from "@/lib/migracion/mapear";
import { slugificar } from "@/lib/negocio/texto";

if (existsSync(".env.local")) {
  process.loadEnvFile?.(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile?.(".env");
}
if (existsSync(".env.migracion")) {
  process.loadEnvFile?.(".env.migracion");
}

function aNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function aTexto(valor: unknown): string | null {
  if (valor === null || valor === undefined) {
    return null;
  }
  return String(valor);
}

function unidadPorDefectoInsumo(nombre: string): string {
  const clave = normalizarTextoClave(nombre);
  if (clave === "cera" || clave === "esencia" || clave === "colorante") {
    return "gramos";
  }
  if (clave === "pabilo") {
    return "cm";
  }
  return "unidades";
}

function categoriaPorDefectoInsumo(nombre: string): "material" | "packaging" {
  const clave = normalizarTextoClave(nombre);
  const packaging = new Set([
    "bolsa",
    "brochet",
    "sticker",
    "papel madera",
    "cinta bebe",
    "caja",
    "viruta",
  ]);
  return packaging.has(clave) ? "packaging" : "material";
}

function generarSlugUnico(nombre: string, slugsUsados: Set<string>): string {
  const base = slugificar(nombre) || "producto";
  let candidato = base;
  let sufijo = 2;
  while (slugsUsados.has(candidato)) {
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
  }
  slugsUsados.add(candidato);
  return candidato;
}

async function leerBaseVieja(urlVieja: string): Promise<{
  ventasViejas: FilaVentaVieja[];
  productosViejos: ProductoViejo[];
  comprasViejas: CompraVieja[];
}> {
  const vieja = connect({ url: urlVieja });

  // Solo SELECT con columnas explícitas (nunca SELECT *).
  const [crudoVentas, crudoProductos, crudoCompras] = await Promise.all([
    vieja.execute(
      "SELECT id, fecha, n_pedido, cliente, telefono, producto, cantidad, precio_unitario, total, medio_pago, estado, entrega, ganancia FROM ventas ORDER BY id ASC",
    ),
    vieja.execute(
      "SELECT id, nombre, stock, gramos_cera, gramos_esencia, gramos_colorante, cm_pabilo, precio_unitario FROM productos ORDER BY id ASC",
    ),
    vieja.execute(
      "SELECT id, fecha, insumo, cantidad, precio_total FROM compras_insumos ORDER BY id ASC",
    ),
  ]);

  const filasVentas = (crudoVentas as Record<string, unknown>[]).map((r) => ({
    id: Number(r.id),
    fecha: normalizarFechaIso(r.fecha),
    n_pedido: aTexto(r.n_pedido),
    cliente: aTexto(r.cliente),
    telefono: aTexto(r.telefono),
    producto: aTexto(r.producto),
    cantidad: aNumero(r.cantidad),
    precio_unitario: aNumero(r.precio_unitario),
    total: aNumero(r.total),
    medio_pago: aTexto(r.medio_pago),
    estado: aTexto(r.estado),
    entrega: aTexto(r.entrega),
    ganancia: aNumero(r.ganancia),
  }));

  const filasProductos = (crudoProductos as Record<string, unknown>[]).map(
    (r) => ({
      id: Number(r.id),
      nombre: aTexto(r.nombre),
      stock: aNumero(r.stock),
      gramos_cera: aNumero(r.gramos_cera),
      gramos_esencia: aNumero(r.gramos_esencia),
      gramos_colorante: aNumero(r.gramos_colorante),
      cm_pabilo: aNumero(r.cm_pabilo),
      precio_unitario: aNumero(r.precio_unitario),
    }),
  );

  const filasCompras = (crudoCompras as Record<string, unknown>[]).map((r) => ({
    id: Number(r.id),
    fecha: normalizarFechaIso(r.fecha),
    insumo: aTexto(r.insumo),
    cantidad: aNumero(r.cantidad),
    precio_total: aNumero(r.precio_total),
  }));

  return {
    ventasViejas: filasVentas,
    productosViejos: filasProductos,
    comprasViejas: filasCompras,
  };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const confirmar = args.has("--confirmar");
  const reemplazar = args.has("--reemplazar");

  for (const arg of args) {
    if (arg !== "--confirmar" && arg !== "--reemplazar") {
      console.error(
        `Opción desconocida: ${arg}. Uso: npm run migrar -- [--confirmar] [--reemplazar]`,
      );
      process.exit(1);
    }
  }

  if (reemplazar && !confirmar) {
    console.error(
      "Error: --reemplazar requiere --confirmar. Sin --confirmar el script solo simula y no escribe nada.",
    );
    process.exit(1);
  }

  const urlVieja = process.env.DATABASE_URL_VIEJA?.trim() ?? "";
  const urlNueva = process.env.DATABASE_URL?.trim() ?? "";

  if (!urlVieja) {
    console.error(
      "Error: falta DATABASE_URL_VIEJA en el entorno (.env.migracion o .env.local).",
    );
    process.exit(1);
  }
  if (!urlNueva) {
    console.error("Error: falta DATABASE_URL en el entorno (.env.local).");
    process.exit(1);
  }
  if (sonMismaBase(urlVieja, urlNueva)) {
    console.error(
      "Error: DATABASE_URL_VIEJA y DATABASE_URL apuntan a la misma base de datos. Se canceló por seguridad.",
    );
    process.exit(1);
  }

  const { db } = await import("@/lib/db");

  const [
    datosViejos,
    listaTipos,
    listaInsumos,
    listaProductos,
    listaRecetas,
    listaMedios,
    [conteoVentas],
    [conteoItems],
    [conteoClientes],
    [conteoCompras],
  ] = await Promise.all([
    leerBaseVieja(urlVieja),
    db.select().from(tipos).orderBy(asc(tipos.orden), asc(tipos.id)),
    db.select().from(insumos),
    db.select().from(productos),
    db.select({ productoId: recetaItems.productoId }).from(recetaItems),
    db.select().from(mediosPago).orderBy(asc(mediosPago.orden)),
    db.select({ total: sql<number>`count(*)` }).from(ventas),
    db.select({ total: sql<number>`count(*)` }).from(ventaItems),
    db.select({ total: sql<number>`count(*)` }).from(clientes),
    db.select({ total: sql<number>`count(*)` }).from(comprasInsumos),
  ]);

  const { ventasViejas, productosViejos, comprasViejas } = datosViejos;
  const resultadoVentas = agruparPedidosConInforme(ventasViejas);
  const erroresBloqueantes = [...resultadoVentas.erroresBloqueantes];
  const problemas = [...resultadoVentas.problemas];
  const advertencias = [...resultadoVentas.advertencias];
  const diferenciasPrecio: string[] = [];

  // Validar compras viejas
  const comprasValidas: {
    id: number;
    fecha: string;
    insumo: string;
    cantidad: number;
    precioTotal: number;
  }[] = [];

  for (const compra of comprasViejas) {
    const fallas: string[] = [];
    const insumoLimpio = (compra.insumo ?? "").trim().replace(/\s+/g, " ");
    if (!compra.fecha) {
      fallas.push("fecha vacía o inválida");
    }
    if (!insumoLimpio) {
      fallas.push("insumo vacío");
    }
    if (compra.cantidad === null || compra.cantidad <= 0) {
      fallas.push("cantidad vacía o menor/igual a 0");
    }
    if (compra.precio_total === null || compra.precio_total < 0) {
      fallas.push("precio_total vacío o negativo");
    }
    if (fallas.length > 0) {
      erroresBloqueantes.push(
        `Fila compras_insumos id=${compra.id}: ${fallas.join(", ")}.`,
      );
      continue;
    }
    comprasValidas.push({
      id: compra.id,
      fecha: compra.fecha!,
      insumo: insumoLimpio,
      cantidad: compra.cantidad!,
      precioTotal: compra.precio_total!,
    });
  }

  // Tipo por defecto para productos nuevos importados con visible = false
  const tipoPorDefecto =
    listaTipos.find((t) => t.slug === "velas-decorativas") ??
    listaTipos.find((t) => t.activo) ??
    listaTipos[0] ??
    null;

  // Planificar insumos faltantes
  const insumosExistentesPorClave = new Map(
    listaInsumos.map((i) => [normalizarTextoClave(i.nombre), i]),
  );
  const insumosNuevos = new Map<
    string,
    { nombre: string; unidad: string; categoria: "material" | "packaging" }
  >();

  function asegurarInsumo(nombre: string) {
    const limpio = nombre.trim().replace(/\s+/g, " ");
    if (!limpio) {
      return;
    }
    const clave = normalizarTextoClave(limpio);
    if (!insumosExistentesPorClave.has(clave) && !insumosNuevos.has(clave)) {
      insumosNuevos.set(clave, {
        nombre: limpio,
        unidad: unidadPorDefectoInsumo(limpio),
        categoria: categoriaPorDefectoInsumo(limpio),
      });
    }
  }

  for (const compra of comprasValidas) {
    asegurarInsumo(compra.insumo);
  }
  for (const prod of productosViejos) {
    for (const itemReceta of recetaDesdeColumnas(prod)) {
      asegurarInsumo(itemReceta.insumo);
    }
  }

  // Planificar medios de pago faltantes
  const mediosExistentesPorClave = new Map(
    listaMedios.map((m) => [normalizarTextoClave(m.nombre), m]),
  );
  const mediosNuevos = new Map<string, string>();
  for (const pedido of resultadoVentas.pedidos) {
    if (!pedido.medioPago) {
      continue;
    }
    const limpio = pedido.medioPago.trim().replace(/\s+/g, " ");
    const clave = normalizarTextoClave(limpio);
    if (!mediosExistentesPorClave.has(clave) && !mediosNuevos.has(clave)) {
      mediosNuevos.set(clave, limpio);
    }
  }

  // Planificar productos (existentes vs nuevos)
  const productosExistentesPorClave = new Map(
    listaProductos.map((p) => [normalizarTextoClave(p.nombre), p]),
  );
  const productosConRecetaExistente = new Set(
    listaRecetas.map((r) => r.productoId),
  );
  const slugsUsados = new Set(listaProductos.map((p) => p.slug));

  const productosAActualizar: {
    id: number;
    stock: number;
    recetaACompletar: { insumo: string; cantidad: number }[];
  }[] = [];
  const productosACrear: {
    nombre: string;
    slug: string;
    precioVenta: number;
    stock: number;
    receta: { insumo: string; cantidad: number }[];
  }[] = [];

  const productosViejosVistos = new Set<string>();
  for (const prod of productosViejos) {
    const nombreLimpio = (prod.nombre ?? "").trim().replace(/\s+/g, " ");
    if (!nombreLimpio) {
      // Ficha vacía: sin nombre, precio ni receta no hay nada que copiar.
      if (!prod.precio_unitario && recetaDesdeColumnas(prod).length === 0) {
        advertencias.push(
          `Fila productos id=${prod.id ?? "?"}: ficha vacía (sin nombre, precio ni receta, stock ${prod.stock ?? 0}); no se copia.`,
        );
        continue;
      }
      erroresBloqueantes.push(
        `Fila productos id=${prod.id ?? "?"}: nombre vacío.`,
      );
      continue;
    }
    const clave = normalizarTextoClave(nombreLimpio);
    if (productosViejosVistos.has(clave)) {
      advertencias.push(
        `Fila productos id=${prod.id ?? "?"}: nombre repetido en base vieja; se usó la primera aparición.`,
      );
      continue;
    }
    productosViejosVistos.add(clave);

    const receta = recetaDesdeColumnas(prod);
    const stock = Math.trunc(prod.stock ?? 0);
    const existente = productosExistentesPorClave.get(clave);

    if (existente) {
      if (
        prod.precio_unitario !== null &&
        prod.precio_unitario !== undefined &&
        Math.abs(prod.precio_unitario - existente.precioVenta) > 0.01
      ) {
        diferenciasPrecio.push(
          `Producto "${existente.nombre}" (id=${existente.id}): precio en base vieja ($${prod.precio_unitario}) distinto al de base nueva ($${existente.precioVenta}); se conservó el nuevo.`,
        );
      }
      const recetaACompletar =
        !productosConRecetaExistente.has(existente.id) && receta.length > 0
          ? receta
          : [];
      productosAActualizar.push({
        id: existente.id,
        stock,
        recetaACompletar,
      });
    } else {
      productosACrear.push({
        nombre: nombreLimpio,
        slug: generarSlugUnico(nombreLimpio, slugsUsados),
        precioVenta: Math.max(0, prod.precio_unitario ?? 0),
        stock,
        receta,
      });
    }
  }

  if (productosACrear.length > 0 && !tipoPorDefecto) {
    erroresBloqueantes.push(
      "No hay tipos de producto en la base nueva para asignar a los productos nuevos. Corré npm run db:seed primero.",
    );
  }

  // Totales esperados de ventas viejas
  let sumaTotalVieja = 0;
  let sumaActivasVieja = 0;
  for (const fila of ventasViejas) {
    const totalFila = fila.total ?? 0;
    sumaTotalVieja += totalFila;
    if (estadoViejo(fila.estado, fila.entrega) !== "cancelado") {
      sumaActivasVieja += totalFila;
    }
  }
  const totalesViejos: TotalesMigracion = {
    filas: ventasViejas.length,
    sumaTotal: Math.round(sumaTotalVieja * 100) / 100,
    sumaActivas: Math.round(sumaActivasVieja * 100) / 100,
  };

  const cantidadItemsNuevos = resultadoVentas.pedidos.reduce(
    (acum, p) => acum + p.items.length,
    0,
  );
  const recetasACompletar = productosAActualizar.filter(
    (p) => p.recetaACompletar.length > 0,
  ).length;

  const actualesVentas = Number(conteoVentas?.total) || 0;
  const actualesItems = Number(conteoItems?.total) || 0;
  const actualesClientes = Number(conteoClientes?.total) || 0;
  const actualesCompras = Number(conteoCompras?.total) || 0;

  // Imprimir informe (sin nombres ni teléfonos de clientes ni URLs)
  console.log("=== Informe de migración desde Streamlit ===");
  console.log(
    `Modo: ${confirmar ? (reemplazar ? "CONFIRMAR + REEMPLAZAR" : "CONFIRMAR") : "SIMULACIÓN (no escribe)"}`,
  );
  console.log("");
  console.log("Lectura de base vieja:");
  console.log(`- ventas: ${ventasViejas.length} filas`);
  console.log(`- productos: ${productosViejos.length} filas`);
  console.log(`- compras_insumos: ${comprasViejas.length} filas`);
  console.log("");
  console.log("Cambios previstos en base nueva:");
  console.log(`- Insumos a crear: ${insumosNuevos.size}`);
  console.log(`- Medios de pago a crear: ${mediosNuevos.size}`);
  console.log(
    `- Productos a crear (visible = false, tipo "${tipoPorDefecto?.nombre ?? "ninguno"}"): ${productosACrear.length}`,
  );
  console.log(
    `- Productos existentes a actualizar stock: ${productosAActualizar.length} (recetas a completar: ${recetasACompletar})`,
  );
  console.log(`- Compras de insumos a copiar (sin mover stock): ${comprasValidas.length}`);
  console.log(`- Clientes deduplicados a crear: ${resultadoVentas.clientes.length}`);
  console.log(
    `- Pedidos a crear: ${resultadoVentas.pedidos.length} (${cantidadItemsNuevos} ítems)`,
  );
  console.log("");
  console.log("Totales de ventas en base vieja:");
  console.log(`- Filas de ventas: ${totalesViejos.filas}`);
  console.log(`- Suma de total (todas): ${totalesViejos.sumaTotal.toFixed(2)}`);
  console.log(
    `- Suma de total (no canceladas): ${totalesViejos.sumaActivas.toFixed(2)}`,
  );

  if (reemplazar) {
    console.log("");
    console.log("Filas que se van a vaciar por --reemplazar:");
    console.log(`- venta_items: ${actualesItems}`);
    console.log(`- ventas: ${actualesVentas}`);
    console.log(`- clientes: ${actualesClientes}`);
    console.log(`- compras_insumos: ${actualesCompras}`);
  }

  if (diferenciasPrecio.length > 0) {
    console.log("");
    console.log(`Diferencias de precio en productos existentes (${diferenciasPrecio.length}):`);
    for (const linea of diferenciasPrecio) {
      console.log(`- ${linea}`);
    }
  }

  if (advertencias.length > 0) {
    console.log("");
    console.log(`Advertencias (${advertencias.length}):`);
    for (const linea of advertencias) {
      console.log(`- ${linea}`);
    }
  }

  if (problemas.length > 0) {
    console.log("");
    console.log(`Problemas detectados (${problemas.length}):`);
    for (const linea of problemas) {
      console.log(`- ${linea}`);
    }
  }

  if (erroresBloqueantes.length > 0) {
    console.log("");
    console.log(`Filas que no se pueden migrar (${erroresBloqueantes.length}):`);
    for (const linea of erroresBloqueantes) {
      console.log(`- ${linea}`);
    }
  }

  if (!confirmar) {
    console.log("");
    console.log(
      "Modo seguro (sin --confirmar): no se escribió nada en la base nueva.",
    );
    return;
  }

  // Con un total que no coincide, la verificación final fallaría siempre.
  if (erroresBloqueantes.length > 0 || problemas.length > 0) {
    console.error("");
    console.error(
      "Abortado: hay filas con problemas. Corregilas antes de correr con --confirmar.",
    );
    process.exit(1);
  }

  if (
    !reemplazar &&
    (actualesVentas > 0 || actualesClientes > 0 || actualesCompras > 0)
  ) {
    console.error("");
    console.error(
      `Abortado: la base nueva ya tiene datos (ventas=${actualesVentas}, clientes=${actualesClientes}, compras=${actualesCompras}). Si querés vaciar esas tablas y recargar, agregá --reemplazar.`,
    );
    process.exit(1);
  }

  // Todo el borrado (si --reemplazar) y la carga van en UNA sola transacción.
  const totalesNuevos = await db.transaction(async (tx) => {
    if (reemplazar) {
      await tx.delete(ventaItems);
      await tx.delete(ventas);
      await tx.delete(clientes);
      await tx.delete(comprasInsumos);
    }

    // 1. Insumos faltantes
    const insumoIdPorClave = new Map<string, number>(
      listaInsumos.map((i) => [normalizarTextoClave(i.nombre), i.id]),
    );
    for (const [clave, nuevo] of insumosNuevos.entries()) {
      const [creado] = await tx
        .insert(insumos)
        .values({
          nombre: nuevo.nombre,
          unidad: nuevo.unidad,
          categoria: nuevo.categoria,
          stock: 0,
          stockMinimo: 0,
          activo: true,
        })
        .$returningId();
      insumoIdPorClave.set(clave, creado.id);
    }

    // 2. Compras de insumos (sin tocar stock)
    if (comprasValidas.length > 0) {
      await tx.insert(comprasInsumos).values(
        comprasValidas.map((compra) => ({
          fecha: compra.fecha,
          insumoId: insumoIdPorClave.get(normalizarTextoClave(compra.insumo))!,
          cantidad: compra.cantidad,
          precioTotal: compra.precioTotal,
          notas: null,
        })),
      );
    }

    // 3. Productos existentes (solo stock y receta si estaba vacía) y productos nuevos (visible = false)
    const productoIdPorClave = new Map<string, number>(
      listaProductos.map((p) => [normalizarTextoClave(p.nombre), p.id]),
    );

    for (const prod of productosAActualizar) {
      await tx
        .update(productos)
        .set({ stock: prod.stock })
        .where(eq(productos.id, prod.id));
      if (prod.recetaACompletar.length > 0) {
        await tx.insert(recetaItems).values(
          prod.recetaACompletar.map((item) => ({
            productoId: prod.id,
            insumoId: insumoIdPorClave.get(normalizarTextoClave(item.insumo))!,
            cantidad: item.cantidad,
          })),
        );
      }
    }

    for (const prod of productosACrear) {
      const [creado] = await tx
        .insert(productos)
        .values({
          nombre: prod.nombre,
          slug: prod.slug,
          tipoId: tipoPorDefecto!.id,
          descripcion: "",
          loQueTrae: "",
          precioVenta: prod.precioVenta,
          margenObjetivo: 0.5,
          stock: prod.stock,
          orden: 100000, // al final del catálogo
          visible: false,
          sinStock: "por_encargo",
          activo: true,
        })
        .$returningId();
      productoIdPorClave.set(normalizarTextoClave(prod.nombre), creado.id);

      if (prod.receta.length > 0) {
        await tx.insert(recetaItems).values(
          prod.receta.map((item) => ({
            productoId: creado.id,
            insumoId: insumoIdPorClave.get(normalizarTextoClave(item.insumo))!,
            cantidad: item.cantidad,
          })),
        );
      }
    }

    // 4. Medios de pago faltantes
    const medioIdPorClave = new Map<string, number>(
      listaMedios.map((m) => [normalizarTextoClave(m.nombre), m.id]),
    );
    let ordenMedio = listaMedios.reduce(
      (maxOrden, m) => Math.max(maxOrden, m.orden),
      0,
    );
    for (const [clave, nombre] of mediosNuevos.entries()) {
      ordenMedio += 1;
      const [creado] = await tx
        .insert(mediosPago)
        .values({
          nombre,
          orden: ordenMedio,
          activo: true,
        })
        .$returningId();
      medioIdPorClave.set(clave, creado.id);
    }

    // 5. Clientes deduplicados
    const clienteIdPorClave = new Map<string, number>();
    for (const cliente of resultadoVentas.clientes) {
      const [creado] = await tx
        .insert(clientes)
        .values({
          nombre: cliente.nombre,
          telefono: cliente.telefono,
          notas: null,
          activo: true,
        })
        .$returningId();
      clienteIdPorClave.set(cliente.clave, creado.id);
    }

    // 6. Pedidos e ítems (sin mover stock)
    for (const pedido of resultadoVentas.pedidos) {
      const clienteId = pedido.clienteClave
        ? (clienteIdPorClave.get(pedido.clienteClave) ?? null)
        : null;
      const medioPagoId = pedido.medioPago
        ? (medioIdPorClave.get(normalizarTextoClave(pedido.medioPago)) ?? null)
        : null;

      const [creada] = await tx
        .insert(ventas)
        .values({
          nPedido: pedido.nPedido,
          fecha: pedido.fecha,
          clienteId,
          medioPagoId,
          zonaEntregaId: null,
          promocionId: null,
          estado: pedido.estado,
          notas: null,
        })
        .$returningId();

      await tx.insert(ventaItems).values(
        pedido.items.map((item) => {
          const productoId = item.productoNombre
            ? (productoIdPorClave.get(
                normalizarTextoClave(item.productoNombre),
              ) ?? null)
            : null;
          return {
            ventaId: creada.id,
            productoId,
            productoTexto: productoId === null ? item.productoNombre : null,
            aromaId: null,
            cantidad: item.cantidad,
            precioUnitario: item.precioUnitario,
            costoUnitario: item.costoUnitario,
            costoDerivado: true,
          };
        }),
      );
    }

    // 7. Verificación antes de cerrar la transacción
    const [resumenTotal] = await tx
      .select({
        filas: sql<number>`count(*)`,
        suma: sql<number>`COALESCE(SUM(${ventaItems.cantidad} * ${ventaItems.precioUnitario}), 0)`,
      })
      .from(ventaItems);
    const [resumenActivas] = await tx
      .select({
        suma: sql<number>`COALESCE(SUM(${ventaItems.cantidad} * ${ventaItems.precioUnitario}), 0)`,
      })
      .from(ventaItems)
      .innerJoin(ventas, eq(ventaItems.ventaId, ventas.id))
      .where(ne(ventas.estado, "cancelado"));

    const totalesCalculados: TotalesMigracion = {
      filas: Number(resumenTotal?.filas) || 0,
      sumaTotal: Math.round((Number(resumenTotal?.suma) || 0) * 100) / 100,
      sumaActivas: Math.round((Number(resumenActivas?.suma) || 0) * 100) / 100,
    };

    const verificacion = verificarTotalesMigracion(
      totalesViejos,
      totalesCalculados,
    );
    if (!verificacion.ok) {
      throw new Error(
        `Verificación fallida, se deshizo toda la transacción:\n- ${verificacion.diferencias.join("\n- ")}`,
      );
    }

    return totalesCalculados;
  });

  console.log("");
  console.log("=== Migración confirmada y verificada ===");
  console.log(
    `- Ítems nuevos: ${totalesNuevos.filas} (base vieja: ${totalesViejos.filas})`,
  );
  console.log(
    `- Suma total nueva: ${totalesNuevos.sumaTotal.toFixed(2)} (base vieja: ${totalesViejos.sumaTotal.toFixed(2)})`,
  );
  console.log(
    `- Suma no cancelada nueva: ${totalesNuevos.sumaActivas.toFixed(2)} (base vieja: ${totalesViejos.sumaActivas.toFixed(2)})`,
  );
}

main().catch((err) => {
  // El mensaje de Drizzle incluye los valores de la consulta (nombres y
  // teléfonos de clientes): si hay una causa, se muestra solo esa.
  const causa = err instanceof Error && err.cause ? err.cause : err;
  console.error(
    "Error durante la migración:",
    causa instanceof Error ? causa.message : "Error inesperado.",
  );
  process.exit(1);
});
