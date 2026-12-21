import { describe, expect, it } from "vitest";
import {
  buscarDuplicado,
  esErrorDuplicado,
  reordenarIds,
  validarAroma,
  validarColeccion,
  validarMedioPago,
  validarTipo,
  validarZonaEntrega,
} from "@/lib/negocio/listas";

describe("validarTipo", () => {
  it("genera el slug solo al crear y no al editar", () => {
    const creado = validarTipo({ nombre: "  Velas con intención  ", activo: true }, true);
    expect(creado).toEqual({
      ok: true,
      datos: {
        nombre: "Velas con intención",
        slug: "velas-con-intencion",
        activo: true,
      },
    });

    const editado = validarTipo({ nombre: "Velas intencionadas", activo: false }, false);
    expect(editado).toEqual({
      ok: true,
      datos: {
        nombre: "Velas intencionadas",
        activo: false,
      },
    });
    if (editado.ok) {
      expect("slug" in editado.datos).toBe(false);
    }
  });

  it("rechaza nombres vacíos o sin letras ni números al crear", () => {
    const vacio = validarTipo({ nombre: "   ", activo: true }, true);
    expect(vacio.ok).toBe(false);

    const soloSignos = validarTipo({ nombre: "!!!", activo: true }, true);
    expect(soloSignos.ok).toBe(false);
  });
});

describe("validarAroma", () => {
  it("valida color hex de 6 dígitos, personalidad opcional y hasta 160 caracteres", () => {
    const sinPersonalidad = validarAroma({
      nombre: "  Lavanda ",
      personalidad: "   ",
      color: "#B7A9D6",
      activo: true,
    });
    expect(sinPersonalidad).toEqual({
      ok: true,
      datos: {
        nombre: "Lavanda",
        personalidad: null,
        color: "#b7a9d6",
        activo: true,
      },
    });

    const conPersonalidad = validarAroma({
      nombre: "Coco limón",
      personalidad: "Fresca, luminosa y cítrica para arrancar la mañana.",
      color: "#cfd98f",
      activo: true,
    });
    expect(conPersonalidad.ok).toBe(true);

    expect(
      validarAroma({
        nombre: "Lavanda",
        personalidad: "a".repeat(161),
        color: "#b7a9d6",
        activo: true,
      }).ok,
    ).toBe(false);
  });

  it("rechaza colores que no cumplan /^#[0-9a-fA-F]{6}$/", () => {
    for (const colorInvalido of ["b7a9d6", "#fff", "#12345g", "#1234567", ""]) {
      const resultado = validarAroma({
        nombre: "Lavanda",
        personalidad: "",
        color: colorInvalido,
        activo: true,
      });
      expect(resultado.ok).toBe(false);
    }
  });
});

describe("validarColeccion", () => {
  it("genera el slug solo al crear y normaliza descripción vacía a null", () => {
    const creada = validarColeccion(
      {
        nombre: " Un momento para vos ",
        descripcion: "   ",
        visible: true,
      },
      true,
    );
    expect(creada).toEqual({
      ok: true,
      datos: {
        nombre: "Un momento para vos",
        slug: "un-momento-para-vos",
        descripcion: null,
        visible: true,
      },
    });

    const editada = validarColeccion(
      {
        nombre: "Navidad 2026",
        descripcion: "Boxes y figuras para regalar.",
        visible: false,
      },
      false,
    );
    expect(editada).toEqual({
      ok: true,
      datos: {
        nombre: "Navidad 2026",
        descripcion: "Boxes y figuras para regalar.",
        visible: false,
      },
    });
    if (editada.ok) {
      expect("slug" in editada.datos).toBe(false);
    }
  });
});

describe("validarMedioPago y validarZonaEntrega", () => {
  it("valida medio de pago", () => {
    expect(validarMedioPago({ nombre: " Transferencia ", activo: true })).toEqual({
      ok: true,
      datos: { nombre: "Transferencia", activo: true },
    });
    expect(validarMedioPago({ nombre: "", activo: true }).ok).toBe(false);
  });

  it("acepta zona sin costo, con costo 0 o entero positivo, y rechaza negativos o decimales", () => {
    expect(
      validarZonaEntrega({ nombre: "Retiro en taller", costo: "  ", activo: true }),
    ).toEqual({
      ok: true,
      datos: { nombre: "Retiro en taller", costo: null, activo: true },
    });

    expect(
      validarZonaEntrega({ nombre: "Centro", costo: "0", activo: true }),
    ).toEqual({
      ok: true,
      datos: { nombre: "Centro", costo: 0, activo: true },
    });

    expect(
      validarZonaEntrega({ nombre: "Godoy Cruz", costo: "2500", activo: false }),
    ).toEqual({
      ok: true,
      datos: { nombre: "Godoy Cruz", costo: 2500, activo: false },
    });

    expect(
      validarZonaEntrega({ nombre: "Luján", costo: "-100", activo: true }).ok,
    ).toBe(false);
    expect(
      validarZonaEntrega({ nombre: "Luján", costo: "100.5", activo: true }).ok,
    ).toBe(false);
    expect(
      validarZonaEntrega({ nombre: "Luján", costo: "abc", activo: true }).ok,
    ).toBe(false);
  });
});

describe("buscarDuplicado", () => {
  const existentes = [
    { id: 1, nombre: "Coco limón", slug: "coco-limon" },
    { id: 2, nombre: "Navidad 2026", slug: "navidad" },
  ];

  it("detecta nombre repetido ignorando mayúsculas y tildes, salvo en el propio registro", () => {
    expect(
      buscarDuplicado(existentes, { id: null, nombre: "coco limon" }),
    ).toBe("nombre");
    expect(
      buscarDuplicado(existentes, { id: 1, nombre: "Coco Limón" }),
    ).toBeNull();
    expect(
      buscarDuplicado(existentes, { id: 2, nombre: "Coco limón" }),
    ).toBe("nombre");
  });

  it("detecta slug repetido cuando otro registro conserva ese slug", () => {
    expect(
      buscarDuplicado(existentes, { id: null, nombre: "Navidad", slug: "navidad" }),
    ).toBe("slug");
  });
});

describe("reordenarIds y esErrorDuplicado", () => {
  it("mueve un elemento hacia arriba o hacia abajo y devuelve null en los bordes", () => {
    expect(reordenarIds([10, 20, 30], 20, -1)).toEqual([20, 10, 30]);
    expect(reordenarIds([10, 20, 30], 20, 1)).toEqual([10, 30, 20]);
    expect(reordenarIds([10, 20, 30], 10, -1)).toBeNull();
    expect(reordenarIds([10, 20, 30], 30, 1)).toBeNull();
    expect(reordenarIds([10, 20, 30], 99, 1)).toBeNull();
  });

  it("reconoce errores de clave duplicada de MySQL/TiDB", () => {
    expect(esErrorDuplicado(new Error("Duplicate entry 'lavanda' for key 'slug'"))).toBe(
      true,
    );
    expect(esErrorDuplicado({ code: "ER_DUP_ENTRY" })).toBe(true);
    expect(esErrorDuplicado(new Error("Connection timeout"))).toBe(false);
  });
});
