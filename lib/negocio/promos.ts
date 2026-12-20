import { hoyMendoza } from "@/lib/negocio/dinero";

export type Promo = {
  id: number;
  tipo: "combo" | "descuento";
  precio: number | null;
  porcentaje: number | null;
  desde: string;
  hasta: string;
  activa: boolean;
  productoIds: number[];
};

export type LineaVenta = {
  productoId: number | null;
  cantidad: number;
  precioUnitario: number;
};

export function promoVigente(p: Promo, hoy: string = hoyMendoza()): boolean {
  if (!p.activa) {
    return false;
  }
  return p.desde <= hoy && hoy <= p.hasta;
}

export function aplicarPromo<T extends LineaVenta>(
  lineas: T[],
  p: Promo,
  precioDeLista: Map<number, number>
): T[] {
  const resultado = lineas.map((linea) => ({ ...linea }));
  const incluidos = new Set(p.productoIds);

  if (incluidos.size === 0 || resultado.length === 0) {
    return resultado;
  }

  if (p.tipo === "descuento") {
    if (p.porcentaje == null || p.porcentaje <= 0) {
      return resultado;
    }

    for (const linea of resultado) {
      if (linea.productoId !== null && incluidos.has(linea.productoId)) {
        const base =
          precioDeLista.get(linea.productoId) ?? linea.precioUnitario;
        const conDescuento = base * (1 - p.porcentaje / 100);
        linea.precioUnitario = Math.round(conDescuento / 10) * 10;
      }
    }

    return resultado;
  }

  // tipo === 'combo'
  if (p.precio == null || p.precio < 0) {
    return resultado;
  }

  const vistos = new Set<number>();
  const indicesCombo: number[] = [];

  for (let i = 0; i < resultado.length; i++) {
    const linea = resultado[i];
    if (
      linea.productoId !== null &&
      linea.cantidad > 0 &&
      incluidos.has(linea.productoId) &&
      !vistos.has(linea.productoId)
    ) {
      vistos.add(linea.productoId);
      indicesCombo.push(i);
    }
  }

  // Solo aplicamos el precio del combo si están presentes todos los productos del combo
  if (vistos.size !== incluidos.size) {
    return resultado;
  }

  const preciosBase = indicesCombo.map((idx) => {
    const linea = resultado[idx];
    return precioDeLista.get(linea.productoId!) ?? linea.precioUnitario;
  });

  const sumaLista = preciosBase.reduce((acc, val) => acc + val, 0);
  if (sumaLista <= 0) {
    return resultado;
  }

  let acumulado = 0;
  for (let k = 0; k < indicesCombo.length; k++) {
    const idx = indicesCombo[k];
    if (k < indicesCombo.length - 1) {
      const proporcional = Math.round((p.precio * preciosBase[k]) / sumaLista);
      resultado[idx].precioUnitario = proporcional;
      acumulado += proporcional;
    } else {
      resultado[idx].precioUnitario =
        Math.round((p.precio - acumulado) * 100) / 100;
    }
  }

  return resultado;
}
