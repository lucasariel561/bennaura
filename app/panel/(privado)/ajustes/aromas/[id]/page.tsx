import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { aromas } from "@/lib/db/schema";
import { guardarAroma } from "../actions";
import { FormularioAroma } from "../FormularioAroma";

export const metadata: Metadata = { title: "Editar aroma — Panel Benn Aura" };

export default async function EditarAromaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const numero = Number((await params).id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [aroma] = await db
    .select()
    .from(aromas)
    .where(eq(aromas.id, numero))
    .limit(1);
  if (!aroma) {
    notFound();
  }

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/aromas">
        ← Aromas
      </Link>
      <header>
        <div>
          <h1>{aroma.nombre}</h1>
        </div>
      </header>
      <FormularioAroma
        accion={guardarAroma.bind(null, aroma.id)}
        inicial={{
          nombre: aroma.nombre,
          personalidad: aroma.personalidad ?? "",
          color: aroma.color,
          activo: aroma.activo,
        }}
      />
    </div>
  );
}
