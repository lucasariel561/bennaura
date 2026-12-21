import type { Metadata } from "next";
import comun from "@/app/panel/(privado)/comun.module.css";
import { getAjustes } from "@/lib/sitio/datos";
import { guardarContacto } from "./actions";
import { CampoWhatsApp } from "./CampoWhatsApp";

export const metadata: Metadata = { title: "Ajustes — Panel Benn Aura" };

export default async function AjustesPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; error?: string }>;
}) {
  const [{ aviso, error }, ajustes] = await Promise.all([
    searchParams,
    getAjustes(),
  ]);

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Ajustes</h1>
          <p>Datos y textos que se ven en el sitio.</p>
        </div>
      </header>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}
      {error ? <p role="alert">{error}</p> : null}

      <form action={guardarContacto} className={comun.form}>
        <CampoWhatsApp inicial={ajustes.whatsapp_numero ?? ""} />
        <label>
          Instagram
          <input
            name="instagram"
            defaultValue={ajustes.instagram ?? ""}
            placeholder="benn.aura"
          />
          <span>Sin la @.</span>
        </label>
        <label style={{ gridColumn: "1 / -1" }}>
          Nuestra esencia
          <textarea
            name="pie_esencia"
            rows={6}
            defaultValue={ajustes.pie_esencia ?? ""}
            placeholder="Quiénes son, cómo nace cada vela…"
          />
          <span>
            Se ve en la página Nuestra esencia. Los saltos de línea se respetan.
          </span>
        </label>
        <label style={{ gridColumn: "1 / -1" }}>
          Medios de pago (texto extra)
          <textarea
            name="pie_medios_pago"
            rows={4}
            defaultValue={ajustes.pie_medios_pago ?? ""}
            placeholder="Por ejemplo: alias para transferir, si hay recargo…"
          />
          <span>Va debajo de la lista de medios de pago.</span>
        </label>
        <button className={comun.boton}>Guardar</button>
      </form>
    </div>
  );
}
