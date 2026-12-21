"use client";

import { useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoVenta } from "@/lib/db/schema";
import { etiquetaEstadoVenta } from "@/lib/negocio/clientes";
import { ESTADOS_VENTA } from "@/lib/negocio/ventas";
import { borrarVenta, cambiarEstadoVenta } from "./actions";
import styles from "./ventas.module.css";

export function ControlesDetalleVenta({
  ventaId,
  codigoPedido,
  estadoActual,
}: {
  ventaId: number;
  codigoPedido: string;
  estadoActual: EstadoVenta;
}) {
  const [ocupado, empezar] = useTransition();

  return (
    <>
      <section className={comun.caja} style={{ marginTop: 20, maxWidth: "none" }}>
        <h2>Estado del pedido</h2>
        <div className={styles.pillsEstados}>
          {ESTADOS_VENTA.map((estado) => {
            const activo = estado === estadoActual;
            return (
              <button
                key={estado}
                type="button"
                className={`${styles.pillOpcion} ${activo ? styles.pillOpcionActiva : ""}`}
                disabled={ocupado || activo}
                aria-pressed={activo}
                onClick={() =>
                  empezar(() => cambiarEstadoVenta(ventaId, estado))
                }
              >
                {etiquetaEstadoVenta(estado)}
              </button>
            );
          })}
        </div>
        <p className={comun.ayuda}>
          Pasar a Cancelado devuelve las unidades al stock. Si volvés de
          Cancelado a otro estado, el stock se descuenta de nuevo.
        </p>
      </section>

      <section className={comun.caja} style={{ marginTop: 20, maxWidth: "none" }}>
        <h2>Borrar venta</h2>
        <p className={comun.ayuda}>
          {estadoActual === "cancelado"
            ? "Elimina el pedido definitivamente. El stock ya fue devuelto al cancelarlo."
            : "Elimina el pedido definitivamente y devuelve sus productos al stock."}
        </p>
        <div>
          <button
            type="button"
            className={comun.botonSecundario}
            disabled={ocupado}
            onClick={() => {
              if (
                confirm(
                  `¿Borrar el pedido #${codigoPedido}? Esta acción no se puede deshacer.`,
                )
              ) {
                empezar(() => borrarVenta(ventaId));
              }
            }}
          >
            {ocupado ? "Procesando…" : "Borrar venta"}
          </button>
        </div>
      </section>
    </>
  );
}
