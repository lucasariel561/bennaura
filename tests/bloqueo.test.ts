import { describe, expect, it } from "vitest";
import { evaluarIntento } from "@/lib/auth/bloqueo";

describe("evaluarIntento (bloqueo de login)", () => {
  it("cuenta fallos, bloquea 15 minutos al 5.º fallo seguido y reinicia al acertar", () => {
    const t = new Date("2026-12-20T12:00:00Z");

    expect(evaluarIntento({ fallos: 3, bloqueadoHasta: null }, false, t)).toEqual(
      {
        permitido: false,
        fallos: 4,
        bloqueadoHasta: null,
      }
    );

    expect(
      evaluarIntento({ fallos: 4, bloqueadoHasta: null }, false, t)
        .bloqueadoHasta
    ).toEqual(new Date("2026-12-20T12:15:00Z"));

    // bloqueada: aunque la clave sea correcta, no entra
    expect(
      evaluarIntento(
        { fallos: 5, bloqueadoHasta: new Date("2026-12-20T12:10:00Z") },
        true,
        t
      ).permitido
    ).toBe(false);

    // pasó el bloqueo y acierta: entra y se reinicia
    expect(
      evaluarIntento(
        { fallos: 5, bloqueadoHasta: new Date("2026-12-20T11:59:00Z") },
        true,
        t
      )
    ).toEqual({
      permitido: true,
      fallos: 0,
      bloqueadoHasta: null,
    });
  });
});
