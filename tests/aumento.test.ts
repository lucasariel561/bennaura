import { describe, expect, it } from "vitest";
import {
  armarVistaPreviaAumento,
  calcularPrecioAumentado,
  preciosCoincidenConVistaPrevia,
  validarParametrosAumento,
} from "@/lib/negocio/aumento";

describe("calcularPrecioAumentado", () => {
  it("calcula 15000 + 10 % redondeado a $100 como 16500", () => {
    expect(calcularPrecioAumentado(15000, 10, "100")).toBe(16500);
  });

  it("evita errores de decimales de punto flotante como 10 % de 5500", () => {
    expect(calcularPrecioAumentado(5500, 10, "ninguno")).toBe(6050);
    expect(calcularPrecioAumentado(5500, 10, "10")).toBe(6050);
    expect(calcularPrecioAumentado(5500, 10, "100")).toBe(6100);
  });

  it("nunca deja el precio nuevo menor al actual aunque el redondeo baje", () => {
    // 140 + 1 % = 141,4 → múltiplo de 100 más cercano es 100, pero no puede bajar de 140
    expect(calcularPrecioAumentado(140, 1, "100")).toBe(140);
    // 1040 + 0,5 % = 1045,2 → múltiplo de 100 más cercano es 1000, se mantiene 1040
    expect(calcularPrecioAumentado(1040, 0.5, "100")).toBe(1040);
    // 1004 + 0,05 % = 1004,502 → múltiplo de 10 más cercano es 1000, se mantiene 1004
    expect(calcularPrecioAumentado(1004, 0.05, "10")).toBe(1004);
  });

  it("no modifica productos con precio 0", () => {
    expect(calcularPrecioAumentado(0, 15, "100")).toBe(0);
    expect(calcularPrecioAumentado(0, 50, "ninguno")).toBe(0);
  });

  it("redondea al peso entero cuando es 'ninguno' y al múltiplo más cercano en 10 y 100", () => {
    expect(calcularPrecioAumentado(1000, 12.5, "ninguno")).toBe(1125);
    expect(calcularPrecioAumentado(1001, 10, "ninguno")).toBe(1101);
    expect(calcularPrecioAumentado(1000, 12.4, "10")).toBe(1120);
    expect(calcularPrecioAumentado(1000, 12.6, "10")).toBe(1130);
  });
});

describe("armarVistaPreviaAumento y preciosCoincidenConVistaPrevia", () => {
  it("separa los productos con precio $0 como sin precio y cuenta los que cambian", () => {
    const vista = armarVistaPreviaAumento(
      [
        { id: 1, nombre: "Box Encanto", precioVenta: 15000 },
        { id: 2, nombre: "Vela nueva", precioVenta: 0 },
        { id: 3, nombre: "Vela chica", precioVenta: 140 },
      ],
      1,
      "100",
    );

    expect(vista.sinPrecio).toEqual([
      { id: 2, nombre: "Vela nueva", precioVenta: 0 },
    ]);
    expect(vista.conPrecio).toEqual([
      {
        id: 1,
        nombre: "Box Encanto",
        precioActual: 15000,
        precioNuevo: 15200,
        diferencia: 200,
      },
      {
        id: 3,
        nombre: "Vela chica",
        precioActual: 140,
        precioNuevo: 140,
        diferencia: 0,
      },
    ]);
    expect(vista.cantidadCambian).toBe(1);
  });

  it("detecta cuando cambiaron los precios o la lista de productos desde la vista previa", () => {
    const vistos = [
      { id: 1, precioActual: 15000 },
      { id: 2, precioActual: 5000 },
    ];

    expect(
      preciosCoincidenConVistaPrevia(
        [
          { id: 2, precioVenta: 5000 },
          { id: 1, precioVenta: 15000 },
        ],
        vistos,
      ),
    ).toBe(true);

    // Precio cambiado (por ejemplo por otra pestaña)
    expect(
      preciosCoincidenConVistaPrevia(
        [
          { id: 1, precioVenta: 16500 },
          { id: 2, precioVenta: 5000 },
        ],
        vistos,
      ),
    ).toBe(false);

    // Lista de productos distinta
    expect(
      preciosCoincidenConVistaPrevia([{ id: 1, precioVenta: 15000 }], vistos),
    ).toBe(false);
  });
});

describe("validarParametrosAumento", () => {
  it("acepta porcentajes mayores a 0 hasta 200 con decimales y rechaza fuera de rango", () => {
    expect(
      validarParametrosAumento({
        alcanceTipo: "todos",
        alcanceId: "",
        porcentaje: "12.5",
        redondeo: "100",
      }),
    ).toEqual({
      ok: true,
      datos: {
        alcance: { tipo: "todos" },
        porcentaje: 12.5,
        redondeo: "100",
      },
    });

    expect(
      validarParametrosAumento({
        alcanceTipo: "todos",
        alcanceId: "",
        porcentaje: "0",
        redondeo: "10",
      }).ok,
    ).toBe(false);

    expect(
      validarParametrosAumento({
        alcanceTipo: "todos",
        alcanceId: "",
        porcentaje: "-10",
        redondeo: "10",
      }).ok,
    ).toBe(false);

    expect(
      validarParametrosAumento({
        alcanceTipo: "todos",
        alcanceId: "",
        porcentaje: "200.1",
        redondeo: "10",
      }).ok,
    ).toBe(false);

    expect(
      validarParametrosAumento({
        alcanceTipo: "tipo",
        alcanceId: "",
        porcentaje: "10",
        redondeo: "10",
      }).ok,
    ).toBe(false);
  });
});
