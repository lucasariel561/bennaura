import { and, asc, eq, inArray, like, max, ne, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { clientes, ventas } from "@/lib/db/schema";
import { fechaCorta } from "@/lib/negocio/dinero";

export const metadata: Metadata = { title: "Clientes — Panel Benn Aura" };

const esquemaFiltros = z.object({
  q: z.string().trim().max(120).catch(""),
  estado: z
    .enum(["activos", "desactivados", "todos"])
    .catch("activos")
    .default("activos"),
  aviso: z.string().optional().catch(undefined),
});

function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&");
}

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; aviso?: string }>;
}) {
  const crudos = await searchParams;
  const { q, estado, aviso } = esquemaFiltros.parse({
    q: crudos.q ?? "",
    estado: crudos.estado ?? "activos",
    aviso: crudos.aviso,
  });

  const condiciones = [];
  if (estado === "activos") {
    condiciones.push(eq(clientes.activo, true));
  } else if (estado === "desactivados") {
    condiciones.push(eq(clientes.activo, false));
  }

  if (q) {
    const patron = `%${escaparLike(q)}%`;
    const soloDigitos = q.replace(/\D/g, "");
    const coincidencias = [
      like(clientes.nombre, patron),
      like(clientes.telefono, patron),
    ];
    if (soloDigitos.length >= 3) {
      coincidencias.push(
        sql`REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(${clientes.telefono}, ''), ' ', ''), '-', ''), '+', ''), '(', ''), ')', '') LIKE ${`%${soloDigitos}%`}`,
      );
    }
    condiciones.push(or(...coincidencias)!);
  }

  const listaClientes = await db
    .select()
    .from(clientes)
    .where(condiciones.length > 0 ? and(...condiciones) : undefined)
    .orderBy(asc(clientes.nombre), asc(clientes.id));

  // Una sola consulta agrupada sobre ventas (sin unir venta_items y excluyendo canceladas).
  const resumenes =
    listaClientes.length === 0
      ? []
      : await db
          .select({
            clienteId: ventas.clienteId,
            cantidadCompras: sql<number>`count(*)`,
            ultimaCompra: max(ventas.fecha),
          })
          .from(ventas)
          .where(
            and(
              inArray(
                ventas.clienteId,
                listaClientes.map((cliente) => cliente.id),
              ),
              ne(ventas.estado, "cancelado"),
            ),
          )
          .groupBy(ventas.clienteId);

  const comprasPorCliente = new Map<
    number,
    { cantidad: number; ultima: string | null }
  >();
  for (const fila of resumenes) {
    if (fila.clienteId !== null) {
      comprasPorCliente.set(fila.clienteId, {
        cantidad: Number(fila.cantidadCompras) || 0,
        ultima: fila.ultimaCompra ? String(fila.ultimaCompra).slice(0, 10) : null,
      });
    }
  }

  const hayFiltroActivo = q !== "" || estado !== "activos";

  function textoVacio() {
    if (q) {
      return "No hay clientes que coincidan con la búsqueda.";
    }
    if (estado === "desactivados") {
      return "No hay clientes desactivados.";
    }
    return "Todavía no cargaste clientes.";
  }

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Clientes</h1>
          <p>Datos de contacto e historial de compras.</p>
        </div>
        <Link className={comun.boton} href="/panel/clientes/nuevo">
          Nuevo cliente
        </Link>
      </header>

      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      <form className={comun.filtros} role="search">
        <label>
          Buscar
          <input
            name="q"
            defaultValue={q}
            placeholder="Nombre o teléfono"
          />
        </label>
        <label>
          Mostrar
          <select name="estado" defaultValue={estado}>
            <option value="activos">Activos</option>
            <option value="desactivados">Desactivados</option>
            <option value="todos">Todos</option>
          </select>
        </label>
        <button className={comun.botonSecundario}>Filtrar</button>
        {hayFiltroActivo ? (
          <Link className={comun.enlaceAccion} href="/panel/clientes">
            Limpiar
          </Link>
        ) : null}
      </form>

      {listaClientes.length === 0 ? (
        <p className={comun.vacio}>{textoVacio()}</p>
      ) : (
        <div className={comun.tablaAdaptable}>
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th className={comun.numeroDerecha}>Compras</th>
                <th>Última compra</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {listaClientes.map((cliente) => {
                const resumen = comprasPorCliente.get(cliente.id);
                const cantidad = resumen?.cantidad ?? 0;
                const ultima = resumen?.ultima ?? null;

                return (
                  <tr
                    key={cliente.id}
                    className={!cliente.activo ? comun.filaTablaInactiva : ""}
                  >
                    <td>
                      <div className={comun.filaTitulo}>
                        <span>{cliente.nombre}</span>
                        {!cliente.activo ? (
                          <span className={comun.estadoInactivo}>
                            Desactivado
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td data-etiqueta="Teléfono">
                      {cliente.telefono ?? "—"}
                    </td>
                    <td
                      data-etiqueta="Compras"
                      className={comun.numeroDerecha}
                    >
                      {cantidad}
                    </td>
                    <td data-etiqueta="Última compra">
                      {ultima ? fechaCorta(ultima) : "—"}
                    </td>
                    <td>
                      <Link href={`/panel/clientes/${cliente.id}`}>
                        Ver ficha
                      </Link>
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
