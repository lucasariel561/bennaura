import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarColeccion } from "../actions";
import { FormularioColeccion } from "../FormularioColeccion";

export const metadata: Metadata = {
  title: "Nueva colección — Panel Benn Aura",
};

export default function NuevaColeccionPage() {
  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/colecciones">
        ← Colecciones
      </Link>
      <header>
        <div>
          <h1>Nueva colección</h1>
        </div>
      </header>
      <FormularioColeccion
        accion={guardarColeccion.bind(null, null)}
        inicial={{ nombre: "", descripcion: "", visible: true }}
      />
    </div>
  );
}
