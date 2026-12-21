import Link from "next/link";
import { Logo } from "./Logo";
import styles from "./sitio.module.css";

export function Pie({ instagram }: { instagram: string }) {
  const usuario = instagram.trim().replace(/^@/, "");

  return (
    <footer className={styles.pie}>
      <div className={styles.pieMarca}>
        <Logo className={styles.logoPie} />
        <b>BENN AURA</b>
        <span>Velas artesanales · Mendoza</span>
      </div>
      <div className={styles.pieLinks}>
        <Link href="/nuestra-esencia">Nuestra esencia</Link>
        <Link href="/medios-de-pago">Medios de pago</Link>
        {usuario ? (
          <a href={`https://www.instagram.com/${encodeURIComponent(usuario)}/`}>
            Instagram @{usuario}
          </a>
        ) : null}
      </div>
    </footer>
  );
}
