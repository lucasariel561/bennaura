import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { usuarios } from "@/lib/db/schema";
import { cerrarSesionAction } from "./actions";
import { CuentaForm } from "./CuentaForm";
import styles from "./cuenta.module.css";

export const metadata: Metadata = {
  title: "Cuenta — Panel Benn Aura",
};

export default async function CuentaPage() {
  const { usuarioId } = await exigirSesion();

  const filas = await db
    .select({
      nombre: usuarios.nombre,
      email: usuarios.email,
    })
    .from(usuarios)
    .where(eq(usuarios.id, usuarioId))
    .limit(1);

  const usuario = filas[0];
  if (!usuario) {
    redirect("/panel/login");
  }

  return (
    <div className={styles.contenedor}>
      <div className={styles.encabezado}>
        <div>
          <Link href="/panel" className={styles.volver}>
            ← Volver al panel
          </Link>
          <h1 className={styles.titulo}>Cuenta</h1>
          <p className={styles.subtitulo}>
            Sesión iniciada como <strong>{usuario.nombre}</strong> ({usuario.email})
          </p>
        </div>

        <form action={cerrarSesionAction}>
          <button type="submit" className={styles.botonSecundario}>
            Cerrar sesión
          </button>
        </form>
      </div>

      <section className={styles.caja}>
        <h2 className={styles.subtituloCaja}>Cambiar contraseña</h2>
        <CuentaForm />
      </section>
    </div>
  );
}
