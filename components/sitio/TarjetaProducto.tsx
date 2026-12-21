import Link from "next/link";
import { formatoPesos } from "@/lib/negocio/dinero";
import type { ProductoSitio } from "@/lib/sitio/datos";
import { FotoProducto } from "./FotoProducto";
import styles from "./catalogo.module.css";

export function TarjetaProducto({
  producto,
  aromaId,
}: {
  producto: ProductoSitio;
  aromaId?: number;
}) {
  const href = `/catalogo/${producto.slug}${aromaId ? `?aroma=${aromaId}` : ""}`;
  const cartel =
    producto.stock <= 0
      ? producto.sinStock === "agotado"
        ? "Agotado"
        : "Por encargo"
      : null;
  const etiqueta = [producto.colecciones[0], producto.tipo]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link className={styles.tarjeta} href={href}>
      <div className={styles.marcoFoto}>
        <FotoProducto
          foto={producto.fotos[0]}
          nombre={producto.nombre}
          className={styles.foto}
          sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
        />
        {cartel ? <i>{cartel}</i> : null}
        <em>Ver y pedir</em>
      </div>
      <small>{etiqueta}</small>
      <h3>{producto.nombre}</h3>
      <b>{formatoPesos(producto.precioVenta)}</b>
    </Link>
  );
}
