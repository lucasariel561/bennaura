import { z } from "zod";
import type { ResultadoValidacion } from "@/lib/negocio/listas";

export type RedondeoAumento = "100" | "10" | "ninguno";

export type AlcanceAumento =
  | { tipo: "todos" }
  | { tipo: "tipo"; id: number }
  | { tipo: "coleccion"; id: number };

export type ParametrosAumento = {
  alcance: AlcanceAumento;
  porcentaje: number;
  redondeo: RedondeoAumento;
};

export type ProductoParaAumento = {
  id: number;
  nombre: string;
  precioVenta: number;
};

export type ItemVistaPreviaAumento = {
  id: number;
  nombre: string;
  precioActual: number;
  precioNuevo: number;
  diferencia: number;
};

export type VistaPreviaAumento = {
  conPrecio: ItemVistaPreviaAumento[];
  sinPrecio: ProductoParaAumento[];
  cantidadCambian: number;
};

const PASOS_REDONDEO: Record<RedondeoAumento, number> = {
  ninguno: 1,
  "10": 10,
  "100": 100,
};

export function calcularPrecioAumentado(
  precioActual: number,
  porcentaje: number,
  redondeo: RedondeoAumento,
): number {
  if (!Number.isFinite(precioActual) || precioActual <= 0) {
    return precioActual;
  }
  if (!Number.isFinite(porcentaje) || porcentaje <= 0) {
    return precioActual;
  }

  // Se evita el ruido binario de punto flotante (p. ej. 5500 * 1.1 = 6050.000000000001).
  const bruto = Math.round(precioActual * (100 + porcentaje) * 1e4) / 1e6;
  const paso = PASOS_REDONDEO[redondeo];
  const redondeado = Math.round(bruto / paso) * paso;
  return Math.max(precioActual, redondeado);
}

export function armarVistaPreviaAumento(
  productos: ProductoParaAumento[],
  porcentaje: number,
  redondeo: RedondeoAumento,
): VistaPreviaAumento {
  const conPrecio: ItemVistaPreviaAumento[] = [];
  const sinPrecio: ProductoParaAumento[] = [];
  let cantidadCambian = 0;

  for (const producto of productos) {
    if (producto.precioVenta <= 0) {
      sinPrecio.push(producto);
      continue;
    }

    const precioNuevo = calcularPrecioAumentado(
      producto.precioVenta,
      porcentaje,
      redondeo,
    );
    const diferencia =
      Math.round((precioNuevo - producto.precioVenta) * 100) / 100;
    if (precioNuevo !== producto.precioVenta) {
      cantidadCambian += 1;
    }
    conPrecio.push({
      id: producto.id,
      nombre: producto.nombre,
      precioActual: producto.precioVenta,
      precioNuevo,
      diferencia,
    });
  }

  return { conPrecio, sinPrecio, cantidadCambian };
}

export function preciosCoincidenConVistaPrevia(
  actualesEnDb: { id: number; precioVenta: number }[],
  vistosEnPreview: { id: number; precioActual: number }[],
): boolean {
  if (actualesEnDb.length !== vistosEnPreview.length) {
    return false;
  }
  const ordenDb = [...actualesEnDb].sort((a, b) => a.id - b.id);
  const ordenVistos = [...vistosEnPreview].sort((a, b) => a.id - b.id);

  for (let i = 0; i < ordenDb.length; i++) {
    if (ordenDb[i].id !== ordenVistos[i].id) {
      return false;
    }
    if (Math.abs(ordenDb[i].precioVenta - ordenVistos[i].precioActual) > 0.001) {
      return false;
    }
  }

  return true;
}

const esquemaBaseAumento = z.object({
  alcanceTipo: z.enum(["todos", "tipo", "coleccion"], {
    message: "Elegí a qué productos aplicar el aumento.",
  }),
  alcanceId: z.string().trim(),
  porcentaje: z.string().trim(),
  redondeo: z.enum(["100", "10", "ninguno"], {
    message: "Elegí un tipo de redondeo válido.",
  }),
});

export function validarParametrosAumento(entrada: {
  alcanceTipo: string;
  alcanceId: string;
  porcentaje: string;
  redondeo: string;
}): ResultadoValidacion<ParametrosAumento> {
  const validado = esquemaBaseAumento.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }

  const textoPorcentaje = validado.data.porcentaje.replace(",", ".");
  const porcentaje = Number(textoPorcentaje);
  if (
    !textoPorcentaje ||
    !Number.isFinite(porcentaje) ||
    porcentaje <= 0 ||
    porcentaje > 200
  ) {
    return {
      ok: false,
      error: "Escribí un porcentaje mayor a 0 y hasta 200.",
    };
  }

  let alcance: AlcanceAumento;
  if (validado.data.alcanceTipo === "todos") {
    alcance = { tipo: "todos" };
  } else {
    const id = Number(validado.data.alcanceId);
    if (!Number.isInteger(id) || id <= 0) {
      return {
        ok: false,
        error:
          validado.data.alcanceTipo === "tipo"
            ? "Elegí un tipo de producto."
            : "Elegí una colección.",
      };
    }
    alcance =
      validado.data.alcanceTipo === "tipo"
        ? { tipo: "tipo", id }
        : { tipo: "coleccion", id };
  }

  return {
    ok: true,
    datos: {
      alcance,
      porcentaje,
      redondeo: validado.data.redondeo,
    },
  };
}
