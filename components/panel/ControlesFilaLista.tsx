"use client";

import Link from "next/link";
import { useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";

export function ControlesFilaLista({
  nombre,
  editarHref,
  esPrimero,
  esUltimo,
  estaActivo,
  etiquetaDesactivar = "Desactivar",
  etiquetaActivar = "Activar",
  onSubir,
  onBajar,
  onAlternarEstado,
}: {
  nombre: string;
  editarHref: string;
  esPrimero: boolean;
  esUltimo: boolean;
  estaActivo: boolean;
  etiquetaDesactivar?: string;
  etiquetaActivar?: string;
  onSubir: () => Promise<void>;
  onBajar: () => Promise<void>;
  onAlternarEstado: () => Promise<void>;
}) {
  const [ocupado, empezar] = useTransition();

  return (
    <div className={comun.filaControles}>
      <button
        type="button"
        className={comun.botonOrden}
        aria-label={`Subir ${nombre}`}
        title="Subir"
        disabled={ocupado || esPrimero}
        onClick={() => empezar(() => onSubir())}
      >
        ↑
      </button>
      <button
        type="button"
        className={comun.botonOrden}
        aria-label={`Bajar ${nombre}`}
        title="Bajar"
        disabled={ocupado || esUltimo}
        onClick={() => empezar(() => onBajar())}
      >
        ↓
      </button>
      <Link className={comun.enlaceAccion} href={editarHref}>
        Editar
      </Link>
      <button
        type="button"
        className={comun.botonSecundario}
        disabled={ocupado}
        onClick={() => empezar(() => onAlternarEstado())}
      >
        {estaActivo ? etiquetaDesactivar : etiquetaActivar}
      </button>
    </div>
  );
}
