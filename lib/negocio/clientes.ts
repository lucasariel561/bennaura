import { z } from "zod";
import type { EstadoVenta } from "@/lib/db/schema";
import type { ResultadoValidacion } from "@/lib/negocio/listas";
import { normalizarNumero } from "@/lib/negocio/whatsapp";

export type DatosCliente = {
  nombre: string;
  telefono: string | null;
  notas: string | null;
};

export type VentaResumenCliente = {
  id: number;
  nPedido: number;
  fecha: string;
  estado: EstadoVenta;
};

export type ItemResumenCliente = {
  ventaId: number;
  cantidad: number;
  precioUnitario: number;
};

export type VentaHistorialCliente = VentaResumenCliente & {
  total: number;
};

const esquemaCliente = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribí el nombre del cliente.")
    .max(160, "El nombre puede tener hasta 160 caracteres."),
  telefono: z
    .string()
    .trim()
    .max(40, "El teléfono puede tener hasta 40 caracteres.")
    .transform((valor) => (valor === "" ? null : valor)),
  notas: z
    .string()
    .trim()
    .max(2000, "Las notas pueden tener hasta 2000 caracteres.")
    .transform((valor) => (valor === "" ? null : valor)),
});

export function validarCliente(entrada: {
  nombre: string;
  telefono: string;
  notas: string;
}): ResultadoValidacion<DatosCliente> {
  const validado = esquemaCliente.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }
  return { ok: true, datos: validado.data };
}

export function esTelefonoWhatsAppValido(
  telefono: string | null | undefined,
): boolean {
  if (!telefono) {
    return false;
  }
  const recorte = telefono.trim();
  if (!recorte) {
    return false;
  }
  const normalizado = normalizarNumero(recorte);
  if (!normalizado) {
    return false;
  }
  if (recorte.startsWith("+") && !normalizado.startsWith("54")) {
    return /^\d{10,15}$/.test(normalizado);
  }
  return /^549\d{10}$/.test(normalizado);
}

export function claveTelefono(
  telefono: string | null | undefined,
): string | null {
  if (!telefono) {
    return null;
  }
  const normalizado = normalizarNumero(telefono);
  return normalizado.length >= 6 ? normalizado : null;
}

export function tieneTelefonoRepetido(
  existentes: { id: number; telefono: string | null }[],
  candidato: { id: number | null; telefono: string | null },
): boolean {
  const claveCandidato = claveTelefono(candidato.telefono);
  if (!claveCandidato) {
    return false;
  }
  return existentes.some(
    (fila) =>
      (candidato.id === null || fila.id !== candidato.id) &&
      claveTelefono(fila.telefono) === claveCandidato,
  );
}

export function armarHistorialCliente(
  ventas: VentaResumenCliente[],
  items: ItemResumenCliente[],
): VentaHistorialCliente[] {
  const totales = new Map<number, number>();
  for (const item of items) {
    const actual = totales.get(item.ventaId) ?? 0;
    totales.set(item.ventaId, actual + item.cantidad * item.precioUnitario);
  }

  return [...ventas]
    .sort((a, b) => {
      if (a.fecha !== b.fecha) {
        return b.fecha.localeCompare(a.fecha);
      }
      return b.id - a.id;
    })
    .map((venta) => ({
      ...venta,
      total: Math.round((totales.get(venta.id) ?? 0) * 100) / 100,
    }));
}

export function resumirComprasCliente(ventas: VentaResumenCliente[]): {
  cantidadCompras: number;
  ultimaCompra: string | null;
} {
  let cantidadCompras = 0;
  let ultimaCompra: string | null = null;

  for (const venta of ventas) {
    if (venta.estado === "cancelado") {
      continue;
    }
    cantidadCompras += 1;
    if (ultimaCompra === null || venta.fecha > ultimaCompra) {
      ultimaCompra = venta.fecha;
    }
  }

  return { cantidadCompras, ultimaCompra };
}

const ETIQUETAS_ESTADO: Record<EstadoVenta, string> = {
  pendiente: "Pendiente",
  pago_recibido: "Pago recibido",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export function etiquetaEstadoVenta(estado: EstadoVenta): string {
  return ETIQUETAS_ESTADO[estado];
}
