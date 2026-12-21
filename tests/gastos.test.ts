import { describe, expect, it } from "vitest";
import {
  resolverCategoria,
  sugerirCategorias,
  validarGasto,
} from "@/lib/negocio/gastos";

describe("validarGasto", () => {
  it("valida fecha, concepto, categoría y monto mayor a 0", () => {
    expect(
      validarGasto({
        fecha: "2026-12-21",
        concepto: "  Publicidad Instagram  ",
        categoria: "  Marketing ",
        monto: "15000",
      }),
    ).toEqual({
      ok: true,
      datos: {
        fecha: "2026-12-21",
        concepto: "Publicidad Instagram",
        categoria: "Marketing",
        monto: 15000,
      },
    });
  });

  it("rechaza montos en 0, negativos, texto inválido o campos vacíos", () => {
    expect(
      validarGasto({
        fecha: "2026-12-21",
        concepto: "Flete",
        categoria: "Envíos",
        monto: "0",
      }).ok,
    ).toBe(false);

    expect(
      validarGasto({
        fecha: "2026-12-21",
        concepto: "Flete",
        categoria: "Envíos",
        monto: "-500",
      }).ok,
    ).toBe(false);

    expect(
      validarGasto({
        fecha: "2026-12-21",
        concepto: "   ",
        categoria: "Envíos",
        monto: "1000",
      }).ok,
    ).toBe(false);

    expect(
      validarGasto({
        fecha: "2026-12-21",
        concepto: "Flete",
        categoria: "   ",
        monto: "1000",
      }).ok,
    ).toBe(false);
  });
});

describe("límites del monto", () => {
  const base = { fecha: "2026-12-21", concepto: "Flete", categoria: "Envíos" };

  it("no toma 15.000 como 15 ni acepta montos que no entran en la base", () => {
    expect(validarGasto({ ...base, monto: "15.000" }).ok).toBe(false);
    expect(validarGasto({ ...base, monto: "10000000000" }).ok).toBe(false);
    expect(validarGasto({ ...base, monto: "1500,50" })).toMatchObject({
      ok: true,
      datos: { monto: 1500.5 },
    });
  });
});

describe("resolverCategoria y sugerirCategorias", () => {
  it("reutiliza la categoría existente aunque cambien mayúsculas, tildes o espacios", () => {
    const existentes = ["Envíos", "Feria", "Servicios"];
    expect(resolverCategoria("envios ", existentes)).toBe("Envíos");
    expect(resolverCategoria("  ENVÍOS", existentes)).toBe("Envíos");
    expect(resolverCategoria("  feria  ", existentes)).toBe("Feria");
    expect(resolverCategoria("  Diseño   gráfico ", existentes)).toBe(
      "Diseño gráfico",
    );
  });

  it("deduplica y ordena sugerencias alfabéticamente", () => {
    expect(
      sugerirCategorias(["Servicios", "Envíos", "envios ", "Feria"]),
    ).toEqual(["Envíos", "Feria", "Servicios"]);
  });
});
