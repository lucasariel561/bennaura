import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarZonaEntrega } from "../actions";
import { FormularioZonaEntrega } from "../FormularioZonaEntrega";

export const metadata: Metadata = {
  title: "Nueva zona de entrega — Panel Benn Aura",
};

export default function NuevaZonaEntregaPage() {
  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/zonas">
        ← Zonas de entrega
      </Link>
      <header>
        <div>
          <h1>Nueva zona de entrega</h1>
        </div>
      </header>
      <FormularioZonaEntrega
        accion={guardarZonaEntrega.bind(null, null)}
        inicial={{ nombre: "", costo: "", activo: true }}
      />
    </div>
  );
}
