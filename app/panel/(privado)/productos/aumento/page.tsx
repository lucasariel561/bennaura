import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { colecciones, tipos } from "@/lib/db/schema";
import { FormularioAumento } from "./FormularioAumento";

export const metadata: Metadata = {
  title: "Aumentar precios — Panel Benn Aura",
};

export default async function AumentoPreciosPage() {
  const [listaTipos, listaColecciones] = await Promise.all([
    db
      .select({ id: tipos.id, nombre: tipos.nombre })
      .from(tipos)
      .orderBy(asc(tipos.orden), asc(tipos.nombre)),
    db
      .select({ id: colecciones.id, nombre: colecciones.nombre })
      .from(colecciones)
      .orderBy(asc(colecciones.orden), asc(colecciones.nombre)),
  ]);

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/productos">
        ← Productos
      </Link>
      <header>
        <div>
          <h1>Aumentar precios</h1>
          <p>
            Calculá cómo quedan los precios antes de aplicar el cambio. Las
            ventas ya cargadas conservan su precio original.
          </p>
        </div>
      </header>

      <FormularioAumento tipos={listaTipos} colecciones={listaColecciones} />
    </div>
  );
}
