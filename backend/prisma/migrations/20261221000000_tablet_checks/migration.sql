-- CreateTable
CREATE TABLE `production_order_tablet_checks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `production_order_id` INTEGER NOT NULL,
    `submission_id` CHAR(36) NOT NULL,
    `status` ENUM('PASS', 'FAIL') NOT NULL,
    `checker_id` INTEGER NULL,
    `checker_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `tablet_checks_order_created_at_idx`(`production_order_id`, `created_at`, `id`),
    INDEX `tablet_checks_checker_idx`(`checker_id`),
    UNIQUE INDEX `tablet_checks_order_submission_key`(`production_order_id`, `submission_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_order_tablet_check_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tablet_check_id` INTEGER NOT NULL,
    `upload_id` CHAR(36) NOT NULL,
    `storage_key` VARCHAR(191) NOT NULL,

    INDEX `tablet_check_photos_check_upload_idx`(`tablet_check_id`, `upload_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `production_order_tablet_checks` ADD CONSTRAINT `production_order_tablet_checks_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_order_tablet_checks` ADD CONSTRAINT `production_order_tablet_checks_checker_id_fkey` FOREIGN KEY (`checker_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_order_tablet_check_photos` ADD CONSTRAINT `production_order_tablet_check_photos_tablet_check_id_fkey` FOREIGN KEY (`tablet_check_id`) REFERENCES `production_order_tablet_checks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
