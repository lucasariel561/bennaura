export { esErrorDuplicado } from "@/lib/negocio/listas";

export async function conReintento<T>(
  fn: () => Promise<T>,
  esDuplicado: (e: unknown) => boolean,
  intentos = 3,
): Promise<T> {
  if (!Number.isInteger(intentos) || intentos < 1) {
    throw new Error("La cantidad de intentos debe ser al menos 1.");
  }

  let ultimoError: unknown;
  for (let intento = 1; intento <= intentos; intento++) {
    try {
      return await fn();
    } catch (error) {
      ultimoError = error;
      if (!esDuplicado(error) || intento === intentos) {
        throw error;
      }
    }
  }

  throw ultimoError;
}
