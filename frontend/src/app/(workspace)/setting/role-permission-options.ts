export const itemPermissionOptions = [
  { value: "items.create", label: "Thêm hàng hoá" },
  { value: "items.update", label: "Sửa hàng hoá" },
  { value: "items.delete", label: "Xoá hàng hoá" },
] as const;

export const userPermissionOptions = [
  { value: "users.list", label: "Xem danh sách người dùng" },
  { value: "users.create", label: "Thêm người dùng" },
  { value: "users.update", label: "Sửa người dùng" },
  { value: "users.delete", label: "Xoá người dùng" },
] as const;
