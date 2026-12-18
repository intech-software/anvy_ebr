CREATE TABLE IF NOT EXISTS `item_code_migration` (
  `old_id` INT NOT NULL PRIMARY KEY,
  `kept_id` INT NULL
) ENGINE=InnoDB;

START TRANSACTION;

DELETE FROM `item_code_migration`;

-- Prefer the unclassified row. Otherwise keep the oldest row still in use.
INSERT INTO `item_code_migration` (`old_id`, `kept_id`)
SELECT item.id, retained.kept_id
FROM `items` AS item
JOIN (
  SELECT item_code,
    COALESCE(
      MIN(CASE WHEN item_type = 'UNCLASSIFIED' THEN id END),
      MIN(CASE WHEN
        EXISTS (SELECT 1 FROM `production_orders` WHERE item_id = item.id)
        OR EXISTS (SELECT 1 FROM `mixing_activity_templates` WHERE item_id = item.id)
      THEN id END)
    ) AS kept_id
  FROM `items` AS item
  GROUP BY item_code
) AS retained ON retained.item_code = item.item_code
WHERE retained.kept_id IS NULL OR retained.kept_id <> item.id;

UPDATE `production_orders` AS orders
JOIN `item_code_migration` AS code ON code.old_id = orders.item_id
SET orders.item_id = code.kept_id
WHERE code.kept_id IS NOT NULL;

-- Submission IDs were scoped to the original item and can collide after merging.
UPDATE `mixing_activity_templates` AS template
JOIN `item_code_migration` AS code ON code.old_id = template.item_id
SET template.item_id = code.kept_id, template.submission_id = UUID()
WHERE code.kept_id IS NOT NULL;

DELETE item
FROM `items` AS item
JOIN `item_code_migration` AS code ON code.old_id = item.id;

COMMIT;

DROP TABLE `item_code_migration`;

ALTER TABLE `items`
  ADD UNIQUE INDEX `items_item_code_key` (`item_code`),
  DROP INDEX `items_item_code_item_type_key`,
  DROP COLUMN `item_type`;
