"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./NavegacionPanel.module.css";

const seccionesPrincipales = [
  { href: "/panel", etiqueta: "Resumen" },
  { href: "/panel/ventas", etiqueta: "Ventas" },
  { href: "/panel/productos", etiqueta: "Productos" },
  { href: "/panel/insumos", etiqueta: "Insumos" },
  { href: "/panel/clientes", etiqueta: "Clientes" },
  { href: "/panel/gastos", etiqueta: "Gastos" },
  { href: "/panel/reportes", etiqueta: "Reportes" },
];

const seccionesSitio = [
  { href: "/panel/ajustes/colecciones", etiqueta: "Colecciones" },
  { href: "/panel/promociones", etiqueta: "Promociones" },
  { href: "/panel/ajustes", etiqueta: "Ajustes" },
  { href: "/panel/cuenta", etiqueta: "Cuenta" },
];

function Enlaces({ compacto = false }: { compacto?: boolean }) {
  const pathname = usePathname();
  const secciones = compacto
    ? [
        ...seccionesPrincipales.slice(3),
        ...seccionesSitio,
      ]
    : [...seccionesPrincipales, ...seccionesSitio];

  return (
    <nav aria-label="Navegación del panel" className={styles.navegacion}>
      {secciones.map((seccion, indice) => (
        <Link
          className={styles.enlace}
          href={seccion.href}
          key={seccion.href}
          aria-current={pathname === seccion.href ? "page" : undefined}
        >
          {indice === seccionesPrincipales.length && !compacto ? (
            <span className={styles.etiquetaGrupo}>Sitio web</span>
          ) : null}
          <span>{seccion.etiqueta}</span>
        </Link>
      ))}
    </nav>
  );
}

export function NavegacionPanel() {
  const pathname = usePathname();
  return (
    <>
      <aside className={styles.lateral}>
        <Link className={styles.marca} href="/panel">
          BENN AURA
        </Link>
        <Enlaces />
      </aside>

      <nav aria-label="Navegación rápida" className={styles.inferior}>
        {seccionesPrincipales.slice(0, 3).map((seccion) => (
          <Link className={styles.enlaceInferior} href={seccion.href} key={seccion.href} aria-current={pathname === seccion.href ? "page" : undefined}>
            {seccion.etiqueta}
          </Link>
        ))}
        <details className={styles.mas}>
          <summary>Más</summary>
          <div className={styles.menuMas}>
            <Enlaces compacto />
          </div>
        </details>
      </nav>
    </>
  );
}
