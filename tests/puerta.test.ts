import { describe, expect, it } from "vitest";
import { puertaAbierta } from "@/lib/auth/puerta";

describe("puertaAbierta", () => {
  const secreto = "k7Qx2mPz9LwR4tYv8NbC3dHf";

  it("abre solo con la llave correcta", () => {
    expect(puertaAbierta(secreto, secreto, true)).toBe(true);
    expect(puertaAbierta(undefined, secreto, true)).toBe(false);
    expect(puertaAbierta("", secreto, true)).toBe(false);
    expect(puertaAbierta(secreto.slice(1), secreto, true)).toBe(false);
    expect(puertaAbierta(secreto.replace("k", "K"), secreto, true)).toBe(false);
  });

  it("sin secreto configurado, cierra en producción y abre en desarrollo", () => {
    expect(puertaAbierta(undefined, undefined, true)).toBe(false);
    expect(puertaAbierta(undefined, "", true)).toBe(false);
    expect(puertaAbierta(undefined, undefined, false)).toBe(true);
  });
});
