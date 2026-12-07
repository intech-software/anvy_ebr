CREATE TABLE `mixing_activity_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `item_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `version` INTEGER NOT NULL,
    `batch_size` DECIMAL(18, 3) NOT NULL,
    `unit_of_measure` VARCHAR(50) NOT NULL,
    `description` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `mixing_activity_templates_item_submission_key` (`item_id`, `submission_id`),
    INDEX `mixing_activity_templates_item_version_idx` (`item_id`, `version`, `id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `mixing_activity_templates_item_id_fkey`
        FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
