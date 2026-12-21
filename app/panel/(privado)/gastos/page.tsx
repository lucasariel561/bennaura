import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { gastos } from "@/lib/db/schema";
import {
  fechaCorta,
  formatoPesos,
  hoyMendoza,
  nombreMes,
} from "@/lib/negocio/dinero";
import { sugerirCategorias } from "@/lib/negocio/gastos";
import { siguienteMes } from "@/lib/negocio/reportes";
import { BotonBorrarGasto } from "./BotonBorrarGasto";

export const metadata: Metadata = { title: "Gastos — Panel Benn Aura" };

const esquemaFiltros = z.object({
  mes: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .or(z.literal(""))
    .catch("")
    .default(""),
  categoria: z.string().trim().max(100).catch("").default(""),
  aviso: z.string().optional().catch(undefined),
});

export default async function GastosPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; categoria?: string; aviso?: string }>;
}) {
  const crudos = await searchParams;
  const { mes, categoria, aviso } = esquemaFiltros.parse({
    mes: crudos.mes ?? "",
    categoria: crudos.categoria ?? "",
    aviso: crudos.aviso,
  });

  const condiciones = [];
  if (mes) {
    condiciones.push(gte(gastos.fecha, `${mes}-01`));
    condiciones.push(lt(gastos.fecha, `${siguienteMes(mes)}-01`));
  }
  if (categoria) {
    condiciones.push(eq(gastos.categoria, categoria));
  }

  const [lista, mesesDisponibles, categoriasDisponibles] = await Promise.all([
    db
      .select()
      .from(gastos)
      .where(condiciones.length > 0 ? and(...condiciones) : undefined)
      .orderBy(desc(gastos.fecha), desc(gastos.id)),
    db
      .selectDistinct({
        mes: sql<string>`SUBSTRING(${gastos.fecha}, 1, 7)`,
      })
      .from(gastos),
    db.selectDistinct({ categoria: gastos.categoria }).from(gastos),
  ]);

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

  const opcionesCategoria = sugerirCategorias(
    categoriasDisponibles.map((fila) => fila.categoria),
  );

  const totalFiltrado =
    Math.round(lista.reduce((suma, g) => suma + g.monto, 0) * 100) / 100;
  const hayFiltro = mes !== "" || categoria !== "";

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Gastos</h1>
          <p>Gastos operativos que se descuentan de la ganancia del mes.</p>
        </div>
        <Link className={comun.boton} href="/panel/gastos/nuevo">
          Nuevo gasto
        </Link>
      </header>

      <p className={comun.advertencia}>
        No cargues acá las compras de insumos: ya se descuentan con cada venta.
      </p>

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
          Categoría
          <select name="categoria" defaultValue={categoria}>
            <option value="">Todas</option>
            {opcionesCategoria.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <button className={comun.botonSecundario}>Filtrar</button>
        {hayFiltro ? (
          <Link className={comun.enlaceAccion} href="/panel/gastos">
            Limpiar
          </Link>
        ) : null}
      </form>

      <div className={comun.resumenFiltro}>
        <span>
          {lista.length === 1
            ? "1 gasto mostrado"
            : `${lista.length} gastos mostrados`}
        </span>
        <strong>Total: {formatoPesos(totalFiltrado)}</strong>
      </div>

      {lista.length === 0 ? (
        <p className={comun.vacio}>
          {hayFiltro
            ? "No hay gastos que coincidan con ese filtro."
            : "Todavía no cargaste gastos."}
        </p>
      ) : (
        <div className={comun.tablaAdaptable}>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th>Categoría</th>
                <th className={comun.numeroDerecha}>Monto</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((gasto) => (
                <tr key={gasto.id}>
                  <td data-etiqueta="Fecha">{fechaCorta(gasto.fecha)}</td>
                  <td>{gasto.concepto}</td>
                  <td data-etiqueta="Categoría">{gasto.categoria}</td>
                  <td data-etiqueta="Monto" className={comun.numeroDerecha}>
                    {formatoPesos(gasto.monto)}
                  </td>
                  <td>
                    <div className={comun.filaControles}>
                      <Link
                        className={comun.enlaceAccion}
                        href={`/panel/gastos/${gasto.id}`}
                      >
                        Editar
                      </Link>
                      <BotonBorrarGasto
                        gastoId={gasto.id}
                        concepto={gasto.concepto}
                        etiqueta="Borrar"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
