"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { ajustes } from "@/lib/db/schema";

const esquemaContacto = z.object({
  portada_coleccion: z.string().regex(/^\d{0,10}$/),
  whatsapp_numero: z.string().trim().max(40),
  instagram: z
    .string()
    .trim()
    .max(60)
    .transform((valor) => valor.replace(/^@/, "")),
  pie_esencia: z.string().trim().max(5000),
  pie_medios_pago: z.string().trim().max(5000),
});

export async function guardarContacto(formData: FormData) {
  await exigirSesion();
  const validado = esquemaContacto.safeParse({
    portada_coleccion: formData.get("portada_coleccion") ?? "",
    whatsapp_numero: formData.get("whatsapp_numero") ?? "",
    instagram: formData.get("instagram") ?? "",
    pie_esencia: formData.get("pie_esencia") ?? "",
    pie_medios_pago: formData.get("pie_medios_pago") ?? "",
  });
  if (!validado.success) {
    redirect("/panel/ajustes?error=Revis%C3%A1%20los%20datos.");
  }

  for (const [clave, valor] of Object.entries(validado.data)) {
    await db
      .insert(ajustes)
      .values({ clave, valor })
      .onDuplicateKeyUpdate({ set: { valor } });
  }

  // El número y el Instagram se ven en todas las páginas del sitio.
  revalidatePath("/", "layout");
  redirect("/panel/ajustes?aviso=Ajustes%20guardados");
}
