import { describe, expect, it } from "vitest";
import {
  armarHistorialCliente,
  esTelefonoWhatsAppValido,
  etiquetaEstadoVenta,
  resumirComprasCliente,
  tieneTelefonoRepetido,
  validarCliente,
} from "@/lib/negocio/clientes";

describe("validarCliente", () => {
  it("exige nombre y convierte teléfono y notas vacíos en null", () => {
    expect(
      validarCliente({
        nombre: "  Cliente Ejemplo  ",
        telefono: "   ",
        notas: "  ",
      }),
    ).toEqual({
      ok: true,
      datos: {
        nombre: "Cliente Ejemplo",
        telefono: null,
        notas: null,
      },
    });

    expect(
      validarCliente({
        nombre: "Cliente Ejemplo",
        telefono: " 261 555-1234 ",
        notas: " Prefiere entrega de tarde ",
      }),
    ).toEqual({
      ok: true,
      datos: {
        nombre: "Cliente Ejemplo",
        telefono: "261 555-1234",
        notas: "Prefiere entrega de tarde",
      },
    });

    expect(
      validarCliente({ nombre: "   ", telefono: "", notas: "" }).ok,
    ).toBe(false);
  });
});

describe("esTelefonoWhatsAppValido", () => {
  it("acepta celulares argentinos en distintos formatos y números internacionales con +", () => {
    expect(esTelefonoWhatsAppValido("261 555-1234")).toBe(true);
    expect(esTelefonoWhatsAppValido("+54 9 261 555 1234")).toBe(true);
    expect(esTelefonoWhatsAppValido("0261 15 555-1234")).toBe(true);
    expect(esTelefonoWhatsAppValido("15 555-1234")).toBe(true);
    expect(esTelefonoWhatsAppValido("+56 9 5555 1234")).toBe(true);
  });

  it("rechaza teléfonos vacíos, sin característica o inválidos", () => {
    expect(esTelefonoWhatsAppValido(null)).toBe(false);
    expect(esTelefonoWhatsAppValido("")).toBe(false);
    expect(esTelefonoWhatsAppValido("   ")).toBe(false);
    expect(esTelefonoWhatsAppValido("sin teléfono")).toBe(false);
    expect(esTelefonoWhatsAppValido("1234")).toBe(false);
    expect(esTelefonoWhatsAppValido("555-1234")).toBe(false);
    expect(esTelefonoWhatsAppValido("261555123456")).toBe(false);
  });
});

describe("tieneTelefonoRepetido", () => {
  const existentes = [
    { id: 1, telefono: "261 555-1234" },
    { id: 2, telefono: null },
  ];

  it("detecta cuando otro cliente tiene el mismo teléfono normalizado sin bloquear al propio", () => {
    expect(
      tieneTelefonoRepetido(existentes, {
        id: null,
        telefono: "+54 9 261 555 1234",
      }),
    ).toBe(true);

    expect(
      tieneTelefonoRepetido(existentes, {
        id: 1,
        telefono: "0261 15 555-1234",
      }),
    ).toBe(false);

    expect(
      tieneTelefonoRepetido(existentes, {
        id: null,
        telefono: null,
      }),
    ).toBe(false);

    expect(
      tieneTelefonoRepetido(existentes, {
        id: null,
        telefono: "261 555-9999",
      }),
    ).toBe(false);
  });
});

describe("armarHistorialCliente y resumirComprasCliente", () => {
  const ventas = [
    { id: 10, nPedido: 12, fecha: "2026-11-10", estado: "entregado" as const },
    { id: 11, nPedido: 18, fecha: "2026-12-05", estado: "pendiente" as const },
    { id: 12, nPedido: 22, fecha: "2026-12-19", estado: "cancelado" as const },
  ];

  const items = [
    { ventaId: 10, cantidad: 2, precioUnitario: 5000 },
    { ventaId: 10, cantidad: 1, precioUnitario: 15000 },
    { ventaId: 11, cantidad: 3, precioUnitario: 9000 },
    { ventaId: 12, cantidad: 1, precioUnitario: 10000 },
  ];

  it("incluye las canceladas en el historial y calcula el total como suma de cantidad por precioUnitario", () => {
    const historial = armarHistorialCliente(ventas, items);
    expect(historial).toEqual([
      {
        id: 12,
        nPedido: 22,
        fecha: "2026-12-19",
        estado: "cancelado",
        total: 10000,
      },
      {
        id: 11,
        nPedido: 18,
        fecha: "2026-12-05",
        estado: "pendiente",
        total: 27000,
      },
      {
        id: 10,
        nPedido: 12,
        fecha: "2026-11-10",
        estado: "entregado",
        total: 25000,
      },
    ]);
  });

  it("excluye las ventas canceladas de la cantidad de compras y de la última compra", () => {
    expect(resumirComprasCliente(ventas)).toEqual({
      cantidadCompras: 2,
      ultimaCompra: "2026-12-05",
    });

    expect(
      resumirComprasCliente([
        { id: 12, nPedido: 22, fecha: "2026-12-19", estado: "cancelado" },
      ]),
    ).toEqual({
      cantidadCompras: 0,
      ultimaCompra: null,
    });
  });

  it("devuelve las etiquetas visibles de los estados de venta", () => {
    expect(etiquetaEstadoVenta("pago_recibido")).toBe("Pago recibido");
    expect(etiquetaEstadoVenta("cancelado")).toBe("Cancelado");
  });
});
