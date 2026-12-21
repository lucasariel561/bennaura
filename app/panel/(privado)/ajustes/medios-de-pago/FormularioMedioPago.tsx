"use client";

import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoMedioPago, ValoresMedioPago } from "./actions";

export function FormularioMedioPago({
  accion,
  inicial,
}: {
  accion: (
    previo: EstadoMedioPago,
    formData: FormData,
  ) => Promise<EstadoMedioPago>;
  inicial: ValoresMedioPago;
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
            placeholder="Ej.: Transferencia"
          />
        </label>

        <label className={comun.casilla}>
          <input
            type="checkbox"
            name="activo"
            defaultChecked={valores.activo}
          />
          Activo (se muestra en el sitio y al cargar ventas)
        </label>
      </div>

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar medio de pago"}
        </button>
      </div>
    </form>
  );
}
