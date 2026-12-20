import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leerSesion } from "@/lib/auth/sesion";
import { LoginForm } from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Entrar al panel — Benn Aura",
};

export default async function LoginPage() {
  const sesion = await leerSesion();
  if (sesion) {
    redirect("/panel");
  }

  return (
    <main className={styles.pantalla}>
      <section className={styles.tarjeta}>
        <div className={styles.cabecera}>
          <svg
            viewBox="0 0 64 64"
            className={styles.logo}
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="31" fill="#E9DFD0" />
            <path
              d="M16 46c-6-8-6-20 1-28"
              fill="none"
              stroke="#92947A"
              strokeWidth="1.2"
            />
            <path
              d="M48 46c6-8 6-20-1-28"
              fill="none"
              stroke="#92947A"
              strokeWidth="1.2"
            />
            <g fill="#92947A">
              <ellipse
                cx="13"
                cy="26"
                rx="1.6"
                ry="3.4"
                transform="rotate(-25 13 26)"
              />
              <ellipse
                cx="12"
                cy="34"
                rx="1.6"
                ry="3.4"
                transform="rotate(-10 12 34)"
              />
              <ellipse
                cx="51"
                cy="26"
                rx="1.6"
                ry="3.4"
                transform="rotate(25 51 26)"
              />
              <ellipse
                cx="52"
                cy="34"
                rx="1.6"
                ry="3.4"
                transform="rotate(10 52 34)"
              />
            </g>
            <g fill="#a493c0">
              <circle cx="17" cy="16" r="1.4" />
              <circle cx="15" cy="20" r="1.4" />
              <circle cx="19" cy="12" r="1.3" />
            </g>
            <text
              x="25"
              y="33"
              fontFamily="var(--fuente-titulo), serif"
              fontSize="15"
              fill="#72513F"
            >
              B
            </text>
            <text
              x="31"
              y="44"
              fontFamily="var(--fuente-titulo), serif"
              fontSize="15"
              fill="#72513F"
            >
              A
            </text>
          </svg>
          <p className={styles.marca}>BENN AURA</p>
          <h1 className={styles.titulo}>Panel de gestión</h1>
        </div>

        <LoginForm />
      </section>
    </main>
  );
}
