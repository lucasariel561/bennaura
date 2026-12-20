import { NavegacionPanel } from "@/components/panel/NavegacionPanel";
import { exigirSesion } from "@/lib/auth/sesion";
import styles from "./panel.module.css";

export default async function PanelPrivadoLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await exigirSesion();

  return (
    <div className={styles.panel}>
      <NavegacionPanel />
      <main className={styles.contenido}>{children}</main>
    </div>
  );
}
