"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { evaluarIntento } from "@/lib/auth/bloqueo";
import { verificar } from "@/lib/auth/claves";
import { crearSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { usuarios } from "@/lib/db/schema";

export type EstadoLogin = {
  error?: string;
  email?: string;
};

const ERROR_GENERICO = "Email o contraseña incorrectos";
const ERROR_BLOQUEO = "Demasiados intentos. Probá de nuevo en unos minutos.";

// Hash bcrypt válido (costo 12) para igualar tiempos cuando el email no existe
const HASH_SIMULADO =
  "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oL2sH1m2W";

const esquemaLogin = z.object({
  email: z.string().trim().toLowerCase().email(),
  clave: z.string().min(1),
});

export async function iniciarSesionAction(
  _previo: EstadoLogin,
  formData: FormData
): Promise<EstadoLogin> {
  const emailRaw = String(formData.get("email") ?? "").trim();
  const claveRaw = String(formData.get("clave") ?? "");

  const validado = esquemaLogin.safeParse({
    email: emailRaw,
    clave: claveRaw,
  });

  if (!validado.success) {
    return { error: ERROR_GENERICO, email: emailRaw };
  }

  const { email, clave } = validado.data;

  const filas = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, email))
    .limit(1);

  const usuario = filas[0];
  if (!usuario) {
    await verificar(clave, HASH_SIMULADO);
    return { error: ERROR_GENERICO, email: emailRaw };
  }

  const ahora = new Date();
  if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > ahora) {
    return { error: ERROR_BLOQUEO, email: emailRaw };
  }

  const ok = await verificar(clave, usuario.passwordHash);
  const resultado = evaluarIntento(
    { fallos: usuario.fallos, bloqueadoHasta: usuario.bloqueadoHasta },
    ok,
    ahora
  );

  await db
    .update(usuarios)
    .set({
      fallos: resultado.fallos,
      bloqueadoHasta: resultado.bloqueadoHasta,
    })
    .where(eq(usuarios.id, usuario.id));

  if (!resultado.permitido) {
    const bloqueada =
      resultado.bloqueadoHasta !== null && resultado.bloqueadoHasta > ahora;
    return {
      error: bloqueada ? ERROR_BLOQUEO : ERROR_GENERICO,
      email: emailRaw,
    };
  }

  await crearSesion(usuario.id, formData.get("mantener") === "on");
  redirect("/panel");
}
