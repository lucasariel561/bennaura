import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const NOMBRE_COOKIE_SESION = "sesion";
const DURACION_SESION_SEGUNDOS = 60 * 60 * 24 * 30; // 30 días

function obtenerSecreto(): Uint8Array {
  const secreto = process.env.SESSION_SECRET;
  if (!secreto || secreto.length < 32) {
    throw new Error(
      "SESSION_SECRET debe estar configurada y tener al menos 32 caracteres."
    );
  }
  return new TextEncoder().encode(secreto);
}

export async function firmarTokenSesion(usuarioId: number): Promise<string> {
  return new SignJWT({ usuarioId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(obtenerSecreto());
}

export async function verificarTokenSesion(
  token: string | undefined
): Promise<{ usuarioId: number } | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, obtenerSecreto(), {
      algorithms: ["HS256"],
    });
    const usuarioId = payload.usuarioId;
    if (
      typeof usuarioId !== "number" ||
      !Number.isInteger(usuarioId) ||
      usuarioId <= 0
    ) {
      return null;
    }
    return { usuarioId };
  } catch {
    return null;
  }
}

export async function crearSesion(usuarioId: number): Promise<void> {
  const token = await firmarTokenSesion(usuarioId);
  const cookieStore = await cookies();
  cookieStore.set(NOMBRE_COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_SEGUNDOS,
  });
}

export async function leerSesion(): Promise<{ usuarioId: number } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(NOMBRE_COOKIE_SESION)?.value;
  return verificarTokenSesion(token);
}

export async function exigirSesion(): Promise<{ usuarioId: number }> {
  const sesion = await leerSesion();
  if (!sesion) {
    redirect("/panel/login");
  }
  return sesion;
}

export async function cerrarSesion(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(NOMBRE_COOKIE_SESION);
}
