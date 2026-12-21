import { describe, expect, it, vi } from "vitest";
import { conReintento } from "@/lib/ventas/numero";

describe("conReintento", () => {
  const esDuplicado = (e: unknown) =>
    e instanceof Error && e.message.includes("Duplicate entry");

  it("reintenta ante clave duplicada: con dos fallas y un acierto devuelve el acierto", async () => {
    const fn = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error("Duplicate entry '10' for key 'n_pedido'"))
      .mockRejectedValueOnce(new Error("Duplicate entry '11' for key 'n_pedido'"))
      .mockResolvedValueOnce(12);

    const resultado = await conReintento(fn, esDuplicado, 3);
    expect(resultado).toBe(12);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("propaga de inmediato otro tipo de error sin reintentar", async () => {
    const fn = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error("Fallo de conexión"));

    await expect(conReintento(fn, esDuplicado, 3)).rejects.toThrow(
      "Fallo de conexión",
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("propaga el último error si todos los intentos fallan por clave duplicada", async () => {
    const fn = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error("Duplicate entry '10'"))
      .mockRejectedValueOnce(new Error("Duplicate entry '11'"))
      .mockRejectedValueOnce(new Error("Duplicate entry '12'"));

    await expect(conReintento(fn, esDuplicado, 3)).rejects.toThrow(
      "Duplicate entry '12'",
    );
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
