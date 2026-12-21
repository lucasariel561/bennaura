// El panel solo existe para quien abrió el link secreto (/llave/<PANEL_SECRETO>).
export const NOMBRE_COOKIE_PUERTA = "puerta";
export const DURACION_PUERTA_SEGUNDOS = 60 * 60 * 24 * 365; // 1 año

function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let distinto = 0;
  for (let i = 0; i < a.length; i++) distinto |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return distinto === 0;
}

// Sin secreto configurado, la puerta queda abierta solo en desarrollo.
export function puertaAbierta(
  llave: string | undefined,
  secreto: string | undefined,
  esProduccion: boolean,
): boolean {
  if (!secreto) return !esProduccion;
  return llave !== undefined && iguales(llave, secreto);
}
