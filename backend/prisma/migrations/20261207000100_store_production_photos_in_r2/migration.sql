ALTER TABLE `production_order_weighing_photos`
  MODIFY `photo_data` MEDIUMBLOB NULL,
  ADD COLUMN `storage_key` VARCHAR(191) NULL;

ALTER TABLE `production_order_hygiene_check_photos`
  MODIFY `photo_data` MEDIUMBLOB NULL,
  ADD COLUMN `storage_key` VARCHAR(191) NULL;
