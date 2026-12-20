import { existsSync } from "node:fs";
import * as readline from "node:readline";
import { Writable } from "node:stream";
import { eq } from "drizzle-orm";
import { hashear } from "@/lib/auth/claves";
import { usuarios } from "@/lib/db/schema";

if (existsSync(".env.local")) {
  process.loadEnvFile?.(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile?.(".env");
}

function pedirClaveOculta(pregunta: string): Promise<string> {
  return new Promise((resolve) => {
    let silenciar = false;
    const salida = new Writable({
      write(chunk, encoding, callback) {
        if (!silenciar) {
          process.stdout.write(chunk, encoding);
        }
        callback();
      },
    });

    const rl = readline.createInterface({
      input: process.stdin,
      output: salida,
      terminal: Boolean(process.stdin.isTTY),
    });

    rl.on("SIGINT", () => {
      process.stdout.write("\n");
      rl.close();
      process.exit(130);
    });

    rl.question(pregunta, (respuesta) => {
      if (process.stdin.isTTY) {
        process.stdout.write("\n");
      }
      rl.close();
      resolve(respuesta);
    });

    silenciar = true;
  });
}

async function main() {
  const [emailArg, ...nombrePartes] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase() ?? "";
  const nombre = nombrePartes.join(" ").trim();

  if (!email || !email.includes("@") || !nombre) {
    console.error("Uso: npm run usuario:crear -- <email> <nombre>");
    process.exit(1);
  }

  const clave = await pedirClaveOculta(
    "Contraseña (mínimo 10 caracteres): "
  );

  if (clave.length < 10) {
    console.error("Error: la contraseña debe tener al menos 10 caracteres.");
    process.exit(1);
  }

  const { db } = await import("@/lib/db");

  const existente = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.email, email))
    .limit(1);

  if (existente.length > 0) {
    console.error(`Error: ya existe un usuario con el email ${email}.`);
    process.exit(1);
  }

  const passwordHash = await hashear(clave);

  await db.insert(usuarios).values({
    email,
    nombre,
    passwordHash,
  });

  console.log(`Usuario creado: ${nombre} (${email})`);
}

main().catch((err) => {
  console.error("Error al crear el usuario:", err);
  process.exit(1);
});
