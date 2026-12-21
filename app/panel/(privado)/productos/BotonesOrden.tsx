"use client";

import { useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import { moverProducto } from "./actions";

export function BotonesOrden({
  id,
  nombre,
  esPrimero,
  esUltimo,
}: {
  id: number;
  nombre: string;
  esPrimero: boolean;
  esUltimo: boolean;
}) {
  const [ocupado, empezar] = useTransition();
  return (
    <span className={comun.filaControles}>
      <button
        type="button"
        className={comun.botonOrden}
        aria-label={`Subir ${nombre}`}
        title="Subir"
        disabled={ocupado || esPrimero}
        onClick={() => empezar(() => moverProducto(id, -1))}
      >
        ↑
      </button>
      <button
        type="button"
        className={comun.botonOrden}
        aria-label={`Bajar ${nombre}`}
        title="Bajar"
        disabled={ocupado || esUltimo}
        onClick={() => empezar(() => moverProducto(id, 1))}
      >
        ↓
      </button>
    </span>
  );
}
