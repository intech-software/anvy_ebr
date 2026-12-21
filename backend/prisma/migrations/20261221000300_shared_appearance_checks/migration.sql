RENAME TABLE production_order_tablet_checks TO production_order_appearance_checks,
             production_order_tablet_check_photos TO production_order_appearance_check_photos;

ALTER TABLE production_order_appearance_checks
  ADD COLUMN kind ENUM('TABLET', 'BLISTER') NOT NULL DEFAULT 'TABLET',
  DROP FOREIGN KEY production_order_tablet_checks_production_order_id_fkey,
  DROP FOREIGN KEY production_order_tablet_checks_checker_id_fkey,
  DROP INDEX tablet_checks_order_submission_key,
  DROP INDEX tablet_checks_order_created_at_idx,
  DROP INDEX tablet_checks_checker_idx,
  ADD UNIQUE INDEX appearance_checks_order_submission_key (production_order_id, submission_id),
  ADD INDEX appearance_checks_order_created_at_idx (production_order_id, created_at, id),
  ADD INDEX appearance_checks_checker_idx (checker_id),
  ADD CONSTRAINT production_order_appearance_checks_production_order_id_fkey FOREIGN KEY (production_order_id) REFERENCES production_orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT production_order_appearance_checks_checker_id_fkey FOREIGN KEY (checker_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE production_order_appearance_check_photos
  DROP FOREIGN KEY production_order_tablet_check_photos_tablet_check_id_fkey,
  DROP INDEX tablet_check_photos_check_upload_idx,
  CHANGE COLUMN tablet_check_id appearance_check_id INT NOT NULL,
  ADD INDEX appearance_check_photos_check_upload_idx (appearance_check_id, upload_id),
  ADD CONSTRAINT appearance_photos_check_fkey FOREIGN KEY (appearance_check_id) REFERENCES production_order_appearance_checks(id) ON DELETE CASCADE ON UPDATE CASCADE;
