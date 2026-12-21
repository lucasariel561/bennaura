"use client";

import {
  type FotoItem,
  GestorFotosPanel,
} from "@/components/panel/GestorFotos";
import {
  borrarFotoProducto,
  moverFoto,
  subirFotoProducto,
} from "./fotos-actions";

export function GestorFotos({
  productoId,
  fotos,
}: {
  productoId: number;
  fotos: FotoItem[];
}) {
  return (
    <GestorFotosPanel
      fotos={fotos}
      ayuda="La primera es la portada en el catálogo."
      subirAccion={(datos) => subirFotoProducto(productoId, datos)}
      moverAccion={(fotoId, hacia) => moverFoto(productoId, fotoId, hacia)}
      borrarAccion={(fotoId) => borrarFotoProducto(productoId, fotoId)}
    />
  );
}
