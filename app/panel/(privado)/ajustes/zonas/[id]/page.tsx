import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { zonasEntrega } from "@/lib/db/schema";
import { guardarZonaEntrega } from "../actions";
import { FormularioZonaEntrega } from "../FormularioZonaEntrega";

export const metadata: Metadata = {
  title: "Editar zona de entrega — Panel Benn Aura",
};

export default async function EditarZonaEntregaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const numero = Number((await params).id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [zona] = await db
    .select()
    .from(zonasEntrega)
    .where(eq(zonasEntrega.id, numero))
    .limit(1);
  if (!zona) {
    notFound();
  }

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/zonas">
        ← Zonas de entrega
      </Link>
      <header>
        <div>
          <h1>{zona.nombre}</h1>
        </div>
      </header>
      <FormularioZonaEntrega
        accion={guardarZonaEntrega.bind(null, zona.id)}
        inicial={{
          nombre: zona.nombre,
          costo: zona.costo !== null ? String(Math.round(zona.costo)) : "",
          activo: zona.activo,
        }}
      />
    </div>
  );
}
