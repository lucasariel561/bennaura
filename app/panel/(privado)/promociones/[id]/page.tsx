import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { promocionProductos, promociones } from "@/lib/db/schema";
import { guardarPromo } from "../actions";
import { FormularioPromo } from "../FormularioPromo";
import { cargarProductos } from "../opciones";

export const metadata: Metadata = {
  title: "Editar promoción — Panel Benn Aura",
};

export default async function EditarPromoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const numero = Number((await params).id);
  if (!Number.isInteger(numero) || numero <= 0) notFound();

  const [filas, incluidos, listaProductos] = await Promise.all([
    db.select().from(promociones).where(eq(promociones.id, numero)).limit(1),
    db
      .select({ productoId: promocionProductos.productoId })
      .from(promocionProductos)
      .where(eq(promocionProductos.promocionId, numero)),
    cargarProductos(),
  ]);
  const promo = filas[0];
  if (!promo) notFound();

  return (
    <div className={comun.contenedor}>
      <Link href="/panel/promociones">← Promociones</Link>
      <h1>{promo.titulo}</h1>
      <FormularioPromo
        accion={guardarPromo.bind(null, promo.id)}
        listaProductos={listaProductos}
        inicial={{
          titulo: promo.titulo,
          descripcion: promo.descripcion,
          tipo: promo.tipo,
          precio: promo.precio !== null ? String(promo.precio) : "",
          porcentaje: promo.porcentaje !== null ? String(promo.porcentaje) : "",
          desde: promo.desde,
          hasta: promo.hasta,
          activa: promo.activa,
          productos: incluidos.map((i) => i.productoId),
        }}
      />
    </div>
  );
}
