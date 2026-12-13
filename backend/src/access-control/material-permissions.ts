export const materialPermissions = {
  create: 'weighing.materials.create',
  update: 'weighing.materials.update',
  delete: 'weighing.materials.delete',
} as const;

export const materialPermissionNames = [
  materialPermissions.create,
  materialPermissions.update,
  materialPermissions.delete,
] as const;
