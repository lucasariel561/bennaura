CREATE TABLE `ajustes` (
	`clave` varchar(60) NOT NULL,
	`valor` text NOT NULL,
	CONSTRAINT `ajustes_clave` PRIMARY KEY(`clave`)
);
--> statement-breakpoint
CREATE TABLE `aromas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`personalidad` varchar(160),
	`color` char(7) NOT NULL,
	`orden` int NOT NULL DEFAULT 0,
	`activo` boolean NOT NULL DEFAULT true,
	CONSTRAINT `aromas_id` PRIMARY KEY(`id`),
	CONSTRAINT `aromas_nombre_unique` UNIQUE(`nombre`)
);
--> statement-breakpoint
CREATE TABLE `clientes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(160) NOT NULL,
	`telefono` varchar(40),
	`notas` text,
	`activo` boolean NOT NULL DEFAULT true,
	CONSTRAINT `clientes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `colecciones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`descripcion` text,
	`visible` boolean NOT NULL DEFAULT true,
	`orden` int NOT NULL DEFAULT 0,
	CONSTRAINT `colecciones_id` PRIMARY KEY(`id`),
	CONSTRAINT `colecciones_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `compras_insumos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fecha` date NOT NULL,
	`insumo_id` int NOT NULL,
	`cantidad` decimal(12,2) NOT NULL,
	`precio_total` decimal(12,2) NOT NULL,
	`notas` text,
	CONSTRAINT `compras_insumos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `fotos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`url` varchar(500) NOT NULL,
	`producto_id` int,
	`coleccion_id` int,
	`orden` int NOT NULL DEFAULT 0,
	`alt` varchar(255) NOT NULL DEFAULT '',
	CONSTRAINT `fotos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gastos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fecha` date NOT NULL,
	`concepto` varchar(200) NOT NULL,
	`categoria` varchar(100) NOT NULL,
	`monto` decimal(12,2) NOT NULL,
	CONSTRAINT `gastos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `insumos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`unidad` varchar(20) NOT NULL,
	`categoria` enum('material','packaging') NOT NULL,
	`stock` decimal(12,2) NOT NULL DEFAULT 0,
	`stock_minimo` decimal(12,2) NOT NULL DEFAULT 0,
	`activo` boolean NOT NULL DEFAULT true,
	CONSTRAINT `insumos_id` PRIMARY KEY(`id`),
	CONSTRAINT `insumos_nombre_unique` UNIQUE(`nombre`)
);
--> statement-breakpoint
CREATE TABLE `medios_pago` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`orden` int NOT NULL DEFAULT 0,
	`activo` boolean NOT NULL DEFAULT true,
	CONSTRAINT `medios_pago_id` PRIMARY KEY(`id`),
	CONSTRAINT `medios_pago_nombre_unique` UNIQUE(`nombre`)
);
--> statement-breakpoint
CREATE TABLE `opiniones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`texto` text NOT NULL,
	`publicada` boolean NOT NULL DEFAULT false,
	`fecha` date NOT NULL,
	CONSTRAINT `opiniones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `producto_colecciones` (
	`producto_id` int NOT NULL,
	`coleccion_id` int NOT NULL,
	CONSTRAINT `producto_colecciones_producto_id_coleccion_id_pk` PRIMARY KEY(`producto_id`,`coleccion_id`)
);
--> statement-breakpoint
CREATE TABLE `productos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(160) NOT NULL,
	`slug` varchar(160) NOT NULL,
	`tipo_id` int NOT NULL,
	`descripcion` text NOT NULL,
	`lo_que_trae` text NOT NULL,
	`precio_venta` decimal(12,2) NOT NULL,
	`margen_objetivo` decimal(5,4) NOT NULL DEFAULT 0.5,
	`stock` int NOT NULL DEFAULT 0,
	`visible` boolean NOT NULL DEFAULT true,
	`sin_stock` enum('agotado','por_encargo') NOT NULL DEFAULT 'por_encargo',
	`activo` boolean NOT NULL DEFAULT true,
	`creado` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`actualizado` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `productos_id` PRIMARY KEY(`id`),
	CONSTRAINT `productos_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `promocion_productos` (
	`promocion_id` int NOT NULL,
	`producto_id` int NOT NULL,
	CONSTRAINT `promocion_productos_promocion_id_producto_id_pk` PRIMARY KEY(`promocion_id`,`producto_id`)
);
--> statement-breakpoint
CREATE TABLE `promociones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`titulo` varchar(160) NOT NULL,
	`descripcion` text NOT NULL,
	`tipo` enum('combo','descuento') NOT NULL,
	`precio` decimal(12,2),
	`porcentaje` decimal(5,2),
	`desde` date NOT NULL,
	`hasta` date NOT NULL,
	`activa` boolean NOT NULL DEFAULT true,
	CONSTRAINT `promociones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `receta_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`producto_id` int NOT NULL,
	`insumo_id` int NOT NULL,
	`cantidad` decimal(12,3) NOT NULL,
	CONSTRAINT `receta_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `receta_items_producto_insumo_unique` UNIQUE(`producto_id`,`insumo_id`)
);
--> statement-breakpoint
CREATE TABLE `tipos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`orden` int NOT NULL DEFAULT 0,
	`activo` boolean NOT NULL DEFAULT true,
	CONSTRAINT `tipos_id` PRIMARY KEY(`id`),
	CONSTRAINT `tipos_nombre_unique` UNIQUE(`nombre`),
	CONSTRAINT `tipos_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(190) NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`fallos` int NOT NULL DEFAULT 0,
	`bloqueado_hasta` datetime,
	`creado` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `usuarios_id` PRIMARY KEY(`id`),
	CONSTRAINT `usuarios_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `venta_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`venta_id` int NOT NULL,
	`producto_id` int,
	`producto_texto` varchar(200),
	`aroma_id` int,
	`cantidad` int NOT NULL,
	`precio_unitario` decimal(12,2) NOT NULL,
	`costo_unitario` decimal(14,4),
	`costo_derivado` boolean NOT NULL DEFAULT false,
	CONSTRAINT `venta_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ventas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`n_pedido` int NOT NULL,
	`fecha` date NOT NULL,
	`cliente_id` int,
	`medio_pago_id` int,
	`zona_entrega_id` int,
	`promocion_id` int,
	`estado` enum('pendiente','pago_recibido','enviado','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
	`notas` text,
	`creado` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `ventas_id` PRIMARY KEY(`id`),
	CONSTRAINT `ventas_n_pedido_unique` UNIQUE(`n_pedido`)
);
--> statement-breakpoint
CREATE TABLE `zonas_entrega` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre` varchar(120) NOT NULL,
	`costo` decimal(12,2),
	`orden` int NOT NULL DEFAULT 0,
	`activo` boolean NOT NULL DEFAULT true,
	CONSTRAINT `zonas_entrega_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `compras_insumos` ADD CONSTRAINT `compras_insumos_insumo_id_insumos_id_fk` FOREIGN KEY (`insumo_id`) REFERENCES `insumos`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `fotos` ADD CONSTRAINT `fotos_producto_id_productos_id_fk` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `fotos` ADD CONSTRAINT `fotos_coleccion_id_colecciones_id_fk` FOREIGN KEY (`coleccion_id`) REFERENCES `colecciones`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `producto_colecciones` ADD CONSTRAINT `producto_colecciones_producto_id_productos_id_fk` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `producto_colecciones` ADD CONSTRAINT `producto_colecciones_coleccion_id_colecciones_id_fk` FOREIGN KEY (`coleccion_id`) REFERENCES `colecciones`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `productos` ADD CONSTRAINT `productos_tipo_id_tipos_id_fk` FOREIGN KEY (`tipo_id`) REFERENCES `tipos`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `promocion_productos` ADD CONSTRAINT `promocion_productos_promocion_id_promociones_id_fk` FOREIGN KEY (`promocion_id`) REFERENCES `promociones`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `promocion_productos` ADD CONSTRAINT `promocion_productos_producto_id_productos_id_fk` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `receta_items` ADD CONSTRAINT `receta_items_producto_id_productos_id_fk` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `receta_items` ADD CONSTRAINT `receta_items_insumo_id_insumos_id_fk` FOREIGN KEY (`insumo_id`) REFERENCES `insumos`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `venta_items` ADD CONSTRAINT `venta_items_venta_id_ventas_id_fk` FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `venta_items` ADD CONSTRAINT `venta_items_producto_id_productos_id_fk` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `venta_items` ADD CONSTRAINT `venta_items_aroma_id_aromas_id_fk` FOREIGN KEY (`aroma_id`) REFERENCES `aromas`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ventas` ADD CONSTRAINT `ventas_cliente_id_clientes_id_fk` FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ventas` ADD CONSTRAINT `ventas_medio_pago_id_medios_pago_id_fk` FOREIGN KEY (`medio_pago_id`) REFERENCES `medios_pago`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ventas` ADD CONSTRAINT `ventas_zona_entrega_id_zonas_entrega_id_fk` FOREIGN KEY (`zona_entrega_id`) REFERENCES `zonas_entrega`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ventas` ADD CONSTRAINT `ventas_promocion_id_promociones_id_fk` FOREIGN KEY (`promocion_id`) REFERENCES `promociones`(`id`) ON DELETE no action ON UPDATE no action;