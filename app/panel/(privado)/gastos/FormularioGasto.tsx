"use client";

import Link from "next/link";
import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoGasto, ValoresGasto } from "./actions";

export function FormularioGasto({
  accion,
  inicial,
  sugerencias,
  textoBoton = "Guardar gasto",
}: {
  accion: (previo: EstadoGasto, formData: FormData) => Promise<EstadoGasto>;
  inicial: ValoresGasto;
  sugerencias: string[];
  textoBoton?: string;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, {});
  const valores = estado.valores ?? inicial;

  return (
    <form action={enviar} className={comun.caja} noValidate>
      <p className={comun.advertencia} style={{ margin: 0 }}>
        No cargues acá las compras de insumos: ya se descuentan con cada venta.
      </p>

      {estado.error ? (
        <p className={comun.errorAlerta} role="alert">
          {estado.error}
        </p>
      ) : null}

      <div key={estado.intento ?? 0} style={{ display: "contents" }}>
        <label className={comun.campo}>
          Fecha
          <input type="date" name="fecha" defaultValue={valores.fecha} />
        </label>

        <label className={comun.campo}>
          Concepto
          <input
            name="concepto"
            defaultValue={valores.concepto}
            placeholder="Ej.: Publicidad en Instagram, alquiler de stand…"
          />
        </label>

        <label className={comun.campo}>
          Categoría
          <input
            name="categoria"
            list="categorias-gastos"
            defaultValue={valores.categoria}
            placeholder="Ej.: Envíos, Feria, Publicidad"
          />
          <datalist id="categorias-gastos">
            {sugerencias.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
          <span className={comun.ayuda}>
            Podés elegir una categoría ya usada o escribir una nueva.
          </span>
        </label>

        <label className={comun.campo}>
          Monto
          <input
            name="monto"
            type="number"
            min="1"
            step="1"
            defaultValue={valores.monto}
            placeholder="Ej.: 15000"
          />
        </label>
      </div>

      <div className={comun.accionesForm}>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : textoBoton}
        </button>
        <Link className={comun.enlaceAccion} href="/panel/gastos">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
