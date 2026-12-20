"use client";

import { useActionState } from "react";
import { iniciarSesionAction, type EstadoLogin } from "./actions";
import styles from "./login.module.css";

const estadoInicial: EstadoLogin = {};

export function LoginForm() {
  const [estado, accion, pendiente] = useActionState(
    iniciarSesionAction,
    estadoInicial
  );

  return (
    <form action={accion} className={styles.formulario} noValidate>
      {estado.error ? (
        <p className={styles.alertaError} role="alert">
          {estado.error}
        </p>
      ) : null}

      <div className={styles.campo}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={estado.email ?? ""}
          required
          className={styles.entrada}
        />
      </div>

      <div className={styles.campo}>
        <label htmlFor="clave">Contraseña</label>
        <input
          id="clave"
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          className={styles.entrada}
        />
      </div>

      <button type="submit" className={styles.boton} disabled={pendiente}>
        {pendiente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
