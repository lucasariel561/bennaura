import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { ControlesFilaLista } from "@/components/panel/ControlesFilaLista";
import { db } from "@/lib/db";
import { tipos } from "@/lib/db/schema";
import { cambiarEstadoTipo, moverTipo } from "./actions";

export const metadata: Metadata = { title: "Tipos — Panel Benn Aura" };

export default async function TiposPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ aviso }, lista] = await Promise.all([
    searchParams,
    db
      .select()
      .from(tipos)
      .orderBy(asc(tipos.orden), asc(tipos.nombre), asc(tipos.id)),
  ]);

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes">
        ← Ajustes
      </Link>
      <header>
        <div>
          <h1>Tipos</h1>
          <p>
            Categorías para ordenar los productos en el catálogo. Si desactivás
            una, sus productos dejan de verse en el sitio.
          </p>
        </div>
        <Link className={comun.boton} href="/panel/ajustes/tipos/nuevo">
          Nuevo tipo
        </Link>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      {lista.length === 0 ? (
        <p className={comun.vacio}>Todavía no cargaste tipos.</p>
      ) : (
        <ul className={comun.listaFilas}>
          {lista.map((tipo, i) => (
            <li
              key={tipo.id}
              className={`${comun.filaItem} ${!tipo.activo ? comun.filaItemInactiva : ""}`}
            >
              <div className={comun.filaPrincipal}>
                <div className={comun.filaTexto}>
                  <div className={comun.filaTitulo}>
                    <span>{tipo.nombre}</span>
                    <span
                      className={
                        tipo.activo ? comun.estadoActivo : comun.estadoInactivo
                      }
                    >
                      {tipo.activo ? "Activo" : "Desactivado"}
                    </span>
                  </div>
                  <small className={comun.filaDetalle}>{tipo.slug}</small>
                </div>
              </div>
              <ControlesFilaLista
                nombre={tipo.nombre}
                editarHref={`/panel/ajustes/tipos/${tipo.id}`}
                esPrimero={i === 0}
                esUltimo={i === lista.length - 1}
                estaActivo={tipo.activo}
                onSubir={moverTipo.bind(null, tipo.id, -1)}
                onBajar={moverTipo.bind(null, tipo.id, 1)}
                onAlternarEstado={cambiarEstadoTipo.bind(
                  null,
                  tipo.id,
                  !tipo.activo,
                )}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
