import type { EstadoVenta } from "@/lib/db/schema";
import { normalizarNumero } from "@/lib/negocio/whatsapp";

export type FilaVentaVieja = {
  id: number;
  fecha: string | null;
  n_pedido: string | null;
  cliente: string | null;
  telefono: string | null;
  producto: string | null;
  cantidad: number | null;
  precio_unitario: number | null;
  total: number | null;
  medio_pago: string | null;
  estado: string | null;
  entrega: string | null;
  ganancia: number | null;
};

export type ProductoViejo = {
  id?: number;
  nombre?: string | null;
  stock?: number | null;
  gramos_cera?: number | null;
  gramos_esencia?: number | null;
  gramos_colorante?: number | null;
  cm_pabilo?: number | null;
  precio_unitario?: number | null;
};

export type CompraVieja = {
  id: number;
  fecha: string | null;
  insumo: string | null;
  cantidad: number | null;
  precio_total: number | null;
};

export type ClienteMigrado = {
  clave: string;
  nombre: string;
  telefono: string | null;
};

export type ItemPedidoViejo = {
  filaId: number;
  productoNombre: string | null;
  cantidad: number;
  precioUnitario: number;
  totalViejo: number | null;
  costoUnitario: number | null;
  estadoFila: EstadoVenta;
};

export type PedidoViejo = {
  nPedido: number;
  fecha: string;
  clienteClave: string | null;
  medioPago: string | null;
  estado: EstadoVenta;
  items: ItemPedidoViejo[];
};

export type ResultadoAgrupacion = {
  pedidos: PedidoViejo[];
  clientes: ClienteMigrado[];
  advertencias: string[];
  problemas: string[];
  erroresBloqueantes: string[];
};

export type TotalesMigracion = {
  filas: number;
  sumaTotal: number;
  sumaActivas: number;
};

const ORDEN_ESTADO_ACTIVO: Record<Exclude<EstadoVenta, "cancelado">, number> = {
  pendiente: 0,
  pago_recibido: 1,
  enviado: 2,
  entregado: 3,
};

export function normalizarTextoClave(texto: string): string {
  return texto
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function normalizarFechaIso(valor: unknown): string | null {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }
  if (typeof valor !== "string") {
    return null;
  }
  const limpia = valor.trim();
  const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(limpia);
  if (matchIso) {
    return `${matchIso[1]}-${matchIso[2]}-${matchIso[3]}`;
  }
  const matchLatam = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(limpia);
  if (matchLatam) {
    return `${matchLatam[3]}-${matchLatam[2]}-${matchLatam[1]}`;
  }
  return null;
}

export function estadoViejo(
  estado: string | null,
  entrega: string | null,
): EstadoVenta {
  const estadoCrudo = (estado ?? "").trim();
  const estadoNorm = normalizarTextoClave(estadoCrudo);
  const entregaNorm = normalizarTextoClave(entrega ?? "");

  // Formato nuevo (con emoji o etiqueta nueva explícita): manda sobre entrega.
  if (estadoCrudo.includes("⏳")) {
    return "pendiente";
  }
  if (estadoCrudo.includes("💰") || estadoNorm === "pago recibido") {
    return "pago_recibido";
  }
  if (estadoCrudo.includes("🚚") || estadoNorm === "enviado") {
    return "enviado";
  }
  if (estadoCrudo.includes("✅") || estadoNorm === "entregado") {
    return "entregado";
  }
  if (estadoCrudo.includes("❌")) {
    return "cancelado";
  }

  // Formato viejo: Cancelado > entrega Entregado > entrega Envío > Pagado > pendiente.
  if (estadoNorm.includes("cancelad")) {
    return "cancelado";
  }
  if (entregaNorm.includes("entregad")) {
    return "entregado";
  }
  if (entregaNorm.includes("envio")) {
    return "enviado";
  }
  if (estadoNorm.includes("pagad")) {
    return "pago_recibido";
  }
  return "pendiente";
}

export function claveCliente(nombre: string, telefono: string | null): string {
  const nombreNorm = normalizarTextoClave(nombre);
  const telNorm = telefono ? normalizarNumero(telefono) : "";
  return `${nombreNorm}|${telNorm}`;
}

export function recetaDesdeColumnas(
  p: ProductoViejo,
): { insumo: string; cantidad: number }[] {
  const pares: [string, number | null | undefined][] = [
    ["Cera", p.gramos_cera],
    ["Esencia", p.gramos_esencia],
    ["Colorante", p.gramos_colorante],
    ["Pabilo", p.cm_pabilo],
  ];

  const salida: { insumo: string; cantidad: number }[] = [];
  for (const [insumo, valor] of pares) {
    if (typeof valor === "number" && Number.isFinite(valor) && valor > 0) {
      salida.push({ insumo, cantidad: valor });
    }
  }
  return salida;
}

export function costoDerivado(
  total: number | null | undefined,
  ganancia: number | null | undefined,
  cantidad: number | null | undefined,
): number | null {
  if (
    total === null ||
    total === undefined ||
    !Number.isFinite(total) ||
    ganancia === null ||
    ganancia === undefined ||
    !Number.isFinite(ganancia) ||
    cantidad === null ||
    cantidad === undefined ||
    !Number.isFinite(cantidad) ||
    cantidad <= 0
  ) {
    return null;
  }

  return Math.round(((total - ganancia) / cantidad) * 10000) / 10000;
}

function parsearNumeroPedido(texto: string | null): number | null {
  if (!texto) {
    return null;
  }
  const limpio = texto.trim();
  if (!/^\d+$/.test(limpio)) {
    return null;
  }
  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero <= 0) {
    return null;
  }
  return numero;
}

function estadoMenosAvanzado(
  estados: Exclude<EstadoVenta, "cancelado">[],
): Exclude<EstadoVenta, "cancelado"> {
  let elegido = estados[0];
  for (const estado of estados) {
    if (ORDEN_ESTADO_ACTIVO[estado] < ORDEN_ESTADO_ACTIVO[elegido]) {
      elegido = estado;
    }
  }
  return elegido;
}

export function agruparPedidosConInforme(
  filas: FilaVentaVieja[],
): ResultadoAgrupacion {
  const advertencias: string[] = [];
  const problemas: string[] = [];
  const erroresBloqueantes: string[] = [];

  type FilaValida = {
    fila: FilaVentaVieja;
    fecha: string;
    cantidad: number;
    precioUnitario: number;
    estado: EstadoVenta;
    nPedidoCrudo: number | null;
    clienteClave: string | null;
  };

  // Paso 1: registrar clientes con teléfono para resolver ventas sin teléfono por nombre único.
  const clavesConTelPorNombre = new Map<string, Set<string>>();
  const clientesPorClave = new Map<string, ClienteMigrado>();

  for (const fila of filas) {
    const nombreLimpio = (fila.cliente ?? "").trim().replace(/\s+/g, " ");
    if (!nombreLimpio) {
      continue;
    }
    const telLimpio = (fila.telefono ?? "").trim();
    const telNorm = telLimpio ? normalizarNumero(telLimpio) : "";
    if (!telNorm) {
      continue;
    }

    const clave = claveCliente(nombreLimpio, telLimpio);
    const nombreNorm = normalizarTextoClave(nombreLimpio);
    const conjunto = clavesConTelPorNombre.get(nombreNorm) ?? new Set<string>();
    conjunto.add(clave);
    clavesConTelPorNombre.set(nombreNorm, conjunto);

    if (!clientesPorClave.has(clave)) {
      clientesPorClave.set(clave, {
        clave,
        nombre: nombreLimpio,
        telefono: telLimpio,
      });
    }
  }

  // Paso 2: validar filas y asignar cliente resuelto.
  const validas: FilaValida[] = [];
  let maxPedido = 0;

  for (const fila of filas) {
    const fecha = normalizarFechaIso(fila.fecha);
    const cantidad = fila.cantidad;
    const precioUnitario = fila.precio_unitario;

    const fallasFila: string[] = [];
    if (!fecha) {
      fallasFila.push("fecha vacía o inválida");
    }
    if (
      cantidad === null ||
      !Number.isFinite(cantidad) ||
      !Number.isInteger(cantidad) ||
      cantidad <= 0
    ) {
      fallasFila.push("cantidad vacía o menor/igual a 0");
    }
    if (
      precioUnitario === null ||
      !Number.isFinite(precioUnitario) ||
      precioUnitario < 0
    ) {
      fallasFila.push("precio_unitario vacío o negativo");
    }

    if (fallasFila.length > 0) {
      erroresBloqueantes.push(
        `Fila venta id=${fila.id}: ${fallasFila.join(", ")}.`,
      );
      continue;
    }

    const nPedidoCrudo = parsearNumeroPedido(fila.n_pedido);
    if (nPedidoCrudo !== null && nPedidoCrudo > maxPedido) {
      maxPedido = nPedidoCrudo;
    }

    const nombreLimpio = (fila.cliente ?? "").trim().replace(/\s+/g, " ");
    let clienteClave: string | null = null;

    if (nombreLimpio) {
      const telLimpio = (fila.telefono ?? "").trim();
      const telNorm = telLimpio ? normalizarNumero(telLimpio) : "";
      if (telNorm) {
        clienteClave = claveCliente(nombreLimpio, telLimpio);
      } else {
        const nombreNorm = normalizarTextoClave(nombreLimpio);
        const candidatos = clavesConTelPorNombre.get(nombreNorm);
        if (candidatos && candidatos.size === 1) {
          clienteClave = [...candidatos][0];
        } else {
          if (candidatos && candidatos.size > 1) {
            advertencias.push(
              `Fila venta id=${fila.id}: sin teléfono y hay varios clientes con el mismo nombre; se dejó separado sin teléfono.`,
            );
          }
          clienteClave = claveCliente(nombreLimpio, null);
          if (!clientesPorClave.has(clienteClave)) {
            clientesPorClave.set(clienteClave, {
              clave: clienteClave,
              nombre: nombreLimpio,
              telefono: null,
            });
          }
        }
      }
    }

    validas.push({
      fila,
      fecha: fecha!,
      cantidad: cantidad!,
      precioUnitario: precioUnitario!,
      estado: estadoViejo(fila.estado, fila.entrega),
      nPedidoCrudo,
      clienteClave,
    });
  }

  // Paso 3: agrupar por n_pedido numérico y separar renumerados.
  const porNumero = new Map<number, FilaValida[]>();
  const sinNumeroValido: FilaValida[] = [];

  for (const item of validas) {
    if (item.nPedidoCrudo === null) {
      sinNumeroValido.push(item);
    } else {
      const grupo = porNumero.get(item.nPedidoCrudo) ?? [];
      grupo.push(item);
      porNumero.set(item.nPedidoCrudo, grupo);
    }
  }

  let siguienteNumero = maxPedido + 1;
  const pedidos: PedidoViejo[] = [];

  function construirPedido(nPedido: number, grupo: FilaValida[]): PedidoViejo {
    const esCancelado = grupo[0].estado === "cancelado";
    let estadoFinal: EstadoVenta = "cancelado";

    if (!esCancelado) {
      const estadosActivos = grupo.map(
        (g) => g.estado as Exclude<EstadoVenta, "cancelado">,
      );
      const distintos = [...new Set(estadosActivos)];
      estadoFinal = estadoMenosAvanzado(estadosActivos);
      if (distintos.length > 1) {
        advertencias.push(
          `Pedido #${nPedido} mezclaba estados (${distintos.join(", ")}); se unificó como ${estadoFinal}.`,
        );
      }
    }

    if (new Set(grupo.map((g) => g.fecha)).size > 1) {
      advertencias.push(
        `Pedido #${nPedido} tenía líneas con fechas distintas; se usó la primera (${grupo[0].fecha}).`,
      );
    }
    const medios = grupo
      .map((g) => normalizarTextoClave(g.fila.medio_pago ?? ""))
      .filter(Boolean);
    if (new Set(medios).size > 1) {
      advertencias.push(
        `Pedido #${nPedido} tenía medios de pago distintos; se usó el primero.`,
      );
    }

    const items: ItemPedidoViejo[] = grupo.map((g) => {
      const esperado = Math.round(g.precioUnitario * g.cantidad * 100) / 100;
      if (g.fila.total === null) {
        problemas.push(
          `Fila venta id=${g.fila.id} (pedido #${nPedido}): total vacío; precio × cantidad da ${esperado}.`,
        );
      } else if (Math.abs(g.fila.total - esperado) > 0.01) {
        problemas.push(
          `Fila venta id=${g.fila.id} (pedido #${nPedido}): total (${g.fila.total}) no coincide con precio × cantidad (${g.precioUnitario} × ${g.cantidad} = ${esperado}).`,
        );
      }
      const productoLimpio = (g.fila.producto ?? "").trim();
      return {
        filaId: g.fila.id,
        productoNombre: productoLimpio || null,
        cantidad: g.cantidad,
        precioUnitario: g.precioUnitario,
        totalViejo: g.fila.total,
        costoUnitario: costoDerivado(
          g.fila.total,
          g.fila.ganancia,
          g.cantidad,
        ),
        estadoFila: g.estado,
      };
    });

    const medioPago =
      grupo
        .map((g) => (g.fila.medio_pago ?? "").trim())
        .find((m) => m.length > 0) ?? null;

    return {
      nPedido,
      fecha: grupo[0].fecha,
      clienteClave: grupo[0].clienteClave,
      medioPago,
      estado: estadoFinal,
      items,
    };
  }

  for (const [numero, grupo] of [...porNumero.entries()].sort(
    (a, b) => a[0] - b[0],
  )) {
    const subgrupos = new Map<string, FilaValida[]>();
    for (const item of grupo) {
      const claveSubgrupo = `${item.clienteClave ?? "__sin_cliente__"}::${item.estado === "cancelado" ? "cancelado" : "activo"}`;
      const lista = subgrupos.get(claveSubgrupo) ?? [];
      lista.push(item);
      subgrupos.set(claveSubgrupo, lista);
    }

    const bloques = [...subgrupos.values()];
    if (bloques.length === 1) {
      pedidos.push(construirPedido(numero, bloques[0]));
      continue;
    }

    const clientesDistintos =
      new Set(grupo.map((g) => g.clienteClave ?? "__sin_cliente__")).size > 1;
    const mezclaCanceladas =
      grupo.some((g) => g.estado === "cancelado") &&
      grupo.some((g) => g.estado !== "cancelado");

    const motivos: string[] = [];
    if (clientesDistintos) {
      motivos.push("clientes distintos");
    }
    if (mezclaCanceladas) {
      motivos.push("líneas canceladas y no canceladas");
    }

    pedidos.push(construirPedido(numero, bloques[0]));
    for (let i = 1; i < bloques.length; i++) {
      const nuevoNum = siguienteNumero;
      siguienteNumero += 1;
      const ids = bloques[i].map((b) => `id=${b.fila.id}`).join(", ");
      advertencias.push(
        `Pedido #${numero} mezclaba ${motivos.join(" y ")}: filas [${ids}] pasaron al pedido #${nuevoNum}.`,
      );
      pedidos.push(construirPedido(nuevoNum, bloques[i]));
    }
  }

  for (const item of sinNumeroValido) {
    const nuevoNum = siguienteNumero;
    siguienteNumero += 1;
    advertencias.push(
      `Fila venta id=${item.fila.id} tenía n_pedido vacío o no numérico; se renumeró como pedido #${nuevoNum}.`,
    );
    pedidos.push(construirPedido(nuevoNum, [item]));
  }

  pedidos.sort((a, b) => a.nPedido - b.nPedido);

  return {
    pedidos,
    clientes: [...clientesPorClave.values()],
    advertencias,
    problemas,
    erroresBloqueantes,
  };
}

export function agruparPedidos(filas: FilaVentaVieja[]): PedidoViejo[] {
  return agruparPedidosConInforme(filas).pedidos;
}

export function sonMismaBase(urlA: string, urlB: string): boolean {
  const a = urlA.trim();
  const b = urlB.trim();
  if (a === b) {
    return true;
  }
  try {
    const parsedA = new URL(a);
    const parsedB = new URL(b);
    const hostA = parsedA.hostname.toLowerCase();
    const hostB = parsedB.hostname.toLowerCase();
    const portA = parsedA.port || "4000";
    const portB = parsedB.port || "4000";
    const dbA = parsedA.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
    const dbB = parsedB.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
    return hostA === hostB && portA === portB && dbA === dbB;
  } catch {
    return false;
  }
}

export function verificarTotalesMigracion(
  vieja: TotalesMigracion,
  nueva: TotalesMigracion,
): { ok: boolean; diferencias: string[] } {
  const diferencias: string[] = [];
  if (vieja.filas !== nueva.filas) {
    diferencias.push(
      `Cantidad de ítems no coincide: vieja=${vieja.filas}, nueva=${nueva.filas}.`,
    );
  }
  if (Math.abs(vieja.sumaTotal - nueva.sumaTotal) > 0.01) {
    diferencias.push(
      `Suma total no coincide: vieja=${vieja.sumaTotal.toFixed(2)}, nueva=${nueva.sumaTotal.toFixed(2)}.`,
    );
  }
  if (Math.abs(vieja.sumaActivas - nueva.sumaActivas) > 0.01) {
    diferencias.push(
      `Suma no cancelada no coincide: vieja=${vieja.sumaActivas.toFixed(2)}, nueva=${nueva.sumaActivas.toFixed(2)}.`,
    );
  }
  return { ok: diferencias.length === 0, diferencias };
}
