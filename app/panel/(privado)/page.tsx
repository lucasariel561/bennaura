import { and, asc, desc, eq, gte, inArray, lt, lte } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { clientes, gastos, insumos, productos, ventaItems, ventas } from "@/lib/db/schema";
import { formatoPesos, hoyMendoza, nombreMes } from "@/lib/negocio/dinero";
import { resumenMes, type VentaConItems } from "@/lib/negocio/reportes";
import styles from "./resumen.module.css";

export const metadata: Metadata = { title: "Resumen — Panel Benn Aura" };

type VentaPanel = VentaConItems & { id: number; nPedido: number; cliente: string | null };

function siguienteMes(mes: string): string {
  const [anio, numeroMes] = mes.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, numeroMes, 1));
  return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`;
}

function etiquetaEstado(estado: string): string {
  return { pendiente: "Pendiente", pago_recibido: "Pago recibido", enviado: "Enviado", entregado: "Entregado", cancelado: "Cancelado" }[estado] ?? estado;
}

function claseEstado(estado: string): string {
  const nombre = estado.replace(/(^|_)([a-z])/g, (_, __, letra: string) => letra.toUpperCase());
  return styles[`estado${nombre}`] ?? styles.estado;
}

export default async function ResumenPage() {
  const mes = hoyMendoza().slice(0, 7);
  const inicioMes = `${mes}-01`;
  const finMes = `${siguienteMes(mes)}-01`;
  const [filasVentas, filasGastos, insumosBajos, ultimasIds] = await Promise.all([
    db.select({ ventaId: ventas.id, nPedido: ventas.nPedido, fecha: ventas.fecha, estado: ventas.estado, cliente: clientes.nombre, itemId: ventaItems.id, productoNombre: productos.nombre, productoTexto: ventaItems.productoTexto, cantidad: ventaItems.cantidad, precioUnitario: ventaItems.precioUnitario, costoUnitario: ventaItems.costoUnitario })
      .from(ventas).leftJoin(clientes, eq(ventas.clienteId, clientes.id)).leftJoin(ventaItems, eq(ventaItems.ventaId, ventas.id)).leftJoin(productos, eq(ventaItems.productoId, productos.id)).where(and(gte(ventas.fecha, inicioMes), lt(ventas.fecha, finMes))).orderBy(desc(ventas.fecha), desc(ventas.id), asc(ventaItems.id)),
    db.select({ fecha: gastos.fecha, monto: gastos.monto }).from(gastos).where(and(gte(gastos.fecha, inicioMes), lt(gastos.fecha, finMes))),
    db.select({ nombre: insumos.nombre, unidad: insumos.unidad, stock: insumos.stock }).from(insumos).where(and(eq(insumos.activo, true), gte(insumos.stockMinimo, 0.01), lte(insumos.stock, insumos.stockMinimo))).orderBy(asc(insumos.nombre)),
    db.select({ id: ventas.id }).from(ventas).where(and(gte(ventas.fecha, inicioMes), lt(ventas.fecha, finMes))).orderBy(desc(ventas.fecha), desc(ventas.id)).limit(5),
  ]);

  const idsUltimasVentas = ultimasIds.map((venta) => venta.id);
  const filasUltimasVentas = idsUltimasVentas.length === 0 ? [] : await db.select({ ventaId: ventas.id, nPedido: ventas.nPedido, fecha: ventas.fecha, estado: ventas.estado, cliente: clientes.nombre, itemId: ventaItems.id, productoNombre: productos.nombre, productoTexto: ventaItems.productoTexto, cantidad: ventaItems.cantidad, precioUnitario: ventaItems.precioUnitario, costoUnitario: ventaItems.costoUnitario })
    .from(ventas).leftJoin(clientes, eq(ventas.clienteId, clientes.id)).leftJoin(ventaItems, eq(ventaItems.ventaId, ventas.id)).leftJoin(productos, eq(ventaItems.productoId, productos.id)).where(inArray(ventas.id, idsUltimasVentas)).orderBy(desc(ventas.fecha), desc(ventas.id), asc(ventaItems.id));

  const agruparVentas = (filas: typeof filasVentas): VentaPanel[] => {
    const porId = new Map<number, VentaPanel>();
    for (const fila of filas) {
    let venta = porId.get(fila.ventaId);
    if (!venta) {
      venta = { id: fila.ventaId, nPedido: fila.nPedido, fecha: fila.fecha, estado: fila.estado, cliente: fila.cliente, items: [] };
      porId.set(fila.ventaId, venta);
    }
    if (fila.itemId !== null && fila.cantidad !== null && fila.precioUnitario !== null) {
      venta.items.push({ nombre: fila.productoNombre ?? fila.productoTexto ?? "Producto sin nombre", cantidad: fila.cantidad, precioUnitario: fila.precioUnitario, costoUnitario: fila.costoUnitario });
    }
    }
    return [...porId.values()];
  };

  const ventasPanel = agruparVentas(filasVentas);
  const resumen = resumenMes(ventasPanel, filasGastos, mes);
  const ultimasVentas = agruparVentas(filasUltimasVentas);

  return <div className={styles.contenedor}>
    <header className={styles.encabezado}><div><h1>Resumen</h1><p>{nombreMes(mes)}</p></div></header>
    <section aria-label="Resumen del mes" className={styles.metricas}>
      <article><span>Ventas del mes</span><strong>{formatoPesos(resumen.ventas)}</strong></article>
      <article><span>Ganancia real</span><strong>{formatoPesos(resumen.ganancia)}</strong>{resumen.costosIncompletos ? <small>Hay costos de venta sin completar.</small> : null}</article>
      <article><span>Pedidos del mes</span><strong>{resumen.pedidos}</strong></article>
      <article><span>Pedidos por cobrar</span><strong>{resumen.pendientes}</strong></article>
    </section>
    <section className={styles.grilla}>
      <article className={styles.tarjeta}><h2>Últimas ventas</h2>{ultimasVentas.length === 0 ? <p className={styles.vacio}>Todavía no hay ventas cargadas.</p> : <div className={styles.tablaDesborde}><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Productos</th><th className={styles.numero}>Total</th><th>Estado</th></tr></thead><tbody>{ultimasVentas.map((venta) => {
        const total = venta.items.reduce((acumulado, item) => acumulado + item.precioUnitario * item.cantidad, 0);
        return <tr key={venta.id}><td>#{String(venta.nPedido).padStart(3, "0")}</td><td>{venta.cliente ?? "Sin cliente"}</td><td>{venta.items.map((item) => `${item.nombre} ×${item.cantidad}`).join(", ") || "Sin productos"}</td><td className={styles.numero}>{formatoPesos(total)}</td><td><span className={`${styles.estado} ${claseEstado(venta.estado)}`}>{etiquetaEstado(venta.estado)}</span></td></tr>;
      })}</tbody></table></div>}</article>
      <article className={styles.tarjeta}><h2>Para reponer</h2>{insumosBajos.length === 0 ? <p className={styles.vacio}>No hay insumos por reponer.</p> : <ul className={styles.insumos}>{insumosBajos.map((insumo) => <li key={insumo.nombre}><span>{insumo.nombre}</span><strong>{insumo.stock} {insumo.unidad}</strong></li>)}</ul>}</article>
    </section>
  </div>;
}
