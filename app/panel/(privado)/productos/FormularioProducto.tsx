"use client";

import { useActionState, useState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import { costoProducto, precioSugerido } from "@/lib/negocio/costos";
import { formatoPesos } from "@/lib/negocio/dinero";
import { slugificar } from "@/lib/negocio/texto";
import type { CamposProducto, EstadoProducto } from "./actions";
import styles from "./productos.module.css";

export type ValoresProducto = {
  nombre: string;
  slug: string;
  tipoId: string;
  descripcion: string;
  loQueTrae: string;
  precioVenta: string;
  margen: string;
  stock: string;
  visible: boolean;
  sinStock: "agotado" | "por_encargo";
  colecciones: number[];
  receta: { insumoId: number; cantidad: string }[];
};

type InsumoConCosto = {
  id: number;
  nombre: string;
  unidad: string;
  costo: number | null;
};

type Opcion = { id: number; nombre: string };

export function FormularioProducto({
  accion,
  inicial,
  esNuevo,
  tipos,
  colecciones,
  insumos,
}: {
  accion: (previo: EstadoProducto, formData: FormData) => Promise<EstadoProducto>;
  inicial: ValoresProducto;
  esNuevo: boolean;
  tipos: Opcion[];
  colecciones: Opcion[];
  insumos: InsumoConCosto[];
}) {
  const [estado, enviar, pendiente] = useActionState(accion, {});
  const [valores, setValores] = useState(inicial);
  // En un producto nuevo, el slug sigue al nombre hasta que lo tocan a mano.
  const [slugManual, setSlugManual] = useState(!esNuevo);

  const errores = estado.errores ?? {};

  function cambiar<K extends keyof ValoresProducto>(campo: K, valor: ValoresProducto[K]) {
    setValores((previo) => ({ ...previo, [campo]: valor }));
  }

  function cambiarNombre(nombre: string) {
    setValores((previo) => ({
      ...previo,
      nombre,
      slug: slugManual ? previo.slug : slugificar(nombre),
    }));
  }

  function alternarColeccion(id: number) {
    cambiar(
      "colecciones",
      valores.colecciones.includes(id)
        ? valores.colecciones.filter((c) => c !== id)
        : [...valores.colecciones, id],
    );
  }

  function cambiarItem(indice: number, item: { insumoId: number; cantidad: string }) {
    cambiar(
      "receta",
      valores.receta.map((actual, i) => (i === indice ? item : actual)),
    );
  }

  function agregarItem() {
    const libre = insumos.find(
      (insumo) => !valores.receta.some((item) => item.insumoId === insumo.id),
    );
    if (!libre) return;
    cambiar("receta", [...valores.receta, { insumoId: libre.id, cantidad: "" }]);
  }

  // Cálculo en vivo con las mismas funciones que usa el resto del sistema.
  const porId = new Map(insumos.map((insumo) => [insumo.id, insumo]));
  const costos = new Map(
    insumos
      .filter((insumo) => insumo.costo !== null)
      .map((insumo) => [insumo.id, insumo.costo as number]),
  );
  const { costo, faltanPrecios } = costoProducto(
    valores.receta.map((item) => ({
      insumoId: item.insumoId,
      nombre: porId.get(item.insumoId)?.nombre ?? "",
      cantidad: Number(item.cantidad) || 0,
    })),
    costos,
  );
  const margen = Number(valores.margen);
  const margenValido = Number.isFinite(margen) && margen >= 0 && margen <= 95;
  const recetaVacia = valores.receta.every((item) => !(Number(item.cantidad) > 0));
  // Sin todos los precios el costo está incompleto: no sugerimos un precio engañoso.
  const sugerido =
    margenValido && !recetaVacia && faltanPrecios.length === 0
      ? precioSugerido(costo, margen / 100)
      : null;

  function propsError(campo: CamposProducto) {
    return errores[campo]
      ? { "aria-invalid": true as const, "aria-describedby": `error-${campo}` }
      : {};
  }

  function mensajeError(campo: CamposProducto) {
    return errores[campo] ? (
      <span id={`error-${campo}`} className={styles.error}>
        {errores[campo]}
      </span>
    ) : null;
  }

  return (
    <form action={enviar} className={styles.formulario} noValidate>
      <input
        type="hidden"
        name="receta"
        value={JSON.stringify(
          valores.receta
            .filter((item) => item.cantidad.trim() !== "")
            .map((item) => ({ insumoId: item.insumoId, cantidad: Number(item.cantidad) })),
        )}
      />

      <div className={styles.caja}>
        <h2>Datos</h2>

        <label className={styles.campo}>
          Nombre
          <input
            name="nombre"
            value={valores.nombre}
            onChange={(e) => cambiarNombre(e.target.value)}
            required
            {...propsError("nombre")}
          />
          {mensajeError("nombre")}
        </label>

        <label className={styles.campo}>
          Dirección en el sitio
          <input
            name="slug"
            value={valores.slug}
            onChange={(e) => {
              setSlugManual(true);
              cambiar("slug", e.target.value);
            }}
            {...propsError("slug")}
          />
          <span className={styles.ayuda}>
            Se va a ver como /catalogo/{slugificar(valores.slug) || "…"}
          </span>
          {mensajeError("slug")}
        </label>

        <div className={styles.dosColumnas}>
          <label className={styles.campo}>
            Tipo
            <select
              name="tipoId"
              value={valores.tipoId}
              onChange={(e) => cambiar("tipoId", e.target.value)}
              {...propsError("tipoId")}
            >
              <option value="">Elegí un tipo</option>
              {tipos.map((tipo) => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.nombre}
                </option>
              ))}
            </select>
            {mensajeError("tipoId")}
          </label>

          <label className={styles.campo}>
            Stock
            <input
              name="stock"
              type="number"
              step="1"
              value={valores.stock}
              onChange={(e) => cambiar("stock", e.target.value)}
              {...propsError("stock")}
            />
            {mensajeError("stock")}
          </label>
        </div>

        <label className={styles.campo}>
          Descripción
          <textarea
            name="descripcion"
            value={valores.descripcion}
            onChange={(e) => cambiar("descripcion", e.target.value)}
          />
        </label>

        <label className={styles.campo}>
          Lo que trae
          <textarea
            name="loQueTrae"
            value={valores.loQueTrae}
            onChange={(e) => cambiar("loQueTrae", e.target.value)}
          />
          <span className={styles.ayuda}>Un ítem por línea.</span>
        </label>

        <fieldset className={styles.casillas}>
          <legend>Colecciones</legend>
          {colecciones.length === 0 ? (
            <span className={styles.ayuda}>Todavía no hay colecciones.</span>
          ) : null}
          {colecciones.map((coleccion) => (
            <label key={coleccion.id}>
              <input
                type="checkbox"
                name="colecciones"
                value={coleccion.id}
                checked={valores.colecciones.includes(coleccion.id)}
                onChange={() => alternarColeccion(coleccion.id)}
              />
              {coleccion.nombre}
            </label>
          ))}
        </fieldset>

        <div className={styles.dosColumnas}>
          <label className={styles.casillas}>
            <input
              type="checkbox"
              name="visible"
              checked={valores.visible}
              onChange={(e) => cambiar("visible", e.target.checked)}
            />
            Se ve en el sitio
          </label>

          <label className={styles.campo}>
            Cuando no hay stock
            <select
              name="sinStock"
              value={valores.sinStock}
              onChange={(e) =>
                cambiar("sinStock", e.target.value as ValoresProducto["sinStock"])
              }
            >
              <option value="por_encargo">Se puede encargar</option>
              <option value="agotado">Mostrar agotado</option>
            </select>
          </label>
        </div>
      </div>

      <div className={styles.caja}>
        <h2>Receta y precio</h2>

        <div className={styles.receta}>
          {valores.receta.length === 0 ? (
            <span className={styles.ayuda}>
              Agregá los insumos que lleva una unidad para calcular el costo.
            </span>
          ) : null}
          {valores.receta.map((item, indice) => (
            <div className={styles.filaReceta} key={indice}>
              <select
                aria-label="Insumo"
                value={item.insumoId}
                onChange={(e) =>
                  cambiarItem(indice, { ...item, insumoId: Number(e.target.value) })
                }
              >
                {insumos.map((insumo) => (
                  <option
                    key={insumo.id}
                    value={insumo.id}
                    disabled={
                      insumo.id !== item.insumoId &&
                      valores.receta.some((otro) => otro.insumoId === insumo.id)
                    }
                  >
                    {insumo.nombre}
                  </option>
                ))}
              </select>
              <input
                aria-label={`Cantidad en ${porId.get(item.insumoId)?.unidad ?? ""}`}
                type="number"
                min="0"
                step="any"
                value={item.cantidad}
                onChange={(e) => cambiarItem(indice, { ...item, cantidad: e.target.value })}
              />
              <span className={styles.unidad}>
                {porId.get(item.insumoId)?.unidad}
              </span>
              <button
                type="button"
                className={comun.botonSecundario}
                aria-label={`Quitar ${porId.get(item.insumoId)?.nombre ?? "insumo"}`}
                onClick={() =>
                  cambiar(
                    "receta",
                    valores.receta.filter((_, i) => i !== indice),
                  )
                }
              >
                Quitar
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className={comun.botonSecundario}
              onClick={agregarItem}
              disabled={valores.receta.length >= insumos.length}
            >
              Agregar insumo
            </button>
          </div>
          {mensajeError("receta")}
        </div>

        {faltanPrecios.length > 0 ? (
          <p className={styles.faltan}>
            Falta el precio de: {faltanPrecios.join(", ")}. Cargá una compra de ese
            insumo para que el costo sea real.
          </p>
        ) : null}

        <dl className={styles.numeros}>
          <div>
            <dt>Costo por unidad</dt>
            <dd>
              {recetaVacia
                ? "—"
                : faltanPrecios.length > 0
                  ? `${formatoPesos(costo)} (incompleto)`
                  : formatoPesos(costo)}
            </dd>
          </div>
          <div>
            <dt>
              <label htmlFor="margen">Margen objetivo (%)</label>
            </dt>
            <dd>
              <input
                id="margen"
                name="margen"
                type="number"
                min="0"
                max="95"
                step="1"
                value={valores.margen}
                onChange={(e) => cambiar("margen", e.target.value)}
                className={styles.margen}
                {...propsError("margen")}
              />
            </dd>
          </div>
          {mensajeError("margen")}
          <div>
            <dt>Precio sugerido</dt>
            <dd>{sugerido === null ? "—" : formatoPesos(sugerido)}</dd>
          </div>
        </dl>

        <label className={styles.campo}>
          Precio de venta
          <input
            name="precioVenta"
            type="number"
            min="0"
            step="1"
            value={valores.precioVenta}
            onChange={(e) => cambiar("precioVenta", e.target.value)}
            {...propsError("precioVenta")}
          />
          {mensajeError("precioVenta")}
        </label>
        {sugerido !== null ? (
          <div>
            <button
              type="button"
              className={comun.botonSecundario}
              onClick={() => cambiar("precioVenta", String(sugerido))}
            >
              Usar este precio ({formatoPesos(sugerido)})
            </button>
          </div>
        ) : null}

        <div className={styles.acciones}>
          <button className={comun.boton} disabled={pendiente}>
            {pendiente ? "Guardando…" : esNuevo ? "Crear producto" : "Guardar cambios"}
          </button>
          {Object.keys(errores).length > 0 ? (
            <span className={styles.error} role="alert">
              Revisá los campos marcados.
            </span>
          ) : null}
        </div>
      </div>
    </form>
  );
}
