import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { promociones } from "@/lib/db/schema";
import { fechaLarga, formatoPesos, hoyMendoza } from "@/lib/negocio/dinero";
import { promoVigente } from "@/lib/negocio/promos";

export const metadata: Metadata = { title: "Promociones — Panel Benn Aura" };

export default async function PromocionesPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ aviso }, lista] = await Promise.all([
    searchParams,
    db
      .select()
      .from(promociones)
      .orderBy(desc(promociones.hasta), desc(promociones.id)),
  ]);
  const hoy = hoyMendoza();

  function estado(promo: (typeof lista)[number]) {
    if (!promo.activa) return "Desactivada";
    if (promoVigente({ ...promo, productoIds: [] }, hoy)) return "En el sitio";
    return promo.desde > hoy ? "Programada" : "Vencida";
  }

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Promociones</h1>
          <p>Se ven en el sitio solo mientras están activas y vigentes.</p>
        </div>
        <Link className={comun.boton} href="/panel/promociones/nuevo">
          Nueva promoción
        </Link>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      {lista.length === 0 ? (
        <p className={comun.vacio}>Todavía no cargaste promociones.</p>
      ) : (
        <div className={comun.tabla}>
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Tipo</th>
                <th>Vigencia</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((promo) => (
                <tr key={promo.id}>
                  <td>{promo.titulo}</td>
                  <td>
                    {promo.tipo === "combo"
                      ? `Combo ${promo.precio !== null ? formatoPesos(promo.precio) : ""}`
                      : `${promo.porcentaje} % off`}
                  </td>
                  <td>
                    {fechaLarga(promo.desde)} al {fechaLarga(promo.hasta)}
                  </td>
                  <td>{estado(promo)}</td>
                  <td>
                    <Link href={`/panel/promociones/${promo.id}`}>Editar</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
