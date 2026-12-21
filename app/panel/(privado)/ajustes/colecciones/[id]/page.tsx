import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { colecciones, fotos, productoColecciones } from "@/lib/db/schema";
import { guardarColeccion } from "../actions";
import { getProductosElegibles } from "../datos";
import { FormularioColeccion } from "../FormularioColeccion";
import { GestorFotosColeccion } from "../GestorFotosColeccion";

export const metadata: Metadata = {
  title: "Editar colección — Panel Benn Aura",
};

export default async function EditarColeccionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ id }, { aviso }] = await Promise.all([params, searchParams]);
  const numero = Number(id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [filas, susFotos, elegibles, elegidos] = await Promise.all([
    db.select().from(colecciones).where(eq(colecciones.id, numero)).limit(1),
    db
      .select({ id: fotos.id, url: fotos.url, alt: fotos.alt })
      .from(fotos)
      .where(eq(fotos.coleccionId, numero))
      .orderBy(asc(fotos.orden), asc(fotos.id)),
    getProductosElegibles(),
    db
      .select({ id: productoColecciones.productoId })
      .from(productoColecciones)
      .where(eq(productoColecciones.coleccionId, numero)),
  ]);

  const coleccion = filas[0];
  if (!coleccion) {
    notFound();
  }

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/colecciones">
        ← Colecciones
      </Link>
      <header>
        <div>
          <h1>{coleccion.nombre}</h1>
        </div>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      <FormularioColeccion
        accion={guardarColeccion.bind(null, coleccion.id)}
        slugActual={coleccion.slug}
        inicial={{
          nombre: coleccion.nombre,
          descripcion: coleccion.descripcion ?? "",
          visible: coleccion.visible,
          productos: elegidos.map((p) => p.id),
        }}
        productos={elegibles}
      />

      <GestorFotosColeccion coleccionId={coleccion.id} fotos={susFotos} />
    </div>
  );
}
