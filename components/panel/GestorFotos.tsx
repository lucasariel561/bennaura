"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import { MAX_BYTES_FOTO, TIPOS_FOTO, validarFoto } from "@/lib/fotos-reglas";

export type FotoItem = {
  id: number;
  url: string;
  alt: string;
};

export function GestorFotosPanel({
  fotos,
  ayuda,
  subirAccion,
  moverAccion,
  borrarAccion,
}: {
  fotos: FotoItem[];
  ayuda: string;
  subirAccion: (formData: FormData) => Promise<{ error?: string }>;
  moverAccion: (fotoId: number, hacia: -1 | 1) => Promise<void>;
  borrarAccion: (fotoId: number) => Promise<void>;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [ocupado, empezar] = useTransition();

  async function subir(archivos: File[]) {
    const fallas: string[] = [];
    for (const [i, archivo] of archivos.entries()) {
      setEstado(`Subiendo ${i + 1} de ${archivos.length}…`);
      const problema = validarFoto(archivo.type, archivo.size);
      if (problema) {
        fallas.push(`${archivo.name}: ${problema}`);
        continue;
      }
      const datos = new FormData();
      datos.append("foto", archivo);
      const resultado = await subirAccion(datos);
      if (resultado.error) {
        fallas.push(`${archivo.name}: ${resultado.error}`);
      }
    }
    setErrores(fallas);
    setEstado("");
    router.refresh();
  }

  const deshabilitado = ocupado || estado !== "";

  return (
    <section className={comun.caja} style={{ marginTop: 20, maxWidth: "none" }}>
      <h2>Fotos</h2>
      <p className={comun.ayuda}>
        {ayuda} JPG, PNG o WEBP, hasta {MAX_BYTES_FOTO / 1024 / 1024} MB cada
        una.
      </p>

      {fotos.length > 0 ? (
        <ul className={comun.fotosCompartidas}>
          {fotos.map((foto, i) => (
            <li key={foto.id}>
              <div className={comun.fotoMarco}>
                <Image src={foto.url} alt={foto.alt} fill sizes="140px" />
                {i === 0 ? (
                  <span className={comun.portada}>Portada</span>
                ) : null}
              </div>
              <div className={comun.fotoAcciones}>
                <button
                  type="button"
                  aria-label="Mover a la izquierda"
                  disabled={ocupado || i === 0}
                  onClick={() => empezar(() => moverAccion(foto.id, -1))}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Mover a la derecha"
                  disabled={ocupado || i === fotos.length - 1}
                  onClick={() => empezar(() => moverAccion(foto.id, 1))}
                >
                  →
                </button>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => {
                    if (confirm("¿Borrar esta foto? No se puede deshacer.")) {
                      empezar(() => borrarAccion(foto.id));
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
        <label
          className={`${comun.boton} ${deshabilitado ? comun.botonSubirOcupado : ""}`}
          aria-disabled={deshabilitado}
        >
          {estado || "Agregar fotos"}
          <input
            type="file"
            accept={TIPOS_FOTO.join(",")}
            multiple
            hidden
            disabled={deshabilitado}
            onChange={(e) => {
              const archivos = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (archivos.length > 0) {
                empezar(() => subir(archivos));
              }
            }}
          />
        </label>
      </div>

      {errores.length > 0 ? (
        <ul className={comun.erroresFotos} role="alert">
          {errores.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
