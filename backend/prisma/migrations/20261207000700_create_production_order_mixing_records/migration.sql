CREATE TABLE `production_order_mixing_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `production_order_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `source_template_id` INTEGER NOT NULL,
    `template_version` INTEGER NOT NULL,
    `description` TEXT NOT NULL,
    `creator_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    UNIQUE INDEX `po_mixing_order_submission_key` (`production_order_id`, `submission_id`),
    CONSTRAINT `production_order_mixing_records_production_order_id_fkey`
      FOREIGN KEY (`production_order_id`) REFERENCES `production_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `production_order_mixing_stages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `record_id` INTEGER NOT NULL,
    `stage_name` VARCHAR(255) NOT NULL,
    `stage_order` INTEGER NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `po_mixing_stage_order_key` (`record_id`, `stage_order`),
    CONSTRAINT `production_order_mixing_stages_record_id_fkey`
      FOREIGN KEY (`record_id`) REFERENCES `production_order_mixing_records` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `production_order_mixing_steps` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stage_id` INTEGER NOT NULL,
    `step_name` VARCHAR(255) NOT NULL,
    `step_order` INTEGER NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `po_mixing_step_order_key` (`stage_id`, `step_order`),
    CONSTRAINT `production_order_mixing_steps_stage_id_fkey`
      FOREIGN KEY (`stage_id`) REFERENCES `production_order_mixing_stages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `production_order_mixing_step_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `step_id` INTEGER NOT NULL,
    `upload_id` CHAR(36) NOT NULL,
    `storage_key` VARCHAR(191) NOT NULL,
    `photographer_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    INDEX `po_mixing_photo_step_upload_idx` (`step_id`, `upload_id`),
    CONSTRAINT `production_order_mixing_step_photos_step_id_fkey`
      FOREIGN KEY (`step_id`) REFERENCES `production_order_mixing_steps` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
