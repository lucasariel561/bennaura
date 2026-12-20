import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { usuarios } from "@/lib/db/schema";
import { cerrarSesionAction } from "./cuenta/actions";
import styles from "./cuenta/cuenta.module.css";

export const metadata: Metadata = {
  title: "Panel — Benn Aura",
};

export default async function PanelInicioProvisorio() {
  const { usuarioId } = await exigirSesion();

  const filas = await db
    .select({ nombre: usuarios.nombre, email: usuarios.email })
    .from(usuarios)
    .where(eq(usuarios.id, usuarioId))
    .limit(1);

  const usuario = filas[0];
  if (!usuario) {
    redirect("/panel/login");
  }

  return (
    <main className={styles.contenedor}>
      <div className={styles.encabezado}>
        <div>
          <h1 className={styles.titulo}>Panel de Benn Aura</h1>
          <p className={styles.subtitulo}>
            Hola, <strong>{usuario.nombre}</strong> ({usuario.email}).
          </p>
        </div>

        <form action={cerrarSesionAction}>
          <button type="submit" className={styles.botonSecundario}>
            Cerrar sesión
          </button>
        </form>
      </div>

      <section className={styles.caja}>
        <h2 className={styles.subtituloCaja}>Mi cuenta</h2>
        <p className={styles.subtitulo} style={{ marginBottom: 18 }}>
          Desde acá podés cambiar tu contraseña o cerrar la sesión.
        </p>
        <Link href="/panel/cuenta" className={styles.botonPrimario} style={{ display: "inline-block" }}>
          Ir a Cuenta
        </Link>
      </section>
    </main>
  );
}
