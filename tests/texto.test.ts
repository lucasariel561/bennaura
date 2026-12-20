import { describe, expect, it } from "vitest";
import { slugificar } from "@/lib/negocio/texto";

describe("slugificar", () => {
  it("saca tildes, espacios y signos", () => {
    expect(slugificar("Vela Coco & Limón")).toBe("vela-coco-limon");
    expect(slugificar("  Box Ñandú 2026! ")).toBe("box-nandu-2026");
  });
});
