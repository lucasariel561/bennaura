import { describe, expect, it } from "vitest";
import {
  masVendidos,
  porcentajeBarra,
  resumenMes,
  siguienteMes,
  ultimosMeses,
  type VentaConItems,
} from "@/lib/negocio/reportes";

const ventas: VentaConItems[] = [
  {
    fecha: "2026-12-03",
    estado: "entregado",
    items: [
      { nombre: "Vela Bruma", cantidad: 2, precioUnitario: 1000, costoUnitario: 400 },
      { nombre: "Box Calma", cantidad: 1, precioUnitario: 3000, costoUnitario: null },
    ],
  },
  {
    fecha: "2026-12-08",
    estado: "pago_recibido",
    items: [{ nombre: "Vela Bruma", cantidad: 1, precioUnitario: 1000, costoUnitario: 400 }],
  },
  {
    fecha: "2026-12-10",
    estado: "cancelado",
    items: [{ nombre: "No debe sumar", cantidad: 5, precioUnitario: 999, costoUnitario: 100 }],
  },
  {
    fecha: "2026-11-30",
    estado: "pendiente",
    items: [{ nombre: "Vela de noviembre", cantidad: 1, precioUnitario: 2000, costoUnitario: 500 }],
  },
];

describe("reportes del resumen", () => {
  it("calcula el mes sin ventas canceladas, descuenta gastos y avisa costos incompletos", () => {
    expect(
      resumenMes(
        ventas,
        [
          { fecha: "2026-12-05", monto: 300 },
          { fecha: "2026-11-29", monto: 900 },
        ],
        "2026-12"
      )
    ).toEqual({
      ventas: 6000,
      ganancia: 4500,
      pedidos: 2,
      pendientes: 1,
      costosIncompletos: true,
    });
  });

  it("ordena los productos más vendidos por unidades e ignora las ventas canceladas", () => {
    expect(masVendidos(ventas, 2)).toEqual([
      { nombre: "Vela Bruma", unidades: 3 },
      { nombre: "Box Calma", unidades: 1 },
    ]);
  });

  it("arma los últimos 12 meses cruzando el cambio de año sin perder ni repetir meses", () => {
    const meses = ultimosMeses("2026-03", 12);
    expect(meses).toHaveLength(12);
    expect(meses[0]).toBe("2025-04");
    expect(meses[8]).toBe("2025-12");
    expect(meses[9]).toBe("2026-01");
    expect(meses[11]).toBe("2026-03");

    expect(ultimosMeses("2026-12", 12)[0]).toBe("2026-01");
    expect(siguienteMes("2026-12")).toBe("2027-01");
    expect(siguienteMes("2026-03")).toBe("2026-04");
  });

  it("calcula el porcentaje de barra usando valor absoluto para no romper con ganancias negativas", () => {
    expect(porcentajeBarra(0, 10000)).toBe(0);
    expect(porcentajeBarra(5000, 10000)).toBe(50);
    expect(porcentajeBarra(-5000, 10000)).toBe(50);
    expect(porcentajeBarra(15000, 10000)).toBe(100);
    expect(porcentajeBarra(1000, 0)).toBe(0);
  });
});
