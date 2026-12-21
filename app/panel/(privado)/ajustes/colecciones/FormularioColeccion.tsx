"use client";

import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoColeccion, ValoresColeccion } from "./actions";

export function FormularioColeccion({
  accion,
  inicial,
  slugActual,
}: {
  accion: (
    previo: EstadoColeccion,
    formData: FormData,
  ) => Promise<EstadoColeccion>;
  inicial: ValoresColeccion;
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
            placeholder="Ej.: Navidad"
          />
          {slugActual ? (
            <span className={comun.ayuda}>
              Dirección fija en el sitio: /colecciones/{slugActual} (no cambia
              al editar el nombre).
            </span>
          ) : null}
        </label>

        <label className={comun.campo}>
          Descripción (opcional)
          <textarea
            name="descripcion"
            rows={4}
            defaultValue={valores.descripcion}
            placeholder="Ej.: Detalles para regalar en esta época del año."
          />
        </label>

        <label className={comun.casilla}>
          <input
            type="checkbox"
            name="visible"
            defaultChecked={valores.visible}
          />
          Visible en el sitio
        </label>
      </div>

      {!slugActual ? (
        <span className={comun.ayuda}>
          Al guardar la colección vas a poder subir y ordenar sus fotos.
        </span>
      ) : null}

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar colección"}
        </button>
      </div>
    </form>
  );
}
