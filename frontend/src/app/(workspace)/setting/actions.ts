"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fetchSettings } from "./settings-api";
import { userEmailSchema } from "./user-email";

export type SettingsFormState =
  | { status: "error"; message: string }
  | { status: "success"; message: string; initialPassword?: string };

const createdUserSchema = z.object({ initialPassword: z.string().min(1) });

export async function changeNetwork(data: Record<string, unknown>) {
  const response = await fetchSettings("/network", data, "PUT");
  if (response?.ok) {
    refresh();
    return null;
  }
  const error = await response?.json().catch(() => null);
  if (response?.status === 403) return "Bạn cần quyền quản lý phân quyền người dùng.";
  return typeof error?.message === "string" ? error.message as string : "Không thể lưu cài đặt IP. Vui lòng thử lại.";
}

export async function addRole(data: FormData): Promise<SettingsFormState> {
  return saveRole(data);
}

export async function updateRole(id: number, data: FormData): Promise<SettingsFormState> {
  return saveRole(data, id);
}

async function saveRole(data: FormData, id?: number): Promise<SettingsFormState> {
  const creating = id === undefined;
  const response = await fetchSettings(creating ? "/roles" : `/roles/${id}`, {
    name: data.get("name"),
    description: data.get("description"),
  }, creating ? "POST" : "PUT");
  if (response?.ok) {
    refresh();
    return { status: "success", message: creating ? "Đã thêm vai trò." : "Đã cập nhật vai trò." };
  }
  if (response?.status === 404) return { status: "error", message: "Vai trò không còn tồn tại." };
  if (response?.status === 409) return { status: "error", message: "Tên vai trò đã tồn tại." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra tên và mô tả vai trò." };
  return { status: "error", message: "Không thể lưu vai trò. Vui lòng thử lại." };
}

export async function deleteRole(id: number): Promise<SettingsFormState> {
  const response = await fetchSettings(`/roles/${id}`, undefined, "DELETE");
  if (response?.ok || response?.status === 404) {
    refresh();
    return { status: "success", message: "Đã xoá vai trò." };
  }
  return { status: "error", message: "Không thể xoá vai trò. Vui lòng thử lại." };
}

export async function setRoleUserPermission(roleId: number, permission: string, granted: boolean): Promise<SettingsFormState> {
  const response = await fetchSettings(`/roles/${roleId}/user-permissions`, { permission, granted }, "PATCH");
  if (response?.ok) {
    refresh();
    return { status: "success", message: "Đã lưu quyền người dùng." };
  }
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền thay đổi phân quyền này." };
  if (response?.status === 404) return { status: "error", message: "Vai trò không còn tồn tại." };
  return { status: "error", message: "Không thể lưu quyền người dùng. Vui lòng thử lại." };
}

export async function setUserRole(userId: number, roleId: number, assigned: boolean): Promise<SettingsFormState> {
  const response = await fetchSettings(`/roles/${roleId}/user-assignment`, { userId, assigned }, "PUT");
  if (response?.ok) {
    refresh();
    return { status: "success", message: assigned ? "Đã gán vai trò." : "Đã gỡ vai trò." };
  }
  if (response?.status === 404) return { status: "error", message: "Tài khoản hoặc vai trò không còn tồn tại." };
  return { status: "error", message: "Không thể cập nhật vai trò. Vui lòng thử lại." };
}

export async function addDepartment(data: FormData): Promise<SettingsFormState> {
  const response = await fetchSettings("/departments", {
    name: data.get("name"),
    description: data.get("description"),
  });
  if (response?.ok) {
    refresh();
    return { status: "success", message: "Đã thêm phòng ban." };
  }
  if (response?.status === 409) return { status: "error", message: "Tên phòng ban đã tồn tại." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra tên và mô tả phòng ban." };
  return { status: "error", message: "Không thể thêm phòng ban. Vui lòng thử lại." };
}

export async function addUser(data: FormData): Promise<SettingsFormState> {
  const email = userEmailSchema.safeParse(data.get("email") ?? "");
  if (!email.success) return { status: "error", message: email.error.issues[0].message };

  const password = data.get("password");
  if (password !== null && password !== "" && (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 50 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[\p{P}\p{S}]/u.test(password)
  )) {
    return { status: "error", message: "Mật khẩu cần 8–50 ký tự, tối đa 72 byte, có chữ hoa, chữ thường, số và ký tự đặc biệt." };
  }

  const response = await fetchSettings("/users", {
    ...userProfile(data, email.data),
    password: password || undefined,
  });
  if (response?.ok) {
    const account = createdUserSchema.safeParse(await response.json().catch(() => null));
    refresh();
    return account.success
      ? { status: "success", message: "Đã tạo tài khoản người dùng.", initialPassword: account.data.initialPassword }
      : password
        ? { status: "success", message: "Đã tạo tài khoản người dùng." }
        : { status: "error", message: "Tài khoản đã được tạo nhưng không nhận được mật khẩu đăng nhập." };
  }
  if (response?.status === 409) return { status: "error", message: "Tên đăng nhập hoặc email đã tồn tại." };
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền thêm người dùng." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra thông tin người dùng, phòng ban và vai trò." };
  return { status: "error", message: "Không thể thêm người dùng. Vui lòng thử lại." };
}

function userProfile(data: FormData, email: string | null) {
  return {
    username: data.get("username"),
    name: data.get("name"),
    email,
    position: data.get("position"),
    department: data.get("department"),
    roleIds: data.has("editRoles") ? data.getAll("roleId").map(Number) : undefined,
  };
}

export async function updateUser(id: number, data: FormData): Promise<SettingsFormState> {
  const email = userEmailSchema.safeParse(data.get("email") ?? "");
  if (!email.success) return { status: "error", message: email.error.issues[0].message };

  const response = await fetchSettings(`/users/${id}`, userProfile(data, email.data), "PUT");
  if (response?.ok) {
    refresh();
    return { status: "success", message: "Đã cập nhật người dùng." };
  }
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền sửa tài khoản này." };
  if (response?.status === 404) return { status: "error", message: "Tài khoản không còn tồn tại." };
  if (response?.status === 409) return { status: "error", message: "Tên đăng nhập hoặc email đã tồn tại." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra thông tin người dùng, phòng ban và vai trò." };
  return { status: "error", message: "Không thể sửa người dùng. Vui lòng thử lại." };
}

export async function deleteUser(id: number): Promise<SettingsFormState> {
  const response = await fetchSettings(`/users/${id}`, undefined, "DELETE");
  if (response?.ok || response?.status === 404) {
    refresh();
    return { status: "success", message: "Đã xoá người dùng." };
  }
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền xoá tài khoản này." };
  return { status: "error", message: "Không thể xoá người dùng. Vui lòng thử lại." };
}
