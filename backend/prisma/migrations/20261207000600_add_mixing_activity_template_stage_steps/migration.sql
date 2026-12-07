CREATE TABLE `mixing_activity_template_stage_steps` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stage_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `step_name` VARCHAR(255) NOT NULL,
    `step_order` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `mixing_steps_stage_order_key` (`stage_id`, `step_order`),
    UNIQUE INDEX `mixing_steps_stage_submission_key` (`stage_id`, `submission_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `mixing_activity_template_stage_steps_stage_id_fkey`
        FOREIGN KEY (`stage_id`) REFERENCES `mixing_activity_template_stages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
