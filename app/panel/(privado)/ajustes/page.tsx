import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { getAjustes, getColeccionesVisibles } from "@/lib/sitio/datos";
import { guardarContacto } from "./actions";
import { CampoWhatsApp } from "./CampoWhatsApp";

export const metadata: Metadata = { title: "Ajustes — Panel Benn Aura" };

const LISTAS_CONFIGURABLES = [
  {
    href: "/panel/ajustes/tipos",
    titulo: "Tipos",
    bajada: "Categorías de productos que ordenan el catálogo.",
  },
  {
    href: "/panel/ajustes/aromas",
    titulo: "Aromas",
    bajada: "Fragancias, su personalidad y el color de cada tira.",
  },
  {
    href: "/panel/ajustes/colecciones",
    titulo: "Colecciones",
    bajada: "Agrupaciones del catálogo con su descripción y fotos.",
  },
  {
    href: "/panel/ajustes/medios-de-pago",
    titulo: "Medios de pago",
    bajada: "Opciones disponibles para abonar los pedidos.",
  },
  {
    href: "/panel/ajustes/zonas",
    titulo: "Zonas de entrega",
    bajada: "Lugares de entrega o retiro y su costo opcional.",
  },
] as const;

export default async function AjustesPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; error?: string }>;
}) {
  const [{ aviso, error }, ajustes, colecciones] = await Promise.all([
    searchParams,
    getAjustes(),
    getColeccionesVisibles(),
  ]);

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Ajustes</h1>
          <p>Listas configurables, datos y textos que se ven en el sitio.</p>
        </div>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}
      {error ? (
        <p className={comun.errorAlerta} role="alert">
          {error}
        </p>
      ) : null}

      <section aria-labelledby="titulo-listas">
        <h2 id="titulo-listas" className={comun.subtituloSeccion}>
          Listas
        </h2>
        <div className={comun.tarjetasAjustes}>
          {LISTAS_CONFIGURABLES.map((lista) => (
            <Link
              key={lista.href}
              className={comun.tarjetaAjuste}
              href={lista.href}
            >
              <b>{lista.titulo}</b>
              <span>{lista.bajada}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="titulo-contacto">
        <h2 id="titulo-contacto" className={comun.subtituloSeccion}>
          Portada, contacto y textos
        </h2>
        <form action={guardarContacto} className={comun.form}>
          <label style={{ gridColumn: "1 / -1" }}>
            Colección de la temporada
            <select
              name="portada_coleccion"
              defaultValue={ajustes.portada_coleccion ?? ""}
            >
              <option value="">Ninguna (foto del primer producto)</option>
              {colecciones.map((coleccion) => (
                <option key={coleccion.id} value={coleccion.id}>
                  {coleccion.nombre}
                </option>
              ))}
            </select>
            <span>
              La portada del sitio muestra la primera foto de esta colección. La
              foto se cambia en Colecciones.
            </span>
          </label>
          <CampoWhatsApp inicial={ajustes.whatsapp_numero ?? ""} />
          <label>
            Instagram
            <input
              name="instagram"
              defaultValue={ajustes.instagram ?? ""}
              placeholder="benn.aura"
            />
            <span>Sin la @.</span>
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Nuestra esencia
            <textarea
              name="pie_esencia"
              rows={6}
              defaultValue={ajustes.pie_esencia ?? ""}
              placeholder="Quiénes son, cómo nace cada vela…"
            />
            <span>
              Se ve en la página Nuestra esencia. Los saltos de línea se
              respetan.
            </span>
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            Medios de pago (texto extra)
            <textarea
              name="pie_medios_pago"
              rows={4}
              defaultValue={ajustes.pie_medios_pago ?? ""}
              placeholder="Por ejemplo: alias para transferir, si hay recargo…"
            />
            <span>Va debajo de la lista de medios de pago.</span>
          </label>
          <button className={comun.boton}>Guardar</button>
        </form>
      </section>
    </div>
  );
}
