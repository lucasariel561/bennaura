import type { Metadata } from "next";
import { Figtree, Gilda_Display } from "next/font/google";
import "./globals.css";

const fuenteTitulo = Gilda_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--fuente-titulo",
  display: "swap",
});

const fuenteTexto = Figtree({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Benn Aura — El arte de crear momentos",
  description:
    "Velas artesanales creadas para acompañar tus espacios, despertar emociones y transformar pequeños momentos en experiencias especiales.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-AR"
      className={`${fuenteTitulo.variable} ${fuenteTexto.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
