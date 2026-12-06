export const userPermissions = {
  list: 'users.list',
  managePermissions: 'users.permissions.manage',
} as const;

export const userManagementPermissionNames = [userPermissions.list] as const;

const retiredUserPermissions = new Set([
  'users.create',
  'users.update',
  'users.delete',
]);

export function isRetiredUserPermission(name: string) {
  return retiredUserPermissions.has(name);
}
