ALTER TABLE `connection_logins`
  ADD COLUMN `refresh_token_hash` CHAR(64) NULL,
  ADD COLUMN `refresh_expires_at` DATETIME(3) NULL,
  ADD UNIQUE INDEX `connection_logins_refresh_token_hash_key` (`refresh_token_hash`);
