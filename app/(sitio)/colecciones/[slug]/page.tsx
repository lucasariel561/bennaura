import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import catalogo from "@/components/sitio/catalogo.module.css";
import styles from "@/components/sitio/paginas.module.css";
import { TarjetaProducto } from "@/components/sitio/TarjetaProducto";
import { getColeccionPorSlug, getProductos } from "@/lib/sitio/datos";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const coleccion = await getColeccionPorSlug((await params).slug);
  if (!coleccion) return { title: "Benn Aura" };
  return {
    title: `${coleccion.nombre} — Benn Aura`,
    description: coleccion.descripcion ?? undefined,
  };
}

export default async function ColeccionPage({ params }: Props) {
  const coleccion = await getColeccionPorSlug((await params).slug);
  if (!coleccion) notFound();
  const productos = await getProductos({ coleccionId: coleccion.id });

  return (
    <>
      <div className={catalogo.migas}>
        <Link href="/colecciones">Colecciones</Link> · {coleccion.nombre}
      </div>
      <div className={styles.cabeza}>
        <h1>{coleccion.nombre}</h1>
        {coleccion.descripcion ? <p>{coleccion.descripcion}</p> : null}
      </div>
      <div className={styles.cuerpo}>
        {productos.length === 0 ? (
          <p className={catalogo.vacio}>
            Todavía no hay velas en esta colección.{" "}
            <Link href="/catalogo">Ver todo</Link>
          </p>
        ) : (
          <div className={catalogo.grilla}>
            {productos.map((producto) => (
              <TarjetaProducto key={producto.id} producto={producto} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
