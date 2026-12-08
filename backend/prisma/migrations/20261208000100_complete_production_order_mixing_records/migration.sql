ALTER TABLE `production_order_mixing_records`
    ADD COLUMN `completed_by_id` INTEGER NULL,
    ADD COLUMN `completed_by_name` VARCHAR(191) NULL,
    ADD COLUMN `completed_at` DATETIME(3) NULL,
    ADD INDEX `po_mixing_completed_by_idx` (`completed_by_id`),
    ADD CONSTRAINT `production_order_mixing_records_completed_by_id_fkey`
        FOREIGN KEY (`completed_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;
