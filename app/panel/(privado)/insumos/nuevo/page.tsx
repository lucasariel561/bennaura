import Link from "next/link";
import type { Metadata } from "next";
import { guardarInsumo } from "../actions";
import styles from "@/app/panel/(privado)/comun.module.css";
export const metadata: Metadata = { title: "Nuevo insumo — Panel Benn Aura" };
export default async function NuevoInsumo({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className={styles.contenedor}>
      <Link href="/panel/insumos">← Insumos</Link>
      <h1>Nuevo insumo</h1>
      {error ? <p role="alert">{error}</p> : null}
      <form action={guardarInsumo} className={styles.form}>
        <label>
          Nombre
          <input name="nombre" required />
        </label>
        <label>
          Categoría
          <select name="categoria">
            <option value="material">Material</option>
            <option value="packaging">Packaging</option>
          </select>
        </label>
        <label>
          Unidad
          <input name="unidad" placeholder="gramos, cm, unidades…" required />
        </label>
        <label>
          Stock mínimo
          <input
            name="stockMinimo"
            type="number"
            min="0"
            step="any"
            defaultValue="0"
            required
          />
        </label>
        <button className={styles.boton}>Guardar insumo</button>
      </form>
    </div>
  );
}
