"use client";

import { useActionState } from "react";
import { cambiarClaveAction, type EstadoCambioClave } from "./actions";
import styles from "./cuenta.module.css";

const estadoInicial: EstadoCambioClave = {};

export function CuentaForm() {
  const [estado, accion, pendiente] = useActionState(
    cambiarClaveAction,
    estadoInicial
  );

  return (
    <form action={accion} className={styles.formulario} noValidate>
      {estado.ok ? (
        <p className={styles.avisoOk} role="status">
          {estado.ok}
        </p>
      ) : null}

      <div className={styles.campo}>
        <label htmlFor="claveActual">Contraseña actual</label>
        <input
          id="claveActual"
          name="claveActual"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(estado.errores?.claveActual)}
          aria-describedby={
            estado.errores?.claveActual ? "error-clave-actual" : undefined
          }
          className={styles.entrada}
        />
        {estado.errores?.claveActual ? (
          <span
            id="error-clave-actual"
            className={styles.errorCampo}
            role="alert"
          >
            {estado.errores.claveActual}
          </span>
        ) : null}
      </div>

      <div className={styles.campo}>
        <label htmlFor="claveNueva">
          Nueva contraseña <span className={styles.ayuda}>(mínimo 10 caracteres)</span>
        </label>
        <input
          id="claveNueva"
          name="claveNueva"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          aria-invalid={Boolean(estado.errores?.claveNueva)}
          aria-describedby={
            estado.errores?.claveNueva ? "error-clave-nueva" : undefined
          }
          className={styles.entrada}
        />
        {estado.errores?.claveNueva ? (
          <span
            id="error-clave-nueva"
            className={styles.errorCampo}
            role="alert"
          >
            {estado.errores.claveNueva}
          </span>
        ) : null}
      </div>

      <div className={styles.campo}>
        <label htmlFor="claveRepetida">Repetir nueva contraseña</label>
        <input
          id="claveRepetida"
          name="claveRepetida"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          aria-invalid={Boolean(estado.errores?.claveRepetida)}
          aria-describedby={
            estado.errores?.claveRepetida ? "error-clave-repetida" : undefined
          }
          className={styles.entrada}
        />
        {estado.errores?.claveRepetida ? (
          <span
            id="error-clave-repetida"
            className={styles.errorCampo}
            role="alert"
          >
            {estado.errores.claveRepetida}
          </span>
        ) : null}
      </div>

      <div className={styles.acciones}>
        <button type="submit" className={styles.botonPrimario} disabled={pendiente}>
          {pendiente ? "Guardando…" : "Cambiar contraseña"}
        </button>
      </div>
    </form>
  );
}
