# Anvy EBR

Kho mã nguồn dự án Anvy EBR.

## Cấu trúc thư mục

- `backend/` — NestJS 11, Prisma và MariaDB. API chạy trên cổng `3000`.
- `frontend/` — Next.js 16.1.1 với App Router và Tailwind CSS. Màn hình đăng nhập chạy trên cổng `3002`.

## Cài đặt và chạy

Dùng Node.js 22.13 trở lên trong nhánh Node 22, npm và một database MariaDB hoặc MySQL tên `anvy`. Chạy các lệnh sau từ thư mục gốc của kho mã nguồn trong hai cửa sổ terminal.

**Backend**

```powershell
cd backend
npm.cmd ci
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run start:dev
```

Nếu chưa có `backend/.env`, sao chép `.env.example` thành `.env` trước khi chạy migration. Điền `DATABASE_URL` cho database và đặt `JWT_SECRET` ngẫu nhiên. Có thể tạo giá trị cho `JWT_SECRET` bằng lệnh `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.

Ảnh đại diện trong Hồ sơ cá nhân được lưu trên Cloudinary tại `anvy/avt`. Cấu hình `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` và `CLOUDINARY_API_SECRET` trong `backend/.env`.

**Frontend**

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Mở `http://localhost:3002/login`. Sau khi đăng nhập thành công, trình duyệt chuyển đến trang Hồ sơ lô tại `/`, có thanh điều hướng và menu tài khoản. Nếu đổi địa chỉ backend, đặt `AUTH_API_URL` trong `frontend/.env.local` theo `.env.example`. Khi phục vụ frontend qua HTTPS, đặt `AUTH_COOKIE_SECURE=true`.

## Tạo tài khoản

Bảng `users` lưu tên đăng nhập duy nhất, mật khẩu băm bằng bcrypt, họ tên, email, chức danh và phòng ban. Cột `users.department` tham chiếu `departments.name`. Lệnh dưới đây tái sử dụng phòng ban đã có hoặc tạo phòng ban mới cùng với tài khoản. Có thể truyền họ tên, mô tả phòng ban và email theo thứ tự sau tên phòng ban.

```powershell
cd backend
$password = Read-Host 'Mật khẩu tài khoản' -AsSecureString
$env:ANVY_USER_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
try {
  npm.cmd run user:create -- anvy.user 'Nhân viên' 'Hành chính' 'Nguyễn Văn An' 'Bộ phận hành chính' 'an@example.com'
} finally {
  Remove-Item Env:ANVY_USER_PASSWORD
}
```

## Phát triển

- Chạy `npm.cmd run build` và `npm.cmd run lint` trong từng thư mục.
- Chạy `npm.cmd test` trong `backend/` để kiểm thử.
- Không đưa mật khẩu, khóa API hoặc thông tin nhạy cảm vào kho mã nguồn.

## Phân quyền

Người dùng nhận quyền qua các vai trò được gán. Các bảng `roles`, `permissions`, `user_roles` và `role_permissions` lưu vai trò, quyền và các liên kết tương ứng.

Backend hỗ trợ `@RequireRoles(...)` và `@RequirePermissions(...)` trên controller hoặc handler. Người dùng phải đáp ứng tất cả yêu cầu đã khai báo ở cả hai cấp. Guard đọc quyền từ database khi xử lý yêu cầu để phản ánh thay đổi gán quyền.

Mục **Cài đặt → Vai trò** dùng quyền `roles.list` để xem danh sách và `roles.create` để thêm vai trò. Vai trò mới bắt đầu với 0 quyền. Để cấp quyền quản lý danh mục cho một tài khoản hiện có, chạy lệnh sau trong `backend/` bằng cấu hình cơ sở dữ liệu của môi trường cần cấp quyền.

```powershell
npm.cmd run role:grant-management -- ten-dang-nhap
```

Lệnh gán vai trò `role-manager` có hai quyền trên cho tài khoản được chỉ định.

Mọi tài khoản đã đăng nhập đều có thể xem, thêm, sửa và xoá hàng hoá. Các thao tác thêm, sửa và xoá vẫn được ghi trong nhật ký thay đổi.

Tài khoản đã đăng nhập có thể thêm người dùng và sửa thông tin tài khoản của mình. Mục **Cài đặt → Vai trò → Phân quyền người dùng** quản lý quyền `users.list` để xem và thao tác với tài khoản khác trong phạm vi được phép. Hệ thống chặn tự xoá tài khoản và chặn sửa hoặc xoá tài khoản có quyền cao hơn. Các thao tác thêm, sửa và xoá được ghi trong nhật ký thay đổi.

Để cấp quyền cấu hình và gán vai trò quản lý người dùng cho một tài khoản hiện có, chạy trong `backend/`.

```powershell
npm.cmd run role:grant-management -- ten-dang-nhap --users
```

## Tài liệu API

Swagger UI chạy tại `http://localhost:3000/api-docs`. Bản OpenAPI có tại `/api-docs-json` và `/api-docs-yaml`. Đăng nhập qua `POST /auth/login` rồi nhập `accessToken` vào nút **Authorize** để thử các API yêu cầu xác thực.

Khi triển khai, đặt `ABOUT_API_REFERENCE_URL` trong môi trường frontend thành URL công khai của Swagger UI. Có thể đặt `SWAGGER_API_URL` nếu Swagger cần gửi yêu cầu đến một địa chỉ API khác.

## Lịch sử kết nối

Lịch sử ghi nhận từng tab trong khu vực sau đăng nhập. Tab gửi tín hiệu mỗi 20 giây. Phiên ngắt kết nối được nối lại trong 90 giây, hoặc tối đa 120 giây kể từ tín hiệu cuối nếu backend chưa nhận được sự kiện ngắt. Thời lượng phiên tính từ lần mở đến mốc kết nối cuối hoặc lúc đăng xuất, tùy trạng thái.

Tài khoản xem lịch sử của mình. Quyền `users.list` mở rộng phạm vi sang toàn bộ người dùng. Lịch sử lưu IP gần nhất của phiên theo cùng cấu hình `TRUSTED_PROXY_CIDRS` với mục giới hạn mạng. Nếu có thêm reverse proxy cùng máy phía trước Next.js, khai báo địa chỉ kết nối của proxy đó (ví dụ `127.0.0.1,::1`) và bảo đảm proxy ngoài cùng ghi đè `X-Forwarded-For` bằng IP máy khách. Chỉ khai báo các proxy do bạn kiểm soát.

### Giới hạn truy cập theo IP

Tài khoản có quyền `users.permissions.manage` vào **Cài đặt → IP truy cập** để thêm IPv4, IPv6 hoặc CIDR và bật **Giới hạn IP** cho từng người dùng. Mặc định tài khoản được truy cập từ mọi mạng theo quyền hiện có. Khi bật giới hạn, Mã hàng và Lệnh sản xuất chỉ nhận yêu cầu từ mạng đã khai báo. Danh sách trống sẽ chặn toàn bộ yêu cầu của tài khoản bị giới hạn ở hai mục này.

Next.js ghi nhận IP kết nối và chuyển chuỗi địa chỉ đến backend. Backend mặc định tin cậy kết nối trực tiếp từ Next.js qua loopback. Nếu dùng reverse proxy hoặc chạy Next.js trên máy khác, đặt `TRUSTED_PROXY_CIDRS` trong `backend/.env` thành danh sách IP hoặc CIDR của các máy proxy tin cậy, phân cách bằng dấu phẩy. Proxy ngoài cùng phải ghi đè `X-Forwarded-For` bằng IP máy khách, các proxy sau nối thêm địa chỉ kết nối. Khởi động lại dịch vụ rồi đối chiếu **IP hiện tại** với địa chỉ thực tế trước khi bật giới hạn.

## Cài đặt

Mọi tài khoản đã đăng nhập có thể mở **Cài đặt** trong menu tài khoản. Các thao tác trên danh sách người dùng áp dụng quyền của tài khoản.

## Lịch sử thay đổi

Menu **Lịch sử thay đổi** ghi nhận các thao tác tạo và sửa hàng hoá, thêm người dùng, thêm phòng ban, đổi ảnh đại diện và đổi mật khẩu qua API. Dữ liệu trước và sau được ghi cùng giao dịch cập nhật. Khi đổi mật khẩu, nhật ký chỉ ghi loại thao tác.

Tài khoản xem các thao tác do mình thực hiện. Quyền `permissions.list` cho phép xem toàn bộ nhật ký.
