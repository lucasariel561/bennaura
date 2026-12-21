import type { Metadata } from "next";
import styles from "@/components/sitio/paginas.module.css";
import { TirasAroma } from "@/components/sitio/TirasAroma";
import { getAromas } from "@/lib/sitio/datos";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Aromas — Benn Aura",
  description:
    "Cada fragancia tiene una personalidad. Elegí la que acompañe tu momento.",
};

export default async function AromasPage() {
  const aromas = await getAromas();

  return (
    <>
      <div className={styles.cabeza}>
        <h1>Aromas</h1>
        <p>
          Cada fragancia tiene una personalidad. Elegí la que acompañe tu
          momento.
        </p>
      </div>
      <div className={styles.cuerpo}>
        <TirasAroma aromas={aromas} />
        <p className={styles.nota}>
          Pasá el mouse o tocá una tira para conocer el aroma.
        </p>
      </div>
    </>
  );
}
