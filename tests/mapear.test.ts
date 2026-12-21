import { describe, expect, it } from "vitest";
import {
  agruparPedidos,
  agruparPedidosConInforme,
  claveCliente,
  costoDerivado,
  estadoViejo,
  type FilaVentaVieja,
  recetaDesdeColumnas,
  sonMismaBase,
  verificarTotalesMigracion,
} from "@/lib/migracion/mapear";

function filaBase(parcial: Partial<FilaVentaVieja> = {}): FilaVentaVieja {
  return {
    id: 1,
    fecha: "2026-12-10",
    n_pedido: "1",
    cliente: "Ana Pérez",
    telefono: "261 555-1234",
    producto: "Box Encanto",
    cantidad: 1,
    precio_unitario: 15000,
    total: 15000,
    medio_pago: "Transferencia",
    estado: "⏳ Pendiente",
    entrega: null,
    ganancia: 9000,
    ...parcial,
  };
}

describe("estadoViejo", () => {
  it("cumple todos los casos del plan", () => {
    expect(estadoViejo("✅ Entregado", null)).toBe("entregado");
    expect(estadoViejo("Pagado", null)).toBe("pago_recibido");
    expect(estadoViejo("Cancelado", "Entregado")).toBe("cancelado");
    expect(estadoViejo("Pendiente", "Envío")).toBe("enviado");
    expect(estadoViejo(null, null)).toBe("pendiente");
  });

  it("prioriza el formato nuevo con emoji y respeta el orden en el formato viejo", () => {
    expect(estadoViejo("⏳ Pendiente", "Envío")).toBe("pendiente");
    expect(estadoViejo("💰 Pago recibido", "Entregado")).toBe("pago_recibido");
    expect(estadoViejo("🚚 Enviado", null)).toBe("enviado");
    expect(estadoViejo("❌ Cancelado", "Entregado")).toBe("cancelado");
    expect(estadoViejo("Pendiente", "Entregado")).toBe("entregado");
    expect(estadoViejo("Pagado", "Envío")).toBe("enviado");
  });
});

describe("claveCliente", () => {
  it("normaliza nombre y teléfono para deduplicar clientes", () => {
    expect(claveCliente("  Ana Pérez ", "0261-15-555-1234")).toBe(
      claveCliente("ana pérez", "2615551234"),
    );
    expect(claveCliente("Juan   Gómez", "+54 9 261 555 0000")).toBe(
      claveCliente("juan gomez", "261 555-0000"),
    );
  });
});

describe("recetaDesdeColumnas", () => {
  it("convierte columnas fijas mayores a cero en ítems de receta", () => {
    expect(
      recetaDesdeColumnas({
        gramos_cera: 200,
        gramos_esencia: 0,
        gramos_colorante: 1.5,
        cm_pabilo: 10,
      }),
    ).toEqual([
      { insumo: "Cera", cantidad: 200 },
      { insumo: "Colorante", cantidad: 1.5 },
      { insumo: "Pabilo", cantidad: 10 },
    ]);
  });
});

describe("costoDerivado", () => {
  it("calcula (total - ganancia) / cantidad y devuelve null si falta dato o cantidad es 0", () => {
    expect(costoDerivado(3000, 2200, 1)).toBe(800);
    expect(costoDerivado(3000, 2200, 0)).toBeNull();
    expect(costoDerivado(3000, null, 1)).toBeNull();
    expect(costoDerivado(null, 2200, 1)).toBeNull();
  });

  it("soporta ganancia negativa (venta por debajo del costo)", () => {
    expect(costoDerivado(3000, -500, 1)).toBe(3500);
    expect(costoDerivado(6000, -1000, 2)).toBe(3500);
  });
});

describe("agruparPedidos y agruparPedidosConInforme", () => {
  it("agrupa por n_pedido y renumera los no numéricos o vacíos después del máximo", () => {
    const filasDePrueba: FilaVentaVieja[] = [
      filaBase({ id: 1, n_pedido: "1", producto: "Box Encanto" }),
      filaBase({ id: 2, n_pedido: "1", producto: "Aura Deseos" }),
      filaBase({ id: 3, n_pedido: "2", producto: "Dúo Encanto" }),
      filaBase({ id: 4, n_pedido: "sin-num", producto: "Margarita" }),
    ];

    expect(
      agruparPedidos(filasDePrueba).map((p) => [p.nPedido, p.items.length]),
    ).toEqual([
      [1, 2],
      [2, 1],
      [3, 1],
    ]);

    const conVacio = agruparPedidos([
      filaBase({ id: 10, n_pedido: "5" }),
      filaBase({ id: 11, n_pedido: "" }),
      filaBase({ id: 12, n_pedido: null }),
    ]);
    expect(conVacio.map((p) => p.nPedido)).toEqual([5, 6, 7]);
  });

  it("cuando un pedido mezcla estados activos usa el menos avanzado y lo informa", () => {
    const { pedidos, advertencias } = agruparPedidosConInforme([
      filaBase({ id: 1, n_pedido: "10", estado: "✅ Entregado" }),
      filaBase({ id: 2, n_pedido: "10", estado: "💰 Pago recibido" }),
    ]);

    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].estado).toBe("pago_recibido");
    expect(advertencias.some((a) => a.includes("#10"))).toBe(true);
  });

  it("separa en pedidos distintos cuando mezcla líneas canceladas con activas", () => {
    const { pedidos, advertencias } = agruparPedidosConInforme([
      filaBase({ id: 1, n_pedido: "10", estado: "✅ Entregado" }),
      filaBase({ id: 2, n_pedido: "10", estado: "❌ Cancelado" }),
    ]);

    expect(pedidos).toHaveLength(2);
    expect(pedidos[0].nPedido).toBe(10);
    expect(pedidos[0].estado).toBe("entregado");
    expect(pedidos[1].nPedido).toBe(11);
    expect(pedidos[1].estado).toBe("cancelado");
    expect(advertencias.some((a) => a.includes("#10"))).toBe(true);
  });

  it("separa en pedidos distintos cuando un mismo n_pedido mezcla clientes distintos", () => {
    const { pedidos, advertencias } = agruparPedidosConInforme([
      filaBase({
        id: 1,
        n_pedido: "7",
        cliente: "Ana Pérez",
        telefono: "261 555-1234",
      }),
      filaBase({
        id: 2,
        n_pedido: "7",
        cliente: "Luis Ejemplo",
        telefono: "261 555-9876",
      }),
    ]);

    expect(pedidos).toHaveLength(2);
    expect(pedidos[0].nPedido).toBe(7);
    expect(pedidos[1].nPedido).toBe(8);
    expect(advertencias.some((a) => a.includes("#7"))).toBe(true);
    // El informe nunca incluye nombres ni teléfonos de clientes.
    expect(advertencias.join(" ")).not.toContain("Ana");
    expect(advertencias.join(" ")).not.toContain("555-1234");
  });

  it("une una venta sin teléfono al cliente del mismo nombre solo si hay uno único con ese nombre", () => {
    const casoUnico = agruparPedidosConInforme([
      filaBase({
        id: 1,
        n_pedido: "1",
        cliente: "Ana Pérez",
        telefono: "261 555-1234",
      }),
      filaBase({
        id: 2,
        n_pedido: "2",
        cliente: "ana perez",
        telefono: null,
      }),
    ]);
    expect(casoUnico.clientes).toHaveLength(1);
    expect(casoUnico.pedidos[0].clienteClave).toBe(
      casoUnico.pedidos[1].clienteClave,
    );

    const casoAmbiguo = agruparPedidosConInforme([
      filaBase({
        id: 1,
        n_pedido: "1",
        cliente: "Ana Pérez",
        telefono: "261 555-1111",
      }),
      filaBase({
        id: 2,
        n_pedido: "2",
        cliente: "Ana Pérez",
        telefono: "261 555-2222",
      }),
      filaBase({
        id: 3,
        n_pedido: "3",
        cliente: "Ana Pérez",
        telefono: null,
      }),
    ]);
    expect(casoAmbiguo.clientes).toHaveLength(3);
    expect(casoAmbiguo.pedidos[2].clienteClave).not.toBe(
      casoAmbiguo.pedidos[0].clienteClave,
    );
    expect(casoAmbiguo.pedidos[2].clienteClave).not.toBe(
      casoAmbiguo.pedidos[1].clienteClave,
    );
  });

  it("marca errores bloqueantes si falta fecha o cantidad <= 0, y advierte si total != precio * cantidad", () => {
    const { erroresBloqueantes, problemas } = agruparPedidosConInforme([
      filaBase({ id: 20, fecha: null }),
      filaBase({ id: 21, cantidad: 0 }),
      filaBase({
        id: 22,
        n_pedido: "30",
        cantidad: 2,
        precio_unitario: 5000,
        total: 12000,
      }),
    ]);

    expect(erroresBloqueantes).toHaveLength(2);
    expect(erroresBloqueantes.some((e) => e.includes("id=20"))).toBe(true);
    expect(erroresBloqueantes.some((e) => e.includes("id=21"))).toBe(true);
    expect(problemas.some((p) => p.includes("id=22"))).toBe(true);
  });

  it("informa un total vacío y las fechas o medios de pago distintos en un pedido", () => {
    const { problemas, advertencias } = agruparPedidosConInforme([
      filaBase({ id: 1, n_pedido: "4", total: null }),
      filaBase({
        id: 2,
        n_pedido: "4",
        fecha: "2026-11-30",
        medio_pago: "Efectivo",
      }),
    ]);

    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toContain("id=1");
    expect(advertencias.some((a) => a.includes("fechas distintas"))).toBe(true);
    expect(advertencias.some((a) => a.includes("medios de pago"))).toBe(true);
  });
});

describe("sonMismaBase y verificarTotalesMigracion", () => {
  it("detecta cuando dos URLs apuntan al mismo host y base de datos", () => {
    expect(
      sonMismaBase(
        "mysql://user1:pass1@host.tidbcloud.com:4000/benn_aura?ssl=true",
        "mysql://user2:pass2@host.tidbcloud.com:4000/benn_aura",
      ),
    ).toBe(true);

    expect(
      sonMismaBase(
        "mysql://user:pass@host.tidbcloud.com:4000/benaura_db",
        "mysql://user:pass@host.tidbcloud.com:4000/benn_aura",
      ),
    ).toBe(false);
  });

  it("verifica coincidencia de filas, suma total y suma no cancelada", () => {
    expect(
      verificarTotalesMigracion(
        { filas: 10, sumaTotal: 50000, sumaActivas: 40000 },
        { filas: 10, sumaTotal: 50000, sumaActivas: 40000 },
      ),
    ).toEqual({ ok: true, diferencias: [] });

    const fallo = verificarTotalesMigracion(
      { filas: 10, sumaTotal: 50000, sumaActivas: 40000 },
      { filas: 10, sumaTotal: 48000, sumaActivas: 40000 },
    );
    expect(fallo.ok).toBe(false);
    expect(fallo.diferencias).toHaveLength(1);
  });
});
