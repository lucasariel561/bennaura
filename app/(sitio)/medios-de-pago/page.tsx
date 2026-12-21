import type { Metadata } from "next";
import styles from "@/components/sitio/paginas.module.css";
import { getAjustes, getMediosPago } from "@/lib/sitio/datos";

export const revalidate = 3600;

export const metadata: Metadata = { title: "Medios de pago — Benn Aura" };

export default async function MediosDePagoPage() {
  const [ajustes, medios] = await Promise.all([getAjustes(), getMediosPago()]);
  const texto = ajustes.pie_medios_pago?.trim() ?? "";

  return (
    <>
      <div className={styles.cabeza}>
        <h1>Medios de pago</h1>
        <p>Coordinamos el pago por WhatsApp cuando hacés tu pedido.</p>
      </div>
      <div className={styles.cuerpo}>
        {medios.length > 0 ? (
          <ul className={styles.lista}>
            {medios.map((medio) => (
              <li key={medio.nombre}>{medio.nombre}</li>
            ))}
          </ul>
        ) : null}
        {texto ? <p className={styles.texto}>{texto}</p> : null}
      </div>
    </>
  );
}
