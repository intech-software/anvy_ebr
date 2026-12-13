import { z } from "zod";

const invalidEmail = "Vui lòng nhập email hợp lệ.";

export const userEmailSchema = z
  .string({ error: invalidEmail })
  .trim()
  .max(191, "Email không được dài quá 191 ký tự.")
  .refine((email) => email === "" || z.email().safeParse(email).success, invalidEmail)
  .transform((email) => email || null);
