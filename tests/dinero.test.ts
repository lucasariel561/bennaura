import { describe, expect, it } from "vitest";
import {
  fechaCorta,
  fechaLarga,
  formatoPesos,
  hoyMendoza,
  nombreMes,
} from "@/lib/negocio/dinero";

describe("formatoPesos", () => {
  it("formatea montos enteros y con decimales en pesos argentinos", () => {
    expect(formatoPesos(15000)).toBe("$15.000");
    expect(formatoPesos(5500)).toBe("$5.500");
    expect(formatoPesos(1234.5)).toBe("$1.234,50");
    expect(formatoPesos(0)).toBe("$0");
  });
});

describe("hoyMendoza", () => {
  it("devuelve la fecha AAAA-MM-DD en zona America/Argentina/Mendoza", () => {
    // 2026-12-21 02:30 UTC todavía es 20/12 en Mendoza (UTC−3)
    expect(hoyMendoza(new Date("2026-12-21T02:30:00Z"))).toBe("2026-12-20");
    expect(hoyMendoza(new Date("2026-12-21T03:30:00Z"))).toBe("2026-12-21");
    expect(hoyMendoza()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("nombreMes", () => {
  it("nombra el mes sin desplazarlo por la zona horaria", () => {
    expect(nombreMes("2026-12")).toBe("Diciembre de 2026");
    expect(nombreMes("2027-01")).toBe("Enero de 2027");
  });
});

describe("fechaLarga", () => {
  it("muestra día y mes sin correrse de día", () => {
    expect(fechaLarga("2026-12-24")).toBe("24 de diciembre");
    expect(fechaLarga("2027-01-01")).toBe("1 de enero");
  });
});

describe("fechaCorta", () => {
  it("convierte AAAA-MM-DD a DD/MM/AAAA", () => {
    expect(fechaCorta("2026-12-20")).toBe("20/12/2026");
    expect(fechaCorta("2027-01-05")).toBe("05/01/2027");
  });
});
