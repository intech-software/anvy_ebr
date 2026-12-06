ALTER TABLE `items`
  MODIFY COLUMN `item_type` ENUM('BTP', 'TP', 'UNCLASSIFIED') NULL DEFAULT 'UNCLASSIFIED';

UPDATE `items`
SET `item_type` = 'UNCLASSIFIED'
WHERE `item_type` IS NULL;

ALTER TABLE `items`
  MODIFY COLUMN `item_type` ENUM('BTP', 'TP', 'UNCLASSIFIED') NOT NULL DEFAULT 'UNCLASSIFIED',
  ADD UNIQUE INDEX `items_item_code_item_type_key` (`item_code`, `item_type`),
  DROP INDEX `items_item_code_key`;
