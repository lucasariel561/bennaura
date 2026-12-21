"use client";

import {
  type FotoItem,
  GestorFotosPanel,
} from "@/components/panel/GestorFotos";
import {
  borrarFotoColeccion,
  moverFotoColeccion,
  subirFotoColeccion,
} from "./fotos-actions";

export function GestorFotosColeccion({
  coleccionId,
  fotos,
}: {
  coleccionId: number;
  fotos: FotoItem[];
}) {
  return (
    <GestorFotosPanel
      fotos={fotos}
      ayuda="La primera es la portada de la colección (el círculo del inicio). Se muestran hasta 3 fotos en la página de Colecciones; si faltan, se completan con fotos de sus productos."
      subirAccion={(datos) => subirFotoColeccion(coleccionId, datos)}
      moverAccion={(fotoId, hacia) =>
        moverFotoColeccion(coleccionId, fotoId, hacia)
      }
      borrarAccion={(fotoId) => borrarFotoColeccion(coleccionId, fotoId)}
    />
  );
}
