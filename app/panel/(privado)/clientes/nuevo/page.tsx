import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarCliente } from "../actions";
import { FormularioCliente } from "../FormularioCliente";

export const metadata: Metadata = { title: "Nuevo cliente — Panel Benn Aura" };

export default function NuevoClientePage() {
  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/clientes">
        ← Clientes
      </Link>
      <header>
        <div>
          <h1>Nuevo cliente</h1>
        </div>
      </header>
      <FormularioCliente
        accion={guardarCliente.bind(null, null)}
        inicial={{ nombre: "", telefono: "", notas: "" }}
        textoBoton="Crear cliente"
      />
    </div>
  );
}
