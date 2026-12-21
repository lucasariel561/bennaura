import { describe, expect, it } from "vitest";
import { MAX_BYTES_FOTO, validarFoto } from "@/lib/fotos-reglas";

describe("validarFoto", () => {
  it("acepta JPG, PNG y WEBP de hasta 4 MB", () => {
    expect(validarFoto("image/jpeg", 1000)).toBeNull();
    expect(validarFoto("image/png", MAX_BYTES_FOTO)).toBeNull();
    expect(validarFoto("image/webp", 1)).toBeNull();
  });

  it("rechaza otros formatos, archivos vacíos y fotos pesadas", () => {
    expect(validarFoto("image/gif", 1000)).toMatch(/JPG/);
    expect(validarFoto("application/pdf", 1000)).toMatch(/JPG/);
    expect(validarFoto("image/jpeg", 0)).toMatch(/vacío/);
    expect(validarFoto("image/jpeg", MAX_BYTES_FOTO + 1)).toMatch(/4 MB/);
  });
});
