export const itemPermissions = {
  create: 'items.create',
  update: 'items.update',
  delete: 'items.delete',
} as const;

export const itemPermissionNames = Object.values(itemPermissions);
export type ItemPermission = (typeof itemPermissionNames)[number];

export function isItemPermission(name: string): name is ItemPermission {
  return itemPermissionNames.some((permission) => permission === name);
}
