"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hashear, verificar } from "@/lib/auth/claves";
import { cerrarSesion, exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { usuarios } from "@/lib/db/schema";

export type EstadoCambioClave = {
  ok?: string;
  errores?: {
    claveActual?: string;
    claveNueva?: string;
    claveRepetida?: string;
  };
};

const esquemaCambioClave = z
  .object({
    claveActual: z.string().min(1, "Ingresá tu contraseña actual."),
    claveNueva: z
      .string()
      .min(10, "La nueva contraseña debe tener al menos 10 caracteres."),
    claveRepetida: z.string().min(1, "Repetí la nueva contraseña."),
  })
  .refine((datos) => datos.claveNueva === datos.claveRepetida, {
    path: ["claveRepetida"],
    message: "Las contraseñas nuevas no coinciden.",
  });

export async function cambiarClaveAction(
  _previo: EstadoCambioClave,
  formData: FormData
): Promise<EstadoCambioClave> {
  const { usuarioId } = await exigirSesion();

  const validado = esquemaCambioClave.safeParse({
    claveActual: String(formData.get("claveActual") ?? ""),
    claveNueva: String(formData.get("claveNueva") ?? ""),
    claveRepetida: String(formData.get("claveRepetida") ?? ""),
  });

  if (!validado.success) {
    const errores: NonNullable<EstadoCambioClave["errores"]> = {};
    for (const issue of validado.error.issues) {
      const campo = issue.path[0];
      if (
        (campo === "claveActual" ||
          campo === "claveNueva" ||
          campo === "claveRepetida") &&
        !errores[campo]
      ) {
        errores[campo] = issue.message;
      }
    }
    return { errores };
  }

  const filas = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, usuarioId))
    .limit(1);

  const usuario = filas[0];
  if (!usuario) {
    await cerrarSesion();
    redirect("/panel/login");
  }

  const coincide = await verificar(
    validado.data.claveActual,
    usuario.passwordHash
  );
  if (!coincide) {
    return {
      errores: {
        claveActual: "La contraseña actual es incorrecta.",
      },
    };
  }

  const nuevoHash = await hashear(validado.data.claveNueva);

  await db
    .update(usuarios)
    .set({
      passwordHash: nuevoHash,
      fallos: 0,
      bloqueadoHasta: null,
    })
    .where(eq(usuarios.id, usuario.id));

  return { ok: "Contraseña actualizada." };
}

export async function cerrarSesionAction(): Promise<void> {
  await exigirSesion();
  await cerrarSesion();
  redirect("/panel/login");
}
