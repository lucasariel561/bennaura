"use client";

import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoZonaEntrega, ValoresZonaEntrega } from "./actions";

export function FormularioZonaEntrega({
  accion,
  inicial,
}: {
  accion: (
    previo: EstadoZonaEntrega,
    formData: FormData,
  ) => Promise<EstadoZonaEntrega>;
  inicial: ValoresZonaEntrega;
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
            placeholder="Ej.: Gran Mendoza"
          />
        </label>

        <label className={comun.campo}>
          Costo (opcional)
          <input
            name="costo"
            type="number"
            min="0"
            step="1"
            defaultValue={valores.costo}
            placeholder="Ej.: 2500"
          />
          <span className={comun.ayuda}>
            En pesos, sin centavos. Si queda vacío, se muestra sin precio fijo.
          </span>
        </label>

        <label className={comun.casilla}>
          <input
            type="checkbox"
            name="activo"
            defaultChecked={valores.activo}
          />
          Activa (se muestra en Contacto y al cargar ventas)
        </label>
      </div>

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar zona"}
        </button>
      </div>
    </form>
  );
}
