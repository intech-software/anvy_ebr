-- CreateTable
CREATE TABLE `production_order_equipment_parameters` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `production_order_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `equipment_type` ENUM('TABLET_PRESS', 'BLISTER_PACKER') NOT NULL,
    `parameters` TEXT NULL,
    `created_by_id` INTEGER NULL,
    `created_by_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `equipment_parameters_order_time_idx`(`production_order_id`, `created_at`, `id`),
    INDEX `equipment_parameters_creator_idx`(`created_by_id`),
    UNIQUE INDEX `equipment_parameters_submission_key`(`production_order_id`, `submission_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_order_equipment_parameter_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `equipment_parameter_id` INTEGER NOT NULL,
    `storage_key` VARCHAR(191) NOT NULL,

    INDEX `equipment_photos_parameter_idx`(`equipment_parameter_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `production_order_equipment_parameters` ADD CONSTRAINT `equipment_parameters_order_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_order_equipment_parameters` ADD CONSTRAINT `production_order_equipment_parameters_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_order_equipment_parameter_photos` ADD CONSTRAINT `equipment_photos_parameter_fkey` FOREIGN KEY (`equipment_parameter_id`) REFERENCES `production_order_equipment_parameters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
