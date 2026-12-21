import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarTipo } from "../actions";
import { FormularioTipo } from "../FormularioTipo";

export const metadata: Metadata = { title: "Nuevo tipo — Panel Benn Aura" };

export default function NuevoTipoPage() {
  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/tipos">
        ← Tipos
      </Link>
      <header>
        <div>
          <h1>Nuevo tipo</h1>
        </div>
      </header>
      <FormularioTipo
        accion={guardarTipo.bind(null, null)}
        inicial={{ nombre: "", activo: true }}
      />
    </div>
  );
}
