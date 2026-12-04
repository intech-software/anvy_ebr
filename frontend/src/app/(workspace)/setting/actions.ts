"use server";

import { refresh } from "next/cache";
import { fetchSettings } from "./settings-api";

export type SettingsFormState = { status: "error" | "success"; message: string };

export async function saveScopedRolePermissions(
  scope: "item" | "user",
  roleId: number,
  _previous: SettingsFormState | null,
  formData: FormData,
): Promise<SettingsFormState> {
  const subject = scope === "item" ? "hàng hoá" : "người dùng";
  const response = await fetchSettings(`/roles/${roleId}/${scope}-permissions`, {
    permissions: formData.getAll("permission"),
  }, "PUT");
  if (response?.ok) {
    refresh();
    return { status: "success", message: `Đã lưu quyền ${subject}.` };
  }
  if (response?.status === 403) return { status: "error", message: `Bạn chưa có quyền cấu hình quyền ${subject}.` };
  if (response?.status === 404) return { status: "error", message: "Vai trò không còn tồn tại." };
  return { status: "error", message: `Không thể lưu quyền ${subject}. Vui lòng thử lại.` };
}

export async function saveScopedRoleAssignment(
  scope: "item" | "user",
  roleId: number,
  _previous: SettingsFormState | null,
  formData: FormData,
): Promise<SettingsFormState> {
  const action = formData.get("assignment");
  if (action !== "assign" && action !== "remove") {
    return { status: "error", message: "Vui lòng chọn Gán vai trò hoặc Gỡ vai trò." };
  }
  const assigned = action === "assign";
  const response = await fetchSettings(`/roles/${roleId}/${scope}-assignment`, {
    username: formData.get("username"),
    assigned,
  }, "PUT");
  if (response?.ok) {
    refresh();
    return { status: "success", message: assigned ? "Đã gán vai trò." : "Đã gỡ vai trò." };
  }
  if (response?.status === 403) return { status: "error", message: "Không có quyền thực hiện thao tác này với vai trò đã chọn." };
  if (response?.status === 404) return { status: "error", message: "Không tìm thấy tài khoản hoặc vai trò." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra tên đăng nhập." };
  return { status: "error", message: "Không thể lưu thay đổi vai trò. Vui lòng thử lại." };
}

export async function addRole(data: FormData): Promise<SettingsFormState> {
  const response = await fetchSettings("/roles", {
    name: data.get("name"),
    description: data.get("description"),
  });
  if (response?.ok) {
    refresh();
    return { status: "success", message: "Đã thêm vai trò." };
  }
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền thêm vai trò." };
  if (response?.status === 409) return { status: "error", message: "Tên vai trò đã tồn tại." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra tên và mô tả vai trò." };
  return { status: "error", message: "Không thể thêm vai trò. Vui lòng thử lại." };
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
  const password = data.get("password");
  if (typeof password !== "string" || password !== data.get("confirmation")) {
    return { status: "error", message: "Mật khẩu xác nhận không khớp." };
  }

  const response = await fetchSettings("/users", { ...userProfile(data), password });
  if (response?.ok) {
    refresh();
    return { status: "success", message: "Đã tạo tài khoản người dùng." };
  }
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền thêm người dùng." };
  if (response?.status === 409) return { status: "error", message: "Tên đăng nhập hoặc email đã tồn tại." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra thông tin người dùng, mật khẩu và phòng ban." };
  return { status: "error", message: "Không thể thêm người dùng. Vui lòng thử lại." };
}

function userProfile(data: FormData) {
  return {
    username: data.get("username"),
    name: data.get("name"),
    email: data.get("email"),
    position: data.get("position"),
    department: data.get("department"),
  };
}

export async function updateUser(id: number, data: FormData): Promise<SettingsFormState> {
  const response = await fetchSettings(`/users/${id}`, userProfile(data), "PUT");
  if (response?.ok) {
    refresh();
    return { status: "success", message: "Đã cập nhật người dùng." };
  }
  if (response?.status === 403) return { status: "error", message: "Bạn chưa có quyền sửa tài khoản này." };
  if (response?.status === 404) return { status: "error", message: "Tài khoản không còn tồn tại." };
  if (response?.status === 409) return { status: "error", message: "Tên đăng nhập hoặc email đã tồn tại." };
  if (response?.status === 400) return { status: "error", message: "Vui lòng kiểm tra thông tin người dùng và phòng ban." };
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
