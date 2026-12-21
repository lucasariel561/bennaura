"use client";

import Image from "next/image";
import { useActionState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoColeccion, ValoresColeccion } from "./actions";
import styles from "./colecciones.module.css";
import type { ProductoElegible } from "./datos";

export function FormularioColeccion({
  accion,
  inicial,
  productos,
  slugActual,
}: {
  accion: (
    previo: EstadoColeccion,
    formData: FormData,
  ) => Promise<EstadoColeccion>;
  inicial: ValoresColeccion;
  productos: ProductoElegible[];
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

        <fieldset className={styles.selector}>
          <legend>Velas de esta colección</legend>
          <span className={comun.ayuda}>
            Tocá las que van. Son las que se ven al entrar a la colección.
          </span>
          {productos.length === 0 ? (
            <p className={comun.vacio}>Todavía no hay productos cargados.</p>
          ) : null}
          <div className={styles.grilla}>
            {productos.map((producto) => (
              <label className={styles.producto} key={producto.id}>
                <input
                  type="checkbox"
                  name="productos"
                  value={producto.id}
                  defaultChecked={valores.productos.includes(producto.id)}
                />
                <span className={styles.foto}>
                  {producto.foto ? (
                    <Image
                      src={producto.foto}
                      alt=""
                      fill
                      sizes="160px"
                      style={{ objectFit: "cover" }}
                    />
                  ) : null}
                </span>
                {producto.nombre}
                {!producto.visible ? <small>Oculto en el sitio</small> : null}
              </label>
            ))}
          </div>
        </fieldset>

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
          Al guardar la colección vas a poder elegirle una portada. Si no,
          se usa la foto de una de sus velas.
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
