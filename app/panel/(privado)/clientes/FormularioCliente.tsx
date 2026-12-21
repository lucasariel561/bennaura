"use client";

import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoCliente, ValoresCliente } from "./actions";

export function FormularioCliente({
  accion,
  inicial,
  textoBoton = "Guardar cambios",
}: {
  accion: (
    previo: EstadoCliente,
    formData: FormData,
  ) => Promise<EstadoCliente>;
  inicial: ValoresCliente;
  textoBoton?: string;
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
            placeholder="Ej.: Ana Pérez"
          />
        </label>

        <label className={comun.campo}>
          Teléfono (opcional)
          <input
            name="telefono"
            inputMode="tel"
            defaultValue={valores.telefono}
            placeholder="Ej.: 261 555-1234"
          />
          <span className={comun.ayuda}>
            Si es un celular válido, habilita el botón para escribirle por
            WhatsApp desde su ficha.
          </span>
        </label>

        <label className={comun.campo}>
          Notas (opcional)
          <textarea
            name="notas"
            rows={3}
            defaultValue={valores.notas}
            placeholder="Ej.: Aromas preferidos, indicaciones para la entrega…"
          />
        </label>
      </div>

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : textoBoton}
        </button>
      </div>
    </form>
  );
}
