import ExcelJS from "exceljs";
import type { EstadoVenta } from "@/lib/db/schema";
import { etiquetaEstadoVenta } from "@/lib/negocio/clientes";
import { fechaCorta } from "@/lib/negocio/dinero";

export type TipoExportacion = "ventas" | "productos" | "gastos";

export type FilaExcelVenta = {
  nPedido: number;
  fecha: string;
  cliente: string | null;
  estado: EstadoVenta;
  producto: string;
  aroma: string | null;
  cantidad: number;
  precioUnitario: number;
  costoUnitario: number | null;
};

export type FilaExcelProducto = {
  nombre: string;
  tipo: string;
  precioVenta: number;
  stock: number;
  activo: boolean;
};

export type FilaExcelGasto = {
  fecha: string;
  concepto: string;
  categoria: string;
  monto: number;
};

export function nombreArchivoExportacion(
  que: TipoExportacion,
  hoy: string,
): string {
  return `benn-aura-${que}-${hoy}.xlsx`;
}

function estilizarEncabezado(hoja: ExcelJS.Worksheet) {
  const fila = hoja.getRow(1);
  fila.font = { bold: true, color: { argb: "FF4A3529" } };
  fila.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF6F1E9" },
  };
  hoja.views = [{ state: "frozen", ySplit: 1 }];
}

async function libroABuffer(libro: ExcelJS.Workbook): Promise<ArrayBuffer> {
  const crudo = await libro.xlsx.writeBuffer();
  if (crudo instanceof ArrayBuffer) {
    return crudo;
  }
  const bytes = new Uint8Array(crudo);
  const copia = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copia).set(bytes);
  return copia;
}

export async function armarExcelVentas(
  filas: FilaExcelVenta[],
): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Benn Aura";
  const hoja = libro.addWorksheet("Ventas");

  hoja.columns = [
    { header: "Pedido", key: "nPedido", width: 10 },
    { header: "Fecha", key: "fecha", width: 14 },
    { header: "Cliente", key: "cliente", width: 24 },
    { header: "Estado", key: "estado", width: 16 },
    { header: "Producto", key: "producto", width: 26 },
    { header: "Aroma", key: "aroma", width: 20 },
    { header: "Cantidad", key: "cantidad", width: 11 },
    { header: "Precio unitario", key: "precioUnitario", width: 16 },
    { header: "Costo unitario", key: "costoUnitario", width: 16 },
    { header: "Subtotal", key: "subtotal", width: 16 },
  ];
  estilizarEncabezado(hoja);

  for (const fila of filas) {
    const subtotal = Math.round(fila.cantidad * fila.precioUnitario * 100) / 100;
    const agregada = hoja.addRow({
      nPedido: Number(fila.nPedido),
      fecha: fechaCorta(fila.fecha),
      cliente: fila.cliente ?? "",
      estado: etiquetaEstadoVenta(fila.estado),
      producto: fila.producto,
      aroma: fila.aroma ?? "",
      cantidad: Number(fila.cantidad),
      precioUnitario: Number(fila.precioUnitario),
      costoUnitario:
        fila.costoUnitario !== null ? Number(fila.costoUnitario) : null,
      subtotal,
    });
    agregada.getCell("cantidad").numFmt = "0";
    agregada.getCell("precioUnitario").numFmt = "#,##0.00";
    if (fila.costoUnitario !== null) {
      agregada.getCell("costoUnitario").numFmt = "#,##0.00";
    }
    agregada.getCell("subtotal").numFmt = "#,##0.00";
  }

  return libroABuffer(libro);
}

export async function armarExcelProductos(
  filas: FilaExcelProducto[],
): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Benn Aura";
  const hoja = libro.addWorksheet("Productos");

  hoja.columns = [
    { header: "Nombre", key: "nombre", width: 28 },
    { header: "Tipo", key: "tipo", width: 22 },
    { header: "Precio", key: "precioVenta", width: 15 },
    { header: "Stock", key: "stock", width: 11 },
    { header: "Activo", key: "activo", width: 11 },
  ];
  estilizarEncabezado(hoja);

  for (const fila of filas) {
    const agregada = hoja.addRow({
      nombre: fila.nombre,
      tipo: fila.tipo,
      precioVenta: Number(fila.precioVenta),
      stock: Number(fila.stock),
      activo: fila.activo ? "Sí" : "No",
    });
    agregada.getCell("precioVenta").numFmt = "#,##0.00";
    agregada.getCell("stock").numFmt = "0";
  }

  return libroABuffer(libro);
}

export async function armarExcelGastos(
  filas: FilaExcelGasto[],
): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Benn Aura";
  const hoja = libro.addWorksheet("Gastos");

  hoja.columns = [
    { header: "Fecha", key: "fecha", width: 14 },
    { header: "Concepto", key: "concepto", width: 32 },
    { header: "Categoría", key: "categoria", width: 20 },
    { header: "Monto", key: "monto", width: 15 },
  ];
  estilizarEncabezado(hoja);

  for (const fila of filas) {
    const agregada = hoja.addRow({
      fecha: fechaCorta(fila.fecha),
      concepto: fila.concepto,
      categoria: fila.categoria,
      monto: Number(fila.monto),
    });
    agregada.getCell("monto").numFmt = "#,##0.00";
  }

  return libroABuffer(libro);
}
