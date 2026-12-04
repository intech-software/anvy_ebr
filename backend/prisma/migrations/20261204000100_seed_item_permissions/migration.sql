INSERT INTO `permissions` (`name`, `description`)
VALUES
    ('items.create', 'Thêm hàng hoá'),
    ('items.update', 'Sửa hàng hoá'),
    ('items.delete', 'Xoá hàng hoá')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
