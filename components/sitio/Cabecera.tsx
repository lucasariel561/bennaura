"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import styles from "./sitio.module.css";

// El menú que pidió Sabrina.
const SECCIONES = [
  { href: "/", etiqueta: "Inicio" },
  { href: "/catalogo", etiqueta: "Catálogo" },
  { href: "/aromas", etiqueta: "Aromas" },
  { href: "/colecciones", etiqueta: "Colecciones" },
  { href: "/promociones", etiqueta: "Promociones" },
  { href: "/contacto", etiqueta: "Contacto" },
];

export function Cabecera({ linkWhatsApp }: { linkWhatsApp: string | null }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);

  function esActual(href: string) {
    return href === "/" ? ruta === "/" : ruta.startsWith(href);
  }

  return (
    <header className={styles.cabecera}>
      <Link className={styles.marca} href="/" onClick={() => setAbierto(false)}>
        <Logo className={styles.logo} />
        <b>BENN AURA</b>
      </Link>

      <nav
        id="menu-sitio"
        aria-label="Secciones"
        className={`${styles.menu} ${abierto ? styles.menuAbierto : ""}`}
      >
        {SECCIONES.map((seccion) => (
          <Link
            key={seccion.href}
            href={seccion.href}
            aria-current={esActual(seccion.href) ? "page" : undefined}
            onClick={() => setAbierto(false)}
          >
            {seccion.etiqueta}
          </Link>
        ))}
      </nav>

      {linkWhatsApp ? (
        <a className={`${styles.boton} ${styles.botonWa}`} href={linkWhatsApp}>
          <span className={styles.largo}>Escribinos por </span>WhatsApp
        </a>
      ) : null}

      <button
        type="button"
        className={styles.hamburguesa}
        aria-expanded={abierto}
        aria-controls="menu-sitio"
        aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setAbierto(!abierto)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            d={abierto ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </header>
  );
}
