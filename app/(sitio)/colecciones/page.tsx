import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import styles from "@/components/sitio/paginas.module.css";
import sitio from "@/components/sitio/sitio.module.css";
import { getColeccionesConFotos } from "@/lib/sitio/datos";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Colecciones — Benn Aura",
  description: "Velas pensadas juntas, para un momento o una época del año.",
};

export default async function ColeccionesPage() {
  const colecciones = await getColeccionesConFotos();

  return (
    <>
      <div className={styles.cabeza}>
        <h1>Colecciones</h1>
        <p>Velas pensadas juntas, para un momento o una época del año.</p>
      </div>

      <div className={styles.colecciones}>
        {colecciones.map((coleccion) => (
          <div className={styles.cole} key={coleccion.id}>
            <div className={styles.fotos}>
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  {coleccion.fotos[i] ? (
                    <Image
                      src={coleccion.fotos[i].url}
                      alt={coleccion.fotos[i].alt}
                      fill
                      sizes={i === 0 ? "(max-width: 860px) 66vw, 36vw" : "18vw"}
                      style={{ objectFit: "cover" }}
                    />
                  ) : null}
                </div>
              ))}
            </div>
            <div>
              <small>
                {coleccion.cantidad === 1
                  ? "1 producto"
                  : `${coleccion.cantidad} productos`}
              </small>
              <h2>{coleccion.nombre}</h2>
              {coleccion.descripcion ? <p>{coleccion.descripcion}</p> : null}
              <Link
                className={sitio.boton}
                href={`/colecciones/${coleccion.slug}`}
              >
                Ver la colección
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
