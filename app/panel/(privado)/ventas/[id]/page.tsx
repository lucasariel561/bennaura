import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import {
  aromas,
  clientes,
  type EstadoVenta,
  mediosPago,
  productos,
  promociones,
  ventaItems,
  ventas,
  zonasEntrega,
} from "@/lib/db/schema";
import {
  esTelefonoWhatsAppValido,
  etiquetaEstadoVenta,
} from "@/lib/negocio/clientes";
import { fechaCorta, formatoPesos } from "@/lib/negocio/dinero";
import { calcularTotalesLineas } from "@/lib/negocio/ventas";
import { linkWhatsApp } from "@/lib/negocio/whatsapp";
import { ControlesDetalleVenta } from "../ControlesDetalleVenta";
import styles from "../ventas.module.css";

export const metadata: Metadata = {
  title: "Detalle de venta — Panel Benn Aura",
};

const CLASE_PILL: Record<EstadoVenta, string> = {
  pendiente: comun.pillPendiente,
  pago_recibido: comun.pillPagoRecibido,
  enviado: comun.pillEnviado,
  entregado: comun.pillEntregado,
  cancelado: comun.pillCancelado,
};

export default async function DetalleVentaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ id }, { aviso }] = await Promise.all([params, searchParams]);
  const numero = Number(id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [filasVenta, items] = await Promise.all([
    db
      .select({
        id: ventas.id,
        nPedido: ventas.nPedido,
        fecha: ventas.fecha,
        estado: ventas.estado,
        notas: ventas.notas,
        clienteId: ventas.clienteId,
        clienteNombre: clientes.nombre,
        clienteTelefono: clientes.telefono,
        medioPagoNombre: mediosPago.nombre,
        zonaNombre: zonasEntrega.nombre,
        zonaCosto: zonasEntrega.costo,
        promoTitulo: promociones.titulo,
      })
      .from(ventas)
      .leftJoin(clientes, eq(ventas.clienteId, clientes.id))
      .leftJoin(mediosPago, eq(ventas.medioPagoId, mediosPago.id))
      .leftJoin(zonasEntrega, eq(ventas.zonaEntregaId, zonasEntrega.id))
      .leftJoin(promociones, eq(ventas.promocionId, promociones.id))
      .where(eq(ventas.id, numero))
      .limit(1),
    db
      .select({
        id: ventaItems.id,
        productoId: ventaItems.productoId,
        productoNombre: productos.nombre,
        productoTexto: ventaItems.productoTexto,
        aromaNombre: aromas.nombre,
        cantidad: ventaItems.cantidad,
        precioUnitario: ventaItems.precioUnitario,
        costoUnitario: ventaItems.costoUnitario,
        costoDerivado: ventaItems.costoDerivado,
      })
      .from(ventaItems)
      .leftJoin(productos, eq(ventaItems.productoId, productos.id))
      .leftJoin(aromas, eq(ventaItems.aromaId, aromas.id))
      .where(eq(ventaItems.ventaId, numero))
      .orderBy(asc(ventaItems.id)),
  ]);

  const venta = filasVenta[0];
  if (!venta) {
    notFound();
  }

  const codigo = String(venta.nPedido).padStart(3, "0");
  const resumen = calcularTotalesLineas(items);
  const puedeWhatsApp = esTelefonoWhatsAppValido(venta.clienteTelefono);

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ventas">
        ← Ventas
      </Link>

      <div className={comun.encabezadoFicha}>
        <div className={comun.tituloConEstado}>
          <h1>Pedido #{codigo}</h1>
          <span className={`${comun.pillVenta} ${CLASE_PILL[venta.estado]}`}>
            {etiquetaEstadoVenta(venta.estado)}
          </span>
        </div>

        {puedeWhatsApp && venta.clienteTelefono ? (
          <a
            className={comun.boton}
            href={linkWhatsApp(venta.clienteTelefono, "")}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp al cliente
          </a>
        ) : null}
      </div>

      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      <section className={comun.caja} style={{ maxWidth: "none" }}>
        <h2>Datos del pedido</h2>
        <dl className={styles.fichaDatos}>
          <div>
            <dt>Fecha</dt>
            <dd>{fechaCorta(venta.fecha)}</dd>
          </div>

          <div>
            <dt>Cliente</dt>
            <dd>
              {venta.clienteId !== null && venta.clienteNombre ? (
                <Link href={`/panel/clientes/${venta.clienteId}`}>
                  {venta.clienteNombre}
                </Link>
              ) : (
                "Sin cliente registrado"
              )}
            </dd>
          </div>

          <div>
            <dt>Medio de pago</dt>
            <dd>{venta.medioPagoNombre ?? "Sin especificar"}</dd>
          </div>

          <div>
            <dt>Zona de entrega</dt>
            <dd>
              {venta.zonaNombre
                ? venta.zonaCosto !== null
                  ? `${venta.zonaNombre} (${formatoPesos(venta.zonaCosto)})`
                  : venta.zonaNombre
                : "Sin especificar"}
            </dd>
          </div>

          {venta.promoTitulo ? (
            <div>
              <dt>Promoción aplicada</dt>
              <dd>{venta.promoTitulo}</dd>
            </div>
          ) : null}

          {venta.notas ? (
            <div style={{ gridColumn: "1 / -1" }}>
              <dt>Notas</dt>
              <dd>{venta.notas}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section style={{ marginTop: 20 }}>
        <h2 className={comun.subtituloSeccion}>Productos vendidos</h2>
        {items.length === 0 ? (
          <p className={comun.vacio}>Este pedido no tiene ítems cargados.</p>
        ) : (
          <div className={comun.tablaAdaptable}>
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Aroma</th>
                  <th className={comun.numeroDerecha}>Cant.</th>
                  <th className={comun.numeroDerecha}>Precio unit.</th>
                  <th className={comun.numeroDerecha}>Costo congelado</th>
                  <th className={comun.numeroDerecha}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const nombre =
                    item.productoNombre ??
                    item.productoTexto ??
                    "Producto sin nombre";
                  const subtotal = item.cantidad * item.precioUnitario;

                  return (
                    <tr key={item.id}>
                      <td>
                        {item.productoId !== null ? (
                          <Link href={`/panel/productos/${item.productoId}`}>
                            {nombre}
                          </Link>
                        ) : (
                          nombre
                        )}
                      </td>
                      <td data-etiqueta="Aroma">{item.aromaNombre ?? "—"}</td>
                      <td
                        data-etiqueta="Cantidad"
                        className={comun.numeroDerecha}
                      >
                        {item.cantidad}
                      </td>
                      <td
                        data-etiqueta="Precio unit."
                        className={comun.numeroDerecha}
                      >
                        {formatoPesos(item.precioUnitario)}
                      </td>
                      <td
                        data-etiqueta="Costo congelado"
                        className={comun.numeroDerecha}
                      >
                        {item.costoUnitario !== null
                          ? `${formatoPesos(item.costoUnitario)}${item.costoDerivado ? " (hist.)" : ""}`
                          : "Incompleto"}
                      </td>
                      <td
                        data-etiqueta="Subtotal"
                        className={comun.numeroDerecha}
                      >
                        {formatoPesos(subtotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.resumenTotal} style={{ marginTop: 14 }}>
          <div>
            <span>Total del pedido</span>
            <small className={styles.resumenGanancia}>
              {venta.estado === "cancelado"
                ? "Pedido cancelado (no suma en ventas ni ganancia del mes)"
                : resumen.costosIncompletos
                  ? "Ganancia: no se puede calcular, hay costos incompletos"
                  : `Ganancia bruta: ${formatoPesos(resumen.gananciaEstimada)}`}
            </small>
          </div>
          <strong>{formatoPesos(resumen.total)}</strong>
        </div>
      </section>

      <ControlesDetalleVenta
        ventaId={venta.id}
        codigoPedido={codigo}
        estadoActual={venta.estado}
      />
    </div>
  );
}
