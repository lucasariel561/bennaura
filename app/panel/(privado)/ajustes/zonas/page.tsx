import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { ControlesFilaLista } from "@/components/panel/ControlesFilaLista";
import { db } from "@/lib/db";
import { zonasEntrega } from "@/lib/db/schema";
import { formatoPesos } from "@/lib/negocio/dinero";
import { cambiarEstadoZonaEntrega, moverZonaEntrega } from "./actions";

export const metadata: Metadata = {
  title: "Zonas de entrega — Panel Benn Aura",
};

export default async function ZonasEntregaPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ aviso }, lista] = await Promise.all([
    searchParams,
    db
      .select()
      .from(zonasEntrega)
      .orderBy(
        asc(zonasEntrega.orden),
        asc(zonasEntrega.nombre),
        asc(zonasEntrega.id),
      ),
  ]);

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes">
        ← Ajustes
      </Link>
      <header>
        <div>
          <h1>Zonas de entrega</h1>
          <p>Lugares de entrega o retiro y su costo opcional.</p>
        </div>
        <Link className={comun.boton} href="/panel/ajustes/zonas/nuevo">
          Nueva zona
        </Link>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      {lista.length === 0 ? (
        <p className={comun.vacio}>Todavía no cargaste zonas de entrega.</p>
      ) : (
        <ul className={comun.listaFilas}>
          {lista.map((zona, i) => (
            <li
              key={zona.id}
              className={`${comun.filaItem} ${!zona.activo ? comun.filaItemInactiva : ""}`}
            >
              <div className={comun.filaPrincipal}>
                <div className={comun.filaTexto}>
                  <div className={comun.filaTitulo}>
                    <span>{zona.nombre}</span>
                    <span
                      className={
                        zona.activo ? comun.estadoActivo : comun.estadoInactivo
                      }
                    >
                      {zona.activo ? "Activa" : "Desactivada"}
                    </span>
                  </div>
                  <small className={comun.filaDetalle}>
                    {zona.costo !== null
                      ? formatoPesos(zona.costo)
                      : "Sin costo fijo"}
                  </small>
                </div>
              </div>
              <ControlesFilaLista
                nombre={zona.nombre}
                editarHref={`/panel/ajustes/zonas/${zona.id}`}
                esPrimero={i === 0}
                esUltimo={i === lista.length - 1}
                estaActivo={zona.activo}
                onSubir={moverZonaEntrega.bind(null, zona.id, -1)}
                onBajar={moverZonaEntrega.bind(null, zona.id, 1)}
                onAlternarEstado={cambiarEstadoZonaEntrega.bind(
                  null,
                  zona.id,
                  !zona.activo,
                )}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
