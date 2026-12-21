import Link from "next/link";
import styles from "./paginas.module.css";
import sitio from "./sitio.module.css";

export function NoExiste() {
  return (
    <>
      <div className={styles.cabeza}>
        <h1>Esta página no existe</h1>
        <p>Puede que el link esté mal escrito o que la vela ya no esté.</p>
      </div>
      <div className={styles.cuerpo}>
        <Link className={sitio.boton} href="/catalogo">
          Ver el catálogo
        </Link>
      </div>
    </>
  );
}
