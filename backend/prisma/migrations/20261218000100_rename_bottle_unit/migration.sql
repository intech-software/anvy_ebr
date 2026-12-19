START TRANSACTION;

-- Compare exact bytes for both composed and decomposed spellings of lọ.
UPDATE `items`
SET `unit` = 'Chai'
WHERE BINARY LOWER(TRIM(`unit`)) IN (_utf8mb4'lọ', 0x6C6FCCA3);

UPDATE `mixing_activity_templates`
SET `unit_of_measure` = 'Chai'
WHERE BINARY LOWER(TRIM(`unit_of_measure`)) IN (_utf8mb4'lọ', 0x6C6FCCA3);

UPDATE `production_orders`
SET `unit` = 'Chai'
WHERE BINARY LOWER(TRIM(`unit`)) IN (_utf8mb4'lọ', 0x6C6FCCA3);

UPDATE `production_order_materials`
SET `unit` = 'Chai'
WHERE BINARY LOWER(TRIM(`unit`)) IN (_utf8mb4'lọ', 0x6C6FCCA3);

COMMIT;
