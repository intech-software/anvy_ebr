export const userPermissions = {
  list: 'users.list',
  create: 'users.create',
  update: 'users.update',
  delete: 'users.delete',
  managePermissions: 'users.permissions.manage',
} as const;

export const userManagementPermissionNames = [
  userPermissions.list,
  userPermissions.create,
  userPermissions.update,
  userPermissions.delete,
] as const;
