import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { ControlesFilaLista } from "@/components/panel/ControlesFilaLista";
import { db } from "@/lib/db";
import { aromas } from "@/lib/db/schema";
import { cambiarEstadoAroma, moverAroma } from "./actions";

export const metadata: Metadata = { title: "Aromas — Panel Benn Aura" };

export default async function AromasPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ aviso }, lista] = await Promise.all([
    searchParams,
    db
      .select()
      .from(aromas)
      .orderBy(asc(aromas.orden), asc(aromas.nombre), asc(aromas.id)),
  ]);

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes">
        ← Ajustes
      </Link>
      <header>
        <div>
          <h1>Aromas</h1>
          <p>Fragancias disponibles, su personalidad y el color de cada tira.</p>
        </div>
        <Link className={comun.boton} href="/panel/ajustes/aromas/nuevo">
          Nuevo aroma
        </Link>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      {lista.length === 0 ? (
        <p className={comun.vacio}>Todavía no cargaste aromas.</p>
      ) : (
        <ul className={comun.listaFilas}>
          {lista.map((aroma, i) => (
            <li
              key={aroma.id}
              className={`${comun.filaItem} ${!aroma.activo ? comun.filaItemInactiva : ""}`}
            >
              <div className={comun.filaPrincipal}>
                <span
                  className={comun.muestraColor}
                  style={{ backgroundColor: aroma.color }}
                  aria-hidden="true"
                />
                <div className={comun.filaTexto}>
                  <div className={comun.filaTitulo}>
                    <span>{aroma.nombre}</span>
                    <span
                      className={
                        aroma.activo ? comun.estadoActivo : comun.estadoInactivo
                      }
                    >
                      {aroma.activo ? "Activo" : "Desactivado"}
                    </span>
                  </div>
                  <small className={comun.filaDetalle}>
                    {aroma.personalidad
                      ? `${aroma.personalidad} · ${aroma.color}`
                      : `Sin personalidad · ${aroma.color}`}
                  </small>
                </div>
              </div>
              <ControlesFilaLista
                nombre={aroma.nombre}
                editarHref={`/panel/ajustes/aromas/${aroma.id}`}
                esPrimero={i === 0}
                esUltimo={i === lista.length - 1}
                estaActivo={aroma.activo}
                onSubir={moverAroma.bind(null, aroma.id, -1)}
                onBajar={moverAroma.bind(null, aroma.id, 1)}
                onAlternarEstado={cambiarEstadoAroma.bind(
                  null,
                  aroma.id,
                  !aroma.activo,
                )}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
