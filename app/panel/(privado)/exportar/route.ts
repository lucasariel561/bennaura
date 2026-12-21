import { asc, desc, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { leerSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import {
  aromas,
  clientes,
  gastos,
  productos,
  tipos,
  ventaItems,
  ventas,
} from "@/lib/db/schema";
import { hoyMendoza } from "@/lib/negocio/dinero";
import {
  armarExcelGastos,
  armarExcelProductos,
  armarExcelVentas,
  nombreArchivoExportacion,
} from "@/lib/negocio/exportar";

const esquemaQue = z.enum(["ventas", "productos", "gastos"]);

export async function GET(request: NextRequest) {
  const sesion = await leerSesion();
  if (!sesion) {
    return new NextResponse("No autorizado.", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const validado = esquemaQue.safeParse(
    request.nextUrl.searchParams.get("que"),
  );
  if (!validado.success) {
    return new NextResponse(
      "Parámetro inválido. Usá ?que=ventas, productos o gastos.",
      {
        status: 400,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const que = validado.data;
  const hoy = hoyMendoza();
  let buffer: ArrayBuffer;

  if (que === "ventas") {
    const filas = await db
      .select({
        nPedido: ventas.nPedido,
        fecha: ventas.fecha,
        cliente: clientes.nombre,
        estado: ventas.estado,
        productoNombre: productos.nombre,
        productoTexto: ventaItems.productoTexto,
        aroma: aromas.nombre,
        cantidad: ventaItems.cantidad,
        precioUnitario: ventaItems.precioUnitario,
        costoUnitario: ventaItems.costoUnitario,
      })
      .from(ventaItems)
      .innerJoin(ventas, eq(ventaItems.ventaId, ventas.id))
      .leftJoin(clientes, eq(ventas.clienteId, clientes.id))
      .leftJoin(productos, eq(ventaItems.productoId, productos.id))
      .leftJoin(aromas, eq(ventaItems.aromaId, aromas.id))
      .orderBy(desc(ventas.fecha), desc(ventas.nPedido), asc(ventaItems.id));

    buffer = await armarExcelVentas(
      filas.map((fila) => ({
        nPedido: fila.nPedido,
        fecha: fila.fecha,
        cliente: fila.cliente,
        estado: fila.estado,
        producto:
          fila.productoNombre ?? fila.productoTexto ?? "Producto sin nombre",
        aroma: fila.aroma,
        cantidad: fila.cantidad,
        precioUnitario: fila.precioUnitario,
        costoUnitario: fila.costoUnitario,
      })),
    );
  } else if (que === "productos") {
    const filas = await db
      .select({
        nombre: productos.nombre,
        tipo: tipos.nombre,
        precioVenta: productos.precioVenta,
        stock: productos.stock,
        activo: productos.activo,
      })
      .from(productos)
      .innerJoin(tipos, eq(productos.tipoId, tipos.id))
      .orderBy(asc(productos.nombre));

    buffer = await armarExcelProductos(filas);
  } else {
    const filas = await db
      .select({
        fecha: gastos.fecha,
        concepto: gastos.concepto,
        categoria: gastos.categoria,
        monto: gastos.monto,
      })
      .from(gastos)
      .orderBy(desc(gastos.fecha), desc(gastos.id));

    buffer = await armarExcelGastos(filas);
  }

  const archivo = nombreArchivoExportacion(que, hoy);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${archivo}"`,
      "Cache-Control": "no-store",
    },
  });
}
