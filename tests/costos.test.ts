import { describe, expect, it } from "vitest";
import {
  costoProducto,
  costosPorUnidad,
  precioSugerido,
} from "@/lib/negocio/costos";

describe("costos de receta y precio sugerido", () => {
  it("calcula el costo por unidad desde la compra más reciente e ignora cantidad 0", () => {
    const compras = [
      { insumoId: 1, fecha: "2026-11-01", id: 1, cantidad: 1000, precioTotal: 8000 }, // cera vieja: 8/g
      { insumoId: 1, fecha: "2026-12-01", id: 5, cantidad: 1000, precioTotal: 10000 }, // cera nueva: 10/g
      { insumoId: 1, fecha: "2026-12-01", id: 3, cantidad: 500, precioTotal: 4000 }, // mismo día, id menor: no gana
      { insumoId: 2, fecha: "2026-12-01", id: 4, cantidad: 0, precioTotal: 500 }, // cantidad 0: se ignora
    ];
    const costos = costosPorUnidad(compras);
    expect(costos.get(1)).toBe(10); // la compra más reciente (fecha, y si empata, id)
    expect(costos.has(2)).toBe(false);
  });

  it("calcula el costo del producto y marca los insumos sin compras cargadas", () => {
    const costos = costosPorUnidad([
      { insumoId: 1, fecha: "2026-12-01", id: 5, cantidad: 1000, precioTotal: 10000 },
    ]);

    expect(
      costoProducto([{ insumoId: 1, nombre: "Cera", cantidad: 200 }], costos)
    ).toEqual({ costo: 2000, faltanPrecios: [] });

    expect(
      costoProducto(
        [
          { insumoId: 1, nombre: "Cera", cantidad: 200 },
          { insumoId: 9, nombre: "Pabilo", cantidad: 10 },
        ],
        costos
      )
    ).toEqual({ costo: 2000, faltanPrecios: ["Pabilo"] });
  });

  it("calcula el precio sugerido redondeado hacia arriba a múltiplo de $10 y valida el margen", () => {
    expect(precioSugerido(3990, 0.55)).toBe(8870); // 8866,67 redondeado hacia arriba a múltiplo de 10
    expect(precioSugerido(1000, 0.5)).toBe(2000);
    expect(precioSugerido(200, 0.8)).toBe(1000);
    expect(precioSugerido(1000, 0)).toBe(1000);
    expect(() => precioSugerido(1000, 1)).toThrow();
    expect(() => precioSugerido(1000, -0.1)).toThrow();
  });
});
