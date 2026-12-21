import { asc, isNotNull } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { ControlesFilaLista } from "@/components/panel/ControlesFilaLista";
import { db } from "@/lib/db";
import { colecciones, fotos } from "@/lib/db/schema";
import { cambiarVisibilidadColeccion, moverColeccion } from "./actions";

export const metadata: Metadata = { title: "Colecciones — Panel Benn Aura" };

export default async function ColeccionesPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ aviso }, lista, listaFotos] = await Promise.all([
    searchParams,
    db
      .select()
      .from(colecciones)
      .orderBy(
        asc(colecciones.orden),
        asc(colecciones.nombre),
        asc(colecciones.id),
      ),
    db
      .select({
        coleccionId: fotos.coleccionId,
        url: fotos.url,
      })
      .from(fotos)
      .where(isNotNull(fotos.coleccionId))
      .orderBy(asc(fotos.orden), asc(fotos.id)),
  ]);

  const portadas = new Map<number, string>();
  const conteoFotos = new Map<number, number>();
  for (const foto of listaFotos) {
    if (foto.coleccionId !== null) {
      if (!portadas.has(foto.coleccionId)) {
        portadas.set(foto.coleccionId, foto.url);
      }
      conteoFotos.set(
        foto.coleccionId,
        (conteoFotos.get(foto.coleccionId) ?? 0) + 1,
      );
    }
  }

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes">
        ← Ajustes
      </Link>
      <header>
        <div>
          <h1>Colecciones</h1>
          <p>Agrupaciones de productos con su descripción y fotos propias.</p>
        </div>
        <Link className={comun.boton} href="/panel/ajustes/colecciones/nuevo">
          Nueva colección
        </Link>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      {lista.length === 0 ? (
        <p className={comun.vacio}>Todavía no cargaste colecciones.</p>
      ) : (
        <ul className={comun.listaFilas}>
          {lista.map((coleccion, i) => {
            const portada = portadas.get(coleccion.id);
            const cantidadFotos = conteoFotos.get(coleccion.id) ?? 0;
            const resumenFotos =
              cantidadFotos === 1 ? "1 foto" : `${cantidadFotos} fotos`;

            return (
              <li
                key={coleccion.id}
                className={`${comun.filaItem} ${!coleccion.visible ? comun.filaItemInactiva : ""}`}
              >
                <div className={comun.filaPrincipal}>
                  {portada ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className={comun.miniaturaLista}
                      src={portada}
                      alt=""
                    />
                  ) : (
                    <span
                      className={comun.sinFotoLista}
                      aria-label="Sin foto propia"
                    />
                  )}
                  <div className={comun.filaTexto}>
                    <div className={comun.filaTitulo}>
                      <span>{coleccion.nombre}</span>
                      <span
                        className={
                          coleccion.visible
                            ? comun.estadoActivo
                            : comun.estadoInactivo
                        }
                      >
                        {coleccion.visible ? "Visible" : "Oculta"}
                      </span>
                    </div>
                    <small className={comun.filaDetalle}>
                      {coleccion.descripcion
                        ? `${coleccion.descripcion} · ${resumenFotos}`
                        : `Sin descripción · ${resumenFotos}`}
                    </small>
                  </div>
                </div>
                <ControlesFilaLista
                  nombre={coleccion.nombre}
                  editarHref={`/panel/ajustes/colecciones/${coleccion.id}`}
                  esPrimero={i === 0}
                  esUltimo={i === lista.length - 1}
                  estaActivo={coleccion.visible}
                  etiquetaDesactivar="Ocultar"
                  etiquetaActivar="Mostrar"
                  onSubir={moverColeccion.bind(null, coleccion.id, -1)}
                  onBajar={moverColeccion.bind(null, coleccion.id, 1)}
                  onAlternarEstado={cambiarVisibilidadColeccion.bind(
                    null,
                    coleccion.id,
                    !coleccion.visible,
                  )}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
