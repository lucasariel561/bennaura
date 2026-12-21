import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { gastos } from "@/lib/db/schema";
import { sugerirCategorias } from "@/lib/negocio/gastos";
import { guardarGasto } from "../actions";
import { BotonBorrarGasto } from "../BotonBorrarGasto";
import { FormularioGasto } from "../FormularioGasto";

export const metadata: Metadata = { title: "Editar gasto — Panel Benn Aura" };

export default async function EditarGastoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const numero = Number((await params).id);
  if (!Number.isInteger(numero) || numero <= 0) {
    notFound();
  }

  const [filas, categorias] = await Promise.all([
    db.select().from(gastos).where(eq(gastos.id, numero)).limit(1),
    db.selectDistinct({ categoria: gastos.categoria }).from(gastos),
  ]);

  const gasto = filas[0];
  if (!gasto) {
    notFound();
  }

  const sugerencias = sugerirCategorias(categorias.map((c) => c.categoria));

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/gastos">
        ← Gastos
      </Link>
      <header>
        <div>
          <h1>Editar gasto</h1>
        </div>
      </header>

      <FormularioGasto
        accion={guardarGasto.bind(null, gasto.id)}
        sugerencias={sugerencias}
        inicial={{
          fecha: gasto.fecha,
          concepto: gasto.concepto,
          categoria: gasto.categoria,
          monto: String(gasto.monto),
        }}
        textoBoton="Guardar cambios"
      />

      <section className={comun.caja} style={{ marginTop: 20 }}>
        <h2>Borrar gasto</h2>
        <p className={comun.ayuda}>
          Elimina este registro definitivamente y recalcula la ganancia del mes.
        </p>
        <div>
          <BotonBorrarGasto gastoId={gasto.id} concepto={gasto.concepto} />
        </div>
      </section>
    </div>
  );
}
