import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { ControlesFilaLista } from "@/components/panel/ControlesFilaLista";
import { db } from "@/lib/db";
import { mediosPago } from "@/lib/db/schema";
import { cambiarEstadoMedioPago, moverMedioPago } from "./actions";

export const metadata: Metadata = {
  title: "Medios de pago — Panel Benn Aura",
};

export default async function MediosPagoPanelPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ aviso }, lista] = await Promise.all([
    searchParams,
    db
      .select()
      .from(mediosPago)
      .orderBy(
        asc(mediosPago.orden),
        asc(mediosPago.nombre),
        asc(mediosPago.id),
      ),
  ]);

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ajustes">
        ← Ajustes
      </Link>
      <header>
        <div>
          <h1>Medios de pago</h1>
          <p>Opciones que se listan en Medios de pago y al registrar ventas.</p>
        </div>
        <Link
          className={comun.boton}
          href="/panel/ajustes/medios-de-pago/nuevo"
        >
          Nuevo medio de pago
        </Link>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      {lista.length === 0 ? (
        <p className={comun.vacio}>Todavía no cargaste medios de pago.</p>
      ) : (
        <ul className={comun.listaFilas}>
          {lista.map((medio, i) => (
            <li
              key={medio.id}
              className={`${comun.filaItem} ${!medio.activo ? comun.filaItemInactiva : ""}`}
            >
              <div className={comun.filaPrincipal}>
                <div className={comun.filaTexto}>
                  <div className={comun.filaTitulo}>
                    <span>{medio.nombre}</span>
                    <span
                      className={
                        medio.activo
                          ? comun.estadoActivo
                          : comun.estadoInactivo
                      }
                    >
                      {medio.activo ? "Activo" : "Desactivado"}
                    </span>
                  </div>
                </div>
              </div>
              <ControlesFilaLista
                nombre={medio.nombre}
                editarHref={`/panel/ajustes/medios-de-pago/${medio.id}`}
                esPrimero={i === 0}
                esUltimo={i === lista.length - 1}
                estaActivo={medio.activo}
                onSubir={moverMedioPago.bind(null, medio.id, -1)}
                onBajar={moverMedioPago.bind(null, medio.id, 1)}
                onAlternarEstado={cambiarEstadoMedioPago.bind(
                  null,
                  medio.id,
                  !medio.activo,
                )}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
