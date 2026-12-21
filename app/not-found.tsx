import { Cabecera } from "@/components/sitio/Cabecera";
import { NoExiste } from "@/components/sitio/NoExiste";
import { Pie } from "@/components/sitio/Pie";
import { linkWhatsApp } from "@/lib/negocio/whatsapp";
import { getAjustes } from "@/lib/sitio/datos";

// Direcciones que no existen. También es lo que ve quien entra al panel sin el link secreto.
export default async function NoEncontrada() {
  const ajustes = await getAjustes();
  const numero = ajustes.whatsapp_numero?.trim() ?? "";

  return (
    <>
      <Cabecera linkWhatsApp={numero ? linkWhatsApp(numero, "") : null} />
      <main>
        <NoExiste />
      </main>
      <Pie instagram={ajustes.instagram ?? ""} />
    </>
  );
}
