ALTER TABLE `production_order_tablet_checks`
  MODIFY COLUMN `status` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_1_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_2_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_3_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_4_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_5_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_6_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_7_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_8_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_9_result` ENUM('PASS', 'FAIL') NULL,
  ADD COLUMN `unit_10_result` ENUM('PASS', 'FAIL') NULL;
