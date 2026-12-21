"use client";

import { useState } from "react";
import { linkWhatsApp, mensajeProducto } from "@/lib/negocio/whatsapp";
import styles from "./catalogo.module.css";
import sitio from "./sitio.module.css";

export function ElegirAroma({
  producto,
  aromas,
  aromaInicial,
  numero,
}: {
  producto: { nombre: string; precio: number };
  aromas: { id: number; nombre: string }[];
  aromaInicial?: number;
  numero: string;
}) {
  const [elegido, setElegido] = useState(
    aromas.find((a) => a.id === aromaInicial)?.id ?? aromas[0]?.id,
  );
  const aroma = aromas.find((a) => a.id === elegido)?.nombre;
  const mensaje = mensajeProducto({ ...producto, aroma });

  return (
    <>
      {aromas.length > 0 ? (
        <>
          <h2 className={styles.subtitulo}>Elegí el aroma</h2>
          <div className={styles.elegir} role="radiogroup" aria-label="Aroma">
            {aromas.map((a) => (
              <label key={a.id}>
                <input
                  type="radio"
                  name="aroma"
                  value={a.id}
                  checked={a.id === elegido}
                  onChange={() => setElegido(a.id)}
                />
                <span>{a.nombre}</span>
              </label>
            ))}
          </div>
        </>
      ) : null}

      {numero ? (
        <>
          <p className={styles.burbuja} aria-live="polite">
            {mensaje}
          </p>
          <a
            className={`${sitio.boton} ${sitio.botonLleno}`}
            href={linkWhatsApp(numero, mensaje)}
          >
            Pedir por WhatsApp
          </a>
        </>
      ) : null}
    </>
  );
}
