import { z } from "zod";
import { slugificar } from "@/lib/negocio/texto";

export type ResultadoValidacion<T> =
  | { ok: true; datos: T }
  | { ok: false; error: string };

const REGEX_COLOR_HEX = /^#[0-9a-fA-F]{6}$/;

const esquemaNombre = z
  .string()
  .trim()
  .min(1, "Escribí un nombre.")
  .max(120, "El nombre puede tener hasta 120 caracteres.");

const esquemaBaseTipo = z.object({
  nombre: esquemaNombre,
  activo: z.boolean(),
});

const esquemaAroma = z.object({
  nombre: esquemaNombre,
  personalidad: z
    .string()
    .trim()
    .max(160, "La personalidad puede tener hasta 160 caracteres.")
    .transform((valor) => (valor === "" ? null : valor)),
  color: z
    .string()
    .trim()
    .regex(REGEX_COLOR_HEX, "Elegí un color válido (por ejemplo, #cfd98f).")
    .transform((valor) => valor.toLowerCase()),
  activo: z.boolean(),
});

const esquemaBaseColeccion = z.object({
  nombre: esquemaNombre,
  descripcion: z
    .string()
    .trim()
    .max(5000, "La descripción puede tener hasta 5000 caracteres.")
    .transform((valor) => (valor === "" ? null : valor)),
  visible: z.boolean(),
});

const esquemaMedioPago = z.object({
  nombre: esquemaNombre,
  activo: z.boolean(),
});

const esquemaZonaBase = z.object({
  nombre: esquemaNombre,
  costo: z.string().trim(),
  activo: z.boolean(),
});

export function validarTipo(
  entrada: { nombre: string; activo: boolean },
  esNuevo: true,
): ResultadoValidacion<{ nombre: string; slug: string; activo: boolean }>;
export function validarTipo(
  entrada: { nombre: string; activo: boolean },
  esNuevo: false,
): ResultadoValidacion<{ nombre: string; activo: boolean }>;
export function validarTipo(
  entrada: { nombre: string; activo: boolean },
  esNuevo: boolean,
): ResultadoValidacion<
  | { nombre: string; slug: string; activo: boolean }
  | { nombre: string; activo: boolean }
> {
  const validado = esquemaBaseTipo.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }
  if (!esNuevo) {
    return { ok: true, datos: validado.data };
  }
  const slug = slugificar(validado.data.nombre);
  if (!slug) {
    return { ok: false, error: "Escribí un nombre con letras o números." };
  }
  return { ok: true, datos: { ...validado.data, slug } };
}

export function validarAroma(entrada: {
  nombre: string;
  personalidad: string;
  color: string;
  activo: boolean;
}): ResultadoValidacion<{
  nombre: string;
  personalidad: string | null;
  color: string;
  activo: boolean;
}> {
  const validado = esquemaAroma.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }
  return { ok: true, datos: validado.data };
}

export function validarColeccion(
  entrada: { nombre: string; descripcion: string; visible: boolean },
  esNuevo: true,
): ResultadoValidacion<{
  nombre: string;
  slug: string;
  descripcion: string | null;
  visible: boolean;
}>;
export function validarColeccion(
  entrada: { nombre: string; descripcion: string; visible: boolean },
  esNuevo: false,
): ResultadoValidacion<{
  nombre: string;
  descripcion: string | null;
  visible: boolean;
}>;
export function validarColeccion(
  entrada: { nombre: string; descripcion: string; visible: boolean },
  esNuevo: boolean,
): ResultadoValidacion<
  | {
      nombre: string;
      slug: string;
      descripcion: string | null;
      visible: boolean;
    }
  | {
      nombre: string;
      descripcion: string | null;
      visible: boolean;
    }
> {
  const validado = esquemaBaseColeccion.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }
  if (!esNuevo) {
    return { ok: true, datos: validado.data };
  }
  const slug = slugificar(validado.data.nombre);
  if (!slug) {
    return { ok: false, error: "Escribí un nombre con letras o números." };
  }
  return { ok: true, datos: { ...validado.data, slug } };
}

export function validarMedioPago(entrada: {
  nombre: string;
  activo: boolean;
}): ResultadoValidacion<{ nombre: string; activo: boolean }> {
  const validado = esquemaMedioPago.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }
  return { ok: true, datos: validado.data };
}

export function validarZonaEntrega(entrada: {
  nombre: string;
  costo: string;
  activo: boolean;
}): ResultadoValidacion<{
  nombre: string;
  costo: number | null;
  activo: boolean;
}> {
  const validado = esquemaZonaBase.safeParse(entrada);
  if (!validado.success) {
    return { ok: false, error: validado.error.issues[0].message };
  }
  if (validado.data.costo === "") {
    return {
      ok: true,
      datos: {
        nombre: validado.data.nombre,
        costo: null,
        activo: validado.data.activo,
      },
    };
  }
  if (!/^-?\d+$/.test(validado.data.costo)) {
    return {
      ok: false,
      error: "El costo va en pesos enteros, sin centavos (o dejalo vacío).",
    };
  }
  const numero = Number(validado.data.costo);
  if (!Number.isSafeInteger(numero) || numero < 0) {
    return { ok: false, error: "El costo no puede ser negativo." };
  }
  return {
    ok: true,
    datos: {
      nombre: validado.data.nombre,
      costo: numero,
      activo: validado.data.activo,
    },
  };
}

function normalizarNombre(texto: string): string {
  return texto
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function buscarDuplicado(
  existentes: { id: number; nombre: string; slug?: string }[],
  candidato: { id: number | null; nombre: string; slug?: string },
): "nombre" | "slug" | null {
  const claveNombre = normalizarNombre(candidato.nombre);
  for (const fila of existentes) {
    if (candidato.id !== null && fila.id === candidato.id) {
      continue;
    }
    if (normalizarNombre(fila.nombre) === claveNombre) {
      return "nombre";
    }
  }
  if (candidato.slug !== undefined) {
    for (const fila of existentes) {
      if (candidato.id !== null && fila.id === candidato.id) {
        continue;
      }
      if (fila.slug === candidato.slug) {
        return "slug";
      }
    }
  }
  return null;
}

export function reordenarIds(
  ids: number[],
  id: number,
  hacia: -1 | 1,
): number[] | null {
  const desde = ids.indexOf(id);
  const hasta = desde + hacia;
  if (desde < 0 || hasta < 0 || hasta >= ids.length) {
    return null;
  }
  const copia = [...ids];
  [copia[desde], copia[hasta]] = [copia[hasta], copia[desde]];
  return copia;
}

export function esErrorDuplicado(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const registro = error as {
    code?: unknown;
    errno?: unknown;
    message?: unknown;
    cause?: unknown;
  };
  if (registro.code === "ER_DUP_ENTRY" || registro.errno === 1062) {
    return true;
  }
  if (
    typeof registro.message === "string" &&
    /duplicate entry|unique constraint/i.test(registro.message)
  ) {
    return true;
  }
  if (registro.cause) {
    return esErrorDuplicado(registro.cause);
  }
  return false;
}
