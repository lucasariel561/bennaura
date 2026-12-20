"use client";
import { useFormStatus } from "react-dom";
import styles from "@/app/panel/(privado)/comun.module.css";
export function BotonEliminarCompra({
  cantidad,
  unidad,
}: {
  cantidad: number;
  unidad: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={styles.botonSecundario}
      disabled={pending}
      onClick={(event) => {
        if (
          !confirm(
            `Se van a restar ${cantidad} ${unidad} del stock. ¿Eliminar esta compra?`,
          )
        )
          event.preventDefault();
      }}
    >
      {pending ? "Eliminando…" : "Eliminar"}
    </button>
  );
}
