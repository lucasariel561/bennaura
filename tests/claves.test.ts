import { describe, expect, it } from "vitest";
import { hashear, verificar } from "@/lib/auth/claves";

describe("claves (hashear y verificar)", () => {
  it("verifica la clave correcta y rechaza otra clave", async () => {
    const hash = await hashear("clave-larga-1");
    expect(hash).not.toBe("clave-larga-1");
    expect(await verificar("clave-larga-1", hash)).toBe(true);
    expect(await verificar("otra", hash)).toBe(false);
  });
});
