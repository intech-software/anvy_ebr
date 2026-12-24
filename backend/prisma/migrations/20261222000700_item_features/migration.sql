CREATE TABLE item_feature_configs (
  item_id INT NOT NULL PRIMARY KEY,
  settings JSON NOT NULL,
  CONSTRAINT item_feature_configs_item_id_fkey FOREIGN KEY (item_id) REFERENCES items(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE production_orders ADD COLUMN feature_config_snapshot JSON NULL;
  v