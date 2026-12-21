"use client";

import { useRouter } from "next/navigation";
import { tocarYNavegar } from "@/lib/sitio/tocarYNavegar";
import { Logo, VelaDibujo } from "./Logo";
import styles from "./inicio.module.css";

export function CajaRegalo({
  cajas,
}: {
  cajas: { nombre: string; trae: string; precio: string; href: string }[];
}) {
  const router = useRouter();

  return (
    <div className={styles.cajas}>
      {cajas.map((caja) => (
        <a
          key={caja.href}
          href={caja.href}
          className={styles.caja}
          onClick={(e) => {
            e.preventDefault();
            tocarYNavegar(e.currentTarget, caja.href, router);
          }}
        >
          <div className={styles.escena}>
            <div className={styles.cajon}>
              <VelaDibujo />
              <VelaDibujo />
              <VelaDibujo />
            </div>
            <div className={styles.tapa}>
              <Logo />
              <h3>{caja.nombre}</h3>
              <small>{caja.trae}</small>
            </div>
          </div>
          <p>{caja.precio}</p>
        </a>
      ))}
    </div>
  );
}
