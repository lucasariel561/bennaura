"use client";

import { useState } from "react";
import { linkWhatsApp, normalizarNumero } from "@/lib/negocio/whatsapp";

export function CampoWhatsApp({ inicial }: { inicial: string }) {
  const [numero, setNumero] = useState(inicial);
  const normalizado = normalizarNumero(numero);

  return (
    <label>
      Número de WhatsApp
      <input
        name="whatsapp_numero"
        value={numero}
        onChange={(e) => setNumero(e.target.value)}
        placeholder="Ej.: 261 555-1234"
        inputMode="tel"
      />
      <span>
        {normalizado ? (
          <>
            Se usa como +{normalizado}.{" "}
            <a
              href={linkWhatsApp(numero, "Hola! Probando el botón de la web.")}
              target="_blank"
              rel="noreferrer"
            >
              Probar
            </a>
          </>
        ) : (
          "Sin número, los botones de WhatsApp no aparecen en el sitio."
        )}
      </span>
    </label>
  );
}
