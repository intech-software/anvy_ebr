ALTER TABLE users ADD COLUMN ip_restricted BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE network_ranges (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(191) NOT NULL,
  cidr VARCHAR(64) NOT NULL,
  UNIQUE INDEX network_ranges_cidr_key (cidr)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
