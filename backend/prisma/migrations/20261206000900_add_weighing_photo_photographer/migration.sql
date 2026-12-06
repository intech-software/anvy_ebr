ALTER TABLE `production_order_weighing_photos`
    ADD COLUMN `photographer_id` INTEGER NULL,
    ADD COLUMN `photographer_name` VARCHAR(191) NULL,
    ADD INDEX `production_order_weighing_photos_photographer_id_idx` (`photographer_id`),
    ADD CONSTRAINT `production_order_weighing_photos_photographer_id_fkey` FOREIGN KEY (`photographer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;
