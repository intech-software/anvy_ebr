DELETE FROM `production_order_weighing_photos` WHERE `storage_key` IS NULL;
DELETE FROM `production_order_hygiene_check_photos` WHERE `storage_key` IS NULL;

ALTER TABLE `production_order_weighing_photos`
  DROP COLUMN `photo_data`,
  MODIFY `storage_key` VARCHAR(191) NOT NULL;

ALTER TABLE `production_order_hygiene_check_photos`
  DROP COLUMN `photo_data`,
  MODIFY `storage_key` VARCHAR(191) NOT NULL;
