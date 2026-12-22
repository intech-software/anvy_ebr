import { useState, type SyntheticEvent } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SettingsUsersData } from "./settings-api";
import { userEmailSchema } from "./user-email";

const input = "w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const userFields: {
  name: "username" | "name" | "email" | "position";
  label: string;
  required?: boolean;
  min?: number;
  max: number;
}[] = [
  { name: "username", label: "Tên đăng nhập", required: true, min: 2, max: 50 },
  { name: "name", label: "Họ và tên", max: 191 },
  { name: "email", label: "Email", max: 191 },
  { name: "position", label: "Chức vụ", max: 191 },
];

export function RoleFields({ role }: { role?: { name: string; description: string | null } }) {
  return (
    <div className="grid gap-4">
      <label className="block space-y-1 text-sm font-medium">
        <span>Tên vai trò</span>
        <Input name="name" defaultValue={role?.name} required maxLength={191} />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        <span>Mô tả</span>
        <Textarea name="description" defaultValue={role?.description ?? ""} rows={3} maxLength={191} />
      </label>
    </div>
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
  departments, assignableRoles, user,
}: {
  departments: { name: string }[];
  assignableRoles: SettingsUsersData["assignableRoles"];
  user?: SettingsUsersData["users"][number];
}) {
  const prefix = user ? `edit-user-${user.id}` : "new-user";
  const emailErrorId = `${prefix}-email-error`;
  const [emailError, setEmailError] = useState("");

  function validateEmail({ currentTarget }: SyntheticEvent<HTMLInputElement>) {
    const result = userEmailSchema.safeParse(currentTarget.value);
    const message = result.success ? "" : result.error.issues[0].message;
    currentTarget.setCustomValidity(message);
    setEmailError(message);
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        {userFields.map((field) => {
          const isEmail = field.name === "email";
          const error = isEmail ? emailError : "";
          return (
            <div key={field.name}>
              <label htmlFor={`${prefix}-${field.name}`} className="mb-1 block text-sm font-medium">{field.label}</label>
              <Input
                id={`${prefix}-${field.name}`}
                name={field.name}
                type={isEmail ? "email" : "text"}
                defaultValue={user?.[field.name] ?? ""}
                required={field.required}
                minLength={field.min}
                maxLength={field.max}
                autoComplete="off"
                onChange={isEmail ? validateEmail : undefined}
                onBlur={isEmail ? validateEmail : undefined}
                onInvalid={isEmail ? validateEmail : undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? emailErrorId : undefined}
                className="aria-invalid:border-red-600"
              />
              {error && <p id={emailErrorId} className="mt-1 text-sm text-red-700">{error}</p>}
            </div>
          );
        })}
        {!user && (
          <div>
            <label htmlFor="new-user-password" className="mb-1 block text-sm font-medium">Mật khẩu ban đầu</label>
            <Input
              id="new-user-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={50}
              aria-describedby="new-user-password-help"
            />
            <p id="new-user-password-help" className="mt-1 text-xs text-gray-600">
              Dùng 8–50 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt. Để trống để hệ thống tạo mật khẩu.
            </p>
          </div>
        )}
        <div>
          <label htmlFor={`${prefix}-department`} className="mb-1 block text-sm font-medium">Phòng ban</label>
          <select id={`${prefix}-department`} name="department" defaultValue={user?.department ?? ""} required className={input}>
            <option value="" disabled>Chọn phòng ban</option>
            {departments.map(({ name }) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <UserRoleFields assignableRoles={assignableRoles} assignedRoles={user?.roles ?? []} />
      </div>
    </>
  );
}

function UserRoleFields({ assignableRoles, assignedRoles }: {
  assignableRoles: SettingsUsersData["assignableRoles"];
  assignedRoles: SettingsUsersData["users"][number]["roles"];
}) {
  return (
    <fieldset className="min-w-0 space-y-1">
      <legend className="mb-1 text-sm font-medium">Vai trò</legend>
      {assignableRoles?.length ? (
        <div className="max-h-36 overflow-y-auto rounded-md border border-gray-200">
          <input type="hidden" name="editRoles" value="1" />
          {assignableRoles.map(({ id, name }) => (
            <label key={id} className="flex cursor-pointer items-center gap-2 border-b border-gray-100 px-3 py-2 text-sm last:border-b-0 hover:bg-gray-50">
              <input type="checkbox" name="roleId" value={id} defaultChecked={assignedRoles.some((role) => role.id === id)} className="size-4 shrink-0 accent-blue-600" />
              <span className="wrap-anywhere">{name}</span>
            </label>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-600">Chưa có vai trò có thể gán.</p>
      )}
    </fieldset>
  );
}
