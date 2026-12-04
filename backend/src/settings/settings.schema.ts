import { z } from 'zod';
import { itemPermissionNames } from '../access-control/item-permissions';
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

export const roleItemPermissionsSchema = z
  .object({
    permissions: z
      .array(z.enum(itemPermissionNames))
      .max(itemPermissionNames.length),
  })
  .strict();

export const roleUserPermissionsSchema = z
  .object({
    permissions: z
      .array(z.enum(userManagementPermissionNames))
      .max(userManagementPermissionNames.length),
  })
  .strict();

export const scopedRoleAssignmentSchema = z
  .object({
    username: loginSchema.shape.username,
    assigned: z.boolean(),
  })
  .strict();

export const userProfileSchema = loginSchema
  .pick({ username: true })
  .extend({
    name: optionalText,
    email: optionalText.refine(
      (email) => !email || z.email().safeParse(email).success,
    ),
    position: optionalText,
    department: nameField,
  })
  .strict();

export const newUserSchema = userProfileSchema
  .extend({
    password: newPasswordSchema,
  })
  .strip();
