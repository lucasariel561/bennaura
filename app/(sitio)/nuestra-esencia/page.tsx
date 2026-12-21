import type { Metadata } from "next";
import styles from "@/components/sitio/paginas.module.css";
import { getAjustes } from "@/lib/sitio/datos";

export const revalidate = 3600;

export const metadata: Metadata = { title: "Nuestra esencia — Benn Aura" };

export default async function EsenciaPage() {
  const ajustes = await getAjustes();
  const texto = ajustes.pie_esencia?.trim() ?? "";

  return (
    <>
      <div className={styles.cabeza}>
        <h1>Nuestra esencia</h1>
      </div>
      <div className={styles.cuerpo}>
        <p className={styles.texto}>
          {texto ||
            "Muy pronto te contamos quiénes somos y cómo nace cada vela."}
        </p>
      </div>
    </>
  );
}
