CREATE TABLE `production_order_materials` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `production_order_id` INTEGER NOT NULL,
    `material_name` TEXT NOT NULL,
    `batch_number` VARCHAR(191) NULL,
    `planned_quantity` DECIMAL(18, 6) NOT NULL,
    `actual_issued_quantity` DECIMAL(18, 6) NULL,
    `unit` VARCHAR(191) NOT NULL,
    `expiry_date` DATE NULL,
    `notes` TEXT NULL,

    INDEX `production_order_materials_production_order_id_idx` (`production_order_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `production_order_materials_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
 