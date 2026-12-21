import { and, desc, eq, inArray, isNotNull, ne } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import {
  clientes,
  type EstadoVenta,
  ventaItems,
  ventas,
} from "@/lib/db/schema";
import {
  armarHistorialCliente,
  esTelefonoWhatsAppValido,
  etiquetaEstadoVenta,
  resumirComprasCliente,
  tieneTelefonoRepetido,
} from "@/lib/negocio/clientes";
import { fechaCorta, formatoPesos } from "@/lib/negocio/dinero";
import { linkWhatsApp } from "@/lib/negocio/whatsapp";
import { cambiarEstadoCliente, guardarCliente } from "../actions";
import { FormularioCliente } from "../FormularioCliente";

export const metadata: Metadata = {
  title: "Ficha de cliente — Panel Benn Aura",
};

const CLASE_PILL_ESTADO: Record<EstadoVenta, string> = {
  pendiente: comun.pillPendiente,
  pago_recibido: comun.pillPagoRecibido,
  enviado: comun.pillEnviado,
  entregado: comun.pillEntregado,
  cancelado: comun.pillCancelado,
};

export default async function FichaClientePage({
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

  const [filasCliente, ventasCliente, otrosConTelefono] = await Promise.all([
    db.select().from(clientes).where(eq(clientes.id, numero)).limit(1),
    db
      .select({
        id: ventas.id,
        nPedido: ventas.nPedido,
        fecha: ventas.fecha,
        estado: ventas.estado,
      })
      .from(ventas)
      .where(eq(ventas.clienteId, numero))
      .orderBy(desc(ventas.fecha), desc(ventas.id)),
    db
      .select({ id: clientes.id, telefono: clientes.telefono })
      .from(clientes)
      .where(and(ne(clientes.id, numero), isNotNull(clientes.telefono))),
  ]);

  const cliente = filasCliente[0];
  if (!cliente) {
    notFound();
  }

  const itemsVentas =
    ventasCliente.length === 0
      ? []
      : await db
          .select({
            ventaId: ventaItems.ventaId,
            cantidad: ventaItems.cantidad,
            precioUnitario: ventaItems.precioUnitario,
          })
          .from(ventaItems)
          .where(
            inArray(
              ventaItems.ventaId,
              ventasCliente.map((venta) => venta.id),
            ),
          );

  const historial = armarHistorialCliente(ventasCliente, itemsVentas);
  const resumen = resumirComprasCliente(ventasCliente);
  const puedeEscribirWhatsApp = esTelefonoWhatsAppValido(cliente.telefono);
  const hayMismoTelefono = tieneTelefonoRepetido(otrosConTelefono, {
    id: cliente.id,
    telefono: cliente.telefono,
  });

  const textoResumenCompras =
    resumen.cantidadCompras === 0
      ? "Sin compras concretadas."
      : resumen.cantidadCompras === 1
        ? `1 compra · Última el ${fechaCorta(resumen.ultimaCompra!)}`
        : `${resumen.cantidadCompras} compras · Última el ${fechaCorta(resumen.ultimaCompra!)}`;

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/clientes">
        ← Clientes
      </Link>

      <div className={comun.encabezadoFicha}>
        <div className={comun.tituloConEstado}>
          <h1>{cliente.nombre}</h1>
          <span
            className={
              cliente.activo ? comun.estadoActivo : comun.estadoInactivo
            }
          >
            {cliente.activo ? "Activo" : "Desactivado"}
          </span>
        </div>

        {puedeEscribirWhatsApp && cliente.telefono ? (
          <a
            className={comun.boton}
            href={linkWhatsApp(cliente.telefono, "")}
            target="_blank"
            rel="noreferrer"
          >
            Escribir por WhatsApp
          </a>
        ) : null}
      </div>

      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}
      {hayMismoTelefono ? (
        <p className={comun.advertencia} role="status">
          Ojo: hay otro cliente registrado con este mismo número de teléfono.
        </p>
      ) : null}

      <FormularioCliente
        accion={guardarCliente.bind(null, cliente.id)}
        inicial={{
          nombre: cliente.nombre,
          telefono: cliente.telefono ?? "",
          notas: cliente.notas ?? "",
        }}
      />

      <section aria-labelledby="titulo-historial" style={{ marginTop: 24 }}>
        <h2 id="titulo-historial" className={comun.subtituloSeccion}>
          Historial de ventas
        </h2>
        <p className={comun.ayuda} style={{ marginBottom: 12 }}>
          {textoResumenCompras}
        </p>

        {historial.length === 0 ? (
          <p className={comun.vacio}>
            Todavía no tiene ventas registradas.
          </p>
        ) : (
          <div className={comun.tablaAdaptable}>
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th className={comun.numeroDerecha}>Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {historial.map((venta) => (
                  <tr key={venta.id}>
                    <td>
                      <Link href={`/panel/ventas/${venta.id}`}>
                        #{String(venta.nPedido).padStart(3, "0")}
                      </Link>
                    </td>
                    <td data-etiqueta="Fecha">{fechaCorta(venta.fecha)}</td>
                    <td data-etiqueta="Estado">
                      <span
                        className={`${comun.pillVenta} ${CLASE_PILL_ESTADO[venta.estado]}`}
                      >
                        {etiquetaEstadoVenta(venta.estado)}
                      </span>
                    </td>
                    <td
                      data-etiqueta="Total"
                      className={comun.numeroDerecha}
                    >
                      {formatoPesos(venta.total)}
                    </td>
                    <td>
                      <Link href={`/panel/ventas/${venta.id}`}>Ver venta</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={comun.caja} style={{ marginTop: 24 }}>
        <h2>{cliente.activo ? "Desactivar cliente" : "Reactivar cliente"}</h2>
        <p className={comun.ayuda}>
          {cliente.activo
            ? "Lo oculta de la lista principal de clientes activos, pero conserva intacto todo su historial de ventas."
            : "Este cliente está desactivado. Podés volver a activarlo para que aparezca de nuevo en la lista principal."}
        </p>
        <form
          action={cambiarEstadoCliente.bind(null, cliente.id, !cliente.activo)}
        >
          <button className={comun.botonSecundario}>
            {cliente.activo ? "Desactivar cliente" : "Volver a activar cliente"}
          </button>
        </form>
      </section>
    </div>
  );
}
