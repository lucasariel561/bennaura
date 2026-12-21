"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { clientes } from "@/lib/db/schema";
import { validarCliente } from "@/lib/negocio/clientes";

export type ValoresCliente = {
  nombre: string;
  telefono: string;
  notas: string;
};

export type EstadoCliente = {
  error?: string;
  valores?: ValoresCliente;
  intento?: number;
};

const esquemaId = z.number().int().positive();
const esquemaIdOpcional = esquemaId.nullable();
const esquemaCambiarEstado = z.object({
  id: esquemaId,
  activo: z.boolean(),
});

export async function guardarCliente(
  id: number | null,
  previo: EstadoCliente,
  formData: FormData,
): Promise<EstadoCliente> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "El cliente no es válido.", intento };
  }

  const valores: ValoresCliente = {
    nombre: String(formData.get("nombre") ?? ""),
    telefono: String(formData.get("telefono") ?? ""),
    notas: String(formData.get("notas") ?? ""),
  };

  const validado = validarCliente(valores);
  if (!validado.ok) {
    return { error: validado.error, valores, intento };
  }

  let clienteId = idValidado.data;
  if (clienteId === null) {
    const [nuevo] = await db
      .insert(clientes)
      .values({
        nombre: validado.datos.nombre,
        telefono: validado.datos.telefono,
        notas: validado.datos.notas,
        activo: true,
      })
      .$returningId();
    clienteId = nuevo.id;
  } else {
    await db
      .update(clientes)
      .set({
        nombre: validado.datos.nombre,
        telefono: validado.datos.telefono,
        notas: validado.datos.notas,
      })
      .where(eq(clientes.id, clienteId));
  }

  revalidatePath("/panel", "layout");
  const aviso =
    idValidado.data === null ? "Cliente creado" : "Cliente guardado";
  redirect(
    `/panel/clientes/${clienteId}?aviso=${encodeURIComponent(aviso)}`,
  );
}

export async function cambiarEstadoCliente(id: number, activo: boolean) {
  await exigirSesion();

  const validado = esquemaCambiarEstado.safeParse({ id, activo });
  if (!validado.success) {
    return;
  }

  await db
    .update(clientes)
    .set({ activo: validado.data.activo })
    .where(eq(clientes.id, validado.data.id));

  revalidatePath("/panel", "layout");
  const aviso = validado.data.activo
    ? "Cliente activado"
    : "Cliente desactivado";
  redirect(
    `/panel/clientes/${validado.data.id}?aviso=${encodeURIComponent(aviso)}`,
  );
}
