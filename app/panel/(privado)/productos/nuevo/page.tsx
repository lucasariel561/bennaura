import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { guardarProducto } from "../actions";
import { FormularioProducto } from "../FormularioProducto";
import { cargarOpciones } from "../opciones";

export const metadata: Metadata = { title: "Nuevo producto — Panel Benn Aura" };

export default async function NuevoProductoPage() {
  const opciones = await cargarOpciones();
  const crear = guardarProducto.bind(null, null);

  return (
    <div className={comun.contenedor}>
      <Link href="/panel/productos">← Productos</Link>
      <h1>Nuevo producto</h1>
      <FormularioProducto
        accion={crear}
        esNuevo
        inicial={{
          nombre: "",
          slug: "",
          tipoId: "",
          descripcion: "",
          loQueTrae: "",
          precioVenta: "",
          margen: "50",
          stock: "0",
          visible: true,
          sinStock: "por_encargo",
          colecciones: [],
          receta: [],
        }}
        {...opciones}
      />
    </div>
  );
}
