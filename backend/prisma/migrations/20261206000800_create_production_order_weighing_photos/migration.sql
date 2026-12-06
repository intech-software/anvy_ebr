CREATE TABLE `production_order_weighing_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `material_id` INTEGER NOT NULL,
    `weighing_id` CHAR(36) NOT NULL,
    `photo_data` MEDIUMBLOB NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `production_order_weighing_photos_material_id_created_at_id_idx` (`material_id`, `created_at`, `id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `production_order_weighing_photos_material_id_fkey` FOREIGN KEY (`material_id`) REFERENCES `production_order_materials` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
