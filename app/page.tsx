import styles from "./page.module.css";

export default function InicioBase() {
  return (
    <main className={styles.contenedor}>
      <p className={styles.lema}>Aromas · Intenciones · Regalos</p>
      <h1 className={styles.titulo}>Benn Aura</h1>
      <p className={styles.bajada}>El arte de crear momentos.</p>
    </main>
  );
}
