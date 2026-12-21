"use client";

import { useRouter } from "next/navigation";
import { tocarYNavegar } from "@/lib/sitio/tocarYNavegar";
import styles from "./paginas.module.css";

export function TirasAroma({
  aromas,
}: {
  aromas: {
    id: number;
    nombre: string;
    color: string;
    personalidad: string | null;
  }[];
}) {
  const router = useRouter();

  return (
    <div className={styles.tiras}>
      {aromas.map((aroma) => {
        const href = `/catalogo?aroma=${aroma.id}`;
        return (
          <a
            key={aroma.id}
            href={href}
            className={styles.tira}
            style={{ "--c": aroma.color } as React.CSSProperties}
            onClick={(e) => {
              e.preventDefault();
              // En celular la tira se levanta y deja leer la personalidad antes de ir.
              tocarYNavegar(e.currentTarget, href, router, 1400);
            }}
          >
            <b>{aroma.nombre}</b>
            <span>
              {aroma.personalidad ? (
                <>
                  <i>{aroma.personalidad}</i>
                  <br />
                </>
              ) : null}
              Ver velas con este aroma
            </span>
          </a>
        );
      })}
    </div>
  );
}
