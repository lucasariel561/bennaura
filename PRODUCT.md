# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js + TypeScript on Vercel (free tier, no sleeping), data in the existing TiDB Cloud (MySQL-compatible) database. Chosen in conversation over Spring Boot on Render (sleeps) and Supabase (data migration, pauses).

## Users

- **Customers (public):** people in Mendoza who arrive mostly from Instagram/WhatsApp on their phone, browsing artisanal candles for themselves or as gifts.
- **Owners (private):** the two women who run the business, managing it from computer and phone.

## Product Purpose

Replace an unreliable Streamlit panel with a site that never goes down on free hosting: a beautiful public catalog customers browse, plus a complete private panel where the owners run the business. It also stands as the developer's first portfolio project, so craft and polish matter.

## Positioning

A small handmade-candle brand whose catalog and back office are the same system: every product, recipe and price the owners edit is what customers see, nothing hardcoded.

## Operating Context

- Public catalog: showcase only. No cart, no online payment. Each product links to WhatsApp with the product name prefilled (confirmed).
- Private panel: manual sales entry (fairs, Instagram DMs, in person) with states (pendiente, pago recibido, enviado, entregado, cancelado); customers with history; products with editable recipes (insumo + cantidad) whose cost updates from insumo purchases; insumo stock; expenses; bulk price increases (inflation); reports; Excel export.
- Insumos, packaging, payment methods, catalog lines and delivery zones are all owner-editable data.

## Public site structure (from the owner, Sabrina)

- Nav bar (final): Inicio | Catálogo | Aromas | Colecciones | Promociones | Personalizados | Contacto. Logo in the corner (side to confirm).
- Footer: Nuestra esencia, Cuidados de las velas, Preguntas frecuentes, Opiniones, Medios de pago, Envíos y entregas, Instagram.
- Home copy from the owner: "BENN AURA — Aromas · Intenciones · Regalos — El arte de crear momentos. Velas artesanales creadas para acompañar tus espacios, despertar emociones y transformar pequeños momentos en experiencias especiales." Then "Explorá Benn Aura": Velas aromáticas, Velas decorativas, Boxes y regalos, Velas con intención. Then "Encontrá tu aroma. Cada fragancia tiene una personalidad. Elegí la que acompañe tu momento."
- Product types: velas en frasco, estrellas, arcoíris, arbolitos, boxes (owner-editable).
- Promociones (combos y descuentos) and Personalizados (custom orders) are owner-managed.
- Opiniones must be real reviews the owners load; never invented.
- **No cart, no buying on the site** (owner confirmed): customers only browse what exists and are redirected to WhatsApp (per-product consult + a general WhatsApp button). The WhatsApp number is owner-editable.
- Positioning in her words: "La esencia no es vender cera y fragancias. Es vender momentos, sensaciones y detalles con significado." Artisanal, "exclusividad accesible": sophisticated without losing closeness.

## Capabilities and Constraints

- Free hosting only; must not sleep.
- Existing data lives in TiDB and must be preserved.
- Out of scope: ARCA/AFIP invoicing, online payments, cart, coupons.

## Brand Commitments

- Name: **Benn Aura** (confirmed by the owner, Sabrina). Instagram: @benn.aura. Mendoza, Argentina.
- Logo: "BA" serif monogram inside a lavender and olive-branch wreath on a cream circle.
- Tagline used so far: "Aromas que abrazan." Instagram bio themes: aromas, intenciones, regalos; "momentos especiales".
- **Pinned palette (owner):** Arena #E9DFD0, Crema #F6F1E9, Chocolate #72513F, Oliva #92947A, Rosa #D8BFC0.
- Type (owner): elegant serif for titles + clean sans for descriptions, prices and data.
- Photo style (owner): real product photos, neutral backgrounds and natural textures, warm light and soft shadows, editorial compositions, flowers and botanicals, little text over photos.
- Instagram story highlights use butter yellow, sage, dusty rose and cream with botanical line drawings.
- Collections seen: Intenciones 2027, Día de la Madre ("Mamá" jar), Navidad. Signature product look: glass jar candle with a sculpted wax flower on top and a printed wrap label.

## Evidence on Hand

- Real product photos exist on Instagram (owned by the business); none in the repo yet. Owners will upload photos through the panel.
- No testimonials, prices or customer counts may be invented.

## Product Principles

1. Owners can change anything about a product without a developer.
2. The catalog sells the feeling of the candle; costs and margins never leak to the public side.
3. Works on a phone first, for both customers and owners.
4. Reliability beats features: free, always up.
