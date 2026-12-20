import { describe, expect, it } from "vitest";
import {
  linkWhatsApp,
  mensajePersonalizado,
  mensajeProducto,
  normalizarNumero,
} from "@/lib/negocio/whatsapp";

describe("WhatsApp: normalización, links y mensajes", () => {
  it("normaliza números de teléfono argentinos con espacios, guiones, +54, 9, 0 y 15", () => {
    expect(normalizarNumero("261 555-1234")).toBe("5492615551234");
    expect(normalizarNumero("+54 9 261 555 1234")).toBe("5492615551234");
    expect(normalizarNumero("0261 15 555-1234")).toBe("5492615551234");
    expect(normalizarNumero("+54 261 555-1234")).toBe("5492615551234");
  });

  it("arma links de wa.me codificando caracteres especiales y acentos", () => {
    expect(linkWhatsApp("2615551234", "Hola & chau #1 ¿sí?")).toBe(
      "https://wa.me/5492615551234?text=Hola%20%26%20chau%20%231%20%C2%BFs%C3%AD%3F"
    );
    expect(linkWhatsApp("261 555-1234", "")).toBe(
      "https://wa.me/5492615551234"
    );
  });

  it("arma el mensaje de consulta de un producto con y sin aroma", () => {
    expect(
      mensajeProducto({
        nombre: "Box Encanto",
        precio: 15000,
        aroma: "Coco limón",
      })
    ).toBe("Hola! Quiero el Box Encanto ($15.000) con aroma Coco limón.");

    expect(mensajeProducto({ nombre: "Box Encanto", precio: 15000 })).toBe(
      "Hola! Quiero el Box Encanto ($15.000)."
    );
  });

  it("arma el mensaje de pedido personalizado con fecha formateada y campos opcionales", () => {
    expect(
      mensajePersonalizado({
        que: "30 velitas",
        cuando: "2027-03-14",
        aroma: "Lavanda",
      })
    ).toBe(
      "Hola! Quiero un pedido personalizado.\nQué: 30 velitas\nPara: 14/03/2027\nAroma: Lavanda"
    );

    expect(
      mensajePersonalizado({
        que: "30 velitas",
        comentario: "En tonos crema y rosa",
      })
    ).toBe(
      "Hola! Quiero un pedido personalizado.\nQué: 30 velitas\nAdemás: En tonos crema y rosa"
    );
  });
});
