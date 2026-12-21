"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { RedondeoAumento, VistaPreviaAumento } from "@/lib/negocio/aumento";
import { formatoPesos } from "@/lib/negocio/dinero";
import {
  aplicarAumento,
  type ComboAfectado,
  type PrecioVisto,
  previsualizarAumento,
} from "./actions";

type Opcion = { id: number; nombre: string };

type PreviewCargada = {
  clave: string;
  vista: VistaPreviaAumento;
  combosAfectados: ComboAfectado[];
  preciosVistos: PrecioVisto[];
  porcentaje: number;
};

export function FormularioAumento({
  tipos,
  colecciones,
}: {
  tipos: Opcion[];
  colecciones: Opcion[];
}) {
  const [alcanceTipo, setAlcanceTipo] = useState<
    "todos" | "tipo" | "coleccion"
  >("todos");
  const [alcanceId, setAlcanceId] = useState("");
  const [porcentaje, setPorcentaje] = useState("10");
  const [redondeo, setRedondeo] = useState<RedondeoAumento>("100");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewCargada | null>(null);
  const [cargandoPreview, iniciarPreview] = useTransition();
  const [aplicando, iniciarAplicar] = useTransition();

  const claveActual = `${alcanceTipo}|${alcanceTipo === "todos" ? "" : alcanceId}|${porcentaje}|${redondeo}`;
  const vistaPreviaVigente = preview !== null && preview.clave === claveActual;
  const vistaPreviaVencida = preview !== null && preview.clave !== claveActual;

  function pedirVistaPrevia(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    iniciarPreview(async () => {
      const respuesta = await previsualizarAumento({
        alcanceTipo,
        alcanceId: alcanceTipo === "todos" ? "" : alcanceId,
        porcentaje,
        redondeo,
      });
      if (!respuesta.ok) {
        setError(respuesta.error);
        setPreview(null);
        return;
      }
      setPreview({
        clave: claveActual,
        vista: respuesta.vista,
        combosAfectados: respuesta.combosAfectados,
        preciosVistos: respuesta.preciosVistos,
        porcentaje: respuesta.porcentaje,
      });
    });
  }

  function confirmarYAplicar() {
    if (!preview || !vistaPreviaVigente) {
      return;
    }
    const cantidad = preview.vista.cantidadCambian;
    if (cantidad <= 0) {
      return;
    }
    const textoProductos = cantidad === 1 ? "1 producto" : `${cantidad} productos`;
    if (
      !confirm(
        `¿Aplicar un aumento del ${preview.porcentaje} % a ${textoProductos}? Los precios nuevos se verán enseguida en el catálogo.`,
      )
    ) {
      return;
    }

    setError(null);
    iniciarAplicar(async () => {
      const respuesta = await aplicarAumento({
        alcanceTipo,
        alcanceId: alcanceTipo === "todos" ? "" : alcanceId,
        porcentaje,
        redondeo,
        preciosVistos: preview.preciosVistos,
      });
      if (respuesta?.error) {
        setError(respuesta.error);
        if (respuesta.desactualizada) {
          setPreview(null);
        }
      }
    });
  }

  const ocupado = cargandoPreview || aplicando;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <form
        onSubmit={pedirVistaPrevia}
        className={comun.caja}
        style={{ maxWidth: 760 }}
        noValidate
      >
        <h2>Configurar aumento</h2>

        {error ? (
          <p className={comun.errorAlerta} role="alert">
            {error}
          </p>
        ) : null}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 14,
          }}
        >
          <label className={comun.campo}>
            Alcance
            <select
              name="alcanceTipo"
              value={alcanceTipo}
              onChange={(e) => {
                setAlcanceTipo(
                  e.target.value as "todos" | "tipo" | "coleccion",
                );
                setAlcanceId("");
              }}
            >
              <option value="todos">Todos los productos activos</option>
              <option value="tipo">Un tipo de producto</option>
              <option value="coleccion">Una colección</option>
            </select>
          </label>

          {alcanceTipo === "tipo" ? (
            <label className={comun.campo}>
              Tipo
              <select
                name="alcanceId"
                value={alcanceId}
                onChange={(e) => setAlcanceId(e.target.value)}
              >
                <option value="">Elegí un tipo</option>
                {tipos.map((tipo) => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.nombre}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {alcanceTipo === "coleccion" ? (
            <label className={comun.campo}>
              Colección
              <select
                name="alcanceId"
                value={alcanceId}
                onChange={(e) => setAlcanceId(e.target.value)}
              >
                <option value="">Elegí una colección</option>
                {colecciones.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.nombre}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className={comun.campo}>
            Porcentaje de aumento (%)
            <input
              name="porcentaje"
              type="number"
              min="0.01"
              max="200"
              step="any"
              value={porcentaje}
              onChange={(e) => setPorcentaje(e.target.value)}
              placeholder="Ej.: 10"
            />
            <span className={comun.ayuda}>Mayor a 0 y hasta 200 %.</span>
          </label>

          <label className={comun.campo}>
            Redondeo
            <select
              name="redondeo"
              value={redondeo}
              onChange={(e) => setRedondeo(e.target.value as RedondeoAumento)}
            >
              <option value="100">Al múltiplo de $100 más cercano</option>
              <option value="10">Al múltiplo de $10 más cercano</option>
              <option value="ninguno">Sin redondeo (al peso entero)</option>
            </select>
            <span className={comun.ayuda}>
              El precio nuevo nunca queda menor al actual.
            </span>
          </label>
        </div>

        <div className={comun.accionesForm}>
          <button type="submit" className={comun.boton} disabled={ocupado}>
            {cargandoPreview ? "Calculando…" : "Ver vista previa"}
          </button>
          <Link className={comun.enlaceAccion} href="/panel/productos">
            Volver a productos
          </Link>
        </div>
      </form>

      {vistaPreviaVencida ? (
        <p className={comun.advertencia} role="status">
          Cambiaste el alcance, el porcentaje o el redondeo. Tocá «Ver vista
          previa» otra vez para poder aplicar el aumento.
        </p>
      ) : null}

      {vistaPreviaVigente && preview ? (
        <section style={{ display: "grid", gap: 16 }}>
          {preview.vista.conPrecio.length === 0 &&
          preview.vista.sinPrecio.length === 0 ? (
            <p className={comun.vacio}>
              No hay productos activos en este alcance.
            </p>
          ) : (
            <>
              <div className={comun.resumenFiltro}>
                <span>
                  {preview.vista.cantidadCambian === 1
                    ? "Cambia 1 producto"
                    : `Cambian ${preview.vista.cantidadCambian} productos`}{" "}
                  (aumento del {preview.porcentaje} %)
                </span>
                {preview.vista.cantidadCambian > 0 ? (
                  <button
                    type="button"
                    className={comun.boton}
                    disabled={ocupado}
                    onClick={confirmarYAplicar}
                  >
                    {aplicando ? "Aplicando…" : "Aplicar aumento"}
                  </button>
                ) : null}
              </div>

              {preview.combosAfectados.length > 0 ? (
                <div className={comun.advertencia} role="status">
                  <strong>Atención con los combos activos:</strong> las promos
                  tipo combo tienen precio propio y no se actualizan solas.
                  Revisá a mano:{" "}
                  {preview.combosAfectados.map((combo, i) => (
                    <span key={combo.id}>
                      {i > 0 ? ", " : ""}
                      <Link href={`/panel/promociones/${combo.id}`}>
                        {combo.titulo}
                        {combo.precio !== null
                          ? ` (${formatoPesos(combo.precio)})`
                          : ""}
                      </Link>
                    </span>
                  ))}
                  .
                </div>
              ) : null}

              {preview.vista.conPrecio.length > 0 ? (
                <div className={comun.tablaAdaptable}>
                  <table>
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th className={comun.numeroDerecha}>Precio actual</th>
                        <th className={comun.numeroDerecha}>Precio nuevo</th>
                        <th className={comun.numeroDerecha}>Diferencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.vista.conPrecio.map((item) => (
                        <tr key={item.id}>
                          <td>{item.nombre}</td>
                          <td
                            data-etiqueta="Precio actual"
                            className={comun.numeroDerecha}
                          >
                            {formatoPesos(item.precioActual)}
                          </td>
                          <td
                            data-etiqueta="Precio nuevo"
                            className={comun.numeroDerecha}
                          >
                            <strong>{formatoPesos(item.precioNuevo)}</strong>
                          </td>
                          <td
                            data-etiqueta="Diferencia"
                            className={comun.numeroDerecha}
                          >
                            {item.diferencia > 0
                              ? `+${formatoPesos(item.diferencia)}`
                              : "Sin cambio"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {preview.vista.sinPrecio.length > 0 ? (
                <div className={comun.caja} style={{ maxWidth: "none" }}>
                  <h2>Sin precio ($0 — no cambian)</h2>
                  <p className={comun.ayuda}>
                    Estos productos tienen precio $0 y quedan igual. Podés
                    ponerles precio desde su ficha.
                  </p>
                  <ul className={comun.listaFilas}>
                    {preview.vista.sinPrecio.map((prod) => (
                      <li key={prod.id} className={comun.filaItem}>
                        <span>{prod.nombre}</span>
                        <Link
                          className={comun.enlaceAccion}
                          href={`/panel/productos/${prod.id}`}
                        >
                          Editar precio
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {preview.vista.cantidadCambian === 0 ? (
                <p className={comun.vacio}>
                  Ningún producto cambia de precio con estos valores.
                </p>
              ) : null}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
