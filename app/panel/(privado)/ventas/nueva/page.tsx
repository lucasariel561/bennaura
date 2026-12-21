import type { Metadata } from "next";
import Link from "next/link";
import comun from "@/app/panel/(privado)/comun.module.css";
import { crearVenta } from "../actions";
import { FormularioVenta } from "../FormularioVenta";
import { cargarOpcionesNuevaVenta } from "../opciones";

export const metadata: Metadata = { title: "Nueva venta — Panel Benn Aura" };

export default async function NuevaVentaPage({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string }>;
}) {
  const [{ cliente }, opciones] = await Promise.all([
    searchParams,
    cargarOpcionesNuevaVenta(),
  ]);

  const clienteNumero = Number(cliente);
  const clienteInicialId =
    Number.isInteger(clienteNumero) &&
    clienteNumero > 0 &&
    opciones.clientes.some((c) => c.id === clienteNumero)
      ? String(clienteNumero)
      : "";

  return (
    <div className={comun.contenedor}>
      <Link className={comun.volver} href="/panel/ventas">
        ← Ventas
      </Link>
      <header>
        <div>
          <h1>Nueva venta</h1>
          <p>
            El número de pedido se asigna solo al guardar y el costo actual de
            cada producto queda congelado.
          </p>
        </div>
      </header>

      <FormularioVenta
        accion={crearVenta}
        clienteInicialId={clienteInicialId}
        {...opciones}
      />
    </div>
  );
}
