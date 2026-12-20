export type Compra = {
  insumoId: number;
  fecha: string;
  id: number;
  cantidad: number;
  precioTotal: number;
};

export type ItemReceta = {
  insumoId: number;
  nombre: string;
  cantidad: number;
};

export function costosPorUnidad(compras: Compra[]): Map<number, number> {
  const masRecientePorInsumo = new Map<number, Compra>();

  for (const compra of compras) {
    if (compra.cantidad <= 0) {
      continue;
    }

    const actual = masRecientePorInsumo.get(compra.insumoId);
    if (
      !actual ||
      compra.fecha > actual.fecha ||
      (compra.fecha === actual.fecha && compra.id > actual.id)
    ) {
      masRecientePorInsumo.set(compra.insumoId, compra);
    }
  }

  const costos = new Map<number, number>();
  for (const [insumoId, compra] of masRecientePorInsumo.entries()) {
    costos.set(insumoId, compra.precioTotal / compra.cantidad);
  }
  return costos;
}

export function costoProducto(
  receta: ItemReceta[],
  costos: Map<number, number>
): { costo: number; faltanPrecios: string[] } {
  let suma = 0;
  const faltanPrecios: string[] = [];

  for (const item of receta) {
    if (item.cantidad <= 0) {
      continue;
    }

    const costoUnitario = costos.get(item.insumoId);
    if (costoUnitario === undefined) {
      if (!faltanPrecios.includes(item.nombre)) {
        faltanPrecios.push(item.nombre);
      }
      continue;
    }

    suma += costoUnitario * item.cantidad;
  }

  return {
    costo: Math.round(suma * 10000) / 10000,
    faltanPrecios,
  };
}

export function precioSugerido(costo: number, margen: number): number {
  if (!Number.isFinite(costo) || costo < 0) {
    throw new Error("El costo no puede ser negativo.");
  }
  if (!Number.isFinite(margen) || margen < 0 || margen >= 1) {
    throw new Error("El margen debe estar entre 0 y menor que 1.");
  }

  const bruto = Math.round((costo / (1 - margen)) * 1e6) / 1e6;
  return Math.ceil(bruto / 10) * 10;
}
