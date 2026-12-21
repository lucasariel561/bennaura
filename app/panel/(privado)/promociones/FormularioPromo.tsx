"use client";

import { useActionState, useState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import productos from "../productos/productos.module.css";
import type { EstadoPromo, ValoresPromo } from "./actions";

export function FormularioPromo({
  accion,
  inicial,
  listaProductos,
}: {
  accion: (previo: EstadoPromo, formData: FormData) => Promise<EstadoPromo>;
  inicial: ValoresPromo;
  listaProductos: { id: number; nombre: string; precio: string }[];
}) {
  const [estado, enviar, pendiente] = useActionState(accion, {});
  // Si hubo un error, el formulario vuelve con lo que habían escrito.
  const valores = estado.valores ?? inicial;
  const [tipo, setTipo] = useState(valores.tipo);

  return (
    <form action={enviar} className={productos.caja} style={{ maxWidth: 720 }}>
      {estado.error ? (
        <p className={productos.error} role="alert">
          {estado.error}
        </p>
      ) : null}

      <label className={productos.campo}>
        Título
        <input
          name="titulo"
          defaultValue={valores.titulo}
          placeholder="Combo Navidad"
        />
      </label>

      <label className={productos.campo}>
        Descripción
        <textarea name="descripcion" defaultValue={valores.descripcion} />
      </label>

      <div className={productos.dosColumnas}>
        <label className={productos.campo}>
          Tipo
          <select
            name="tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as ValoresPromo["tipo"])}
          >
            <option value="combo">
              Combo (precio especial por el conjunto)
            </option>
            <option value="descuento">Descuento (porcentaje)</option>
          </select>
        </label>

        {tipo === "combo" ? (
          <label className={productos.campo}>
            Precio del combo
            <input
              name="precio"
              type="number"
              min="0"
              step="1"
              defaultValue={valores.precio}
            />
          </label>
        ) : (
          <label className={productos.campo}>
            Descuento (%)
            <input
              name="porcentaje"
              type="number"
              min="1"
              max="90"
              step="1"
              defaultValue={valores.porcentaje}
            />
          </label>
        )}
      </div>

      <div className={productos.dosColumnas}>
        <label className={productos.campo}>
          Desde
          <input name="desde" type="date" defaultValue={valores.desde} />
        </label>
        <label className={productos.campo}>
          Hasta (inclusive)
          <input name="hasta" type="date" defaultValue={valores.hasta} />
        </label>
      </div>

      <fieldset className={productos.casillas}>
        <legend>Productos de la promo</legend>
        {listaProductos.map((p) => (
          <label key={p.id}>
            <input
              type="checkbox"
              name="productos"
              value={p.id}
              defaultChecked={valores.productos.includes(p.id)}
            />
            {p.nombre} <span className={productos.ayuda}>({p.precio})</span>
          </label>
        ))}
      </fieldset>

      <label className={productos.casillas}>
        <input type="checkbox" name="activa" defaultChecked={valores.activa} />
        Activa (se ve en el sitio mientras esté vigente)
      </label>

      <div>
        <button className={comun.boton} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar promoción"}
        </button>
      </div>
    </form>
  );
}
