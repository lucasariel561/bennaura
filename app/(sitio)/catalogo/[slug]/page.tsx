import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "@/components/sitio/catalogo.module.css";
import { ElegirAroma } from "@/components/sitio/ElegirAroma";
import { FotoProducto } from "@/components/sitio/FotoProducto";
import { TarjetaProducto } from "@/components/sitio/TarjetaProducto";
import { formatoPesos } from "@/lib/negocio/dinero";
import {
  getAjustes,
  getAromas,
  getProductoPorSlug,
  getProductos,
} from "@/lib/sitio/datos";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ aroma?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const producto = await getProductoPorSlug(slug);
  if (!producto) return { title: "Benn Aura" };

  const descripcion = producto.descripcion || `${producto.tipo} de Benn Aura.`;
  return {
    title: `${producto.nombre} — Benn Aura`,
    description: descripcion,
    openGraph: {
      title: producto.nombre,
      description: `${formatoPesos(producto.precioVenta)} · ${descripcion}`,
      images: producto.fotos[0] ? [producto.fotos[0].url] : undefined,
    },
  };
}

export default async function ProductoPage({ params, searchParams }: Props) {
  const [{ slug }, { aroma }] = await Promise.all([params, searchParams]);
  const producto = await getProductoPorSlug(slug);
  if (!producto) notFound();

  const [aromas, ajustes, parecidos] = await Promise.all([
    getAromas(),
    getAjustes(),
    getProductos({
      tipoId: producto.tipoId,
      excluirId: producto.id,
      limite: 4,
    }),
  ]);

  const trae = producto.loQueTrae
    .split("\n")
    .map((linea) => linea.trim())
    .filter(Boolean);
  const sinStock =
    producto.stock <= 0
      ? producto.sinStock === "agotado"
        ? "Agotado por ahora"
        : "Por encargo"
      : null;

  return (
    <>
      <div className={styles.migas}>
        <Link href="/catalogo">Catálogo</Link> ·{" "}
        <Link href={`/catalogo?tipo=${producto.tipoId}`}>{producto.tipo}</Link>{" "}
        · {producto.nombre}
      </div>

      <div className={styles.ficha}>
        <div>
          <FotoProducto
            foto={producto.fotos[0]}
            nombre={producto.nombre}
            className={styles.grande}
            sizes="(max-width: 860px) 100vw, 55vw"
            prioridad
          />
          {producto.fotos.length > 1 ? (
            <div className={styles.minis}>
              {producto.fotos.slice(1, 5).map((foto) => (
                <div className={styles.mini} key={foto.url}>
                  <Image
                    src={foto.url}
                    alt={foto.alt || producto.nombre}
                    fill
                    sizes="15vw"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className={styles.info}>
          {producto.colecciones.length > 0 ? (
            <small>Colección {producto.colecciones.join(" · ")}</small>
          ) : null}
          <h1>{producto.nombre}</h1>
          <div className={styles.precio}>
            {formatoPesos(producto.precioVenta)}
          </div>
          {sinStock ? <span className={styles.estado}>{sinStock}</span> : null}
          {producto.descripcion ? <p>{producto.descripcion}</p> : null}

          {trae.length > 0 ? (
            <>
              <h2 className={styles.subtitulo}>Lo que trae</h2>
              <ul className={styles.trae}>
                {trae.map((linea) => (
                  <li key={linea}>{linea}</li>
                ))}
              </ul>
            </>
          ) : null}

          <ElegirAroma
            producto={{ nombre: producto.nombre, precio: producto.precioVenta }}
            aromas={aromas}
            aromaInicial={Number(aroma) || undefined}
            numero={ajustes.whatsapp_numero?.trim() ?? ""}
          />
        </div>
      </div>

      {parecidos.length > 0 ? (
        <section className={styles.relacionados}>
          <h2>También te puede gustar</h2>
          <div className={styles.grilla}>
            {parecidos.map((p) => (
              <TarjetaProducto key={p.id} producto={p} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
