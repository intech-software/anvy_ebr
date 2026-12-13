INSERT INTO `permissions` (`name`, `description`)
VALUES
    ('weighing.materials.create', 'Thêm nguyên liệu phiếu cân'),
    ('weighing.materials.update', 'Sửa nguyên liệu phiếu cân'),
    ('weighing.materials.delete', 'Xóa nguyên liệu phiếu cân'),
    ('users.permissions.manage', 'Quản lý phân quyền người dùng')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT `roles`.`id`, `permissions`.`id`
FROM `roles`
CROSS JOIN `permissions`
WHERE `roles`.`name` = 'Admin'
    AND `permissions`.`name` IN (
        'weighing.materials.create',
        'weighing.materials.update',
        'weighing.materials.delete',
        'users.permissions.manage'
    )
ON DUPLICATE KEY UPDATE `permission_id` = VALUES(`permission_id`);
