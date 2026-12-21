import { z } from "zod";
import type { ResultadoValidacion } from "@/lib/negocio/listas";

export type DatosGasto = {
  fecha: string;
  concepto: string;
  categoria: string;
  monto: number;
};

const esquemaGastoBase = z.object({
  fecha: z.string().trim().date("Elegí una fecha válida."),
  concepto: z
    .string()
    .trim()
    .min(1, "Escribí el concepto del gasto.")
    .max(200, "El concepto puede tener hasta 200 caracteres."),
  categoria: z
    .string()
    .trim()
    .min(1, "Escribí o elegí una categoría.")
    .max(100, "La categoría puede tener hasta 100 caracteres."),
  monto: z.string().trim(),
});

function claveCategoria(texto: string): string {
  return texto
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function validarGasto(entrada: {
  fecha: string;
  concepto: string;
  categoria: string;
  monto: string;
}): ResultadoValidacion<DatosGasto> {
  const validado = esquemaGastoBase.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }

  const textoMonto = validado.data.monto.replace(",", ".");
  if (!textoMonto || !/^\d+(\.\d{1,2})?$/.test(textoMonto)) {
    return { ok: false, error: "Escribí el monto solo con números, sin puntos. Por ejemplo: 15000." };
  }
  const monto = Math.round(Number(textoMonto) * 100) / 100;
  if (!Number.isFinite(monto) || monto <= 0) {
    return { ok: false, error: "El monto tiene que ser mayor a 0." };
  }
  // La columna es decimal(12, 2).
  if (monto >= 10_000_000_000) {
    return { ok: false, error: "El monto es demasiado grande." };
  }

  return {
    ok: true,
    datos: {
      fecha: validado.data.fecha,
      concepto: validado.data.concepto,
      categoria: validado.data.categoria.replace(/\s+/g, " "),
      monto,
    },
  };
}

export function resolverCategoria(
  entrada: string,
  existentes: string[],
): string {
  const limpia = entrada.trim().replace(/\s+/g, " ");
  const clave = claveCategoria(limpia);
  const coincidencia = existentes.find(
    (categoria) => claveCategoria(categoria) === clave,
  );
  return coincidencia ?? limpia;
}

export function sugerirCategorias(existentes: string[]): string[] {
  const vistas = new Map<string, string>();
  for (const categoria of existentes) {
    const limpia = categoria.trim().replace(/\s+/g, " ");
    if (!limpia) {
      continue;
    }
    const clave = claveCategoria(limpia);
    if (!vistas.has(clave)) {
      vistas.set(clave, limpia);
    }
  }
  return [...vistas.values()].sort((a, b) => a.localeCompare(b, "es"));
}
