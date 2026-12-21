import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarAroma } from "../actions";
import { FormularioAroma } from "../FormularioAroma";

export const metadata: Metadata = { title: "Nuevo aroma — Panel Benn Aura" };

export default function NuevoAromaPage() {
  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/aromas">
        ← Aromas
      </Link>
      <header>
        <div>
          <h1>Nuevo aroma</h1>
        </div>
      </header>
      <FormularioAroma
        accion={guardarAroma.bind(null, null)}
        inicial={{
          nombre: "",
          personalidad: "",
          color: "#d8bfc0",
          activo: true,
        }}
      />
    </div>
  );
}
