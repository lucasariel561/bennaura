import { compare, hash } from "bcryptjs";

const COSTO_BCRYPT = 12;

export async function hashear(clave: string): Promise<string> {
  return hash(clave, COSTO_BCRYPT);
}

export async function verificar(clave: string, hashGuardado: string): Promise<boolean> {
  return compare(clave, hashGuardado);
}
