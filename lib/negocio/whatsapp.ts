import { formatoPesos } from "@/lib/negocio/dinero";

export function normalizarNumero(numero: string): string {
  const recorte = numero.trim();
  let digitos = recorte.replace(/\D/g, "");
  if (!digitos) {
    return "";
  }

  // Si empieza explícitamente con '+' de otro país distinto de +54, conservamos sus dígitos
  if (recorte.startsWith("+") && !digitos.startsWith("54")) {
    return digitos;
  }

  if (digitos.startsWith("00")) {
    digitos = digitos.slice(2);
  }
  if (digitos.startsWith("54") && digitos.length > 10) {
    digitos = digitos.slice(2);
  }
  if (digitos.startsWith("9") && digitos.length > 10) {
    digitos = digitos.slice(1);
  }
  if (digitos.startsWith("0")) {
    digitos = digitos.slice(1);
  }

  // Quitar el prefijo local '15' después del código de área (2, 3 o 4 dígitos → total 12 dígitos)
  if (digitos.length === 12) {
    if (digitos.startsWith("1115")) {
      digitos = `11${digitos.slice(4)}`;
    } else if (digitos.slice(3, 5) === "15") {
      digitos = `${digitos.slice(0, 3)}${digitos.slice(5)}`;
    } else if (digitos.slice(4, 6) === "15") {
      digitos = `${digitos.slice(0, 4)}${digitos.slice(6)}`;
    }
  } else if (digitos.length === 9 && digitos.startsWith("15")) {
    // Celular local de Mendoza sin característica (15 + 7 dígitos)
    digitos = `261${digitos.slice(2)}`;
  }

  if (digitos.length === 10) {
    return `549${digitos}`;
  }

  return digitos;
}

export function linkWhatsApp(numero: string, mensaje: string): string {
  const limpio = normalizarNumero(numero);
  if (!mensaje) {
    return `https://wa.me/${limpio}`;
  }
  return `https://wa.me/${limpio}?text=${encodeURIComponent(mensaje)}`;
}

export function mensajeProducto(p: {
  nombre: string;
  precio: number;
  aroma?: string;
}): string {
  const precio = formatoPesos(p.precio);
  const aroma = p.aroma?.trim();
  if (aroma) {
    return `Hola! Quiero el ${p.nombre} (${precio}) con aroma ${aroma}.`;
  }
  return `Hola! Quiero el ${p.nombre} (${precio}).`;
}

function formatearFecha(fecha: string): string {
  const limpia = fecha.trim();
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpia);
  if (!coincidencia) {
    return limpia;
  }
  const [, anio, mes, dia] = coincidencia;
  return `${dia}/${mes}/${anio}`;
}

export function mensajePersonalizado(d: {
  que: string;
  cuando?: string;
  aroma?: string;
  comentario?: string;
}): string {
  const lineas = ["Hola! Quiero un pedido personalizado."];

  const que = d.que.trim();
  if (que) {
    lineas.push(`Qué: ${que}`);
  }

  const cuando = d.cuando?.trim();
  if (cuando) {
    lineas.push(`Para: ${formatearFecha(cuando)}`);
  }

  const aroma = d.aroma?.trim();
  if (aroma) {
    lineas.push(`Aroma: ${aroma}`);
  }

  const comentario = d.comentario?.trim();
  if (comentario) {
    lineas.push(`Además: ${comentario}`);
  }

  return lineas.join("\n");
}
