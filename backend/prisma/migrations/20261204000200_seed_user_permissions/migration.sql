INSERT INTO `permissions` (`name`, `description`)
VALUES
    ('users.list', 'Xem danh sách người dùng'),
    ('users.create', 'Thêm người dùng'),
    ('users.update', 'Sửa người dùng'),
    ('users.delete', 'Xoá người dùng')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
