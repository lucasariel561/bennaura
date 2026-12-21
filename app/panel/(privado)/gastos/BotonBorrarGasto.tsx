"use client";

import { useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import { borrarGasto } from "./actions";

export function BotonBorrarGasto({
  gastoId,
  concepto,
  etiqueta = "Borrar gasto",
}: {
  gastoId: number;
  concepto: string;
  etiqueta?: string;
}) {
  const [ocupado, empezar] = useTransition();

  return (
    <button
      type="button"
      className={comun.botonSecundario}
      disabled={ocupado}
      onClick={() => {
        if (
          confirm(`¿Borrar el gasto "${concepto}"? Esta acción no se puede deshacer.`)
        ) {
          empezar(() => borrarGasto(gastoId));
        }
      }}
    >
      {ocupado ? "Borrando…" : etiqueta}
    </button>
  );
}
