CREATE TABLE `mixing_activity_template_stages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `template_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `stage_name` VARCHAR(255) NOT NULL,
    `stage_order` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `mixing_stages_template_order_key` (`template_id`, `stage_order`),
    UNIQUE INDEX `mixing_stages_template_submission_key` (`template_id`, `submission_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `mixing_activity_template_stages_template_id_fkey`
        FOREIGN KEY (`template_id`) REFERENCES `mixing_activity_templates` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
