const formatoEntero = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatoDecimal = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatoFechaMendoza = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Mendoza",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatoPesos(valor: number): string {
  const redondeado = Math.round(valor * 100) / 100;
  const signo = redondeado < 0 ? "-" : "";
  const absoluto = Math.abs(redondeado);
  const numero = Number.isInteger(absoluto)
    ? formatoEntero.format(absoluto)
    : formatoDecimal.format(absoluto);
  return `${signo}$${numero}`;
}

export function hoyMendoza(ahora: Date = new Date()): string {
  return formatoFechaMendoza.format(ahora);
}

export function nombreMes(mes: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
    throw new Error("El mes debe tener formato AAAA-MM.");
  }

  const [anio, numeroMes] = mes.split("-").map(Number);
  const nombre = new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(anio, numeroMes - 1, 1)));

  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

// "2026-12-24" → "24 de diciembre". Se formatea en UTC para que no se corra de día.
export function fechaLarga(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(anio, mes - 1, dia)));
}

// "2026-12-20" → "20/12/2026"
export function fechaCorta(fecha: string): string {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha.trim());
  if (!coincidencia) {
    return fecha;
  }
  const [, anio, mes, dia] = coincidencia;
  return `${dia}/${mes}/${anio}`;
}
