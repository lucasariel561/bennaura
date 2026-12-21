import { z } from "zod";
import type { EstadoVenta } from "@/lib/db/schema";
import { costoProducto, type ItemReceta } from "@/lib/negocio/costos";
import type { ResultadoValidacion } from "@/lib/negocio/listas";

export const ESTADOS_VENTA: readonly EstadoVenta[] = [
  "pendiente",
  "pago_recibido",
  "enviado",
  "entregado",
  "cancelado",
];

export const ESTADOS_NUEVA_VENTA: readonly Exclude<EstadoVenta, "cancelado">[] =
  ["pendiente", "pago_recibido", "enviado", "entregado"];

export type LineaNuevaVenta = {
  productoId: number;
  aromaId: number | null;
  cantidad: number;
  precioUnitario: number;
};

export type DatosNuevaVenta = {
  fecha: string;
  modoCliente: "existente" | "nuevo";
  clienteId: number | null;
  clienteNuevo: { nombre: string; telefono: string | null } | null;
  medioPagoId: number | null;
  zonaEntregaId: number | null;
  promocionId: number | null;
  estado: Exclude<EstadoVenta, "cancelado">;
  notas: string | null;
  lineas: LineaNuevaVenta[];
};

export function calcularCostoCongelado(
  receta: ItemReceta[],
  costosPorInsumo: Map<number, number>,
): number | null {
  const conCantidad = receta.filter((item) => item.cantidad > 0);
  if (conCantidad.length === 0) {
    return null;
  }
  const { costo, faltanPrecios } = costoProducto(conCantidad, costosPorInsumo);
  if (faltanPrecios.length > 0) {
    return null;
  }
  return costo;
}

export function siguienteEstadoVenta(estado: EstadoVenta): EstadoVenta | null {
  switch (estado) {
    case "pendiente":
      return "pago_recibido";
    case "pago_recibido":
      return "enviado";
    case "enviado":
      return "entregado";
    case "entregado":
    case "cancelado":
      return null;
  }
}

export function deltaStockAlCrear(estado: EstadoVenta): -1 | 0 {
  return estado === "cancelado" ? 0 : -1;
}

export function deltaStockPorCambioEstado(
  estadoAnterior: EstadoVenta,
  estadoNuevo: EstadoVenta,
): -1 | 0 | 1 {
  if (estadoAnterior === estadoNuevo) {
    return 0;
  }
  if (estadoAnterior !== "cancelado" && estadoNuevo === "cancelado") {
    return 1;
  }
  if (estadoAnterior === "cancelado" && estadoNuevo !== "cancelado") {
    return -1;
  }
  return 0;
}

export function deltaStockAlBorrar(estadoActual: EstadoVenta): 0 | 1 {
  return estadoActual === "cancelado" ? 0 : 1;
}

export function agruparCantidadesPorProducto(
  items: { productoId: number | null; cantidad: number }[],
): Map<number, number> {
  const acumulado = new Map<number, number>();
  for (const item of items) {
    if (item.productoId === null || item.cantidad <= 0) {
      continue;
    }
    acumulado.set(
      item.productoId,
      (acumulado.get(item.productoId) ?? 0) + item.cantidad,
    );
  }
  return acumulado;
}

export function calcularTotalesLineas(
  lineas: {
    cantidad: number;
    precioUnitario: number;
    costoUnitario: number | null;
  }[],
): {
  total: number;
  gananciaEstimada: number;
  costosIncompletos: boolean;
} {
  let total = 0;
  let ganancia = 0;
  let costosIncompletos = false;

  for (const linea of lineas) {
    if (!(linea.cantidad > 0)) {
      continue;
    }
    total += linea.precioUnitario * linea.cantidad;
    ganancia +=
      (linea.precioUnitario - (linea.costoUnitario ?? 0)) * linea.cantidad;
    if (linea.costoUnitario === null) {
      costosIncompletos = true;
    }
  }

  return {
    total: Math.round(total * 100) / 100,
    gananciaEstimada: Math.round(ganancia * 100) / 100,
    costosIncompletos,
  };
}

function parsearIdOpcional(texto: string): number | null | "invalido" {
  const limpio = texto.trim();
  if (!limpio) {
    return null;
  }
  const numero = Number(limpio);
  if (!Number.isInteger(numero) || numero <= 0) {
    return "invalido";
  }
  return numero;
}

const esquemaLinea = z.object({
  productoId: z
    .number({ message: "Elegí un producto en cada línea." })
    .int()
    .positive("Elegí un producto en cada línea."),
  aromaId: z.number().int().positive().nullable(),
  cantidad: z
    .number({ message: "La cantidad va en unidades enteras." })
    .int("La cantidad va en unidades enteras.")
    .positive("La cantidad debe ser al menos 1."),
  precioUnitario: z
    .number({ message: "Escribí un precio válido." })
    .min(0, "El precio no puede ser negativo."),
});

const esquemaEntradaVenta = z.object({
  fecha: z.string().trim().date("Elegí una fecha válida."),
  modoCliente: z.enum(["existente", "nuevo"]),
  clienteId: z.string(),
  clienteNombre: z.string().trim().max(160, "El nombre es demasiado largo."),
  clienteTelefono: z
    .string()
    .trim()
    .max(40, "El teléfono puede tener hasta 40 caracteres."),
  medioPagoId: z.string(),
  zonaEntregaId: z.string(),
  promocionId: z.string(),
  estado: z.enum(["pendiente", "pago_recibido", "enviado", "entregado"]),
  notas: z
    .string()
    .trim()
    .max(2000, "Las notas pueden tener hasta 2000 caracteres."),
  lineas: z
    .array(esquemaLinea)
    .min(1, "Agregá al menos un producto a la venta."),
});

export function validarNuevaVenta(entrada: {
  fecha: string;
  modoCliente: string;
  clienteId: string;
  clienteNombre: string;
  clienteTelefono: string;
  medioPagoId: string;
  zonaEntregaId: string;
  promocionId: string;
  estado: string;
  notas: string;
  lineas: unknown;
}): ResultadoValidacion<DatosNuevaVenta> {
  const validado = esquemaEntradaVenta.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }

  const datos = validado.data;
  const medioPagoId = parsearIdOpcional(datos.medioPagoId);
  if (medioPagoId === "invalido") {
    return { ok: false, error: "El medio de pago elegido no es válido." };
  }

  const zonaEntregaId = parsearIdOpcional(datos.zonaEntregaId);
  if (zonaEntregaId === "invalido") {
    return { ok: false, error: "La zona de entrega elegida no es válida." };
  }

  const promocionId = parsearIdOpcional(datos.promocionId);
  if (promocionId === "invalido") {
    return { ok: false, error: "La promoción elegida no es válida." };
  }

  let clienteId: number | null = null;
  let clienteNuevo: { nombre: string; telefono: string | null } | null = null;

  if (datos.modoCliente === "nuevo") {
    if (!datos.clienteNombre) {
      return { ok: false, error: "Escribí el nombre del nuevo cliente." };
    }
    clienteNuevo = {
      nombre: datos.clienteNombre,
      telefono: datos.clienteTelefono === "" ? null : datos.clienteTelefono,
    };
  } else {
    const idCliente = parsearIdOpcional(datos.clienteId);
    if (idCliente === "invalido") {
      return { ok: false, error: "El cliente elegido no es válido." };
    }
    clienteId = idCliente;
  }

  return {
    ok: true,
    datos: {
      fecha: datos.fecha,
      modoCliente: datos.modoCliente,
      clienteId,
      clienteNuevo,
      medioPagoId,
      zonaEntregaId,
      promocionId,
      estado: datos.estado,
      notas: datos.notas === "" ? null : datos.notas,
      lineas: datos.lineas,
    },
  };
}
