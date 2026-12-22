"use client";

import { useActionState, useState } from "react";
import { iniciarSesionAction, type EstadoLogin } from "./actions";
import styles from "./login.module.css";

const estadoInicial: EstadoLogin = {};

export function LoginForm() {
  const [estado, accion, pendiente] = useActionState(
    iniciarSesionAction,
    estadoInicial
  );
  const [verClave, setVerClave] = useState(false);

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
          autoComplete="username"
          defaultValue={estado.email ?? ""}
          required
          className={styles.entrada}
        />
      </div>

      <div className={styles.campo}>
        <label htmlFor="clave">Contraseña</label>
        <div className={styles.conBoton}>
          <input
            id="clave"
            name="clave"
            type={verClave ? "text" : "password"}
            autoComplete="current-password"
            required
            className={styles.entrada}
          />
          <button
            type="button"
            className={styles.verClave}
            aria-pressed={verClave}
            aria-controls="clave"
            onClick={() => setVerClave(!verClave)}
          >
            {verClave ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>

      <label className={styles.casilla}>
        <input type="checkbox" name="mantener" defaultChecked />
        Mantener la sesión abierta
      </label>

      <button type="submit" className={styles.boton} disabled={pendiente}>
        {pendiente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
