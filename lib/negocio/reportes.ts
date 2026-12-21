export type VentaConItems = {
  fecha: string;
  estado: string;
  items: {
    nombre: string;
    cantidad: number;
    precioUnitario: number;
    costoUnitario: number | null;
  }[];
};

type Gasto = { fecha: string; monto: number };

export function resumenMes(
  ventas: VentaConItems[],
  gastos: Gasto[],
  mes: string
): {
  ventas: number;
  ganancia: number;
  pedidos: number;
  pendientes: number;
  costosIncompletos: boolean;
} {
  const ventasDelMes = ventas.filter(
    (venta) => venta.fecha.startsWith(mes) && venta.estado !== "cancelado"
  );
  const gastosDelMes = gastos.filter((gasto) => gasto.fecha.startsWith(mes));

  let totalVentas = 0;
  let gananciaAntesDeGastos = 0;
  let costosIncompletos = false;

  for (const venta of ventasDelMes) {
    for (const item of venta.items) {
      totalVentas += item.precioUnitario * item.cantidad;
      gananciaAntesDeGastos +=
        (item.precioUnitario - (item.costoUnitario ?? 0)) * item.cantidad;
      if (item.costoUnitario === null) {
        costosIncompletos = true;
      }
    }
  }

  const totalGastos = gastosDelMes.reduce((total, gasto) => total + gasto.monto, 0);

  return {
    ventas: totalVentas,
    ganancia: gananciaAntesDeGastos - totalGastos,
    pedidos: ventasDelMes.length,
    pendientes: ventasDelMes.filter(
      (venta) => venta.estado === "pendiente" || venta.estado === "pago_recibido"
    ).length,
    costosIncompletos,
  };
}

export function masVendidos(
  ventas: VentaConItems[],
  n: number
): { nombre: string; unidades: number }[] {
  const unidadesPorProducto = new Map<string, number>();

  for (const venta of ventas) {
    if (venta.estado === "cancelado") {
      continue;
    }

    for (const item of venta.items) {
      unidadesPorProducto.set(
        item.nombre,
        (unidadesPorProducto.get(item.nombre) ?? 0) + item.cantidad
      );
    }
  }

  return [...unidadesPorProducto.entries()]
    .map(([nombre, unidades]) => ({ nombre, unidades }))
    .sort((a, b) => b.unidades - a.unidades || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, Math.max(0, n));
}

export function siguienteMes(mes: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
    throw new Error("El mes debe tener formato AAAA-MM.");
  }
  const [anio, numeroMes] = mes.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, numeroMes, 1));
  return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function ultimosMeses(mesActual: string, cantidad = 12): string[] {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mesActual)) {
    throw new Error("El mes debe tener formato AAAA-MM.");
  }
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    return [];
  }

  const [anio, numeroMes] = mesActual.split("-").map(Number);
  const meses: string[] = [];
  for (let i = cantidad - 1; i >= 0; i--) {
    const fecha = new Date(Date.UTC(anio, numeroMes - 1 - i, 1));
    meses.push(
      `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`,
    );
  }
  return meses;
}

export function porcentajeBarra(
  valor: number,
  maximoAbsoluto: number,
): number {
  if (!Number.isFinite(valor) || !Number.isFinite(maximoAbsoluto)) {
    return 0;
  }
  if (maximoAbsoluto <= 0 || valor === 0) {
    return 0;
  }
  return Math.min(
    100,
    Math.round((Math.abs(valor) / maximoAbsoluto) * 1000) / 10,
  );
}
