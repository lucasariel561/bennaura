import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { gastos } from "@/lib/db/schema";
import { hoyMendoza } from "@/lib/negocio/dinero";
import { sugerirCategorias } from "@/lib/negocio/gastos";
import { guardarGasto } from "../actions";
import { FormularioGasto } from "../FormularioGasto";

export const metadata: Metadata = { title: "Nuevo gasto — Panel Benn Aura" };

export default async function NuevoGastoPage() {
  const categorias = await db
    .selectDistinct({ categoria: gastos.categoria })
    .from(gastos);
  const sugerencias = sugerirCategorias(categorias.map((c) => c.categoria));

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/gastos">
        ← Gastos
      </Link>
      <header>
        <div>
          <h1>Nuevo gasto</h1>
        </div>
      </header>
      <FormularioGasto
        accion={guardarGasto.bind(null, null)}
        sugerencias={sugerencias}
        inicial={{
          fecha: hoyMendoza(),
          concepto: "",
          categoria: "",
          monto: "",
        }}
        textoBoton="Guardar gasto"
      />
    </div>
  );
}
