import { and, asc, eq, gte, lt, lte } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import {
  gastos,
  insumos,
  productos,
  ventaItems,
  ventas,
} from "@/lib/db/schema";
import { formatoPesos, hoyMendoza, nombreMes } from "@/lib/negocio/dinero";
import {
  masVendidos,
  porcentajeBarra,
  resumenMes,
  siguienteMes,
  ultimosMeses,
  type VentaConItems,
} from "@/lib/negocio/reportes";
import styles from "./reportes.module.css";

export const metadata: Metadata = { title: "Reportes — Panel Benn Aura" };

export default async function ReportesPage() {
  const mesActual = hoyMendoza().slice(0, 7);
  const meses = ultimosMeses(mesActual, 12);
  const inicioPeriodo = `${meses[0]}-01`;
  const finPeriodo = `${siguienteMes(mesActual)}-01`;

  // Tres consultas únicas para todo el período de 12 meses (no una por mes).
  const [filasVentas, filasGastos, insumosBajos] = await Promise.all([
    db
      .select({
        ventaId: ventas.id,
        fecha: ventas.fecha,
        estado: ventas.estado,
        itemId: ventaItems.id,
        productoNombre: productos.nombre,
        productoTexto: ventaItems.productoTexto,
        cantidad: ventaItems.cantidad,
        precioUnitario: ventaItems.precioUnitario,
        costoUnitario: ventaItems.costoUnitario,
      })
      .from(ventas)
      .leftJoin(ventaItems, eq(ventaItems.ventaId, ventas.id))
      .leftJoin(productos, eq(ventaItems.productoId, productos.id))
      .where(and(gte(ventas.fecha, inicioPeriodo), lt(ventas.fecha, finPeriodo)))
      .orderBy(asc(ventas.fecha), asc(ventas.id), asc(ventaItems.id)),
    db
      .select({ fecha: gastos.fecha, monto: gastos.monto })
      .from(gastos)
      .where(and(gte(gastos.fecha, inicioPeriodo), lt(gastos.fecha, finPeriodo))),
    db
      .select({
        id: insumos.id,
        nombre: insumos.nombre,
        unidad: insumos.unidad,
        stock: insumos.stock,
        stockMinimo: insumos.stockMinimo,
      })
      .from(insumos)
      .where(
        and(
          eq(insumos.activo, true),
          gte(insumos.stockMinimo, 0.01),
          lte(insumos.stock, insumos.stockMinimo),
        ),
      )
      .orderBy(asc(insumos.nombre)),
  ]);

  const ventasPorId = new Map<number, VentaConItems>();
  for (const fila of filasVentas) {
    let venta = ventasPorId.get(fila.ventaId);
    if (!venta) {
      venta = { fecha: fila.fecha, estado: fila.estado, items: [] };
      ventasPorId.set(fila.ventaId, venta);
    }
    if (
      fila.itemId !== null &&
      fila.cantidad !== null &&
      fila.precioUnitario !== null
    ) {
      venta.items.push({
        nombre:
          fila.productoNombre ?? fila.productoTexto ?? "Producto sin nombre",
        cantidad: fila.cantidad,
        precioUnitario: fila.precioUnitario,
        costoUnitario: fila.costoUnitario,
      });
    }
  }
  const ventasPeriodo = [...ventasPorId.values()];

  const filasMensuales = [...meses].reverse().map((mes) => {
    const resumen = resumenMes(ventasPeriodo, filasGastos, mes);
    const totalGastosMes = filasGastos
      .filter((gasto) => gasto.fecha.startsWith(mes))
      .reduce((acum, gasto) => acum + gasto.monto, 0);
    return {
      mes,
      ventas: resumen.ventas,
      gastos: totalGastosMes,
      ganancia: resumen.ganancia,
      pedidos: resumen.pedidos,
      costosIncompletos: resumen.costosIncompletos,
    };
  });

  const maximoAbsoluto = Math.max(
    0,
    ...filasMensuales.flatMap((fila) => [
      fila.ventas,
      fila.gastos,
      Math.abs(fila.ganancia),
    ]),
  );

  const topProductos = masVendidos(ventasPeriodo, 10);
  const textoPeriodo = `${nombreMes(meses[0])} a ${nombreMes(mesActual)}`;

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Reportes</h1>
          <p>Evolución de los últimos 12 meses ({textoPeriodo}).</p>
        </div>
      </header>

      <section className={styles.exportar} aria-labelledby="titulo-exportar">
        <div>
          <h2 id="titulo-exportar">Exportar a Excel</h2>
          <p>
            Descargá los datos actualizados en formato .xlsx para abrir en Excel
            o Google Sheets.
          </p>
        </div>
        <div className={styles.botonesExportar}>
          <a className={comun.botonSecundario} href="/panel/exportar?que=ventas">
            Descargar ventas
          </a>
          <a
            className={comun.botonSecundario}
            href="/panel/exportar?que=productos"
          >
            Descargar productos
          </a>
          <a className={comun.botonSecundario} href="/panel/exportar?que=gastos">
            Descargar gastos
          </a>
        </div>
      </section>

      <section aria-labelledby="titulo-mensual">
        <h2 id="titulo-mensual" className={comun.subtituloSeccion}>
          Ventas, gastos y ganancia por mes
        </h2>

        <div className={styles.leyenda}>
          <span className={styles.itemLeyenda}>
            <span
              className={`${styles.muestraBarra} ${styles.barraVentas}`}
              aria-hidden="true"
            />
            Ventas
          </span>
          <span className={styles.itemLeyenda}>
            <span
              className={`${styles.muestraBarra} ${styles.barraGastos}`}
              aria-hidden="true"
            />
            Gastos
          </span>
          <span className={styles.itemLeyenda}>
            <span
              className={`${styles.muestraBarra} ${styles.barraGanancia}`}
              aria-hidden="true"
            />
            Ganancia positiva
          </span>
          <span className={styles.itemLeyenda}>
            <span
              className={`${styles.muestraBarra} ${styles.barraPerdida}`}
              aria-hidden="true"
            />
            Pérdida (ganancia negativa)
          </span>
        </div>

        <div className={comun.tablaAdaptable}>
          <table>
            <thead>
              <tr>
                <th>Mes</th>
                <th>Ventas</th>
                <th>Gastos</th>
                <th>Ganancia</th>
              </tr>
            </thead>
            <tbody>
              {filasMensuales.map((fila) => {
                const esPerdida = fila.ganancia < 0;
                const anchoVentas = porcentajeBarra(
                  fila.ventas,
                  maximoAbsoluto,
                );
                const anchoGastos = porcentajeBarra(
                  fila.gastos,
                  maximoAbsoluto,
                );
                const anchoGanancia = porcentajeBarra(
                  fila.ganancia,
                  maximoAbsoluto,
                );

                return (
                  <tr key={fila.mes}>
                    <td className={styles.celdaMes}>
                      <div>
                        <strong>{nombreMes(fila.mes)}</strong>
                        {fila.costosIncompletos ? (
                          <span className={styles.marcaIncompleto}>
                            Costos incompletos
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td data-etiqueta="Ventas" className={styles.celdaMetrica}>
                      <div className={styles.celdaMetrica}>
                        <div className={styles.valorConMarca}>
                          <span>{formatoPesos(fila.ventas)}</span>
                        </div>
                        <div
                          className={styles.pistaBarra}
                          aria-hidden="true"
                        >
                          <div
                            className={styles.barraVentas}
                            style={{ width: `${anchoVentas}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td data-etiqueta="Gastos" className={styles.celdaMetrica}>
                      <div className={styles.celdaMetrica}>
                        <div className={styles.valorConMarca}>
                          <span>{formatoPesos(fila.gastos)}</span>
                        </div>
                        <div
                          className={styles.pistaBarra}
                          aria-hidden="true"
                        >
                          <div
                            className={styles.barraGastos}
                            style={{ width: `${anchoGastos}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td
                      data-etiqueta="Ganancia"
                      className={styles.celdaMetrica}
                    >
                      <div className={styles.celdaMetrica}>
                        <div className={styles.valorConMarca}>
                          <span>{formatoPesos(fila.ganancia)}</span>
                          {esPerdida ? (
                            <span className={styles.marcaPerdida}>Pérdida</span>
                          ) : null}
                        </div>
                        <div
                          className={styles.pistaBarra}
                          aria-hidden="true"
                        >
                          <div
                            className={
                              esPerdida
                                ? styles.barraPerdida
                                : styles.barraGanancia
                            }
                            style={{ width: `${anchoGanancia}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className={styles.grillaInferior}>
        <section className={styles.tarjetaLista} aria-labelledby="titulo-top10">
          <h2 id="titulo-top10">Los 10 productos más vendidos</h2>
          <p className={comun.ayuda}>
            Últimos 12 meses ({textoPeriodo}), sin contar ventas canceladas.
          </p>
          {topProductos.length === 0 ? (
            <p className={comun.ayuda} style={{ marginTop: 12 }}>
              Todavía no hay ventas en este período.
            </p>
          ) : (
            <ol className={styles.listaRanking}>
              {topProductos.map((item, indice) => (
                <li key={item.nombre}>
                  <span>
                    {indice + 1}. {item.nombre}
                  </span>
                  <strong>
                    {item.unidades === 1
                      ? "1 unidad"
                      : `${item.unidades} unidades`}
                  </strong>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section
          className={styles.tarjetaLista}
          aria-labelledby="titulo-stock-bajo"
        >
          <h2 id="titulo-stock-bajo">Insumos con stock bajo</h2>
          <p className={comun.ayuda}>
            Insumos activos en o por debajo de su stock mínimo.{" "}
            <Link href="/panel/insumos/compras">Cargar compra</Link>
          </p>
          {insumosBajos.length === 0 ? (
            <p className={comun.ayuda} style={{ marginTop: 12 }}>
              No hay insumos por reponer.
            </p>
          ) : (
            <ul className={styles.listaRanking}>
              {insumosBajos.map((insumo) => (
                <li key={insumo.id}>
                  <span>
                    {insumo.nombre}{" "}
                    <small className={comun.ayuda}>
                      (mín. {insumo.stockMinimo} {insumo.unidad})
                    </small>
                  </span>
                  <span className={styles.stockBajo}>
                    {insumo.stock} {insumo.unidad}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
