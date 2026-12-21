import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { tipos } from "@/lib/db/schema";
import { guardarTipo } from "../actions";
import { FormularioTipo } from "../FormularioTipo";

export const metadata: Metadata = { title: "Editar tipo — Panel Benn Aura" };

export default async function EditarTipoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const numero = Number((await params).id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [tipo] = await db
    .select()
    .from(tipos)
    .where(eq(tipos.id, numero))
    .limit(1);
  if (!tipo) {
    notFound();
  }

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/tipos">
        ← Tipos
      </Link>
      <header>
        <div>
          <h1>{tipo.nombre}</h1>
        </div>
      </header>
      <FormularioTipo
        accion={guardarTipo.bind(null, tipo.id)}
        slugActual={tipo.slug}
        inicial={{ nombre: tipo.nombre, activo: tipo.activo }}
      />
    </div>
  );
}
