import { and, asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import { contiene } from "@/lib/db/buscar";
import { fotos, productos, tipos } from "@/lib/db/schema";
import { formatoPesos } from "@/lib/negocio/dinero";
import { BotonesOrden } from "./BotonesOrden";
import styles from "./productos.module.css";

export const metadata: Metadata = { title: "Productos — Panel Benn Aura" };

const esquemaFiltros = z.object({
  q: z.string().trim().max(120).catch("").default(""),
  tipo: z.string().trim().catch("").default(""),
  aviso: z.string().optional().catch(undefined),
});

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; aviso?: string }>;
}) {
  const crudos = await searchParams;
  const { q, tipo, aviso } = esquemaFiltros.parse({
    q: crudos.q ?? "",
    tipo: crudos.tipo ?? "",
    aviso: crudos.aviso,
  });
  const tipoId = Number(tipo);

  const condiciones = [eq(productos.activo, true)];
  if (q) condiciones.push(contiene(productos.nombre, q));
  if (Number.isInteger(tipoId) && tipoId > 0) {
    condiciones.push(eq(productos.tipoId, tipoId));
  }

  const [lista, listaTipos, listaFotos] = await Promise.all([
    db
      .select({
        id: productos.id,
        nombre: productos.nombre,
        tipo: tipos.nombre,
        precioVenta: productos.precioVenta,
        stock: productos.stock,
        visible: productos.visible,
      })
      .from(productos)
      .innerJoin(tipos, eq(productos.tipoId, tipos.id))
      .where(and(...condiciones))
      .orderBy(asc(productos.orden), asc(productos.nombre)),
    db.select().from(tipos).orderBy(asc(tipos.orden), asc(tipos.nombre)),
    db
      .select({ productoId: fotos.productoId, url: fotos.url, orden: fotos.orden })
      .from(fotos)
      .orderBy(asc(fotos.orden), asc(fotos.id)),
  ]);

  // La portada es la primera foto de cada producto.
  const portadas = new Map<number, string>();
  for (const foto of listaFotos) {
    if (foto.productoId !== null && !portadas.has(foto.productoId)) {
      portadas.set(foto.productoId, foto.url);
    }
  }

  // Con un filtro puesto no se ve la lista entera, así que no se puede ordenar.
  const ordenable = !q && !tipo;

  return (
    <div className={comun.contenedor}>
      <header>
        <div>
          <h1>Productos</h1>
          <p>
            Lo que se ve en el catálogo, con su receta y su costo. Las flechas
            cambian el orden en que aparecen en el sitio.
          </p>
        </div>
        <div className={comun.accionesForm}>
          <Link className={comun.enlaceAccion} href="/panel/productos/aumento">
            Aumentar precios
          </Link>
          <Link className={comun.boton} href="/panel/productos/nuevo">
            Nuevo producto
          </Link>
        </div>
      </header>

      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}

      <form className={styles.filtros} role="search">
        <label>
          Buscar
          <input name="q" defaultValue={q} placeholder="Nombre del producto" />
        </label>
        <label>
          Tipo
          <select name="tipo" defaultValue={tipo}>
            <option value="">Todos</option>
            {listaTipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </label>
        <button className={comun.botonSecundario}>Filtrar</button>
      </form>

      {lista.length === 0 ? (
        <p className={comun.vacio}>
          {q || tipo
            ? "No hay productos que coincidan con la búsqueda."
            : "Todavía no cargaste productos."}
        </p>
      ) : (
        <div className={comun.tabla}>
          <table>
            <thead>
              <tr>
                {ordenable ? <th>Orden</th> : null}
                <th>Foto</th>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>En el sitio</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((producto, i) => {
                const portada = portadas.get(producto.id);
                return (
                  <tr key={producto.id}>
                    {ordenable ? (
                      <td>
                        <BotonesOrden
                          id={producto.id}
                          nombre={producto.nombre}
                          esPrimero={i === 0}
                          esUltimo={i === lista.length - 1}
                        />
                      </td>
                    ) : null}
                    <td>
                      {portada ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className={styles.miniatura} src={portada} alt="" />
                      ) : (
                        <span className={styles.sinFoto} aria-label="Sin foto" />
                      )}
                    </td>
                    <td>{producto.nombre}</td>
                    <td>{producto.tipo}</td>
                    <td>{formatoPesos(producto.precioVenta)}</td>
                    <td className={producto.stock < 0 ? comun.bajo : ""}>
                      {producto.stock}
                    </td>
                    <td>{producto.visible ? "Visible" : "Oculto"}</td>
                    <td>
                      <Link href={`/panel/productos/${producto.id}`}>Editar</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
