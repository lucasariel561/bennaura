"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import { MAX_BYTES_FOTO, TIPOS_FOTO, validarFoto } from "@/lib/fotos-reglas";
import {
  borrarFotoProducto,
  moverFoto,
  subirFotoProducto,
} from "./fotos-actions";
import styles from "./productos.module.css";

type Foto = { id: number; url: string; alt: string };

export function GestorFotos({
  productoId,
  fotos,
}: {
  productoId: number;
  fotos: Foto[];
}) {
  const router = useRouter();
  const [estado, setEstado] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [ocupado, empezar] = useTransition();

  async function subir(archivos: File[]) {
    const fallas: string[] = [];
    for (const [i, archivo] of archivos.entries()) {
      setEstado(`Subiendo ${i + 1} de ${archivos.length}…`);
      // Se revisa acá también para no mandar de gusto una foto que el servidor va a rechazar.
      const problema = validarFoto(archivo.type, archivo.size);
      if (problema) {
        fallas.push(`${archivo.name}: ${problema}`);
        continue;
      }
      const datos = new FormData();
      datos.append("foto", archivo);
      const resultado = await subirFotoProducto(productoId, datos);
      if (resultado.error) fallas.push(`${archivo.name}: ${resultado.error}`);
    }
    setErrores(fallas);
    setEstado("");
    router.refresh();
  }

  return (
    <section className={styles.caja} style={{ marginTop: 20 }}>
      <h2>Fotos</h2>
      <p className={styles.ayuda}>
        La primera es la portada en el catálogo. JPG, PNG o WEBP, hasta{" "}
        {MAX_BYTES_FOTO / 1024 / 1024} MB cada una.
      </p>

      {fotos.length > 0 ? (
        <ul className={styles.fotos}>
          {fotos.map((foto, i) => (
            <li key={foto.id}>
              <div className={styles.fotoMarco}>
                <Image src={foto.url} alt={foto.alt} fill sizes="140px" />
                {i === 0 ? (
                  <span className={styles.portada}>Portada</span>
                ) : null}
              </div>
              <div className={styles.fotoAcciones}>
                <button
                  type="button"
                  aria-label="Mover a la izquierda"
                  disabled={ocupado || i === 0}
                  onClick={() =>
                    empezar(() => moverFoto(productoId, foto.id, -1))
                  }
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Mover a la derecha"
                  disabled={ocupado || i === fotos.length - 1}
                  onClick={() =>
                    empezar(() => moverFoto(productoId, foto.id, 1))
                  }
                >
                  →
                </button>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => {
                    if (confirm("¿Borrar esta foto? No se puede deshacer.")) {
                      empezar(() => borrarFotoProducto(productoId, foto.id));
                    }
                  }}
                >
                  Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={comun.vacio}>Todavía no tiene fotos.</p>
      )}

      <div>
        <label className={comun.boton} aria-disabled={ocupado || estado !== ""}>
          {estado || "Agregar fotos"}
          <input
            type="file"
            accept={TIPOS_FOTO.join(",")}
            multiple
            hidden
            disabled={ocupado || estado !== ""}
            onChange={(e) => {
              const archivos = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (archivos.length > 0) empezar(() => subir(archivos));
            }}
          />
        </label>
      </div>

      {errores.length > 0 ? (
        <ul className={styles.error} role="alert">
          {errores.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
