"use client";

import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoTipo, ValoresTipo } from "./actions";

export function FormularioTipo({
  accion,
  inicial,
  slugActual,
}: {
  accion: (previo: EstadoTipo, formData: FormData) => Promise<EstadoTipo>;
  inicial: ValoresTipo;
  slugActual?: string;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, {});
  const valores = estado.valores ?? inicial;

  return (
    <form action={enviar} className={comun.caja} noValidate>
      {estado.error ? (
        <p className={comun.errorAlerta} role="alert">
          {estado.error}
        </p>
      ) : null}

      <div key={estado.intento ?? 0} style={{ display: "contents" }}>
        <label className={comun.campo}>
          Nombre
          <input
            name="nombre"
            defaultValue={valores.nombre}
            placeholder="Ej.: Velas de soja"
          />
          {slugActual ? (
            <span className={comun.ayuda}>
              Identificador fijo en el sitio: {slugActual} (no cambia al editar
              el nombre).
            </span>
          ) : null}
        </label>

        <label className={comun.casilla}>
          <input
            type="checkbox"
            name="activo"
            defaultChecked={valores.activo}
          />
          Activo (se muestra en el sitio y al cargar productos)
        </label>
      </div>

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar tipo"}
        </button>
      </div>
    </form>
  );
}
