import { NextResponse, type NextRequest } from "next/server";
import {
  DURACION_PUERTA_SEGUNDOS,
  NOMBRE_COOKIE_PUERTA,
  puertaAbierta,
} from "@/lib/auth/puerta";
import { NOMBRE_COOKIE_SESION, verificarTokenSesion } from "@/lib/auth/sesion";

// Muestra la página de "no encontrada", como si el panel no existiera.
function noExiste(request: NextRequest) {
  return NextResponse.rewrite(new URL("/no-encontrada", request.url));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secreto = process.env.PANEL_SECRETO;
  const esProduccion = process.env.NODE_ENV === "production";

  // El link secreto deja una marca en el navegador y lleva al login.
  if (pathname.startsWith("/llave/")) {
    const llave = pathname.slice("/llave/".length);
    if (!secreto || !puertaAbierta(llave, secreto, true)) {
      return noExiste(request);
    }
    const respuesta = NextResponse.redirect(new URL("/panel/login", request.url));
    respuesta.cookies.set(NOMBRE_COOKIE_PUERTA, llave, {
      httpOnly: true,
      secure: esProduccion,
      sameSite: "lax",
      path: "/",
      maxAge: DURACION_PUERTA_SEGUNDOS,
    });
    return respuesta;
  }

  const llave = request.cookies.get(NOMBRE_COOKIE_PUERTA)?.value;
  if (!puertaAbierta(llave, secreto, esProduccion)) {
    return noExiste(request);
  }

  if (pathname === "/panel/login") {
    return NextResponse.next();
  }

  const token = request.cookies.get(NOMBRE_COOKIE_SESION)?.value;
  const sesion = await verificarTokenSesion(token);

  if (!sesion) {
    return NextResponse.redirect(new URL("/panel/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/panel", "/panel/:path*", "/llave/:path*"],
};
