import type { Metadata } from "next";
import Link from "next/link";
import { FotoProducto } from "@/components/sitio/FotoProducto";
import styles from "@/components/sitio/paginas.module.css";
import sitio from "@/components/sitio/sitio.module.css";
import { fechaLarga, formatoPesos } from "@/lib/negocio/dinero";
import { linkWhatsApp } from "@/lib/negocio/whatsapp";
import { getAjustes, getPromosVigentes } from "@/lib/sitio/datos";

// Las promos dependen del día: se revisan cada hora además de cuando las editan.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Promociones — Benn Aura",
  description:
    "Lo que está con precio especial ahora. Se pide igual que siempre, por WhatsApp.",
};

type PromoSitio = Awaited<ReturnType<typeof getPromosVigentes>>[number];

// Precio grande y precio tachado de la etiqueta.
function precios(promo: PromoSitio): {
  grande: string;
  tachado: string | null;
} {
  const lista = promo.productos.reduce((total, p) => total + p.precioVenta, 0);

  if (promo.tipo === "combo" && promo.precio !== null) {
    return {
      grande: formatoPesos(promo.precio),
      tachado: lista > promo.precio ? formatoPesos(lista) : null,
    };
  }

  const porcentaje = promo.porcentaje ?? 0;
  if (promo.productos.length === 1) {
    // Mismo redondeo que el resto del sistema: a múltiplo de $10.
    const conDescuento = Math.round((lista * (1 - porcentaje / 100)) / 10) * 10;
    return { grande: formatoPesos(conDescuento), tachado: formatoPesos(lista) };
  }
  return { grande: `${porcentaje} % off`, tachado: null };
}

export default async function PromocionesPage() {
  const [promos, ajustes] = await Promise.all([
    getPromosVigentes(),
    getAjustes(),
  ]);
  const numero = ajustes.whatsapp_numero?.trim() ?? "";

  return (
    <>
      <div className={styles.cabeza}>
        <h1>Promociones</h1>
        <p>
          Lo que está con precio especial ahora. Se pide igual que siempre, por
          WhatsApp.
        </p>
      </div>

      <div className={styles.cuerpo}>
        {promos.length === 0 ? (
          <div className={styles.vacio}>
            <h2>Ahora no hay promociones</h2>
            <p>Escribinos y te contamos qué hay disponible.</p>
            {numero ? (
              <a className={sitio.boton} href={linkWhatsApp(numero, "")}>
                Escribinos por WhatsApp
              </a>
            ) : null}
          </div>
        ) : (
          <div className={styles.promos}>
            {promos.map((promo) => {
              const { grande, tachado } = precios(promo);
              return (
                <div className={styles.etiqueta} key={promo.id}>
                  <h2>{promo.titulo}</h2>
                  {promo.descripcion ? <p>{promo.descripcion}</p> : null}

                  {promo.productos.length > 0 ? (
                    <>
                      <div className={styles.minis}>
                        {promo.productos.slice(0, 4).map((p) => (
                          <Link
                            key={p.id}
                            href={`/catalogo/${p.slug}`}
                            aria-label={p.nombre}
                          >
                            <FotoProducto
                              foto={p.fotos[0]}
                              nombre={p.nombre}
                              className=""
                              sizes="72px"
                            />
                          </Link>
                        ))}
                      </div>
                      <p className={styles.incluye}>
                        Incluye:{" "}
                        {promo.productos.map((p, i) => (
                          <span key={p.id}>
                            {i > 0 ? ", " : ""}
                            <Link href={`/catalogo/${p.slug}`}>{p.nombre}</Link>
                          </span>
                        ))}
                      </p>
                    </>
                  ) : null}

                  <div className={styles.px}>
                    <b>{grande}</b>
                    {tachado ? <s>{tachado}</s> : null}
                  </div>
                  <div className={styles.vigencia}>
                    Hasta el {fechaLarga(promo.hasta)}
                  </div>

                  {numero ? (
                    <a
                      className={`${sitio.boton} ${sitio.botonLleno}`}
                      href={linkWhatsApp(
                        numero,
                        `Hola! Quiero la promo «${promo.titulo}».`,
                      )}
                    >
                      Pedir por WhatsApp
                    </a>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
