import { afterEach, describe, expect, it, vi } from "vitest";
import { tocarYNavegar } from "@/lib/sitio/tocarYNavegar";

function simular(consultas: Record<string, boolean>) {
  vi.stubGlobal("window", {
    matchMedia: (q: string) => ({ matches: consultas[q] ?? false }),
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
  });
}

function elemento() {
  const clases = new Set<string>();
  return { classList: { add: (c: string) => clases.add(c) }, clases } as unknown as HTMLElement & {
    clases: Set<string>;
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("tocarYNavegar", () => {
  it("en compu navega en el acto", () => {
    simular({ "(hover: hover)": true });
    const push = vi.fn();
    tocarYNavegar(elemento(), "/catalogo/x", { push });
    expect(push).toHaveBeenCalledWith("/catalogo/x");
  });

  it("en celular enciende y navega después de la espera", () => {
    vi.useFakeTimers();
    simular({});
    const push = vi.fn();
    const el = elemento();
    tocarYNavegar(el, "/catalogo/x", { push }, 1000);
    expect(el.clases.has("on")).toBe(true);
    expect(push).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(push).toHaveBeenCalledWith("/catalogo/x");
  });

  it("con menos movimiento navega en el acto", () => {
    simular({ "(prefers-reduced-motion: reduce)": true });
    const push = vi.fn();
    tocarYNavegar(elemento(), "/catalogo/x", { push });
    expect(push).toHaveBeenCalled();
  });
});
