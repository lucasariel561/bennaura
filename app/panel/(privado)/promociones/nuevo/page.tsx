import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { hoyMendoza } from "@/lib/negocio/dinero";
import { guardarPromo } from "../actions";
import { FormularioPromo } from "../FormularioPromo";
import { cargarProductos } from "../opciones";

export const metadata: Metadata = {
  title: "Nueva promoción — Panel Benn Aura",
};

export default async function NuevaPromoPage() {
  const listaProductos = await cargarProductos();
  const hoy = hoyMendoza();

  return (
    <div className={comun.contenedor}>
      <Link href="/panel/promociones">← Promociones</Link>
      <h1>Nueva promoción</h1>
      <FormularioPromo
        accion={guardarPromo.bind(null, null)}
        listaProductos={listaProductos}
        inicial={{
          titulo: "",
          descripcion: "",
          tipo: "combo",
          precio: "",
          porcentaje: "",
          desde: hoy,
          hasta: hoy,
          activa: true,
          productos: [],
        }}
      />
    </div>
  );
}
