ALTER TABLE `productos` ADD `orden` int DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE `productos` p JOIN (SELECT p2.`id`, ROW_NUMBER() OVER (ORDER BY t.`orden`, p2.`nombre`) - 1 AS n FROM `productos` p2 JOIN `tipos` t ON t.`id` = p2.`tipo_id`) o ON o.`id` = p.`id` SET p.`orden` = o.n;
