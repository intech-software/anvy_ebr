ALTER TABLE `production_order_materials`
    ADD COLUMN `actual_export_quantity` DECIMAL(21, 6) NULL,
    ADD COLUMN `actual_export_rows` INTEGER NOT NULL DEFAULT 1;
