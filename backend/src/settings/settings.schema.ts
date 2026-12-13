import { z } from 'zod';
import { itemPermissionNames } from '../access-control/item-permissions';
import { materialPermissionNames } from '../access-control/material-permissions';
import { userManagementPermissionNames } from '../access-control/user-permissions';
import { newPasswordSchema } from '../auth/change-password.schema';
import { loginSchema } from '../auth/login.schema';

const nameField = z.string().trim().min(1).max(191);
const optionalText = z
  .string()
  .trim()
  .max(191)
  .nullable()
  .optional()
  .transform((value) => value || null);

export const departmentSchema = z.object({
  name: nameField,
  description: optionalText,
});

export const newRoleSchema = z.object({
  name: nameField,
  description: optionalText,
});

export const roleUserPermissionsSchema = z
  .object({
    permissions: z
      .array(z.enum(userManagementPermissionNames))
      .max(userManagementPermissionNames.length),
  })
  .strict();

export const roleUserPermissionSchema = z.strictObject({
  permission: z.enum([
    ...userManagementPermissionNames,
    ...materialPermissionNames,
    ...itemPermissionNames,
  ]),
  granted: z.boolean(),
});

export const scopedRoleAssignmentSchema = z.union([
  z.strictObject({ userId: z.int32().positive(), assigned: z.boolean() }),
  z.strictObject({
    username: loginSchema.shape.username,
    assigned: z.boolean(),
  }),
]);

export const userProfileSchema = loginSchema
  .pick({ username: true })
  .extend({
    name: optionalText,
    email: optionalText.refine(
      (email) => !email || z.email().safeParse(email).success,
    ),
    position: optionalText,
    department: nameField,
    roleIds: z.array(z.int32().positive()).optional(),
  })
  .strict();

export const newUserSchema = userProfileSchema
  .extend({
    password: newPasswordSchema.optional(),
  })
  .strip();
