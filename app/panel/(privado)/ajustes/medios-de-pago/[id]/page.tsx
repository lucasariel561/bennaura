import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { mediosPago } from "@/lib/db/schema";
import { guardarMedioPago } from "../actions";
import { FormularioMedioPago } from "../FormularioMedioPago";

export const metadata: Metadata = {
  title: "Editar medio de pago — Panel Benn Aura",
};

export default async function EditarMedioPagoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const numero = Number((await params).id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [medio] = await db
    .select()
    .from(mediosPago)
    .where(eq(mediosPago.id, numero))
    .limit(1);
  if (!medio) {
    notFound();
  }

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/medios-de-pago">
        ← Medios de pago
      </Link>
      <header>
        <div>
          <h1>{medio.nombre}</h1>
        </div>
      </header>
      <FormularioMedioPago
        accion={guardarMedioPago.bind(null, medio.id)}
        inicial={{ nombre: medio.nombre, activo: medio.activo }}
      />
    </div>
  );
}
