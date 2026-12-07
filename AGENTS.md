# Hướng dẫn cho agent trong ANVY EBR

Ưu tiên tra cứu mã nguồn EBR của HRM trước khi thiết kế, thêm tính năng hoặc sửa hành vi trong ANVY EBR. Khi HRM có chức năng tương đương, hãy dùng mã nguồn đó làm tham chiếu chính và áp dụng tối đa các cách làm phù hợp với dự án này.

## Nơi tra cứu

Các đường dẫn sau tính từ thư mục gốc của repo `anvy_ebr`.

- `../hrm/ebr_frontend/src/` chứa route, giao diện, biểu mẫu, component và mã gọi API của EBR.
- `../hrm/backend/src/modules/` chứa controller, service, xác thực và quy tắc nghiệp vụ.
- `../hrm/backend/prisma/schema.prisma` và `../hrm/backend/prisma/migrations/` chứa mô hình dữ liệu, quan hệ và migration.

## Cách áp dụng

1. Tìm chức năng tương ứng theo nhãn giao diện, route, tên endpoint hoặc tên bảng. Đọc từ điểm người dùng thao tác đến nơi xử lý và lưu dữ liệu. Với sửa đổi nhỏ, đọc phần mã trực tiếp liên quan.
2. Đối chiếu các phần có liên quan như luồng thao tác, trạng thái tải và lỗi, kiểm tra dữ liệu, phân quyền, cách ghi dữ liệu và xử lý khi thử lại. Ưu tiên các component, helper và quy ước đã có trong ANVY EBR khi triển khai cách làm tương ứng.
3. Giữ các yêu cầu cụ thể của người dùng và điều chỉnh theo dữ liệu, tên trường, API và cấu hình thực tế của ANVY EBR. Với thay đổi dùng chung như xác thực, tải ảnh hoặc migration, kiểm tra cả các nơi đang gọi hoặc phụ thuộc vào phần đó.
4. Dùng repo HRM làm nguồn tham khảo chỉ đọc. Thực hiện thay đổi trong `anvy_ebr` và lấy cấu hình từ môi trường của ANVY EBR. Khi thiếu repo HRM hoặc chức năng tương ứng, tiếp tục dựa trên mã nguồn hiện có và ghi rõ phần đã phải tự quyết định.
5. Kiểm tra kết quả qua luồng sử dụng thực tế. Khi bàn giao, nêu chức năng hoặc tệp HRM đã tham khảo và các khác biệt có ảnh hưởng đến cách sử dụng.

## Component giao diện

- Ưu tiên shadcn/ui khi tạo hoặc sửa giao diện, ví dụ nút, biểu mẫu, hộp thoại, menu và bảng.
- Tái sử dụng component phù hợp đã có trong `frontend/src/components/ui/`. Khi dự án thiếu component cần thiết, ưu tiên thêm component tương ứng của shadcn/ui và áp dụng quy ước giao diện hiện có của ANVY EBR.
