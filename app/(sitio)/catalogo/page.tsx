import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/sitio/catalogo.module.css";
import { Destacadas } from "@/components/sitio/Destacadas";
import { TarjetaProducto } from "@/components/sitio/TarjetaProducto";
import {
  getAromas,
  getColeccionesConFotos,
  getProductos,
  getTipos,
} from "@/lib/sitio/datos";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Catálogo — Benn Aura",
  description:
    "Velas artesanales hechas a mano en Mendoza. Elegí la tuya y pedila por WhatsApp.",
};

function numero(valor: string | undefined): number | undefined {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; aroma?: string; coleccion?: string }>;
}) {
  const parametros = await searchParams;
  const tipoId = numero(parametros.tipo);
  const aromaId = numero(parametros.aroma);
  const coleccionId = numero(parametros.coleccion);

  const [tipos, aromas, colecciones, productos] = await Promise.all([
    getTipos(),
    getAromas(),
    getColeccionesConFotos(),
    getProductos({ tipoId, coleccionId }),
  ]);
  const aroma = aromas.find((a) => a.id === aromaId);

  // Arma el link de un filtro de tipo sin perder los otros filtros.
  function linkTipo(id?: number) {
    const query = new URLSearchParams();
    if (id) query.set("tipo", String(id));
    if (aroma) query.set("aroma", String(aroma.id));
    if (coleccionId) query.set("coleccion", String(coleccionId));
    const texto = query.toString();
    return texto ? `/catalogo?${texto}` : "/catalogo";
  }

  return (
    <>
      <div className={styles.cabeza}>
        <h1>Catálogo</h1>
        <p>
          Todo lo que hacemos, a mano y en Mendoza. Tocá una vela para ver qué
          trae y pedirla por WhatsApp.
        </p>
      </div>

      <Destacadas colecciones={colecciones} />

      <div className={styles.cuerpo}>
        <div className={styles.filtros}>
          <nav className={styles.tipos} aria-label="Filtrar por tipo">
            <Link href={linkTipo()} aria-current={!tipoId ? "true" : undefined}>
              Todo
            </Link>
            {tipos.map((tipo) => (
              <Link
                key={tipo.id}
                href={linkTipo(tipo.id)}
                aria-current={tipo.id === tipoId ? "true" : undefined}
              >
                {tipo.nombre}
              </Link>
            ))}
          </nav>

          <form className={styles.desplegables} action="/catalogo">
            {tipoId ? <input type="hidden" name="tipo" value={tipoId} /> : null}
            <select
              name="aroma"
              defaultValue={aroma?.id ?? ""}
              aria-label="Aroma"
            >
              <option value="">Aroma</option>
              {aromas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
            <select
              name="coleccion"
              defaultValue={coleccionId ?? ""}
              aria-label="Colección"
            >
              <option value="">Colección</option>
              {colecciones.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <button className={styles.aplicar}>Aplicar</button>
          </form>
        </div>

        {aroma ? (
          <p className={styles.nota}>
            Todas nuestras velas se pueden pedir con aroma {aroma.nombre}.
          </p>
        ) : null}

        {productos.length === 0 ? (
          <p className={styles.vacio}>
            No hay velas con ese filtro. <Link href="/catalogo">Ver todo</Link>
          </p>
        ) : (
          <div className={styles.grilla}>
            {productos.map((producto) => (
              <TarjetaProducto
                key={producto.id}
                producto={producto}
                aromaId={aroma?.id}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
