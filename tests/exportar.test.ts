import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  armarExcelGastos,
  armarExcelProductos,
  armarExcelVentas,
  nombreArchivoExportacion,
} from "@/lib/negocio/exportar";

describe("exportación a Excel", () => {
  it("arma el nombre de archivo con el tipo y la fecha", () => {
    expect(nombreArchivoExportacion("ventas", "2026-12-21")).toBe(
      "benn-aura-ventas-2026-12-21.xlsx",
    );
    expect(nombreArchivoExportacion("gastos", "2026-12-21")).toBe(
      "benn-aura-gastos-2026-12-21.xlsx",
    );
  });

  it("exporta ventas con fechas DD/MM/AAAA, números reales, canceladas incluidas y costo vacío si falta", async () => {
    const buffer = await armarExcelVentas([
      {
        nPedido: 12,
        fecha: "2026-12-21",
        cliente: "Cliente Ejemplo",
        estado: "entregado",
        producto: "Box Encanto",
        aroma: "Lavanda",
        cantidad: 2,
        precioUnitario: 15000,
        costoUnitario: 6000,
      },
      {
        nPedido: 13,
        fecha: "2026-12-20",
        cliente: null,
        estado: "cancelado",
        producto: "Aura Deseos",
        aroma: null,
        cantidad: 1,
        precioUnitario: 15000,
        costoUnitario: null,
      },
    ]);

    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(buffer);
    const hoja = libro.getWorksheet("Ventas");
    expect(hoja).toBeDefined();

    const fila1 = hoja!.getRow(2);
    expect(fila1.getCell(1).value).toBe(12);
    expect(fila1.getCell(2).value).toBe("21/12/2026");
    expect(fila1.getCell(3).value).toBe("Cliente Ejemplo");
    expect(fila1.getCell(4).value).toBe("Entregado");
    expect(fila1.getCell(5).value).toBe("Box Encanto");
    expect(fila1.getCell(6).value).toBe("Lavanda");
    expect(fila1.getCell(7).value).toBe(2);
    expect(fila1.getCell(8).value).toBe(15000);
    expect(fila1.getCell(9).value).toBe(6000);
    expect(fila1.getCell(10).value).toBe(30000);

    const fila2 = hoja!.getRow(3);
    expect(fila2.getCell(1).value).toBe(13);
    expect(fila2.getCell(2).value).toBe("20/12/2026");
    expect(fila2.getCell(4).value).toBe("Cancelado");
    expect(fila2.getCell(9).value).toBeNull();
    expect(fila2.getCell(10).value).toBe(15000);
  });

  it("exporta productos y gastos con números reales y fechas DD/MM/AAAA", async () => {
    const bufProd = await armarExcelProductos([
      {
        nombre: "Box Encanto",
        tipo: "Boxes y regalos",
        precioVenta: 15000,
        stock: 4,
        activo: true,
      },
      {
        nombre: "Vela Antigua",
        tipo: "Velas decorativas",
        precioVenta: 5000,
        stock: 0,
        activo: false,
      },
    ]);

    const libroProd = new ExcelJS.Workbook();
    await libroProd.xlsx.load(bufProd);
    const hojaProd = libroProd.getWorksheet("Productos")!;
    expect(hojaProd.getRow(2).getCell(3).value).toBe(15000);
    expect(hojaProd.getRow(2).getCell(4).value).toBe(4);
    expect(hojaProd.getRow(2).getCell(5).value).toBe("Sí");
    expect(hojaProd.getRow(3).getCell(5).value).toBe("No");

    const bufGastos = await armarExcelGastos([
      {
        fecha: "2026-12-05",
        concepto: "Feria de diseño",
        categoria: "Feria",
        monto: 12000,
      },
    ]);

    const libroGastos = new ExcelJS.Workbook();
    await libroGastos.xlsx.load(bufGastos);
    const hojaGastos = libroGastos.getWorksheet("Gastos")!;
    expect(hojaGastos.getRow(2).getCell(1).value).toBe("05/12/2026");
    expect(hojaGastos.getRow(2).getCell(2).value).toBe("Feria de diseño");
    expect(hojaGastos.getRow(2).getCell(3).value).toBe("Feria");
    expect(hojaGastos.getRow(2).getCell(4).value).toBe(12000);
  });
});
