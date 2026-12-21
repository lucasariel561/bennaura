"use client";

import { useActionState, useState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoAroma, ValoresAroma } from "./actions";

function CamposAroma({ valores }: { valores: ValoresAroma }) {
  const colorInicial = /^#[0-9a-fA-F]{6}$/.test(valores.color)
    ? valores.color
    : "#d8bfc0";
  const [color, setColor] = useState(colorInicial);

  return (
    <>
      <label className={comun.campo}>
        Nombre
        <input
          name="nombre"
          defaultValue={valores.nombre}
          placeholder="Ej.: Coco limón"
        />
      </label>

      <label className={comun.campo}>
        Personalidad (opcional)
        <textarea
          name="personalidad"
          rows={3}
          maxLength={160}
          defaultValue={valores.personalidad}
          placeholder="Ej.: Fresca, luminosa y cítrica para acompañar tu mañana."
        />
        <span className={comun.ayuda}>
          Hasta 160 caracteres. Se ve al levantar la tira en la página de
          Aromas.
        </span>
      </label>

      <label className={comun.campo}>
        Color de la tira
        <div className={comun.campoColor}>
          <input
            type="color"
            name="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
          <span className={comun.ayuda}>{color}</span>
        </div>
      </label>

      <label className={comun.casilla}>
        <input
          type="checkbox"
          name="activo"
          defaultChecked={valores.activo}
        />
        Activo (se muestra en el sitio)
      </label>
    </>
  );
}

export function FormularioAroma({
  accion,
  inicial,
}: {
  accion: (previo: EstadoAroma, formData: FormData) => Promise<EstadoAroma>;
  inicial: ValoresAroma;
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

      <CamposAroma key={estado.intento ?? 0} valores={valores} />

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar aroma"}
        </button>
      </div>
    </form>
  );
}
