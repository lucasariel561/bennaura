import { describe, expect, it } from "vitest";
import {
  agruparCantidadesPorProducto,
  calcularCostoCongelado,
  calcularTotalesLineas,
  deltaStockAlBorrar,
  deltaStockAlCrear,
  deltaStockPorCambioEstado,
  siguienteEstadoVenta,
  validarNuevaVenta,
} from "@/lib/negocio/ventas";

describe("calcularCostoCongelado", () => {
  const costosInsumos = new Map<number, number>([
    [1, 10], // Cera: $10/g
    [2, 50], // Esencia: $50/g
  ]);

  it("devuelve el costo actual de la receta cuando todos los insumos tienen precio", () => {
    expect(
      calcularCostoCongelado(
        [
          { insumoId: 1, nombre: "Cera", cantidad: 200 },
          { insumoId: 2, nombre: "Esencia", cantidad: 10 },
        ],
        costosInsumos,
      ),
    ).toBe(2500);
  });

  it("devuelve null si falta algún precio de insumo o si el producto no tiene receta", () => {
    expect(
      calcularCostoCongelado(
        [
          { insumoId: 1, nombre: "Cera", cantidad: 200 },
          { insumoId: 99, nombre: "Pabilo", cantidad: 10 },
        ],
        costosInsumos,
      ),
    ).toBeNull();

    expect(calcularCostoCongelado([], costosInsumos)).toBeNull();
  });
});

describe("estados y movimientos de stock", () => {
  it("avanza el estado en el orden Pendiente -> Pago recibido -> Enviado -> Entregado", () => {
    expect(siguienteEstadoVenta("pendiente")).toBe("pago_recibido");
    expect(siguienteEstadoVenta("pago_recibido")).toBe("enviado");
    expect(siguienteEstadoVenta("enviado")).toBe("entregado");
    expect(siguienteEstadoVenta("entregado")).toBeNull();
    expect(siguienteEstadoVenta("cancelado")).toBeNull();
  });

  it("descuenta stock al crear salvo que esté cancelada, devuelve al cancelar y vuelve a descontar al reactivar", () => {
    expect(deltaStockAlCrear("pendiente")).toBe(-1);
    expect(deltaStockAlCrear("cancelado")).toBe(0);

    expect(deltaStockPorCambioEstado("pendiente", "pago_recibido")).toBe(0);
    expect(deltaStockPorCambioEstado("pago_recibido", "enviado")).toBe(0);
    expect(deltaStockPorCambioEstado("enviado", "entregado")).toBe(0);

    // Pasar a cancelado devuelve el stock (+1)
    expect(deltaStockPorCambioEstado("pendiente", "cancelado")).toBe(1);
    expect(deltaStockPorCambioEstado("entregado", "cancelado")).toBe(1);

    // Volver de cancelado a otro estado lo descuenta de nuevo (-1)
    expect(deltaStockPorCambioEstado("cancelado", "pendiente")).toBe(-1);
    expect(deltaStockPorCambioEstado("cancelado", "pago_recibido")).toBe(-1);
    expect(deltaStockPorCambioEstado("cancelado", "cancelado")).toBe(0);
  });

  it("devuelve el stock al borrar solo si la venta no estaba cancelada", () => {
    expect(deltaStockAlBorrar("pendiente")).toBe(1);
    expect(deltaStockAlBorrar("entregado")).toBe(1);
    expect(deltaStockAlBorrar("cancelado")).toBe(0);
  });

  it("suma cantidades repetidas de un mismo producto e ignora líneas históricas sin productoId", () => {
    const mapa = agruparCantidadesPorProducto([
      { productoId: 5, cantidad: 1 },
      { productoId: 5, cantidad: 2 },
      { productoId: 8, cantidad: 1 },
      { productoId: null, cantidad: 4 },
    ]);
    expect([...mapa.entries()]).toEqual([
      [5, 3],
      [8, 1],
    ]);
  });
});

describe("calcularTotalesLineas y validarNuevaVenta", () => {
  it("calcula total, ganancia estimada y avisa cuando hay costos incompletos", () => {
    expect(
      calcularTotalesLineas([
        { cantidad: 2, precioUnitario: 10000, costoUnitario: 4000 },
        { cantidad: 1, precioUnitario: 15000, costoUnitario: 6000 },
      ]),
    ).toEqual({
      total: 35000,
      gananciaEstimada: 21000,
      costosIncompletos: false,
    });

    expect(
      calcularTotalesLineas([
        { cantidad: 1, precioUnitario: 15000, costoUnitario: null },
      ]),
    ).toEqual({
      total: 15000,
      gananciaEstimada: 15000,
      costosIncompletos: true,
    });
  });

  it("valida una venta nueva con cliente existente o creado al vuelo", () => {
    const conClienteNuevo = validarNuevaVenta({
      fecha: "2026-12-20",
      modoCliente: "nuevo",
      clienteId: "",
      clienteNombre: "  Cliente Inventado ",
      clienteTelefono: " 261 555-1234 ",
      medioPagoId: "1",
      zonaEntregaId: "",
      promocionId: "",
      estado: "pendiente",
      notas: " Entregar envuelto ",
      lineas: [
        { productoId: 1, aromaId: 2, cantidad: 2, precioUnitario: 15000 },
      ],
    });
    expect(conClienteNuevo).toEqual({
      ok: true,
      datos: {
        fecha: "2026-12-20",
        modoCliente: "nuevo",
        clienteId: null,
        clienteNuevo: {
          nombre: "Cliente Inventado",
          telefono: "261 555-1234",
        },
        medioPagoId: 1,
        zonaEntregaId: null,
        promocionId: null,
        estado: "pendiente",
        notas: "Entregar envuelto",
        lineas: [
          { productoId: 1, aromaId: 2, cantidad: 2, precioUnitario: 15000 },
        ],
      },
    });

    expect(
      validarNuevaVenta({
        fecha: "2026-12-20",
        modoCliente: "nuevo",
        clienteId: "",
        clienteNombre: "   ",
        clienteTelefono: "",
        medioPagoId: "",
        zonaEntregaId: "",
        promocionId: "",
        estado: "pendiente",
        notas: "",
        lineas: [
          { productoId: 1, aromaId: null, cantidad: 1, precioUnitario: 15000 },
        ],
      }).ok,
    ).toBe(false);

    expect(
      validarNuevaVenta({
        fecha: "2026-12-20",
        modoCliente: "existente",
        clienteId: "",
        clienteNombre: "",
        clienteTelefono: "",
        medioPagoId: "",
        zonaEntregaId: "",
        promocionId: "",
        estado: "pendiente",
        notas: "",
        lineas: [],
      }).ok,
    ).toBe(false);
  });
});
