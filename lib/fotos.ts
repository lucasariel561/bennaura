import { del, put } from "@vercel/blob";
import { slugificar } from "@/lib/negocio/texto";

export { MAX_BYTES_FOTO, TIPOS_FOTO, validarFoto } from "@/lib/fotos-reglas";

// Sube la foto con un nombre legible y un sufijo al azar para que nunca se pise otra.
export async function subirFoto(
  archivo: File,
  carpeta: string,
  nombre: string,
): Promise<string> {
  const extension =
    archivo.type === "image/png"
      ? "png"
      : archivo.type === "image/webp"
        ? "webp"
        : "jpg";
  const resultado = await put(
    `${carpeta}/${slugificar(nombre) || "foto"}.${extension}`,
    archivo,
    {
      access: "public",
      addRandomSuffix: true,
      contentType: archivo.type,
    },
  );
  return resultado.url;
}

export async function borrarFoto(url: string): Promise<void> {
  await del(url);
}
