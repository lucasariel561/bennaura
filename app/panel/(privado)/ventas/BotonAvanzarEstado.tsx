"use client";

import { useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoVenta } from "@/lib/db/schema";
import { etiquetaEstadoVenta } from "@/lib/negocio/clientes";
import { siguienteEstadoVenta } from "@/lib/negocio/ventas";
import { avanzarEstadoVenta } from "./actions";
import styles from "./ventas.module.css";

const CLASE_PILL: Record<EstadoVenta, string> = {
  pendiente: comun.pillPendiente,
  pago_recibido: comun.pillPagoRecibido,
  enviado: comun.pillEnviado,
  entregado: comun.pillEntregado,
  cancelado: comun.pillCancelado,
};

export function BotonAvanzarEstado({
  ventaId,
  estado,
}: {
  ventaId: number;
  estado: EstadoVenta;
}) {
  const [ocupado, empezar] = useTransition();
  const siguiente = siguienteEstadoVenta(estado);
  const clase = `${comun.pillVenta} ${CLASE_PILL[estado]}`;

  if (!siguiente) {
    return <span className={clase}>{etiquetaEstadoVenta(estado)}</span>;
  }

  const textoActual = etiquetaEstadoVenta(estado);
  const textoSiguiente = etiquetaEstadoVenta(siguiente);

  return (
    <button
      type="button"
      className={`${clase} ${styles.botonPillAvanzar}`}
      disabled={ocupado}
      title={`Pasar a ${textoSiguiente}`}
      aria-label={`Estado ${textoActual}. Tocá para pasar a ${textoSiguiente}`}
      onClick={() => empezar(() => avanzarEstadoVenta(ventaId))}
    >
      {ocupado ? "Cambiando…" : `${textoActual} →`}
    </button>
  );
}
