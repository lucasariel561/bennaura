import type { Metadata } from "next";
import {
  IconoInstagram,
  IconoWhatsApp,
} from "@/components/sitio/IconosRedes";
import styles from "@/components/sitio/paginas.module.css";
import sitio from "@/components/sitio/sitio.module.css";
import { formatoPesos } from "@/lib/negocio/dinero";
import { linkWhatsApp } from "@/lib/negocio/whatsapp";
import { getAjustes, getZonasEntrega } from "@/lib/sitio/datos";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Contacto — Benn Aura",
  description:
    "Pedidos, consultas o una idea para un regalo: escribinos por WhatsApp.",
};

export default async function ContactoPage() {
  const [ajustes, zonas] = await Promise.all([getAjustes(), getZonasEntrega()]);
  const numero = ajustes.whatsapp_numero?.trim() ?? "";
  const instagram = ajustes.instagram?.trim().replace(/^@/, "") ?? "";

  return (
    <div className={styles.contacto}>
      <div>
        <h1>Hablemos.</h1>
        <p>
          Pedidos, consultas o una idea para un regalo: escribinos y te
          respondemos por WhatsApp.
        </p>
        {numero ? (
          <a
            className={`${sitio.boton} ${sitio.botonLleno}`}
            href={linkWhatsApp(numero, "")}
          >
            Escribinos por WhatsApp
          </a>
        ) : null}
      </div>

      <dl className={styles.datos}>
        {numero ? (
          <div>
            <dt>
              <IconoWhatsApp />
              WhatsApp
            </dt>
            <dd>
              <a href={linkWhatsApp(numero, "")}>{numero}</a>
            </dd>
          </div>
        ) : null}
        {instagram ? (
          <div>
            <dt>
              <IconoInstagram />
              Instagram
            </dt>
            <dd>
              <a
                href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}
              >
                @{instagram}
              </a>
            </dd>
          </div>
        ) : null}
        <div>
          <dt>Dónde estamos</dt>
          <dd>Mendoza</dd>
        </div>
        {zonas.length > 0 ? (
          <div>
            <dt>Entregas</dt>
            <dd>
              {zonas
                .map((z) =>
                  z.costo !== null
                    ? `${z.nombre} (${formatoPesos(z.costo)})`
                    : z.nombre,
                )
                .join(" · ")}
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
