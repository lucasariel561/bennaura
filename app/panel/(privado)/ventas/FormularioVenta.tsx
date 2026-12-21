"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import comun from "@/app/panel/(privado)/comun.module.css";
import type { EstadoVenta } from "@/lib/db/schema";
import { etiquetaEstadoVenta } from "@/lib/negocio/clientes";
import { formatoPesos } from "@/lib/negocio/dinero";
import { aplicarPromo } from "@/lib/negocio/promos";
import {
  agruparCantidadesPorProducto,
  calcularTotalesLineas,
  ESTADOS_NUEVA_VENTA,
} from "@/lib/negocio/ventas";
import type { EstadoNuevaVenta } from "./actions";
import type { ProductoOpcionVenta, PromoOpcionVenta } from "./opciones";
import styles from "./ventas.module.css";

type LineaEditable = {
  clave: number;
  productoId: number | null;
  aromaId: string;
  cantidad: string;
  precioUnitario: string;
};

export function FormularioVenta({
  accion,
  hoy,
  clienteInicialId = "",
  productos,
  aromas,
  clientes,
  mediosPago,
  zonasEntrega,
  promociones,
}: {
  accion: (
    previo: EstadoNuevaVenta,
    formData: FormData,
  ) => Promise<EstadoNuevaVenta>;
  hoy: string;
  clienteInicialId?: string;
  productos: ProductoOpcionVenta[];
  aromas: { id: number; nombre: string }[];
  clientes: { id: number; nombre: string; telefono: string | null }[];
  mediosPago: { id: number; nombre: string }[];
  zonasEntrega: { id: number; nombre: string; costo: number | null }[];
  promociones: PromoOpcionVenta[];
}) {
  const [estadoAccion, enviar, pendiente] = useActionState(accion, {});

  const primerProducto = productos[0] ?? null;
  const [secuencia, setSecuencia] = useState(2);
  const [fecha, setFecha] = useState(hoy);
  const [modoCliente, setModoCliente] = useState<"existente" | "nuevo">(
    "existente",
  );
  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [clienteId, setClienteId] = useState(clienteInicialId);
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [medioPagoId, setMedioPagoId] = useState(
    mediosPago[0] ? String(mediosPago[0].id) : "",
  );
  const [zonaEntregaId, setZonaEntregaId] = useState("");
  const [promocionId, setPromocionId] = useState("");
  const [estadoVenta, setEstadoVenta] =
    useState<Exclude<EstadoVenta, "cancelado">>("pendiente");
  const [notas, setNotas] = useState("");
  const [lineas, setLineas] = useState<LineaEditable[]>(() =>
    primerProducto
      ? [
          {
            clave: 1,
            productoId: primerProducto.id,
            aromaId: "",
            cantidad: "1",
            precioUnitario: String(Math.round(primerProducto.precioVenta)),
          },
        ]
      : [],
  );

  const productoPorId = new Map(productos.map((p) => [p.id, p]));
  const precioDeLista = new Map(
    productos.map((p) => [p.id, Math.round(p.precioVenta)]),
  );
  const promoElegida =
    promociones.find((p) => String(p.id) === promocionId) ?? null;

  function recalcularConPromo(
    actuales: LineaEditable[],
    promo: PromoOpcionVenta | null,
    proximaClaveInicial: number,
  ): { nuevas: LineaEditable[]; siguienteClave: number } {
    if (!promo) {
      return {
        nuevas: actuales.map((linea) => ({
          ...linea,
          precioUnitario:
            linea.productoId !== null && precioDeLista.has(linea.productoId)
              ? String(precioDeLista.get(linea.productoId)!)
              : linea.precioUnitario,
        })),
        siguienteClave: proximaClaveInicial,
      };
    }

    const entrada = actuales.map((linea) => ({
      ...linea,
      cantidadNum: Math.max(1, Math.trunc(Number(linea.cantidad) || 1)),
      precioNum:
        linea.productoId !== null && precioDeLista.has(linea.productoId)
          ? precioDeLista.get(linea.productoId)!
          : Math.max(0, Number(linea.precioUnitario) || 0),
    }));

    const aplicadas = aplicarPromo(
      entrada.map((item) => ({
        origen: item,
        productoId: item.productoId,
        cantidad: item.cantidadNum,
        precioUnitario: item.precioNum,
      })),
      promo,
      precioDeLista,
    );

    let claveCursor = proximaClaveInicial;
    const clavesUsadas = new Set<number>();
    const nuevas = aplicadas.map((item) => {
      let clave = item.origen.clave;
      if (clavesUsadas.has(clave)) {
        clave = claveCursor;
        claveCursor += 1;
      }
      clavesUsadas.add(clave);
      return {
        clave,
        productoId: item.productoId,
        aromaId: item.origen.aromaId,
        cantidad: String(item.cantidad),
        precioUnitario: String(Math.round(item.precioUnitario)),
      };
    });

    return { nuevas, siguienteClave: claveCursor };
  }

  function elegirPromocion(nuevoId: string) {
    setPromocionId(nuevoId);
    const promo = promociones.find((p) => String(p.id) === nuevoId) ?? null;
    const { nuevas, siguienteClave } = recalcularConPromo(
      lineas,
      promo,
      secuencia,
    );
    setLineas(nuevas);
    setSecuencia(siguienteClave);
  }

  function completarCombo(promo: PromoOpcionVenta) {
    const presentes = new Set(
      lineas
        .filter((l) => l.productoId !== null && (Number(l.cantidad) || 0) > 0)
        .map((l) => l.productoId as number),
    );
    let claveCursor = secuencia;
    const ampliadas = [...lineas];

    for (const idProd of promo.productoIds) {
      if (!presentes.has(idProd) && productoPorId.has(idProd)) {
        const prod = productoPorId.get(idProd)!;
        ampliadas.push({
          clave: claveCursor,
          productoId: prod.id,
          aromaId: "",
          cantidad: "1",
          precioUnitario: String(Math.round(prod.precioVenta)),
        });
        claveCursor += 1;
      }
    }

    const { nuevas, siguienteClave } = recalcularConPromo(
      ampliadas,
      promo,
      claveCursor,
    );
    setLineas(nuevas);
    setSecuencia(siguienteClave);
  }

  function agregarLinea() {
    if (!primerProducto) {
      return;
    }
    const nueva: LineaEditable = {
      clave: secuencia,
      productoId: primerProducto.id,
      aromaId: "",
      cantidad: "1",
      precioUnitario: String(Math.round(primerProducto.precioVenta)),
    };
    const candidatas = [...lineas, nueva];
    if (promoElegida) {
      const { nuevas, siguienteClave } = recalcularConPromo(
        candidatas,
        promoElegida,
        secuencia + 1,
      );
      setLineas(nuevas);
      setSecuencia(siguienteClave);
    } else {
      setLineas(candidatas);
      setSecuencia(secuencia + 1);
    }
  }

  function cambiarProductoLinea(clave: number, nuevoProductoId: number) {
    const producto = productoPorId.get(nuevoProductoId);
    const actualizadas = lineas.map((linea) =>
      linea.clave === clave
        ? {
            ...linea,
            productoId: nuevoProductoId,
            precioUnitario: producto
              ? String(Math.round(producto.precioVenta))
              : linea.precioUnitario,
          }
        : linea,
    );
    if (promoElegida) {
      const { nuevas, siguienteClave } = recalcularConPromo(
        actualizadas,
        promoElegida,
        secuencia,
      );
      setLineas(nuevas);
      setSecuencia(siguienteClave);
    } else {
      setLineas(actualizadas);
    }
  }

  function actualizarCampoLinea(
    clave: number,
    campo: "aromaId" | "cantidad" | "precioUnitario",
    valor: string,
  ) {
    setLineas((previas) =>
      previas.map((linea) =>
        linea.clave === clave ? { ...linea, [campo]: valor } : linea,
      ),
    );
  }

  function quitarLinea(clave: number) {
    recalcularPromoElegida(lineas.filter((linea) => linea.clave !== clave));
  }

  // Cambiar cantidades o productos puede armar o desarmar un combo.
  function recalcularPromoElegida(actuales: LineaEditable[]) {
    if (!promoElegida) {
      setLineas(actuales);
      return;
    }
    const { nuevas, siguienteClave } = recalcularConPromo(
      actuales,
      promoElegida,
      secuencia,
    );
    setLineas(nuevas);
    setSecuencia(siguienteClave);
  }

  const filtroCliente = busquedaCliente.trim().toLowerCase();
  const filtroDigitos = busquedaCliente.replace(/\D/g, "");
  const clientesFiltrados = clientes.filter((c) => {
    if (!filtroCliente) {
      return true;
    }
    if (String(c.id) === clienteId) {
      return true;
    }
    const coincideNombre = c.nombre.toLowerCase().includes(filtroCliente);
    const coincideTel = c.telefono
      ? c.telefono.toLowerCase().includes(filtroCliente) ||
        (filtroDigitos.length >= 2 &&
          c.telefono.replace(/\D/g, "").includes(filtroDigitos))
      : false;
    return coincideNombre || coincideTel;
  });

  const faltantesCombo =
    promoElegida && promoElegida.tipo === "combo"
      ? promoElegida.productoIds.filter(
          (idProd) =>
            !lineas.some(
              (l) => l.productoId === idProd && (Number(l.cantidad) || 0) > 0,
            ),
        )
      : [];

  // Un combo incompleto o un descuento sobre otros productos no cuenta como aplicado.
  const promoAplicada =
    promoElegida !== null &&
    faltantesCombo.length === 0 &&
    lineas.some(
      (l) =>
        l.productoId !== null && promoElegida.productoIds.includes(l.productoId),
    );

  const pedidos = agruparCantidadesPorProducto(
    lineas.map((l) => ({
      productoId: l.productoId,
      cantidad: Number(l.cantidad) || 0,
    })),
  );
  const sinStock = productos.filter(
    (p) => pedidos.has(p.id) && pedidos.get(p.id)! > p.stock,
  );

  const resumenTotales = calcularTotalesLineas(
    lineas.map((linea) => {
      const prod =
        linea.productoId !== null
          ? (productoPorId.get(linea.productoId) ?? null)
          : null;
      return {
        cantidad: Number(linea.cantidad) || 0,
        precioUnitario: Number(linea.precioUnitario) || 0,
        costoUnitario: prod ? prod.costoUnitario : null,
      };
    }),
  );

  const lineasSerializadas = JSON.stringify(
    lineas.map((linea) => ({
      productoId: linea.productoId,
      aromaId: linea.aromaId ? Number(linea.aromaId) : null,
      cantidad: Number(linea.cantidad),
      precioUnitario: Number(linea.precioUnitario),
    })),
  );

  return (
    <form action={enviar} className={styles.formularioVenta} noValidate>
      <input type="hidden" name="modoCliente" value={modoCliente} />
      <input type="hidden" name="estado" value={estadoVenta} />
      <input type="hidden" name="lineas" value={lineasSerializadas} />
      <input
        type="hidden"
        name="promocionId"
        value={promoAplicada ? promocionId : ""}
      />

      {estadoAccion.error ? (
        <p className={comun.errorAlerta} role="alert">
          {estadoAccion.error}
        </p>
      ) : null}

      <section className={comun.caja} style={{ maxWidth: "none" }}>
        <h2>Datos de la venta</h2>

        <div className={styles.dosColumnas}>
          <label className={comun.campo}>
            Fecha
            <input
              type="date"
              name="fecha"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </label>

          <div className={comun.campo}>
            <span>Estado</span>
            <div className={styles.pillsEstados}>
              {ESTADOS_NUEVA_VENTA.map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  className={`${styles.pillOpcion} ${estadoVenta === opcion ? styles.pillOpcionActiva : ""}`}
                  aria-pressed={estadoVenta === opcion}
                  onClick={() => setEstadoVenta(opcion)}
                >
                  {etiquetaEstadoVenta(opcion)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.bloqueCliente}>
          <div className={styles.cabeceraBloque}>
            <strong>Cliente</strong>
            {modoCliente === "existente" ? (
              <button
                type="button"
                className={comun.botonSecundario}
                onClick={() => setModoCliente("nuevo")}
              >
                + Crear cliente al vuelo
              </button>
            ) : (
              <button
                type="button"
                className={comun.botonSecundario}
                onClick={() => setModoCliente("existente")}
              >
                Elegir cliente existente
              </button>
            )}
          </div>

          {modoCliente === "existente" ? (
            <div className={styles.dosColumnas}>
              <label className={comun.campo}>
                Buscar cliente
                <input
                  value={busquedaCliente}
                  onChange={(e) => setBusquedaCliente(e.target.value)}
                  placeholder="Filtrar por nombre o teléfono"
                />
              </label>

              <label className={comun.campo}>
                Cliente seleccionado
                <select
                  name="clienteId"
                  value={clienteId}
                  onChange={(e) => setClienteId(e.target.value)}
                >
                  <option value="">Sin cliente registrado</option>
                  {clientesFiltrados.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.telefono ? `${c.nombre} · ${c.telefono}` : c.nombre}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : (
            <div className={styles.dosColumnas}>
              <label className={comun.campo}>
                Nombre del cliente
                <input
                  name="clienteNombre"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  placeholder="Nombre y apellido"
                />
              </label>

              <label className={comun.campo}>
                Teléfono (opcional)
                <input
                  name="clienteTelefono"
                  inputMode="tel"
                  value={clienteTelefono}
                  onChange={(e) => setClienteTelefono(e.target.value)}
                  placeholder="Ej.: 261 555-1234"
                />
              </label>
            </div>
          )}
        </div>

        <div className={styles.dosColumnas}>
          <label className={comun.campo}>
            Medio de pago
            <select
              name="medioPagoId"
              value={medioPagoId}
              onChange={(e) => setMedioPagoId(e.target.value)}
            >
              <option value="">Sin especificar</option>
              {mediosPago.map((medio) => (
                <option key={medio.id} value={medio.id}>
                  {medio.nombre}
                </option>
              ))}
            </select>
          </label>

          <label className={comun.campo}>
            Zona de entrega
            <select
              name="zonaEntregaId"
              value={zonaEntregaId}
              onChange={(e) => setZonaEntregaId(e.target.value)}
            >
              <option value="">Sin especificar</option>
              {zonasEntrega.map((zona) => (
                <option key={zona.id} value={zona.id}>
                  {zona.costo !== null
                    ? `${zona.nombre} (${formatoPesos(zona.costo)})`
                    : zona.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className={comun.campo}>
          Notas (opcional)
          <textarea
            name="notas"
            rows={2}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Dedicatoria, horario de entrega, aclaraciones…"
          />
        </label>
      </section>

      <section className={comun.caja} style={{ maxWidth: "none" }}>
        <div className={styles.cabeceraBloque}>
          <h2>Productos</h2>
          {promociones.length > 0 ? (
            <label className={comun.campo} style={{ minWidth: 230 }}>
              Promoción vigente
              <select
                value={promocionId}
                onChange={(e) => elegirPromocion(e.target.value)}
              >
                <option value="">Sin promoción</option>
                {promociones.map((promo) => (
                  <option key={promo.id} value={promo.id}>
                    {promo.tipo === "combo"
                      ? `${promo.titulo} (${promo.precio !== null ? formatoPesos(promo.precio) : "Combo"})`
                      : `${promo.titulo} (${promo.porcentaje} % off)`}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {promoElegida && faltantesCombo.length > 0 ? (
          <div className={styles.avisoCombo}>
            <span>
              Para aplicar el precio de este combo faltan:{" "}
              {faltantesCombo
                .map((idProd) => productoPorId.get(idProd)?.nombre)
                .filter(Boolean)
                .join(", ")}
              .
            </span>
            <button
              type="button"
              className={comun.botonSecundario}
              onClick={() => completarCombo(promoElegida)}
            >
              Agregar productos y aplicar
            </button>
          </div>
        ) : null}

        {productos.length === 0 ? (
          <p className={comun.vacio}>
            Primero cargá al menos un producto activo para poder registrar una
            venta.
          </p>
        ) : (
          <div className={styles.listaLineas}>
            {lineas.map((linea) => {
              const subtotal =
                (Number(linea.cantidad) || 0) *
                (Number(linea.precioUnitario) || 0);

              return (
                <div key={linea.clave} className={styles.filaLinea}>
                  <label className={comun.campo}>
                    Producto
                    <select
                      value={linea.productoId ?? ""}
                      onChange={(e) =>
                        cambiarProductoLinea(
                          linea.clave,
                          Number(e.target.value),
                        )
                      }
                    >
                      {productos.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.nombre} ({formatoPesos(prod.precioVenta)})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={comun.campo}>
                    Aroma
                    <select
                      value={linea.aromaId}
                      onChange={(e) =>
                        actualizarCampoLinea(
                          linea.clave,
                          "aromaId",
                          e.target.value,
                        )
                      }
                    >
                      <option value="">Sin aroma</option>
                      {aromas.map((aroma) => (
                        <option key={aroma.id} value={aroma.id}>
                          {aroma.nombre}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={comun.campo}>
                    Cant.
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={linea.cantidad}
                      onChange={(e) =>
                        actualizarCampoLinea(
                          linea.clave,
                          "cantidad",
                          e.target.value,
                        )
                      }
                      onBlur={() => recalcularPromoElegida(lineas)}
                      onKeyDown={(e) => {
                        // Enter guardaría la venta antes de recalcular la promo.
                        if (e.key === "Enter") {
                          e.preventDefault();
                          e.currentTarget.blur();
                        }
                      }}
                    />
                  </label>

                  <label className={comun.campo}>
                    Precio unitario
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={linea.precioUnitario}
                      onChange={(e) =>
                        actualizarCampoLinea(
                          linea.clave,
                          "precioUnitario",
                          e.target.value,
                        )
                      }
                    />
                  </label>

                  <div className={styles.subtotalLinea}>
                    <span>{formatoPesos(subtotal)}</span>
                    {lineas.length > 1 ? (
                      <button
                        type="button"
                        className={comun.botonSecundario}
                        onClick={() => quitarLinea(linea.clave)}
                      >
                        Quitar
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}

            <div className={comun.accionesForm}>
              <button
                type="button"
                className={comun.botonSecundario}
                onClick={agregarLinea}
              >
                + Agregar producto
              </button>
              {promoElegida ? (
                <button
                  type="button"
                  className={comun.botonSecundario}
                  onClick={() => recalcularPromoElegida(lineas)}
                >
                  Recalcular promo
                </button>
              ) : null}
            </div>
          </div>
        )}
      </section>

      {sinStock.length > 0 ? (
        <p className={comun.advertencia} role="status">
          No alcanza el stock de{" "}
          {sinStock.map((p) => `${p.nombre} (hay ${p.stock})`).join(", ")}.
          Podés guardar igual si es por encargo.
        </p>
      ) : null}

      <div className={styles.resumenTotal}>
        <div>
          <span>Total de la venta</span>
          <small className={styles.resumenGanancia}>
            {resumenTotales.costosIncompletos
              ? "Ganancia: no se puede calcular, hay costos incompletos"
              : `Ganancia estimada: ${formatoPesos(resumenTotales.gananciaEstimada)}`}
          </small>
        </div>
        <strong>{formatoPesos(resumenTotales.total)}</strong>
      </div>

      <div className={comun.accionesForm}>
        <button
          className={comun.boton}
          disabled={pendiente || productos.length === 0}
        >
          {pendiente ? "Guardando…" : "Guardar venta"}
        </button>
        <Link className={comun.enlaceAccion} href="/panel/ventas">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
