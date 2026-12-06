CREATE TABLE `production_order_hygiene_checks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `production_order_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `object_name` VARCHAR(191) NOT NULL,
    `cleaning_type` ENUM('START_BATCH', 'START_SHIFT', 'END_BATCH', 'END_SHIFT') NOT NULL,
    `status` ENUM('CLEAN', 'NOT_CLEAN') NOT NULL,
    `checker_id` INTEGER NULL,
    `checker_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    UNIQUE INDEX `hygiene_checks_order_submission_key` (`production_order_id`, `submission_id`),
    INDEX `hygiene_checks_order_created_at_idx` (`production_order_id`, `created_at`, `id`),
    INDEX `hygiene_checks_checker_idx` (`checker_id`),
    CONSTRAINT `production_order_hygiene_checks_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `production_order_hygiene_checks_checker_id_fkey` FOREIGN KEY (`checker_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `production_order_hygiene_check_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hygiene_check_id` INTEGER NOT NULL,
    `upload_id` CHAR(36) NOT NULL,
    `photo_data` MEDIUMBLOB NOT NULL,
    PRIMARY KEY (`id`),
    INDEX `hygiene_check_photos_check_upload_idx` (`hygiene_check_id`, `upload_id`),
    CONSTRAINT `production_order_hygiene_check_photos_hygiene_check_id_fkey` FOREIGN KEY (`hygiene_check_id`) REFERENCES `production_order_hygiene_checks` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
