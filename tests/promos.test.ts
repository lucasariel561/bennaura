import { describe, expect, it } from "vitest";
import { hoyMendoza } from "@/lib/negocio/dinero";
import { aplicarPromo, promoVigente, type Promo } from "@/lib/negocio/promos";

describe("promociones: vigencia y aplicación", () => {
  const base = {
    id: 1,
    activa: true,
    desde: "2026-12-01",
    hasta: "2026-12-24",
    productoIds: [1, 2],
  };

  it("verifica vigencia inclusiva según fecha de Mendoza y estado activa", () => {
    const combo: Promo = {
      ...base,
      tipo: "combo",
      precio: 18000,
      porcentaje: null,
    };

    expect(promoVigente(combo, "2026-12-01")).toBe(true);
    expect(promoVigente(combo, "2026-12-24")).toBe(true);
    expect(promoVigente(combo, "2026-12-25")).toBe(false);
    expect(promoVigente(combo, "2026-11-30")).toBe(false);
    expect(promoVigente({ ...combo, activa: false }, "2026-12-10")).toBe(false);

    // 2026-12-25 02:30 UTC todavía es 24/12 (23:30) en Mendoza: la promo que vence el 24 sigue vigente
    expect(
      promoVigente(combo, hoyMendoza(new Date("2026-12-25T02:30:00Z")))
    ).toBe(true);
    // 1 hora después (03:30 UTC = 00:30 del 25/12 en Mendoza): ya venció
    expect(
      promoVigente(combo, hoyMendoza(new Date("2026-12-25T03:30:00Z")))
    ).toBe(false);
  });

  it("reparte el precio de un combo proporcional al precio de lista y manda el resto del redondeo a la última línea", () => {
    const lista = new Map([
      [1, 15000],
      [2, 5000],
    ]);

    expect(
      aplicarPromo(
        [
          { productoId: 1, cantidad: 1, precioUnitario: 15000 },
          { productoId: 2, cantidad: 1, precioUnitario: 5000 },
        ],
        { ...base, tipo: "combo", precio: 18000, porcentaje: null },
        lista
      )
    ).toEqual([
      { productoId: 1, cantidad: 1, precioUnitario: 13500 },
      { productoId: 2, cantidad: 1, precioUnitario: 4500 },
    ]);

    // Redondeo inexacto (3 productos de $5.000 en combo a $10.000 → 3333 + 3333 + 3334 = 10000)
    const listaTres = new Map([
      [1, 5000],
      [2, 5000],
      [3, 5000],
    ]);
    expect(
      aplicarPromo(
        [
          { productoId: 1, cantidad: 1, precioUnitario: 5000 },
          { productoId: 2, cantidad: 1, precioUnitario: 5000 },
          { productoId: 3, cantidad: 1, precioUnitario: 5000 },
        ],
        {
          ...base,
          productoIds: [1, 2, 3],
          tipo: "combo",
          precio: 10000,
          porcentaje: null,
        },
        listaTres
      )
    ).toEqual([
      { productoId: 1, cantidad: 1, precioUnitario: 3333 },
      { productoId: 2, cantidad: 1, precioUnitario: 3333 },
      { productoId: 3, cantidad: 1, precioUnitario: 3334 },
    ]);
  });

  it("aplica el combo a un solo juego y divide en dos líneas cuando cantidad > 1", () => {
    const lista = new Map([
      [1, 15000],
      [2, 5000],
    ]);
    expect(
      aplicarPromo(
        [
          { productoId: 1, cantidad: 2, precioUnitario: 15000 },
          { productoId: 2, cantidad: 1, precioUnitario: 5000 },
        ],
        {
          id: 1,
          activa: true,
          desde: "2026-12-01",
          hasta: "2026-12-24",
          productoIds: [1, 2],
          tipo: "combo",
          precio: 18000,
          porcentaje: null,
        },
        lista
      )
    ).toEqual([
      { productoId: 1, cantidad: 1, precioUnitario: 13500 },
      { productoId: 1, cantidad: 1, precioUnitario: 15000 },
      { productoId: 2, cantidad: 1, precioUnitario: 4500 },
    ]);
  });

  it("aplica descuento porcentual solo a productos incluidos redondeando a $10", () => {
    const lista = new Map([
      [1, 15000],
      [2, 5000],
      [3, 9000],
    ]);

    expect(
      aplicarPromo(
        [
          { productoId: 1, cantidad: 2, precioUnitario: 15000 },
          { productoId: 3, cantidad: 1, precioUnitario: 9000 },
        ],
        { ...base, tipo: "descuento", precio: null, porcentaje: 10 },
        lista
      )
    ).toEqual([
      { productoId: 1, cantidad: 2, precioUnitario: 13500 },
      { productoId: 3, cantidad: 1, precioUnitario: 9000 },
    ]);
  });
});
