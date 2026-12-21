"use client";

import { useRouter } from "next/navigation";
import { tocarYNavegar } from "@/lib/sitio/tocarYNavegar";
import { VelaDibujo } from "./Logo";
import styles from "./inicio.module.css";

export function Candelario({
  velas,
}: {
  velas: { nombre: string; href: string }[];
}) {
  const router = useRouter();

  return (
    <div className={styles.grada}>
      {velas.map((vela) => (
        <a
          key={vela.href}
          href={vela.href}
          className={styles.vot}
          onClick={(e) => {
            e.preventDefault();
            tocarYNavegar(e.currentTarget, vela.href, router);
          }}
        >
          <span className={styles.halo} />
          <span className={styles.llama} />
          <VelaDibujo className={styles.velaDibujo} />
          <b>{vela.nombre}</b>
          <small>Ver vela</small>
        </a>
      ))}
    </div>
  );
}
