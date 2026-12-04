import type { SettingsUsersData } from "./settings-api";

const input = "w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const userFields: {
  name: "username" | "name" | "email" | "position";
  label: string;
  type: "text" | "email";
  required?: boolean;
  min?: number;
  max: number;
}[] = [
  { name: "username", label: "Tên đăng nhập", type: "text", required: true, min: 2, max: 50 },
  { name: "name", label: "Họ và tên", type: "text", max: 191 },
  { name: "email", label: "Email", type: "email", max: 191 },
  { name: "position", label: "Chức vụ", type: "text", max: 191 },
];

export function RoleFields() {
  return (
    <>
      <div>
        <label htmlFor="role-name" className="mb-1 block text-sm font-medium">Tên vai trò</label>
        <input id="role-name" name="name" placeholder="user, admin, dev" required maxLength={191} className={input} />
      </div>
      <div>
        <label htmlFor="role-description" className="mb-1 block text-sm font-medium">Mô tả</label>
        <textarea id="role-description" name="description" rows={3} maxLength={191} className={input} />
      </div>
    </>
  );
}

export function DepartmentFields() {
  return (
    <>
      <div>
        <label htmlFor="department-name" className="mb-1 block text-sm font-medium">Tên phòng ban</label>
        <input id="department-name" name="name" required maxLength={191} className={input} />
      </div>
      <div>
        <label htmlFor="department-description" className="mb-1 block text-sm font-medium">Mô tả</label>
        <textarea id="department-description" name="description" rows={3} maxLength={191} className={input} />
      </div>
    </>
  );
}

export function UserFields({
  departments, user,
}: {
  departments: { name: string }[];
  user?: SettingsUsersData["users"][number];
}) {
  const prefix = user ? `edit-user-${user.id}` : "new-user";
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {userFields.map((field) => (
          <div key={field.name}>
            <label htmlFor={`${prefix}-${field.name}`} className="mb-1 block text-sm font-medium">{field.label}</label>
            <input
              id={`${prefix}-${field.name}`}
              name={field.name}
              type={field.type}
              defaultValue={user?.[field.name] ?? ""}
              required={field.required}
              minLength={field.min}
              maxLength={field.max}
              autoComplete="off"
              className={input}
            />
          </div>
        ))}
        <div className="sm:col-span-2">
          <label htmlFor={`${prefix}-department`} className="mb-1 block text-sm font-medium">Phòng ban</label>
          <select id={`${prefix}-department`} name="department" defaultValue={user?.department ?? ""} required className={input}>
            <option value="" disabled>Chọn phòng ban</option>
            {departments.map(({ name }) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        {!user && (
          <>
            <div>
              <label htmlFor="new-user-password" className="mb-1 block text-sm font-medium">Mật khẩu</label>
              <input
                id="new-user-password" name="password" type="password" autoComplete="new-password"
                required minLength={8} maxLength={50} aria-describedby="new-user-password-rules" className={input}
              />
            </div>
            <div>
              <label htmlFor="new-user-confirmation" className="mb-1 block text-sm font-medium">Xác nhận mật khẩu</label>
              <input
                id="new-user-confirmation" name="confirmation" type="password" autoComplete="new-password"
                required minLength={8} maxLength={50} className={input}
              />
            </div>
          </>
        )}
      </div>
      {!user && <p id="new-user-password-rules" className="text-sm text-gray-600">
        Mật khẩu từ 8 đến 50 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
      </p>}
    </>
  );
}
