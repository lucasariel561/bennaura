import Link from "next/link";
import type { getColeccionesConFotos } from "@/lib/sitio/datos";
import { FotoProducto } from "./FotoProducto";
import styles from "./Destacadas.module.css";

type Coleccion = Awaited<ReturnType<typeof getColeccionesConFotos>>[number];

// Las colecciones como las destacadas de Instagram: un círculo con su portada.
export function Destacadas({ colecciones }: { colecciones: Coleccion[] }) {
  const conVelas = colecciones.filter((c) => c.cantidad > 0);
  if (conVelas.length === 0) return null;

  return (
    <nav className={styles.destacadas} aria-label="Colecciones">
      {conVelas.map((coleccion) => (
        <Link key={coleccion.id} href={`/colecciones/${coleccion.slug}`}>
          <span className={styles.aro}>
            <FotoProducto
              foto={
                coleccion.fotos[0] ? { ...coleccion.fotos[0], alt: "" } : undefined
              }
              nombre=""
              className={styles.foto}
              sizes="96px"
            />
          </span>
          {coleccion.nombre}
        </Link>
      ))}
    </nav>
  );
}
