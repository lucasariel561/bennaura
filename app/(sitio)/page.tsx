import Link from "next/link";
import { CajaRegalo } from "@/components/sitio/CajaRegalo";
import { Candelario } from "@/components/sitio/Candelario";
import { Destacadas } from "@/components/sitio/Destacadas";
import { FotoProducto } from "@/components/sitio/FotoProducto";
import styles from "@/components/sitio/inicio.module.css";
import sitio from "@/components/sitio/sitio.module.css";
import { formatoPesos } from "@/lib/negocio/dinero";
import {
  getAjustes,
  getAromas,
  getColeccionesConFotos,
  getProductos,
  getTipos,
} from "@/lib/sitio/datos";

// Red de seguridad: además, el panel regenera el sitio cada vez que guardan algo.
export const revalidate = 3600;

export default async function InicioPage() {
  const [tipos, aromas, productos, ajustes, colecciones] = await Promise.all([
    getTipos(),
    getAromas(),
    getProductos(),
    getAjustes(),
    getColeccionesConFotos(),
  ]);

  const tipoIntencion = tipos.find((t) => t.slug === "velas-con-intencion");
  const tipoBoxes = tipos.find((t) => t.slug === "boxes-y-regalos");
  const intencion = productos
    .filter((p) => p.tipoId === tipoIntencion?.id)
    .slice(0, 4);
  const boxes = productos.filter((p) => p.tipoId === tipoBoxes?.id).slice(0, 3);

  // La foto grande sale de la colección de la temporada, elegida en Ajustes.
  const temporada = colecciones.find(
    (c) => String(c.id) === ajustes.portada_coleccion && c.fotos.length > 0,
  );
  const principal = temporada ?? productos.find((p) => p.fotos.length > 0);

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroTexto}>
          <h1>El arte de crear momentos.</h1>
          <p className={styles.linea}>Aromas · Intenciones · Regalos</p>
          <p className={styles.bajada}>
            Velas artesanales creadas para acompañar tus espacios, despertar
            emociones y transformar pequeños momentos en experiencias
            especiales.
          </p>
          <div>
            <Link className={sitio.boton} href="/catalogo">
              Explorá Benn Aura
            </Link>
          </div>
        </div>
        <FotoProducto
          foto={principal?.fotos[0]}
          nombre={principal?.nombre ?? ""}
          className={`${styles.foto} ${styles.heroFoto}`}
          sizes="(max-width: 860px) 100vw, 55vw"
          prioridad
        />
      </section>

      <Destacadas colecciones={colecciones} />

      <section className={styles.seccion}>
        <div className={styles.titulo}>
          <h2>Explorá Benn Aura</h2>
          <Link href="/catalogo">Ver todo el catálogo</Link>
        </div>
        <div className={styles.cats}>
          {tipos.map((tipo) => {
            const portada = productos.find(
              (p) => p.tipoId === tipo.id && p.fotos.length > 0,
            );
            return (
              <Link
                key={tipo.id}
                className={styles.cat}
                href={`/catalogo?tipo=${tipo.id}`}
              >
                <FotoProducto
                  foto={portada?.fotos[0]}
                  nombre={tipo.nombre}
                  className={styles.foto}
                  sizes="(max-width: 860px) 50vw, 25vw"
                />
                <b>{tipo.nombre}</b>
              </Link>
            );
          })}
        </div>
      </section>

      {intencion.length > 0 && tipoIntencion ? (
        <section className={`${styles.seccion} ${styles.seccionCrema}`}>
          <div className={styles.titulo}>
            <div>
              <h2>Velas con intención</h2>
              <p>Cada una guarda un deseo. Elegí la tuya y encendela.</p>
            </div>
            <Link href={`/catalogo?tipo=${tipoIntencion.id}`}>Ver todas</Link>
          </div>
          <Candelario
            velas={intencion.map((p) => ({
              nombre: p.nombre,
              href: `/catalogo/${p.slug}`,
            }))}
          />
        </section>
      ) : null}

      {boxes.length > 0 && tipoBoxes ? (
        <section className={styles.seccion}>
          <div className={styles.titulo}>
            <div>
              <h2>Boxes y regalos</h2>
              <p>Abrí cada caja para ver qué trae.</p>
            </div>
            <Link href={`/catalogo?tipo=${tipoBoxes.id}`}>Ver boxes</Link>
          </div>
          <CajaRegalo
            cajas={boxes.map((p) => ({
              nombre: p.nombre,
              trae: p.loQueTrae.split("\n")[0].trim() || p.descripcion,
              precio: formatoPesos(p.precioVenta),
              href: `/catalogo/${p.slug}`,
            }))}
          />
        </section>
      ) : null}

      {aromas.length > 0 ? (
        <section className={`${styles.seccion} ${styles.seccionCrema}`}>
          <div className={styles.titulo}>
            <div>
              <h2>Encontrá tu aroma.</h2>
              <p>
                Cada fragancia tiene una personalidad. Elegí la que acompañe tu
                momento.
              </p>
            </div>
          </div>
          <div className={styles.aromas}>
            {aromas.map((aroma) => (
              <Link key={aroma.id} href={`/catalogo?aroma=${aroma.id}`}>
                <span
                  className={styles.punto}
                  style={{ "--c": aroma.color } as React.CSSProperties}
                  aria-hidden="true"
                />
                {aroma.nombre}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
