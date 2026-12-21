import { Cabecera } from "@/components/sitio/Cabecera";
import { Pie } from "@/components/sitio/Pie";
import { linkWhatsApp } from "@/lib/negocio/whatsapp";
import { getAjustes } from "@/lib/sitio/datos";

export default async function SitioLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const ajustes = await getAjustes();
  const numero = ajustes.whatsapp_numero?.trim() ?? "";

  return (
    <>
      <Cabecera linkWhatsApp={numero ? linkWhatsApp(numero, "") : null} />
      <main>{children}</main>
      <Pie instagram={ajustes.instagram ?? ""} />
    </>
  );
}
