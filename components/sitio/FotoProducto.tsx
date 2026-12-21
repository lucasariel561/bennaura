import Image from "next/image";

// Foto de un producto o, si todavía no tiene, el fondo cálido del boceto.
export function FotoProducto({
  foto,
  nombre,
  className,
  sizes,
  prioridad = false,
}: {
  foto: { url: string; alt: string } | undefined;
  nombre: string;
  className: string;
  sizes: string;
  prioridad?: boolean;
}) {
  return (
    <div className={className}>
      {foto ? (
        <Image
          src={foto.url}
          alt={foto.alt || nombre}
          fill
          sizes={sizes}
          priority={prioridad}
          style={{ objectFit: "cover" }}
        />
      ) : null}
    </div>
  );
}
