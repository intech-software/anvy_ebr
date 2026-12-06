CREATE TABLE `production_orders` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `item_id` INTEGER NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `batch_size` DECIMAL(18, 3) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `creator_id` INTEGER NULL,
    `creator_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `production_orders_item_id_idx` (`item_id`),
    INDEX `production_orders_creator_id_idx` (`creator_id`),
    INDEX `production_orders_created_at_id_idx` (`created_at`, `id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `production_orders_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `production_orders_creator_id_fkey` FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
