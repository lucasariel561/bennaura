import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarMedioPago } from "../actions";
import { FormularioMedioPago } from "../FormularioMedioPago";

export const metadata: Metadata = {
  title: "Nuevo medio de pago — Panel Benn Aura",
};

export default function NuevoMedioPagoPage() {
  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes/medios-de-pago">
        ← Medios de pago
      </Link>
      <header>
        <div>
          <h1>Nuevo medio de pago</h1>
        </div>
      </header>
      <FormularioMedioPago
        accion={guardarMedioPago.bind(null, null)}
        inicial={{ nombre: "", activo: true }}
      />
    </div>
  );
}
