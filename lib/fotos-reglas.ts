// Reglas de las fotos: las usan el navegador y el servidor.
export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
// Vercel no acepta pedidos de más de 4,5 MB, así que cada foto va sola y hasta 4 MB.
export const MAX_BYTES_FOTO = 4 * 1024 * 1024;

export function validarFoto(tipo: string, bytes: number): string | null {
  if (!TIPOS_FOTO.includes(tipo))
    return "La foto tiene que ser JPG, PNG o WEBP.";
  if (bytes === 0) return "El archivo está vacío.";
  if (bytes > MAX_BYTES_FOTO)
    return "La foto pesa más de 4 MB. Probá con una más chica.";
  return null;
}
