const MAX_FALLOS = 5;
const MINUTOS_BLOQUEO = 15;

export function evaluarIntento(
  estado: { fallos: number; bloqueadoHasta: Date | null },
  ok: boolean,
  ahora: Date
): { permitido: boolean; fallos: number; bloqueadoHasta: Date | null } {
  if (estado.bloqueadoHasta && estado.bloqueadoHasta > ahora) {
    return {
      permitido: false,
      fallos: estado.fallos,
      bloqueadoHasta: estado.bloqueadoHasta,
    };
  }

  if (ok) {
    return {
      permitido: true,
      fallos: 0,
      bloqueadoHasta: null,
    };
  }

  const fallosPrevios =
    estado.bloqueadoHasta && estado.bloqueadoHasta <= ahora ? 0 : estado.fallos;
  const fallos = fallosPrevios + 1;
  const bloqueadoHasta =
    fallos >= MAX_FALLOS
      ? new Date(ahora.getTime() + MINUTOS_BLOQUEO * 60 * 1000)
      : null;

  return {
    permitido: false,
    fallos,
    bloqueadoHasta,
  };
}
