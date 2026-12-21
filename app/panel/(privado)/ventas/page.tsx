import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import {
  clientes,
  type EstadoVenta,
  productos,
  ventaItems,
  ventas,
} from "@/lib/db/schema";
import { etiquetaEstadoVenta } from "@/lib/negocio/clientes";
import {
  fechaCorta,
  formatoPesos,
  hoyMendoza,
  nombreMes,
} from "@/lib/negocio/dinero";
import { ESTADOS_VENTA } from "@/lib/negocio/ventas";
import { BotonAvanzarEstado } from "./BotonAvanzarEstado";

export const metadata: Metadata = { title: "Ventas — Panel Benn Aura" };

const esquemaFiltros = z.object({
  mes: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .or(z.literal(""))
    .catch("")
    .default(""),
  estado: z
    .enum([
      "todos",
      "pendiente",
      "pago_recibido",
      "enviado",
      "entregado",
      "cancelado",
    ])
    .catch("todos")
    .default("todos"),
  cliente: z.string().trim().catch(""),
  aviso: z.string().optional().catch(undefined),
});

function siguienteMes(mes: string): string {
  const [anio, numeroMes] = mes.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, numeroMes, 1));
  return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function VentasPanelPage({
  searchParams,
}: {
  searchParams: Promise<{
    mes?: string;
    estado?: string;
    cliente?: string;
    aviso?: string;
  }>;
}) {
  const crudos = await searchParams;
  const { mes, estado, cliente, aviso } = esquemaFiltros.parse({
    mes: crudos.mes ?? "",
    estado: crudos.estado ?? "todos",
    cliente: crudos.cliente ?? "",
    aviso: crudos.aviso,
  });

  const clienteId = Number(cliente);
  const clienteValido = Number.isInteger(clienteId) && clienteId > 0;

  const condiciones = [];
  if (mes) {
    condiciones.push(gte(ventas.fecha, `${mes}-01`));
    condiciones.push(lt(ventas.fecha, `${siguienteMes(mes)}-01`));
  }
  if (estado !== "todos") {
    condiciones.push(eq(ventas.estado, estado as EstadoVenta));
  }
  if (clienteValido) {
    condiciones.push(eq(ventas.clienteId, clienteId));
  }

  const [listaVentas, mesesDisponibles, listaClientes] = await Promise.all([
    db
      .select({
        id: ventas.id,
        nPedido: ventas.nPedido,
        fecha: ventas.fecha,
        estado: ventas.estado,
        clienteId: ventas.clienteId,
        clienteNombre: clientes.nombre,
      })
      .from(ventas)
      .leftJoin(clientes, eq(ventas.clienteId, clientes.id))
      .where(condiciones.length > 0 ? and(...condiciones) : undefined)
      .orderBy(desc(ventas.fecha), desc(ventas.nPedido), desc(ventas.id)),
    db
      .selectDistinct({
        mes: sql<string>`SUBSTRING(${ventas.fecha}, 1, 7)`,
      })
      .from(ventas),
    db
      .select({ id: clientes.id, nombre: clientes.nombre })
      .from(clientes)
      .orderBy(asc(clientes.nombre), asc(clientes.id)),
  ]);

  const filasItems =
    listaVentas.length === 0
      ? []
      : await db
          .select({
            ventaId: ventaItems.ventaId,
            cantidad: ventaItems.cantidad,
            precioUnitario: ventaItems.precioUnitario,
            productoNombre: productos.nombre,
            productoTexto: ventaItems.productoTexto,
          })
          .from(ventaItems)
          .leftJoin(productos, eq(ventaItems.productoId, productos.id))
          .where(
            inArray(
              ventaItems.ventaId,
              listaVentas.map((v) => v.id),
            ),
          )
          .orderBy(asc(ventaItems.id));

  const resumenItemsPorVenta = new Map<
    number,
    { total: number; textos: string[] }
  >();
  for (const item of filasItems) {
    const actual = resumenItemsPorVenta.get(item.ventaId) ?? {
      total: 0,
      textos: [],
    };
    actual.total += item.cantidad * item.precioUnitario;
    const nombre = item.productoNombre ?? item.productoTexto ?? "Producto";
    actual.textos.push(`${nombre} ×${item.cantidad}`);
    resumenItemsPorVenta.set(item.ventaId, actual);
  }

  const mesActual = hoyMendoza().slice(0, 7);
  const conjuntoMeses = new Set<string>([mesActual]);
  if (mes) {
    conjuntoMeses.add(mes);
  }
  for (const fila of mesesDisponibles) {
    if (fila.mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(fila.mes)) {
      conjuntoMeses.add(fila.mes);
    }
  }
  const opcionesMes = [...conjuntoMeses].sort((a, b) => b.localeCompare(a));

  const hayFiltro =
    mes !== "" || estado !== "todos" || (cliente !== "" && clienteValido);

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Ventas</h1>
          <p>
            Pedidos registrados. Tocá el estado para avanzar al siguiente paso.
          </p>
        </div>
        <Link className={comun.boton} href="/panel/ventas/nueva">
          Nueva venta
        </Link>
      </header>

      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      <form className={comun.filtros} role="search">
        <label>
          Mes
          <select name="mes" defaultValue={mes}>
            <option value="">Todos los meses</option>
            {opcionesMes.map((m) => (
              <option key={m} value={m}>
                {nombreMes(m)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Estado
          <select name="estado" defaultValue={estado}>
            <option value="todos">Todos</option>
            {ESTADOS_VENTA.map((e) => (
              <option key={e} value={e}>
                {etiquetaEstadoVenta(e)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Cliente
          <select name="cliente" defaultValue={clienteValido ? cliente : ""}>
            <option value="">Todos</option>
            {listaClientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>

        <button className={comun.botonSecundario}>Filtrar</button>
        {hayFiltro ? (
          <Link className={comun.enlaceAccion} href="/panel/ventas">
            Limpiar
          </Link>
        ) : null}
      </form>

      {listaVentas.length === 0 ? (
        <p className={comun.vacio}>
          {hayFiltro
            ? "No hay ventas que coincidan con ese filtro."
            : "Todavía no cargaste ventas."}
        </p>
      ) : (
        <div className={comun.tablaAdaptable}>
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Productos</th>
                <th className={comun.numeroDerecha}>Total</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {listaVentas.map((venta) => {
                const detalle = resumenItemsPorVenta.get(venta.id);
                const total =
                  Math.round((detalle?.total ?? 0) * 100) / 100;
                const codigo = String(venta.nPedido).padStart(3, "0");

                return (
                  <tr
                    key={venta.id}
                    className={
                      venta.estado === "cancelado"
                        ? comun.filaTablaInactiva
                        : ""
                    }
                  >
                    <td>
                      <Link href={`/panel/ventas/${venta.id}`}>#{codigo}</Link>
                    </td>
                    <td data-etiqueta="Fecha">{fechaCorta(venta.fecha)}</td>
                    <td data-etiqueta="Cliente">
                      {venta.clienteNombre ?? "Sin cliente"}
                    </td>
                    <td data-etiqueta="Productos">
                      {detalle?.textos.join(", ") || "—"}
                    </td>
                    <td
                      data-etiqueta="Total"
                      className={comun.numeroDerecha}
                    >
                      {formatoPesos(total)}
                    </td>
                    <td data-etiqueta="Estado">
                      <BotonAvanzarEstado
                        ventaId={venta.id}
                        estado={venta.estado}
                      />
                    </td>
                    <td>
                      <Link href={`/panel/ventas/${venta.id}`}>Ver</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
