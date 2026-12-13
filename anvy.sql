-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Máy chủ: 127.0.0.1
-- Thời gian đã tạo: Th12 13, 2026 lúc 12:23 PM
-- Phiên bản máy phục vụ: 10.4.32-MariaDB
-- Phiên bản PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Cơ sở dữ liệu: `anvy`
--

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) NOT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` varchar(191) NOT NULL,
  `entity_name` varchar(255) DEFAULT NULL,
  `action` enum('CREATE','UPDATE','DELETE') NOT NULL,
  `old_values` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`old_values`)),
  `new_values` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`new_values`)),
  `actor_id` int(11) NOT NULL,
  `actor_name` varchar(255) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `entity_type`, `entity_id`, `entity_name`, `action`, `old_values`, `new_values`, `actor_id`, `actor_name`, `reason`, `created_at`) VALUES
(14, 'items', '19', '123', 'CREATE', NULL, '{\"id\":19,\"item_code\":\"Test\",\"item_name\":\"123\",\"unit\":\"1\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-04 14:46:03.304'),
(15, 'items', '19', '123', 'UPDATE', NULL, '{\"image_id\":1}', 2, 'Phương Thanh Hoa', 'Tải ảnh hàng hoá', '2026-12-04 15:01:15.828'),
(30, 'items', '19', '123', 'DELETE', '{\"id\":19,\"item_code\":\"Test\",\"item_name\":\"123\",\"item_type\":null,\"unit\":\"1\",\"packaging_spec\":null,\"carton_size\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-06 08:20:08.046'),
(31, 'items', '35', 'Hoạt huyết Cikan (40 viên)', 'CREATE', NULL, '{\"id\":35,\"item_code\":\"AVMTP03010001\",\"item_name\":\"Hoạt huyết Cikan (40 viên)\",\"item_type\":\"BTP\",\"unit\":\"Viên\",\"packaging_spec\":\"Thùng carton x 152 hộp x (1 túi nhôm (4 vỉ x 10 viên + 1 túi hút ẩm) + 1 toa đơn)\",\"carton_size\":\"457 x 325 x 309 mm\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 08:21:41.065'),
(32, 'production_orders', '6', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"Viên\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 08:38:36.477'),
(33, 'production_orders', '6', '0011126', 'UPDATE', '{\"item_id\":35,\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"Viên\",\"production_date\":null,\"expiry_date\":null}', '{\"item_id\":35,\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"Viên\",\"production_date\":\"2026-12-06\",\"expiry_date\":\"2026-12-07\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 08:42:05.069'),
(47, 'items', '47', 'Hỗn dịch dạ dày Anvitra (15 gói)', 'CREATE', NULL, '{\"id\":47,\"item_code\":\"AVMTP03010003\",\"item_name\":\"Hỗn dịch dạ dày Anvitra (15 gói)\",\"item_type\":\"BTP\",\"unit\":\"Gói\",\"packaging_spec\":\"Thùng carton x 40 hộp x 15 gói x 15 ml\",\"carton_size\":\"535 x 340 x 160 mm\",\"shelf_life_months\":36}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:07:55.986'),
(48, 'items', '48', 'Hỗn dịch dạ dày Anvitra (6 gói)', 'CREATE', NULL, '{\"id\":48,\"item_code\":\"AVMTP03010094\",\"item_name\":\"Hỗn dịch dạ dày Anvitra (6 gói)\",\"item_type\":\"BTP\",\"unit\":\"Gói\",\"packaging_spec\":\"Thùng carton x 93 hộp x 6 gói x 15 ml\",\"carton_size\":\"535 x 340 x 160 mm\",\"shelf_life_months\":36}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:07:55.993'),
(49, 'items', '49', 'Hỗn dịch trào ngược dạ dày Anvitra (15 gói)', 'CREATE', NULL, '{\"id\":49,\"item_code\":\"AVMTP03010004\",\"item_name\":\"Hỗn dịch trào ngược dạ dày Anvitra (15 gói)\",\"item_type\":\"BTP\",\"unit\":\"Gói\",\"packaging_spec\":\"Thùng carton x 40 hộp x (15 gói 15ml + 1 toa đơn)\",\"carton_size\":\"535 x 340 x 160 mm\",\"shelf_life_months\":36}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:07:55.998'),
(50, 'items', '50', 'Akeio kiện khớp (30 viên)', 'CREATE', NULL, '{\"id\":50,\"item_code\":\"AVMTP03010019\",\"item_name\":\"Akeio kiện khớp (30 viên)\",\"item_type\":\"BTP\",\"unit\":\"Viên\",\"packaging_spec\":\"Thùng carton x 148 hộp x 1 túi nhôm (3 vỉ + 1 túi hút ẩm)\",\"carton_size\":\"457 x 325 x 309 mm\",\"shelf_life_months\":36}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:07:56.000'),
(51, 'items', '51', 'Akeio kiện khớp (10 viên)', 'CREATE', NULL, '{\"id\":51,\"item_code\":\"AVMTP03010091\",\"item_name\":\"Akeio kiện khớp (10 viên)\",\"item_type\":\"BTP\",\"unit\":\"Viên\",\"packaging_spec\":\"Thùng carton x 300 hộp x (1 túi nhôm (1 vỉ + 1 túi hút ẩm) + toa đơn) có tem\",\"carton_size\":\"457 x 325 x 309 mm\",\"shelf_life_months\":36}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:07:56.003'),
(52, 'items', '52', 'Akeio sụn khớp (30 viên)', 'CREATE', NULL, '{\"id\":52,\"item_code\":\"AVMTP03010008\",\"item_name\":\"Akeio sụn khớp (30 viên)\",\"item_type\":\"BTP\",\"unit\":\"Viên\",\"packaging_spec\":\"Thùng carton x 148 hộp x 1 túi nhôm (3 vỉ + 1 túi hút ẩm)\",\"carton_size\":\"457 x 325 x 309 mm\",\"shelf_life_months\":36}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:07:56.005'),
(57, 'production_orders', '11', '2303', 'CREATE', NULL, '{\"item_id\":49,\"order_code\":\"45121q\",\"batch_number\":\"2303\",\"batch_size\":\"323\",\"unit\":\"Gói\",\"production_date\":\"2026-12-07\",\"expiry_date\":\"2029-12-07\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 10:36:17.999'),
(59, 'production_order_materials', '2', 'test', 'CREATE', NULL, '{\"id\":2,\"production_order_id\":11,\"material_name\":\"test\",\"batch_number\":\"141\",\"planned_quantity\":\"414\",\"actual_issued_quantity\":\"141\",\"unit\":\"kg\",\"expiry_date\":\"2026-12-06\",\"notes\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 11:10:50.949'),
(64, 'production_orders', '6', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":null,\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"Viên\",\"production_date\":\"2026-12-06\",\"expiry_date\":\"2026-12-07\"}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-06 11:39:53.391'),
(65, 'production_orders', '15', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 11:40:00.931'),
(66, 'production_order_materials', '15', '0011126', 'CREATE', NULL, '{\"production_order_id\":15,\"material_count\":9}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 11:40:00.938'),
(78, 'production_orders', '15', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-06 13:03:05.600'),
(79, 'production_orders', '20', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 13:03:25.783'),
(80, 'production_order_materials', '20', '0011126', 'CREATE', NULL, '{\"production_order_id\":20,\"material_count\":9}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 13:03:25.791'),
(86, 'production_orders', '20', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:52:16.048'),
(87, 'production_orders', '26', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:52:51.098'),
(88, 'production_order_materials', '26', '0011126', 'CREATE', NULL, '{\"production_order_id\":26,\"material_count\":9}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:52:51.104'),
(91, 'production_orders', '26', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:57:54.442'),
(92, 'production_orders', '28', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:58:07.752'),
(93, 'production_order_materials', '28', '0011126', 'CREATE', NULL, '{\"production_order_id\":28,\"material_count\":9}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:58:07.758'),
(94, 'production_orders', '28', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:58:14.729'),
(95, 'production_orders', '29', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:59:31.873'),
(96, 'production_order_materials', '29', '0011126', 'CREATE', NULL, '{\"production_order_id\":29,\"material_count\":10}', 2, 'Phương Thanh Hoa', NULL, '2026-12-06 14:59:31.882'),
(100, 'production_order_hygiene_checks', '3', 'Phòng pha chế', 'CREATE', NULL, '{\"object_name\":\"Phòng pha chế\",\"cleaning_type\":\"START_BATCH\",\"status\":\"CLEAN\",\"photo_count\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 03:42:32.745'),
(103, 'production_orders', '29', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-07 14:21:35.440'),
(104, 'production_orders', '36', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 14:45:32.047'),
(105, 'production_order_materials', '36', '0011126', 'CREATE', NULL, '{\"production_order_id\":36,\"material_count\":10}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 14:45:32.057'),
(106, 'production_order_hygiene_checks', '5', 'Phòng pha chế', 'CREATE', NULL, '{\"object_name\":\"Phòng pha chế\",\"cleaning_type\":\"START_BATCH\",\"status\":\"CLEAN\",\"photo_count\":2}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 14:46:09.523'),
(109, 'production_order_hygiene_checks', '8', 'test', 'CREATE', NULL, '{\"object_name\":\"test\",\"cleaning_type\":\"START_BATCH\",\"status\":\"CLEAN\",\"photo_count\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 14:51:06.040'),
(119, 'mixing_activity_templates', '5', 'AVMTP03010001', 'CREATE', NULL, '{\"item_id\":35,\"version\":1,\"batch_size\":\"5000\",\"unit_of_measure\":\"lọ\",\"description\":\"Bình test\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:10:03.705'),
(120, 'mixing_activity_templates', '6', 'AVMTP03010001', 'CREATE', NULL, '{\"item_id\":35,\"version\":3,\"batch_size\":\"200\",\"unit_of_measure\":\"Lít\",\"description\":\"Bình test 2\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:10:53.358'),
(160, 'mixing_activity_template_stages', '21', 'test', 'CREATE', NULL, '{\"template_id\":6,\"id\":21,\"stage_name\":\"test\",\"stage_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:31:33.663'),
(161, 'mixing_activity_template_stages', '22', 'test 2', 'CREATE', NULL, '{\"template_id\":6,\"id\":22,\"stage_name\":\"test 2\",\"stage_order\":2}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:31:41.596'),
(174, 'mixing_activity_template_stage_steps', '7', 'Thêm hỗn hợp A', 'CREATE', NULL, '{\"template_id\":6,\"stage_id\":22,\"id\":7,\"step_name\":\"Thêm hỗn hợp A\",\"step_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:35:19.939'),
(175, 'mixing_activity_template_stage_steps', '8', 'Thêm hỗn hợp B', 'CREATE', NULL, '{\"template_id\":6,\"stage_id\":21,\"id\":8,\"step_name\":\"Thêm hỗn hợp B\",\"step_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:35:28.429'),
(178, 'production_order_mixing_records', '2', '0011126', 'CREATE', NULL, '{\"production_order_id\":36,\"template_id\":6,\"template_version\":3}', 2, 'Phương Thanh Hoa', NULL, '2026-12-07 15:47:13.904'),
(189, 'production_order_mixing_records', '2', '0011126', 'UPDATE', NULL, '{\"completed_at\":\"2026-12-08T00:29:28.242Z\",\"completed_by_id\":2,\"completed_by_name\":\"Phương Thanh Hoa\"}', 2, 'Phương Thanh Hoa', 'Hoàn thành giai đoạn pha chế', '2026-12-08 00:29:28.252'),
(199, 'production_order_mixing_records', '9', '0011126', 'CREATE', NULL, '{\"production_order_id\":36,\"template_id\":6,\"template_version\":3}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:48:03.888'),
(200, 'production_order_mixing_records', '9', '0011126', 'UPDATE', NULL, '{\"completed_at\":\"2026-12-08T01:49:11.387Z\",\"completed_by_id\":2,\"completed_by_name\":\"Phương Thanh Hoa\"}', 2, 'Phương Thanh Hoa', 'Hoàn thành giai đoạn pha chế', '2026-12-08 01:49:11.392'),
(201, 'mixing_activity_templates', '28', 'AVMTP03010001', 'CREATE', NULL, '{\"item_id\":35,\"version\":1,\"batch_size\":\"1000000\",\"unit_of_measure\":\"viên\",\"description\":\"Biểu mẫu chụp ảnh pha chế dùng cho cho sản phẩm rắn\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:56:37.314'),
(202, 'mixing_activity_template_stages', '40', 'Trộn bột', 'CREATE', NULL, '{\"template_id\":28,\"id\":40,\"stage_name\":\"Trộn bột\",\"stage_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:56:54.796'),
(203, 'mixing_activity_template_stage_steps', '29', 'Kiểm tra thông số cài đặt trên màn hình máy', 'CREATE', NULL, '{\"template_id\":28,\"stage_id\":40,\"id\":29,\"step_name\":\"Kiểm tra thông số cài đặt trên màn hình máy\",\"step_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:57:10.342'),
(204, 'mixing_activity_template_stages', '41', 'Phun ẩm', 'CREATE', NULL, '{\"template_id\":28,\"id\":41,\"stage_name\":\"Phun ẩm\",\"stage_order\":2}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:57:18.152'),
(205, 'mixing_activity_template_stage_steps', '30', 'Thông số vận hành máy: Kiểm tra thông số trên màn  hình máy', 'CREATE', NULL, '{\"template_id\":28,\"stage_id\":41,\"id\":30,\"step_name\":\"Thông số vận hành máy: Kiểm tra thông số trên màn  hình máy\",\"step_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:57:41.589'),
(206, 'mixing_activity_template_stage_steps', '31', 'Cảm quan bột sau phun ẩm', 'CREATE', NULL, '{\"template_id\":28,\"stage_id\":41,\"id\":31,\"step_name\":\"Cảm quan bột sau phun ẩm\",\"step_order\":2}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:57:57.613'),
(207, 'mixing_activity_template_stages', '42', 'Xát tạo hạt', 'CREATE', NULL, '{\"template_id\":28,\"id\":42,\"stage_name\":\"Xát tạo hạt\",\"stage_order\":3}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:58:36.432'),
(208, 'mixing_activity_template_stage_steps', '32', 'Thông số vận hành máy trộn: Chụp thông số trên màn hình máy', 'CREATE', NULL, '{\"template_id\":28,\"stage_id\":42,\"id\":32,\"step_name\":\"Thông số vận hành máy trộn: Chụp thông số trên màn hình máy\",\"step_order\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:58:59.604'),
(209, 'mixing_activity_template_stage_steps', '33', 'Thông số máy xát hạt: Chụp thông số trên màn hình máy', 'CREATE', NULL, '{\"template_id\":28,\"stage_id\":42,\"id\":33,\"step_name\":\"Thông số máy xát hạt: Chụp thông số trên màn hình máy\",\"step_order\":2}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:59:33.642'),
(210, 'mixing_activity_templates', '29', 'AVMTP03010003', 'CREATE', NULL, '{\"source_template_id\":28,\"item_id\":47,\"version\":1,\"batch_size\":\"1000000\",\"unit_of_measure\":\"viên\",\"description\":\"Biểu mẫu chụp ảnh pha chế dùng cho cho sản phẩm rắn\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:59:44.448'),
(211, 'mixing_activity_templates', '30', 'AVMTP03010004', 'CREATE', NULL, '{\"source_template_id\":28,\"item_id\":49,\"version\":1,\"batch_size\":\"1000000\",\"unit_of_measure\":\"viên\",\"description\":\"Biểu mẫu chụp ảnh pha chế dùng cho cho sản phẩm rắn\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 01:59:56.633'),
(212, 'production_order_mixing_records', '10', '0011126', 'CREATE', NULL, '{\"production_order_id\":36,\"template_id\":28,\"template_version\":1}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 02:00:08.538'),
(213, 'production_orders', '55', '0021226', 'CREATE', NULL, '{\"item_id\":47,\"order_code\":\"280/ 2026/ PX3\",\"batch_number\":\"0021226\",\"batch_size\":\"75000\",\"unit\":\"gói\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 03:07:09.462'),
(214, 'production_order_materials', '55', '0021226', 'CREATE', NULL, '{\"production_order_id\":55,\"material_count\":13}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 03:07:09.472'),
(215, 'items', '96', 'Cao Núc nác (Oroxylum indicum extract)', 'CREATE', NULL, '{\"id\":96,\"item_code\":\"AVMTP02010013\",\"item_name\":\"Cao Núc nác (Oroxylum indicum extract)\",\"item_type\":null,\"unit\":\"kg\",\"packaging_spec\":\"15 kg/ 2 lần túi PE/ thùng carton\",\"carton_size\":null,\"shelf_life_months\":24}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 03:35:21.121'),
(216, 'production_orders', '56', '0011226', 'CREATE', NULL, '{\"item_id\":52,\"order_code\":\"281\",\"batch_number\":\"0011226\",\"batch_size\":\"120000\",\"unit\":\"Viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 03:39:20.906'),
(217, 'mixing_activity_template_stages', '21', 'test', 'DELETE', '{\"template_id\":6,\"id\":21,\"stage_name\":\"test\",\"stage_order\":1}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 03:51:05.116'),
(218, 'mixing_activity_template_stages', '22', 'test 2', 'DELETE', '{\"template_id\":6,\"id\":22,\"stage_name\":\"test 2\",\"stage_order\":1}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 03:51:08.500'),
(226, 'production_order_mixing_records', '9', '0011126', 'DELETE', '{\"id\":9,\"template_version\":3,\"description\":\"Bình test 2\",\"creator_name\":\"Phương Thanh Hoa\",\"created_at\":\"2026-12-08T01:48:03.875Z\",\"completed_by_name\":\"Phương Thanh Hoa\",\"completed_at\":\"2026-12-08T01:49:11.387Z\",\"production_order_id\":36,\"photo_count\":0}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 04:56:37.264'),
(227, 'production_order_mixing_records', '2', '0011126', 'DELETE', '{\"id\":2,\"template_version\":3,\"description\":\"Bình test 2\",\"creator_name\":\"Phương Thanh Hoa\",\"created_at\":\"2026-12-07T15:47:13.895Z\",\"completed_by_name\":\"Phương Thanh Hoa\",\"completed_at\":\"2026-12-08T00:29:28.242Z\",\"production_order_id\":36,\"photo_count\":4}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 04:56:41.531'),
(240, 'production_orders', '56', '0011226', 'DELETE', '{\"item_id\":52,\"order_code\":\"281\",\"batch_number\":\"0011226\",\"batch_size\":\"120000\",\"unit\":\"Viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 12:48:33.401'),
(241, 'production_orders', '36', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 14:49:44.447'),
(243, 'production_orders', '65', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 14:54:48.903'),
(244, 'production_order_materials', '65', '0011126', 'CREATE', NULL, '{\"production_order_id\":65,\"material_count\":10}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 14:54:48.911'),
(245, 'production_orders', '65', '0011126', 'DELETE', '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-08 14:59:02.006'),
(246, 'production_orders', '66', '0011126', 'CREATE', NULL, '{\"item_id\":35,\"order_code\":\"265/ 2026/ PX3\",\"batch_number\":\"0011126\",\"batch_size\":\"200000\",\"unit\":\"viên\",\"production_date\":null,\"expiry_date\":null}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 15:06:08.392'),
(247, 'production_order_materials', '66', '0011126', 'CREATE', NULL, '{\"production_order_id\":66,\"material_count\":10}', 2, 'Phương Thanh Hoa', NULL, '2026-12-08 15:06:08.498'),
(248, 'production_order_materials', '2', 'test', 'UPDATE', '{\"photo_count\":0}', '{\"production_order_id\":11,\"photo_count\":1}', 2, 'Phương Thanh Hoa', 'Thêm ảnh cân', '2026-12-08 15:28:14.766'),
(249, 'production_orders', '55', '0021226', 'DELETE', '{\"item_id\":47,\"order_code\":\"280/ 2026/ PX3\",\"batch_number\":\"0021226\",\"batch_size\":\"75000\",\"unit\":\"gói\",\"production_date\":null,\"expiry_date\":null}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-09 03:54:33.405'),
(250, 'production_order_materials', '66', '0011126', 'CREATE', NULL, '{\"workbook_fingerprint\":\"edce1ba75adf58655dfd7f4a30c9709e8a6ff7fd9b72a6bb6df8e15401b01fca\",\"production_order_id\":66,\"material_count\":2}', 2, 'Phương Thanh Hoa', NULL, '2026-12-10 03:23:13.687'),
(251, 'roles', '4', 'Admin', 'CREATE', NULL, '{\"id\":4,\"name\":\"Admin\",\"description\":\"admin\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-13 06:36:47.685'),
(252, 'users', '2', 'Phương Thanh Hoa', 'UPDATE', NULL, '{\"role_id\":4,\"role_name\":\"Admin\"}', 2, 'Phương Thanh Hoa', 'Gán vai trò người dùng', '2026-12-13 09:23:45.108'),
(253, 'roles', '5', 'user', 'CREATE', NULL, '{\"id\":5,\"name\":\"user\",\"description\":\"Quyền cơ bản của người dùng\"}', 2, 'Phương Thanh Hoa', NULL, '2026-12-13 09:24:37.927'),
(254, 'users', '2', 'Phương Thanh Hoa', 'UPDATE', NULL, '{\"role_id\":5,\"role_name\":\"user\"}', 2, 'Phương Thanh Hoa', 'Gán vai trò người dùng', '2026-12-13 09:26:16.543'),
(255, 'roles', '4', 'Admin', 'UPDATE', '{\"user_permissions\":[]}', '{\"user_permissions\":[\"users.list\",\"users.create\",\"users.update\",\"users.delete\"]}', 2, 'Phương Thanh Hoa', 'Phân quyền người dùng', '2026-12-13 09:50:10.674'),
(256, 'roles', '5', 'user', 'UPDATE', '{\"user_permissions\":[]}', '{\"user_permissions\":[\"users.list\"]}', 2, 'Phương Thanh Hoa', 'Phân quyền người dùng', '2026-12-13 09:51:34.186'),
(257, 'roles', '5', 'user', 'UPDATE', '{\"user_permissions\":[\"users.list\"]}', '{\"user_permissions\":[\"users.list\",\"users.create\"]}', 2, 'Phương Thanh Hoa', 'Phân quyền người dùng', '2026-12-13 09:51:34.570'),
(258, 'roles', '5', 'user', 'UPDATE', '{\"user_permissions\":[\"users.list\",\"users.create\"]}', '{\"user_permissions\":[\"users.list\",\"users.create\",\"users.update\"]}', 2, 'Phương Thanh Hoa', 'Phân quyền người dùng', '2026-12-13 09:51:35.124'),
(259, 'roles', '5', 'user', 'UPDATE', '{\"user_permissions\":[\"users.list\",\"users.create\",\"users.update\"]}', '{\"user_permissions\":[\"users.list\",\"users.create\",\"users.update\",\"users.delete\"]}', 2, 'Phương Thanh Hoa', 'Phân quyền người dùng', '2026-12-13 09:51:35.578'),
(260, 'users', '1', 'anvy.admin', 'DELETE', '{\"id\":1,\"username\":\"anvy.admin\",\"name\":null,\"email\":null,\"position\":\"Quản trị viên\",\"department\":\"Hành chính\",\"role_ids\":[]}', NULL, 2, 'Phương Thanh Hoa', NULL, '2026-12-13 09:55:26.763');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `connection_logins`
--

CREATE TABLE `connection_logins` (
  `login_key` char(64) NOT NULL,
  `user_id` int(11) NOT NULL,
  `ended_at` datetime(3) DEFAULT NULL,
  `refresh_token_hash` char(64) DEFAULT NULL,
  `refresh_expires_at` datetime(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `connection_logins`
--

INSERT INTO `connection_logins` (`login_key`, `user_id`, `ended_at`, `refresh_token_hash`, `refresh_expires_at`) VALUES
('13d5497c114fe36b25f9618d9ba21d08fd5332e9a169cfa168daf165b19fbf8a', 2, NULL, NULL, NULL),
('15eef0cd317db7591ac5205f98250be735e97f4fe3dabda44f227a574d76f93f', 2, '2026-12-07 00:00:18.970', NULL, NULL),
('16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 2, NULL, '62dc6b529479c1e25c22c07e785e135badd5b2e662df5d2a26af9873725d6e2f', '2027-01-09 00:29:17.000'),
('1b3d88fc59ffbe78bf220c304a5a9bc83f14c58abe960ab09b4d951bef9fc1d3', 2, NULL, '1f4986285cb134eb77260527cb812f5a128cd446e8670d534aed0c6cded924b2', '2027-01-07 15:27:07.000'),
('216a9629eddebb5df0219a3043fb968ebce7c84d01d5c2525cb372cb7bed9b45', 2, '2026-12-07 14:44:52.695', NULL, '2027-01-06 14:39:46.000'),
('226f8ca844d57d48398b5678d6efec6eba6488d01981a90008cd745412e83cb3', 2, NULL, 'deef084fd5ef0f677fb179a6313d38c133b94a448b7d2ae06ad41dcae5bc62ff', '2027-01-07 12:48:15.000'),
('267f34afb4d5e307cef181650c8b17a3cad17fa0bb2765f45c85cd5bdeb65a22', 2, NULL, 'bcbee5dd825c0c015ae296abbecb7d3d0958d6ff95b3824228705b79571815b3', '2027-01-07 01:25:58.000'),
('26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 2, NULL, NULL, NULL),
('31d8becee059844ca6a9a5f618a15639d7a48a64faaea8140e94b06e190c7468', 2, NULL, NULL, NULL),
('32cbd4f954036021873caff524e83cc0e1cd5eaf6aa3f9c323d8f48a6da65bd1', 2, NULL, NULL, NULL),
('6a4a03d5f6eed205de99f20d66fd99a4b7863fd5f07aeb4b8a6c12ac5bcf7e2d', 2, NULL, NULL, NULL),
('6c520248d8300f2ffc035fdfbc6553bff1c117ca2208ff8c30c54866db36bee1', 2, NULL, NULL, NULL),
('70d82ef5fb5b7dffebdefee45ce62c5283c4162f7a2d02ad3dc4cf68e36e345f', 2, NULL, NULL, NULL),
('8655f953d022c55703758a8c52bb405530bb11d9ffca437e21b1584922f8e602', 2, NULL, NULL, NULL),
('92ba72c3ce1a9b56867a5a2373087bea13f6ce18bdfcae2d6aeec5dc5ab2b90a', 2, NULL, 'b4eadcb0a1eec298e993f30a1465c84bd606d1d202920301a067c5a84abd40e1', '2027-01-07 00:10:41.000'),
('989bf2d37c7b5b05abccdfe302a5685f7fe400bc5d34b375a96cf2f4667f8a15', 2, NULL, 'e1461c6e861928ec4f4ea45934e6006aea7d3d63f6a48477e36bfe6222383de2', '2027-01-06 14:45:12.000'),
('9f15edf308da2c48cc8dab2d18536d686915271e3fe3fb7ae0390e3dedf0f275', 2, NULL, NULL, NULL),
('afc35ff2b256a01e3c8e9e3ac04a1a614584441e17d1693d667d27b034b5a9a2', 2, NULL, NULL, NULL),
('b0908bd38f674b0eae84b83dd9aafcd849e5a1389aa0be450b5d0c8b40a21bbb', 2, NULL, NULL, NULL),
('b2a617f4abb6dc835697e620286120330f37339bd77f3787d1fd2fb4f8907e33', 2, NULL, 'c1436a510ca9006e0220301f217cb626483171e82682170dde2596f517c9aaea', '2027-01-07 03:57:54.000'),
('b83636ec8de705f44d9d3edd7707c57d7095f6a18ef2283cf025f810739026f8', 2, NULL, NULL, NULL),
('ba14a0eb610562ae62b957256ca097c8002efadd84908d347dfd9b39497a051e', 2, NULL, 'a91204c4de9da70bf32da5f2e293b64b35bccd656ff5caa37a718719f003a872', '2027-01-06 15:47:05.000'),
('c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', 2, NULL, '5b289aa429dd25cf2abe81e0ced5603c55f52e3bf865aab8700a548cb6c50fea', '2027-01-07 01:47:27.000'),
('cabb379baf27dd71cce89924719b353d1fae906ecaa04f5813ba0c871c9e52ae', 2, NULL, NULL, NULL),
('e82d93e8d8d5cbfdf3e273de302602c433080d4198a6b95271912b4db56c736b', 2, NULL, NULL, NULL),
('e8c13fe717cf68219f47cf643a4b1f42734f00bef07fdb1a0345ef312e5f5b45', 2, NULL, NULL, NULL),
('ef5c224c7957409c208bd14239ae799c2504750ffc88e185dbe23a82bb2cd694', 2, NULL, '722103e3374b2d1eaf55929c8152ddd6e8cc295699634b1b267f67ca6cd1fab7', '2027-01-12 06:17:49.000');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `departments`
--

CREATE TABLE `departments` (
  `name` varchar(191) NOT NULL,
  `description` varchar(191) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `departments`
--

INSERT INTO `departments` (`name`, `description`, `created_at`, `updated_at`) VALUES
('Đảm Bảo Chất Lượng', 'QA', '2026-11-27 12:32:34.977', '2026-11-27 12:32:34.977'),
('Hành chính', NULL, '2026-11-27 12:03:31.497', '2026-11-27 12:04:13.313');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `items`
--

CREATE TABLE `items` (
  `id` int(11) NOT NULL,
  `item_code` varchar(191) NOT NULL,
  `item_name` text NOT NULL,
  `unit` varchar(191) DEFAULT NULL,
  `packaging_spec` varchar(191) DEFAULT NULL,
  `carton_size` varchar(191) DEFAULT NULL,
  `item_type` enum('BTP','TP','UNCLASSIFIED') NOT NULL DEFAULT 'UNCLASSIFIED',
  `shelf_life_months` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `items`
--

INSERT INTO `items` (`id`, `item_code`, `item_name`, `unit`, `packaging_spec`, `carton_size`, `item_type`, `shelf_life_months`) VALUES
(35, 'AVMTP03010001', 'Hoạt huyết Cikan (40 viên)', 'Viên', 'Thùng carton x 152 hộp x (1 túi nhôm (4 vỉ x 10 viên + 1 túi hút ẩm) + 1 toa đơn)', '457 x 325 x 309 mm', 'BTP', NULL),
(47, 'AVMTP03010003', 'Hỗn dịch dạ dày Anvitra (15 gói)', 'Gói', 'Thùng carton x 40 hộp x 15 gói x 15 ml', '535 x 340 x 160 mm', 'BTP', 36),
(48, 'AVMTP03010094', 'Hỗn dịch dạ dày Anvitra (6 gói)', 'Gói', 'Thùng carton x 93 hộp x 6 gói x 15 ml', '535 x 340 x 160 mm', 'BTP', 36),
(49, 'AVMTP03010004', 'Hỗn dịch trào ngược dạ dày Anvitra (15 gói)', 'Gói', 'Thùng carton x 40 hộp x (15 gói 15ml + 1 toa đơn)', '535 x 340 x 160 mm', 'BTP', 36),
(50, 'AVMTP03010019', 'Akeio kiện khớp (30 viên)', 'Viên', 'Thùng carton x 148 hộp x 1 túi nhôm (3 vỉ + 1 túi hút ẩm)', '457 x 325 x 309 mm', 'BTP', 36),
(51, 'AVMTP03010091', 'Akeio kiện khớp (10 viên)', 'Viên', 'Thùng carton x 300 hộp x (1 túi nhôm (1 vỉ + 1 túi hút ẩm) + toa đơn) có tem', '457 x 325 x 309 mm', 'BTP', 36),
(52, 'AVMTP03010008', 'Akeio sụn khớp (30 viên)', 'Viên', 'Thùng carton x 148 hộp x 1 túi nhôm (3 vỉ + 1 túi hút ẩm)', '457 x 325 x 309 mm', 'BTP', 36),
(96, 'AVMTP02010013', 'Cao Núc nác (Oroxylum indicum extract)', 'kg', '15 kg/ 2 lần túi PE/ thùng carton', NULL, 'UNCLASSIFIED', 24);

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `mixing_activity_templates`
--

CREATE TABLE `mixing_activity_templates` (
  `id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `version` int(11) NOT NULL,
  `batch_size` decimal(18,3) NOT NULL,
  `unit_of_measure` varchar(50) NOT NULL,
  `description` text NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `mixing_activity_templates`
--

INSERT INTO `mixing_activity_templates` (`id`, `item_id`, `submission_id`, `version`, `batch_size`, `unit_of_measure`, `description`, `created_at`) VALUES
(5, 35, 'ad236273-edf6-49d1-82c3-0bb39698c177', 1, 5000.000, 'lọ', 'Bình test', '2026-12-07 15:10:03.702'),
(6, 35, '8a6ae31a-80c9-4f47-adb1-6218a9ace3a7', 3, 200.000, 'Lít', 'Bình test 2', '2026-12-07 15:10:53.351'),
(28, 35, 'a2805c9c-6156-4f72-9ddb-b399a6c6358c', 1, 1000000.000, 'viên', 'Biểu mẫu chụp ảnh pha chế dùng cho cho sản phẩm rắn', '2026-12-08 01:56:37.311'),
(29, 47, '2e7a669a-ee70-4970-9139-fc40980a4634', 1, 1000000.000, 'viên', 'Biểu mẫu chụp ảnh pha chế dùng cho cho sản phẩm rắn', '2026-12-08 01:59:44.433'),
(30, 49, '07a4521e-ca88-4388-8234-bab43b9e4cbb', 1, 1000000.000, 'viên', 'Biểu mẫu chụp ảnh pha chế dùng cho cho sản phẩm rắn', '2026-12-08 01:59:56.625');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `mixing_activity_template_stages`
--

CREATE TABLE `mixing_activity_template_stages` (
  `id` int(11) NOT NULL,
  `template_id` int(11) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `stage_name` varchar(255) NOT NULL,
  `stage_order` int(11) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `mixing_activity_template_stages`
--

INSERT INTO `mixing_activity_template_stages` (`id`, `template_id`, `submission_id`, `stage_name`, `stage_order`, `created_at`, `updated_at`) VALUES
(40, 28, '3cf8d147-582d-4710-85e9-6a72cb3fed6b', 'Trộn bột', 1, '2026-12-08 01:56:54.793', '2026-12-08 01:56:54.793'),
(41, 28, 'aefef17a-44dd-47f3-9600-e5b30d830560', 'Phun ẩm', 2, '2026-12-08 01:57:18.146', '2026-12-08 01:57:18.146'),
(42, 28, 'e2d5c745-e569-4b8c-b208-759c36c8bdac', 'Xát tạo hạt', 3, '2026-12-08 01:58:36.429', '2026-12-08 01:58:36.429'),
(43, 29, 'e018502e-e497-47ed-8b2a-04fd24c9d432', 'Trộn bột', 1, '2026-12-08 01:59:44.433', '2026-12-08 01:59:44.433'),
(44, 29, '74c541bf-3c34-4b5d-afe5-9a50cfd45a73', 'Phun ẩm', 2, '2026-12-08 01:59:44.433', '2026-12-08 01:59:44.433'),
(45, 29, '80634404-8248-4502-859d-025b5218fb96', 'Xát tạo hạt', 3, '2026-12-08 01:59:44.433', '2026-12-08 01:59:44.433'),
(46, 30, 'a30281d7-4dd7-44ff-b90a-ed9c4af29796', 'Trộn bột', 1, '2026-12-08 01:59:56.625', '2026-12-08 01:59:56.625'),
(47, 30, '46a4e6c1-6169-41ce-bc26-47a05a916adc', 'Phun ẩm', 2, '2026-12-08 01:59:56.625', '2026-12-08 01:59:56.625'),
(48, 30, '9938e909-3c51-4a42-9fbb-6569f5c28770', 'Xát tạo hạt', 3, '2026-12-08 01:59:56.625', '2026-12-08 01:59:56.625');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `mixing_activity_template_stage_steps`
--

CREATE TABLE `mixing_activity_template_stage_steps` (
  `id` int(11) NOT NULL,
  `stage_id` int(11) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `step_name` varchar(255) NOT NULL,
  `step_order` int(11) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `mixing_activity_template_stage_steps`
--

INSERT INTO `mixing_activity_template_stage_steps` (`id`, `stage_id`, `submission_id`, `step_name`, `step_order`, `created_at`) VALUES
(29, 40, '7ed60e5b-72ca-4e2d-b56a-aeed90d30d43', 'Kiểm tra thông số cài đặt trên màn hình máy', 1, '2026-12-08 01:57:10.339'),
(30, 41, 'f183b9e9-beae-4d11-b593-ed8406d878a7', 'Thông số vận hành máy: Kiểm tra thông số trên màn  hình máy', 1, '2026-12-08 01:57:41.583'),
(31, 41, 'feb83b5a-a711-45b3-ab82-d548c2b723f6', 'Cảm quan bột sau phun ẩm', 2, '2026-12-08 01:57:57.611'),
(32, 42, 'b86cd3e7-ed13-4fca-9008-9b558a7b171b', 'Thông số vận hành máy trộn: Chụp thông số trên màn hình máy', 1, '2026-12-08 01:58:59.599'),
(33, 42, '7007405c-4b27-45b0-8d5d-3da0f46f604a', 'Thông số máy xát hạt: Chụp thông số trên màn hình máy', 2, '2026-12-08 01:59:33.638'),
(34, 43, 'f6e0b80e-7634-40c9-adc6-87f9d93821bc', 'Kiểm tra thông số cài đặt trên màn hình máy', 1, '2026-12-08 01:59:44.433'),
(35, 44, '9fe23f0d-e2d5-427f-bdf2-19945af83e90', 'Thông số vận hành máy: Kiểm tra thông số trên màn  hình máy', 1, '2026-12-08 01:59:44.433'),
(36, 44, 'b6632213-ee19-41f0-9fcf-b38935e6a5cc', 'Cảm quan bột sau phun ẩm', 2, '2026-12-08 01:59:44.433'),
(37, 45, 'bcd6428f-863f-449b-964b-e79089d0988e', 'Thông số vận hành máy trộn: Chụp thông số trên màn hình máy', 1, '2026-12-08 01:59:44.433'),
(38, 45, 'e8a4c423-1194-4a94-9971-18c717c12bbe', 'Thông số máy xát hạt: Chụp thông số trên màn hình máy', 2, '2026-12-08 01:59:44.433'),
(39, 46, '85dfc032-30a5-4bf8-b640-2433f0da8007', 'Kiểm tra thông số cài đặt trên màn hình máy', 1, '2026-12-08 01:59:56.625'),
(40, 47, 'f4e22e6f-0f34-4978-bc6f-6803269850a6', 'Thông số vận hành máy: Kiểm tra thông số trên màn  hình máy', 1, '2026-12-08 01:59:56.625'),
(41, 47, 'b734a178-b4ec-43d8-9339-f74dcb4d3f73', 'Cảm quan bột sau phun ẩm', 2, '2026-12-08 01:59:56.625'),
(42, 48, 'ba1893da-4423-44de-8a4a-a4a3ca0f6a00', 'Thông số vận hành máy trộn: Chụp thông số trên màn hình máy', 1, '2026-12-08 01:59:56.625'),
(43, 48, '891a0135-ca33-487f-9fde-410aa2b6d0b0', 'Thông số máy xát hạt: Chụp thông số trên màn hình máy', 2, '2026-12-08 01:59:56.625');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `permissions`
--

CREATE TABLE `permissions` (
  `id` int(11) NOT NULL,
  `name` varchar(191) NOT NULL,
  `description` varchar(191) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `permissions`
--

INSERT INTO `permissions` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
(1, 'items.create', 'Thêm hàng hoá', '2026-12-04 22:53:12.999', '2026-12-04 22:53:12.999'),
(2, 'items.update', 'Sửa hàng hoá', '2026-12-04 22:53:12.999', '2026-12-04 22:53:12.999'),
(3, 'items.delete', 'Xoá hàng hoá', '2026-12-04 22:53:12.999', '2026-12-04 22:53:12.999'),
(4, 'users.list', 'Xem danh sách người dùng', '2026-12-04 23:02:47.142', '2026-12-04 23:02:47.142'),
(5, 'users.create', 'Thêm người dùng', '2026-12-04 23:02:47.142', '2026-12-04 23:02:47.142'),
(6, 'users.update', 'Sửa người dùng', '2026-12-04 23:02:47.142', '2026-12-04 23:02:47.142'),
(7, 'users.delete', 'Xoá người dùng', '2026-12-04 23:02:47.142', '2026-12-04 23:02:47.142');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_orders`
--

CREATE TABLE `production_orders` (
  `id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `batch_number` varchar(191) NOT NULL,
  `batch_size` decimal(18,3) NOT NULL,
  `unit` varchar(191) NOT NULL,
  `creator_id` int(11) DEFAULT NULL,
  `creator_name` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `production_date` date DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `order_code` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `production_orders`
--

INSERT INTO `production_orders` (`id`, `item_id`, `batch_number`, `batch_size`, `unit`, `creator_id`, `creator_name`, `created_at`, `updated_at`, `production_date`, `expiry_date`, `order_code`) VALUES
(11, 49, '2303', 323.000, 'Gói', 2, 'Phương Thanh Hoa', '2026-12-06 10:36:17.995', '2026-12-06 10:36:17.995', '2026-12-07', '2029-12-07', '45121q'),
(66, 35, '0011126', 200000.000, 'viên', 2, 'Phương Thanh Hoa', '2026-12-08 15:06:08.289', '2026-12-08 15:06:08.289', NULL, NULL, '265/ 2026/ PX3');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_hygiene_checks`
--

CREATE TABLE `production_order_hygiene_checks` (
  `id` int(11) NOT NULL,
  `production_order_id` int(11) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `object_name` varchar(191) NOT NULL,
  `cleaning_type` enum('START_BATCH','START_SHIFT','END_BATCH','END_SHIFT') NOT NULL,
  `status` enum('CLEAN','NOT_CLEAN') NOT NULL,
  `checker_id` int(11) DEFAULT NULL,
  `checker_name` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_hygiene_check_photos`
--

CREATE TABLE `production_order_hygiene_check_photos` (
  `id` int(11) NOT NULL,
  `hygiene_check_id` int(11) NOT NULL,
  `upload_id` char(36) NOT NULL,
  `storage_key` varchar(191) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_materials`
--

CREATE TABLE `production_order_materials` (
  `id` int(11) NOT NULL,
  `production_order_id` int(11) NOT NULL,
  `material_name` text NOT NULL,
  `batch_number` varchar(191) DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `actual_export_quantity` decimal(21,6) DEFAULT NULL,
  `actual_export_rows` int(11) NOT NULL DEFAULT 1,
  `unit` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `production_order_materials`
--

INSERT INTO `production_order_materials` (`id`, `production_order_id`, `material_name`, `batch_number`, `expiry_date`, `notes`, `actual_export_quantity`, `actual_export_rows`, `unit`) VALUES
(2, 11, 'test', '141', '2026-12-06', NULL, NULL, 1, NULL),
(155, 66, 'Cao khô Hoạt huyết Cikan', '0010626', '2026-12-16', NULL, 80.600000, 2, 'kg'),
(156, 66, 'Cao khô Hoạt huyết Cikan', '1234', '2026-12-16', NULL, NULL, 1, 'kg'),
(157, 66, 'Cao bạch quả (Ginkgo biloba dry extract)', '4P06-2508022', '2028-08-16', NULL, 2.000000, 1, 'kg'),
(158, 66, 'Bột tam thất', '0010726', '2027-07-12', NULL, 3.000000, 1, 'kg'),
(159, 66, 'Lactose monohydrate', '26-110', '2028-04-20', NULL, 4.000000, 1, 'kg'),
(160, 66, 'Magnesium stearate', 'W251209', '2028-12-20', NULL, 5.000000, 1, 'kg'),
(161, 66, 'Colloidal Silicon dioxide', '53523121', '2027-10-12', NULL, 6.000000, 1, 'kg'),
(162, 66, 'Vỏ nang xanh lá bạc/ xanh lá bạc sô 0', NULL, NULL, NULL, 7.000000, 1, 'cái'),
(163, 66, 'Màng nhôm Cikan hoạt huyết khổ 205', NULL, NULL, NULL, 20.330000, 1, 'kg'),
(164, 66, 'Màng PVC trong dày 0,35 mm khổ 213', NULL, NULL, NULL, 91.320000, 1, 'kg'),
(165, 66, 'Bột tam thất 2', '1020325', '2029-01-03', NULL, 50.000000, 1, 'kg'),
(166, 66, 'Bột tam thất 2', '10064565', '2029-01-03', NULL, 50.000000, 1, 'kg');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_mixing_records`
--

CREATE TABLE `production_order_mixing_records` (
  `id` int(11) NOT NULL,
  `production_order_id` int(11) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `source_template_id` int(11) NOT NULL,
  `template_version` int(11) NOT NULL,
  `description` text NOT NULL,
  `creator_name` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `completed_by_id` int(11) DEFAULT NULL,
  `completed_by_name` varchar(191) DEFAULT NULL,
  `completed_at` datetime(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_mixing_stages`
--

CREATE TABLE `production_order_mixing_stages` (
  `id` int(11) NOT NULL,
  `record_id` int(11) NOT NULL,
  `stage_name` varchar(255) NOT NULL,
  `stage_order` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_mixing_steps`
--

CREATE TABLE `production_order_mixing_steps` (
  `id` int(11) NOT NULL,
  `stage_id` int(11) NOT NULL,
  `step_name` varchar(255) NOT NULL,
  `step_order` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_mixing_step_photos`
--

CREATE TABLE `production_order_mixing_step_photos` (
  `id` int(11) NOT NULL,
  `step_id` int(11) NOT NULL,
  `upload_id` char(36) NOT NULL,
  `storage_key` varchar(191) NOT NULL,
  `photographer_name` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `production_order_weighing_photos`
--

CREATE TABLE `production_order_weighing_photos` (
  `id` int(11) NOT NULL,
  `material_id` int(11) NOT NULL,
  `weighing_id` char(36) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `photographer_id` int(11) DEFAULT NULL,
  `photographer_name` varchar(191) DEFAULT NULL,
  `storage_key` varchar(191) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `production_order_weighing_photos`
--

INSERT INTO `production_order_weighing_photos` (`id`, `material_id`, `weighing_id`, `created_at`, `photographer_id`, `photographer_name`, `storage_key`) VALUES
(44, 2, '898a53c8-f78c-46b2-a5f2-4d5f05ac61bc', '2026-12-08 15:28:12.031', 2, 'Phương Thanh Hoa', 'anvy-ebr/orders/11/weighing/523150e8-c32d-40b9-827b-dc89ed733ef9/1');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `name` varchar(191) NOT NULL,
  `description` varchar(191) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `roles`
--

INSERT INTO `roles` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
(4, 'Admin', 'admin', '2026-12-13 06:36:47.682', '2026-12-13 06:36:47.682'),
(5, 'user', 'Quyền cơ bản của người dùng', '2026-12-13 09:24:37.918', '2026-12-13 09:24:37.918');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  `permission_id` int(11) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `role_permissions`
--

INSERT INTO `role_permissions` (`id`, `role_id`, `permission_id`, `created_at`, `updated_at`) VALUES
(8, 4, 4, '2026-12-13 09:50:10.661', '2026-12-13 09:50:10.661'),
(9, 4, 5, '2026-12-13 09:50:10.665', '2026-12-13 09:50:10.665'),
(10, 4, 6, '2026-12-13 09:50:10.670', '2026-12-13 09:50:10.670'),
(11, 4, 7, '2026-12-13 09:50:10.672', '2026-12-13 09:50:10.672'),
(12, 5, 4, '2026-12-13 09:51:34.183', '2026-12-13 09:51:34.183'),
(13, 5, 5, '2026-12-13 09:51:34.565', '2026-12-13 09:51:34.565'),
(14, 5, 6, '2026-12-13 09:51:35.122', '2026-12-13 09:51:35.122'),
(15, 5, 7, '2026-12-13 09:51:35.576', '2026-12-13 09:51:35.576');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(191) NOT NULL,
  `password` varchar(191) NOT NULL,
  `position` varchar(191) DEFAULT NULL,
  `department` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `name` varchar(191) DEFAULT NULL,
  `avatar` varchar(512) DEFAULT NULL,
  `avatar_public_id` varchar(191) DEFAULT NULL,
  `email` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `users`
--

INSERT INTO `users` (`id`, `username`, `password`, `position`, `department`, `created_at`, `updated_at`, `name`, `avatar`, `avatar_public_id`, `email`) VALUES
(2, 'AVMNV40516', '$2b$12$A71Xslj3IOtHkfnsfTyY6eiNGCuTukEa8PRdZud4L9k.Io1k9ciAK', NULL, 'Đảm Bảo Chất Lượng', '2026-11-27 12:32:34.977', '2026-11-27 15:11:53.198', 'Phương Thanh Hoa', 'https://res.cloudinary.com/ddkgqzoef/image/upload/v1795792312/anvy/avt/e23773bf-1ca1-49d0-980f-20bc7dc54d74.webp', 'anvy/avt/e23773bf-1ca1-49d0-980f-20bc7dc54d74', NULL);

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `user_app_sessions`
--

CREATE TABLE `user_app_sessions` (
  `id` int(11) NOT NULL,
  `login_key` char(64) NOT NULL,
  `client_session_id` char(36) NOT NULL,
  `active_key` varchar(110) DEFAULT NULL,
  `connection_key` char(36) NOT NULL,
  `connected_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `last_seen_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `disconnected_at` datetime(3) DEFAULT NULL,
  `ended_at` datetime(3) DEFAULT NULL,
  `connection_count` int(11) NOT NULL DEFAULT 1,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(1000) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `user_app_sessions`
--

INSERT INTO `user_app_sessions` (`id`, `login_key`, `client_session_id`, `active_key`, `connection_key`, `connected_at`, `last_seen_at`, `disconnected_at`, `ended_at`, `connection_count`, `ip_address`, `user_agent`) VALUES
(1, 'e8c13fe717cf68219f47cf643a4b1f42734f00bef07fdb1a0345ef312e5f5b45', '53b6e4aa-eae8-416b-b435-e5046e5cab6d', NULL, '4c5365cd-4b5f-443b-a966-c7f5fe6e3059', '2026-11-27 15:37:13.192', '2026-11-27 22:24:13.656', NULL, '2026-11-27 22:24:13.656', 191, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(8, '6a4a03d5f6eed205de99f20d66fd99a4b7863fd5f07aeb4b8a6c12ac5bcf7e2d', '53b6e4aa-eae8-416b-b435-e5046e5cab6d', NULL, 'd9753090-b486-4209-9833-5a048dd3a4ef', '2026-11-28 11:13:05.190', '2026-11-28 11:40:13.643', NULL, '2026-11-28 11:40:13.643', 10, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(9, 'afc35ff2b256a01e3c8e9e3ac04a1a614584441e17d1693d667d27b034b5a9a2', 'de00d244-20f4-4a79-a055-2d066032e2ad', NULL, '90b6debf-78ab-4cec-9aff-460abc5ae42b', '2026-12-04 14:45:25.285', '2026-12-04 15:59:21.582', NULL, '2026-12-04 15:59:21.582', 19, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(10, 'afc35ff2b256a01e3c8e9e3ac04a1a614584441e17d1693d667d27b034b5a9a2', 'de00d244-20f4-4a79-a055-2d066032e2ad', NULL, '1e442f57-c716-4ea6-9305-09460da19057', '2026-12-04 16:01:42.960', '2026-12-04 16:49:04.717', NULL, '2026-12-04 16:49:04.717', 23, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(11, '31d8becee059844ca6a9a5f618a15639d7a48a64faaea8140e94b06e190c7468', 'de00d244-20f4-4a79-a055-2d066032e2ad', NULL, '8919b79d-2a77-4e7f-8ad6-56228418564c', '2026-12-04 23:37:37.368', '2026-12-05 00:25:51.616', NULL, '2026-12-05 00:25:51.616', 21, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(12, 'b0908bd38f674b0eae84b83dd9aafcd849e5a1389aa0be450b5d0c8b40a21bbb', '88d7a8fc-bf7e-4d1e-96cb-3a8e72bb088a', NULL, 'b86f4701-e92b-4493-afef-47b604bcc02e', '2026-12-06 04:46:51.407', '2026-12-06 07:46:37.068', '2026-12-06 07:53:40.397', '2026-12-06 07:53:40.397', 87, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(13, 'b0908bd38f674b0eae84b83dd9aafcd849e5a1389aa0be450b5d0c8b40a21bbb', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, '8e7b4154-9470-4423-8084-d7aa5f9ec8ec', '2026-12-06 07:16:40.600', '2026-12-06 07:46:58.998', NULL, '2026-12-06 07:46:58.998', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(14, '6c520248d8300f2ffc035fdfbc6553bff1c117ca2208ff8c30c54866db36bee1', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, 'a2aed78d-acfc-48df-b4b6-d71cb1bd7a0c', '2026-12-06 07:56:30.721', '2026-12-06 08:03:50.565', NULL, '2026-12-06 08:03:50.565', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(15, '6c520248d8300f2ffc035fdfbc6553bff1c117ca2208ff8c30c54866db36bee1', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, 'a2aed78d-acfc-48df-b4b6-d71cb1bd7a0c', '2026-12-06 08:12:51.280', '2026-12-06 08:26:50.589', NULL, '2026-12-06 08:26:50.589', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(16, 'b83636ec8de705f44d9d3edd7707c57d7095f6a18ef2283cf025f810739026f8', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, 'b80dbfda-810d-4d19-8dbd-af0038b9b0ec', '2026-12-06 08:38:09.021', '2026-12-06 10:52:41.990', NULL, '2026-12-06 10:52:41.990', 49, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(17, '9f15edf308da2c48cc8dab2d18536d686915271e3fe3fb7ae0390e3dedf0f275', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, '5dafaed9-a09e-49e9-a6ab-7b12e9dac674', '2026-12-06 10:57:10.252', '2026-12-06 11:36:23.183', NULL, '2026-12-06 11:36:23.183', 17, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(18, '9f15edf308da2c48cc8dab2d18536d686915271e3fe3fb7ae0390e3dedf0f275', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, '5dafaed9-a09e-49e9-a6ab-7b12e9dac674', '2026-12-06 11:39:23.256', '2026-12-06 11:45:18.024', NULL, '2026-12-06 11:45:18.024', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(19, '9f15edf308da2c48cc8dab2d18536d686915271e3fe3fb7ae0390e3dedf0f275', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, '5dafaed9-a09e-49e9-a6ab-7b12e9dac674', '2026-12-06 11:47:23.914', '2026-12-06 11:47:23.914', NULL, '2026-12-06 11:47:23.914', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(20, '9f15edf308da2c48cc8dab2d18536d686915271e3fe3fb7ae0390e3dedf0f275', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, '5dafaed9-a09e-49e9-a6ab-7b12e9dac674', '2026-12-06 11:51:23.541', '2026-12-06 11:52:49.981', NULL, '2026-12-06 11:52:49.981', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(21, '9f15edf308da2c48cc8dab2d18536d686915271e3fe3fb7ae0390e3dedf0f275', 'd18f19e9-a156-4b1e-8d77-70877e16e49e', NULL, '5dafaed9-a09e-49e9-a6ab-7b12e9dac674', '2026-12-06 13:03:02.290', '2026-12-06 13:29:23.237', NULL, '2026-12-06 13:29:23.237', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(22, 'cabb379baf27dd71cce89924719b353d1fae906ecaa04f5813ba0c871c9e52ae', '8a75ea19-6042-4bad-a8d9-1feb0b34a5e8', NULL, '3a4f05b5-b5ff-4faf-88e3-b6823330ec39', '2026-12-06 13:42:55.815', '2026-12-06 13:47:15.675', NULL, '2026-12-06 13:47:15.675', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(23, 'cabb379baf27dd71cce89924719b353d1fae906ecaa04f5813ba0c871c9e52ae', '8a75ea19-6042-4bad-a8d9-1feb0b34a5e8', NULL, 'b0ff5648-9bc6-4b25-9f9c-5d0c70b2316a', '2026-12-06 13:51:55.362', '2026-12-06 14:55:23.335', NULL, '2026-12-06 14:55:23.335', 16, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(24, '32cbd4f954036021873caff524e83cc0e1cd5eaf6aa3f9c323d8f48a6da65bd1', '8a75ea19-6042-4bad-a8d9-1feb0b34a5e8', NULL, 'e7e9d593-79c2-4e39-9c3f-353896c1fa62', '2026-12-06 14:57:44.710', '2026-12-06 15:08:44.562', NULL, '2026-12-06 15:08:44.562', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(25, '32cbd4f954036021873caff524e83cc0e1cd5eaf6aa3f9c323d8f48a6da65bd1', '8a75ea19-6042-4bad-a8d9-1feb0b34a5e8', NULL, 'd991ec91-f48e-4f2c-956b-55b364078d23', '2026-12-06 15:12:21.823', '2026-12-06 15:38:58.237', NULL, '2026-12-06 15:38:58.237', 11, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(26, '15eef0cd317db7591ac5205f98250be735e97f4fe3dabda44f227a574d76f93f', '8a75ea19-6042-4bad-a8d9-1feb0b34a5e8', NULL, '4eb13bec-6147-46a1-84b6-cb9b1d3a01d3', '2026-12-06 23:59:19.318', '2026-12-06 23:59:59.181', NULL, '2026-12-07 00:00:18.970', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(27, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 02:10:34.546', '2026-12-07 02:20:28.232', NULL, '2026-12-07 02:20:28.232', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(28, '8655f953d022c55703758a8c52bb405530bb11d9ffca437e21b1584922f8e602', 'b02bb4b6-6349-45bc-8d8d-50645fef1c43', NULL, '940dc9a7-ab94-45f7-9983-4f3dee82aec0', '2026-12-07 02:11:34.593', '2026-12-07 03:44:20.192', NULL, '2026-12-07 03:44:20.192', 36, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(29, '13d5497c114fe36b25f9618d9ba21d08fd5332e9a169cfa168daf165b19fbf8a', '8d29f544-e3a1-4ef8-90e1-11cf5e2b82f5', NULL, '4e11bb23-2101-441e-a17e-eb090a6b8f56', '2026-12-07 02:14:14.896', '2026-12-07 02:18:55.517', NULL, '2026-12-07 02:18:55.517', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Zalo iOS/261102804 ZaloTheme/light ZaloLanguage/vn'),
(30, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 02:16:40.344', '2026-12-07 02:22:28.358', NULL, '2026-12-07 02:22:28.358', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(31, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 02:23:28.271', '2026-12-07 02:24:28.283', NULL, '2026-12-07 02:24:28.283', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(32, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 02:25:28.310', '2026-12-07 02:54:28.287', NULL, '2026-12-07 02:54:28.287', 14, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(33, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 02:26:28.287', '2026-12-07 02:29:28.364', NULL, '2026-12-07 02:29:28.364', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(34, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 02:31:28.368', '2026-12-07 02:52:28.263', NULL, '2026-12-07 02:52:28.263', 12, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(35, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 02:54:28.291', '2026-12-07 02:58:28.391', NULL, '2026-12-07 02:58:28.391', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(36, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 02:56:28.338', '2026-12-07 03:02:28.330', NULL, '2026-12-07 03:02:28.330', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(37, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 03:00:28.423', '2026-12-07 03:09:28.280', NULL, '2026-12-07 03:09:28.280', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(38, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:05:28.426', '2026-12-07 03:23:28.286', NULL, '2026-12-07 03:23:28.286', 10, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(39, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 03:13:28.446', '2026-12-07 03:21:28.253', NULL, '2026-12-07 03:21:28.253', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(40, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 03:23:28.291', '2026-12-07 03:35:28.415', NULL, '2026-12-07 03:35:28.415', 6, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(41, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:25:28.329', '2026-12-07 03:27:28.268', NULL, '2026-12-07 03:27:28.268', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(42, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:31:28.466', '2026-12-07 03:44:28.416', NULL, '2026-12-07 03:44:28.416', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(43, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 03:37:28.493', '2026-12-07 03:41:28.424', NULL, '2026-12-07 03:41:28.424', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(44, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 03:43:28.489', '2026-12-07 03:55:28.460', NULL, '2026-12-07 03:55:28.460', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(45, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:46:28.421', '2026-12-07 03:46:28.421', NULL, '2026-12-07 03:46:28.421', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(46, '8655f953d022c55703758a8c52bb405530bb11d9ffca437e21b1584922f8e602', 'b02bb4b6-6349-45bc-8d8d-50645fef1c43', NULL, '940dc9a7-ab94-45f7-9983-4f3dee82aec0', '2026-12-07 03:46:28.565', '2026-12-07 03:47:58.206', NULL, '2026-12-07 03:47:58.206', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(47, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:48:28.461', '2026-12-07 03:54:28.391', NULL, '2026-12-07 03:54:28.391', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(48, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:56:28.455', '2026-12-07 03:57:28.415', NULL, '2026-12-07 03:57:28.415', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(49, '8655f953d022c55703758a8c52bb405530bb11d9ffca437e21b1584922f8e602', 'b02bb4b6-6349-45bc-8d8d-50645fef1c43', NULL, '940dc9a7-ab94-45f7-9983-4f3dee82aec0', '2026-12-07 03:56:58.167', '2026-12-07 05:01:20.002', NULL, '2026-12-07 05:01:20.002', 30, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(50, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 03:58:28.417', '2026-12-07 04:07:28.356', NULL, '2026-12-07 04:07:28.356', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(51, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 03:59:28.430', '2026-12-07 03:59:28.430', NULL, '2026-12-07 03:59:28.430', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(52, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 04:01:28.494', '2026-12-07 04:14:28.248', NULL, '2026-12-07 04:14:28.248', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(53, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 04:10:28.278', '2026-12-07 04:12:28.249', NULL, '2026-12-07 04:12:28.249', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(54, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 04:14:28.252', '2026-12-07 04:23:28.433', NULL, '2026-12-07 04:23:28.433', 6, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(55, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 04:17:28.303', '2026-12-07 04:21:28.325', NULL, '2026-12-07 04:21:28.325', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(56, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 04:24:28.434', '2026-12-07 04:47:28.259', NULL, '2026-12-07 04:47:28.259', 12, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(57, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 04:26:28.257', '2026-12-07 04:27:28.274', NULL, '2026-12-07 04:27:28.274', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(58, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 04:29:28.306', '2026-12-07 04:56:28.243', NULL, '2026-12-07 04:56:28.243', 15, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(59, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 04:49:28.455', '2026-12-07 05:09:28.244', NULL, '2026-12-07 05:09:28.244', 11, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(60, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 04:59:28.281', '2026-12-07 05:01:28.303', NULL, '2026-12-07 05:01:28.303', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(61, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 05:05:28.255', '2026-12-07 05:17:28.280', NULL, '2026-12-07 05:17:28.280', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(62, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:11:28.288', '2026-12-07 05:26:28.259', NULL, '2026-12-07 05:26:28.259', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(63, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 05:19:28.461', '2026-12-07 05:30:28.261', NULL, '2026-12-07 05:30:28.261', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(64, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:29:28.272', '2026-12-07 05:36:28.394', NULL, '2026-12-07 05:36:28.394', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(65, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 05:32:28.421', '2026-12-07 05:35:28.455', NULL, '2026-12-07 05:35:28.455', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(66, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 05:37:28.480', '2026-12-07 05:42:28.420', NULL, '2026-12-07 05:42:28.420', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(67, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:38:28.462', '2026-12-07 05:40:28.379', NULL, '2026-12-07 05:40:28.379', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(68, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:42:28.429', '2026-12-07 05:51:28.422', NULL, '2026-12-07 05:51:28.422', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(69, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 05:45:28.381', '2026-12-07 05:48:28.446', NULL, '2026-12-07 05:48:28.446', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(70, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 05:50:28.463', '2026-12-07 05:59:28.420', NULL, '2026-12-07 05:59:28.420', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(71, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:54:28.388', '2026-12-07 05:54:28.388', NULL, '2026-12-07 05:54:28.388', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(72, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:56:28.429', '2026-12-07 05:57:28.409', NULL, '2026-12-07 05:57:28.409', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(73, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 05:59:28.411', '2026-12-07 06:04:28.294', NULL, '2026-12-07 06:04:28.294', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(74, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 06:01:28.426', '2026-12-07 06:06:28.261', NULL, '2026-12-07 06:06:28.261', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(75, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 06:07:28.258', '2026-12-07 06:10:28.398', NULL, '2026-12-07 06:10:28.398', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(76, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 06:08:28.468', '2026-12-07 06:17:28.267', NULL, '2026-12-07 06:17:28.267', 6, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(77, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 06:13:28.417', '2026-12-07 06:13:28.417', NULL, '2026-12-07 06:13:28.417', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(78, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 06:16:28.238', '2026-12-07 06:16:28.238', NULL, '2026-12-07 06:16:28.238', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(79, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 06:18:28.268', '2026-12-07 06:29:28.224', NULL, '2026-12-07 06:29:28.224', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(80, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', '10636721-2007-4ca7-86b8-2ff3e67b5a13', NULL, 'a9a1e23c-1f07-41b5-9b5e-31ab1c802604', '2026-12-07 06:19:28.267', '2026-12-07 06:48:05.713', '2026-12-07 06:48:08.908', '2026-12-07 06:48:08.908', 14, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(81, '8655f953d022c55703758a8c52bb405530bb11d9ffca437e21b1584922f8e602', 'b02bb4b6-6349-45bc-8d8d-50645fef1c43', NULL, '940dc9a7-ab94-45f7-9983-4f3dee82aec0', '2026-12-07 06:28:24.609', '2026-12-07 09:56:20.109', NULL, '2026-12-07 09:56:20.109', 108, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(82, '26af842766697bf8a8f88762fba156c6e468ba3edcd421598fc9f591579dd3ca', 'd0dabb98-6fe7-49b0-9bfa-92131bb4a9c7', NULL, 'fc7795d2-7e1d-4bbb-b423-865b76b5d7a0', '2026-12-07 06:31:28.266', '2026-12-07 10:10:28.379', NULL, '2026-12-07 10:10:28.379', 109, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(83, '8655f953d022c55703758a8c52bb405530bb11d9ffca437e21b1584922f8e602', 'b02bb4b6-6349-45bc-8d8d-50645fef1c43', NULL, '940dc9a7-ab94-45f7-9983-4f3dee82aec0', '2026-12-07 09:58:33.550', '2026-12-07 10:11:14.633', NULL, '2026-12-07 10:11:14.633', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(84, '70d82ef5fb5b7dffebdefee45ce62c5283c4162f7a2d02ad3dc4cf68e36e345f', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, '21b90128-136f-42ad-bbf0-bf94beba2e0c', '2026-12-07 14:02:23.502', '2026-12-07 14:16:24.582', NULL, '2026-12-07 14:16:24.582', 6, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(85, 'e82d93e8d8d5cbfdf3e273de302602c433080d4198a6b95271912b4db56c736b', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, '19f0cd96-e59a-4dc1-bc9f-ef1a2df3eb04', '2026-12-07 14:18:21.735', '2026-12-07 14:24:41.899', NULL, '2026-12-07 14:24:41.899', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(88, '216a9629eddebb5df0219a3043fb968ebce7c84d01d5c2525cb372cb7bed9b45', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, '1628c9da-5182-4eb7-a201-08a88e60f5e8', '2026-12-07 14:40:42.019', '2026-12-07 14:44:49.132', NULL, '2026-12-07 14:44:52.695', 4, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(90, '989bf2d37c7b5b05abccdfe302a5685f7fe400bc5d34b375a96cf2f4667f8a15', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, '1d90e3e1-0605-436f-a891-7f37a895b4bf', '2026-12-07 14:45:14.052', '2026-12-07 15:07:24.203', NULL, '2026-12-07 15:07:24.203', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(103, '989bf2d37c7b5b05abccdfe302a5685f7fe400bc5d34b375a96cf2f4667f8a15', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, '690b0beb-22c3-429c-aaf3-85752934c6f8', '2026-12-07 15:09:24.313', '2026-12-07 15:43:41.683', NULL, '2026-12-07 15:43:41.683', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(111, 'ba14a0eb610562ae62b957256ca097c8002efadd84908d347dfd9b39497a051e', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, 'e94d5434-ad94-4835-9e23-f9e89f304b2d', '2026-12-07 15:47:05.794', '2026-12-07 23:59:49.000', NULL, '2026-12-07 23:59:49.000', 247, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(113, '92ba72c3ce1a9b56867a5a2373087bea13f6ce18bdfcae2d6aeec5dc5ab2b90a', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, '139658c6-0bbf-4b04-852d-82bae5276956', '2026-12-08 00:10:49.083', '2026-12-08 00:20:07.783', NULL, '2026-12-08 00:20:07.783', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(117, '92ba72c3ce1a9b56867a5a2373087bea13f6ce18bdfcae2d6aeec5dc5ab2b90a', '83d8173f-1760-44c7-a7f4-59aaf83c60dd', NULL, 'faa976c4-9e6d-4cac-8b5f-12049bdfdffa', '2026-12-08 00:29:05.480', '2026-12-08 08:19:24.063', NULL, '2026-12-08 08:19:24.063', 231, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(122, '267f34afb4d5e307cef181650c8b17a3cad17fa0bb2765f45c85cd5bdeb65a22', '69fedd78-f1c5-48a3-8d52-64d88f2e51d7', NULL, 'e7a57791-772f-4e91-932c-25fb464ed245', '2026-12-08 01:25:59.673', '2026-12-08 01:39:44.837', '2026-12-08 01:40:38.859', '2026-12-08 01:40:38.859', 6, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(123, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, 'e94bc4ee-035c-48c8-b2cb-f9bc8e3ac313', '2026-12-08 01:47:28.268', '2026-12-08 03:13:08.731', NULL, '2026-12-08 03:13:08.731', 21, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(124, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, 'e94bc4ee-035c-48c8-b2cb-f9bc8e3ac313', '2026-12-08 03:15:14.526', '2026-12-08 04:49:17.883', NULL, '2026-12-08 04:49:17.883', 24, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(125, 'b2a617f4abb6dc835697e620286120330f37339bd77f3787d1fd2fb4f8907e33', 'b271406a-654e-4d32-9087-6362094f3a7a', NULL, '1f2433c9-c9b9-4740-ab41-f1528bea9e56', '2026-12-08 03:57:55.681', '2026-12-08 03:58:54.246', NULL, '2026-12-08 03:58:54.246', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'),
(129, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, 'e94bc4ee-035c-48c8-b2cb-f9bc8e3ac313', '2026-12-08 04:52:44.249', '2026-12-08 05:05:17.872', NULL, '2026-12-08 05:05:17.872', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(133, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, 'e94bc4ee-035c-48c8-b2cb-f9bc8e3ac313', '2026-12-08 06:17:22.255', '2026-12-08 09:19:17.905', NULL, '2026-12-08 09:19:17.905', 89, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(134, '267f34afb4d5e307cef181650c8b17a3cad17fa0bb2765f45c85cd5bdeb65a22', 'b3e6c7ac-15e2-4f70-b100-04f1d62c6c89', NULL, '45a728a8-e5ee-4706-887e-cfe894467944', '2026-12-08 07:51:28.921', '2026-12-08 07:57:09.428', '2026-12-08 07:57:10.113', '2026-12-08 07:57:10.113', 2, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(135, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, 'f0373721-7925-4a17-9e3d-7341edc6a3cb', '2026-12-08 09:34:41.552', '2026-12-08 10:33:18.355', NULL, '2026-12-08 10:33:18.355', 28, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(136, '226f8ca844d57d48398b5678d6efec6eba6488d01981a90008cd745412e83cb3', '9e71aabf-bff7-4d83-8b68-e8db0ae4cff7', NULL, '19fb2044-971e-4a17-b6a3-a332f8c9341a', '2026-12-08 12:48:22.962', '2026-12-08 13:28:24.124', NULL, '2026-12-08 13:28:24.124', 20, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(137, '226f8ca844d57d48398b5678d6efec6eba6488d01981a90008cd745412e83cb3', '9e71aabf-bff7-4d83-8b68-e8db0ae4cff7', NULL, '0b8afe39-ac32-4de1-bc99-7e95ee6beb18', '2026-12-08 14:40:43.101', '2026-12-08 15:25:24.114', NULL, '2026-12-08 15:25:24.114', 9, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(138, '1b3d88fc59ffbe78bf220c304a5a9bc83f14c58abe960ab09b4d951bef9fc1d3', '9e71aabf-bff7-4d83-8b68-e8db0ae4cff7', NULL, '828d9108-4057-475f-a104-c15c7c0ca19e', '2026-12-08 15:27:09.171', '2026-12-08 23:52:10.025', NULL, '2026-12-08 23:52:10.025', 258, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(139, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, '1f95f41a-07b5-4687-a3e6-2ccb8381a3e6', '2026-12-09 02:20:36.728', '2026-12-09 04:14:12.003', NULL, '2026-12-09 04:14:12.003', 44, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(140, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, '1f95f41a-07b5-4687-a3e6-2ccb8381a3e6', '2026-12-09 04:19:48.948', '2026-12-09 04:48:11.999', NULL, '2026-12-09 04:48:11.999', 9, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(141, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, '1f95f41a-07b5-4687-a3e6-2ccb8381a3e6', '2026-12-09 06:05:40.781', '2026-12-09 08:00:11.793', NULL, '2026-12-09 08:00:11.793', 51, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(142, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, '1f95f41a-07b5-4687-a3e6-2ccb8381a3e6', '2026-12-09 08:03:26.277', '2026-12-09 08:21:11.787', NULL, '2026-12-09 08:21:11.787', 9, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(143, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '083702f1-11d2-409b-b86f-ed3d6eef03bd', NULL, '1f95f41a-07b5-4687-a3e6-2ccb8381a3e6', '2026-12-09 08:23:29.966', '2026-12-09 10:11:11.662', '2026-12-09 10:11:30.707', '2026-12-09 10:11:30.707', 52, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(144, '16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 'dd6d3fee-69de-45e2-835c-0d0ce691b8fd', NULL, '77661e99-cb6d-4b96-8ad9-a803964ad56c', '2026-12-10 00:29:18.317', '2026-12-10 13:53:00.140', NULL, '2026-12-10 13:53:00.140', 404, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(145, '267f34afb4d5e307cef181650c8b17a3cad17fa0bb2765f45c85cd5bdeb65a22', '20d250f5-37ec-423f-b780-d77130768097', NULL, 'cd18b27c-82cc-4d1d-af84-018039a3a87e', '2026-12-10 03:11:53.617', '2026-12-10 03:56:46.885', '2026-12-10 03:56:48.355', '2026-12-10 03:56:48.355', 26, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(146, '16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 'dd6d3fee-69de-45e2-835c-0d0ce691b8fd', NULL, '77661e99-cb6d-4b96-8ad9-a803964ad56c', '2026-12-10 14:15:00.553', '2026-12-10 15:20:58.598', NULL, '2026-12-10 15:20:58.598', 30, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(147, '16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 'dd6d3fee-69de-45e2-835c-0d0ce691b8fd', NULL, '77661e99-cb6d-4b96-8ad9-a803964ad56c', '2026-12-10 23:20:12.671', '2026-12-11 00:22:48.017', NULL, '2026-12-11 00:22:48.017', 27, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(148, '16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 'dd6d3fee-69de-45e2-835c-0d0ce691b8fd', NULL, '77661e99-cb6d-4b96-8ad9-a803964ad56c', '2026-12-11 11:58:36.515', '2026-12-11 14:46:37.845', NULL, '2026-12-11 14:46:37.845', 80, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(149, '16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 'dd6d3fee-69de-45e2-835c-0d0ce691b8fd', NULL, '77661e99-cb6d-4b96-8ad9-a803964ad56c', '2026-12-11 15:21:02.458', '2026-12-11 16:06:37.169', NULL, '2026-12-11 16:06:37.169', 25, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(150, '16b89541c22b9af9958c3d5b68e10237476e53152e308dc50e8fddd1d74f8026', 'dd6d3fee-69de-45e2-835c-0d0ce691b8fd', NULL, '77661e99-cb6d-4b96-8ad9-a803964ad56c', '2026-12-12 00:04:02.722', '2026-12-12 09:35:26.649', NULL, '2026-12-12 09:35:26.649', 298, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'),
(151, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '1742f99f-49b2-44b1-9a98-dc95d68f19b3', NULL, '7d51e243-5189-4270-9ee2-c19f086ccc54', '2026-12-12 02:04:56.236', '2026-12-12 02:17:08.281', NULL, '2026-12-12 02:17:08.281', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(152, '267f34afb4d5e307cef181650c8b17a3cad17fa0bb2765f45c85cd5bdeb65a22', 'd83460ce-31a2-4d4c-911b-d0f6602f3cb0', NULL, '5ee36644-9ac6-4fc7-89aa-0a45b7dc31f3', '2026-12-12 02:05:29.486', '2026-12-12 03:04:13.553', '2026-12-12 03:04:14.626', '2026-12-12 03:04:14.626', 23, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(153, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '1742f99f-49b2-44b1-9a98-dc95d68f19b3', NULL, '7d51e243-5189-4270-9ee2-c19f086ccc54', '2026-12-12 07:13:19.359', '2026-12-12 07:22:05.871', NULL, '2026-12-12 07:22:05.871', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(154, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '1742f99f-49b2-44b1-9a98-dc95d68f19b3', NULL, '7d51e243-5189-4270-9ee2-c19f086ccc54', '2026-12-12 07:25:42.326', '2026-12-12 07:37:05.879', NULL, '2026-12-12 07:37:05.879', 5, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(155, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '1742f99f-49b2-44b1-9a98-dc95d68f19b3', NULL, '7d51e243-5189-4270-9ee2-c19f086ccc54', '2026-12-12 07:44:36.317', '2026-12-12 07:58:05.875', NULL, '2026-12-12 07:58:05.875', 7, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(156, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '1742f99f-49b2-44b1-9a98-dc95d68f19b3', NULL, '7d51e243-5189-4270-9ee2-c19f086ccc54', '2026-12-12 08:02:07.168', '2026-12-12 08:02:07.168', NULL, '2026-12-12 08:02:07.168', 1, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(157, 'c00acdadc53e5d0f5584ada3e965c7b0b08f22ac352a9a0d41869948a141c977', '1742f99f-49b2-44b1-9a98-dc95d68f19b3', NULL, '7d51e243-5189-4270-9ee2-c19f086ccc54', '2026-12-12 08:25:13.614', '2026-12-12 08:30:00.552', '2026-12-12 08:30:00.937', '2026-12-12 08:30:00.937', 3, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'),
(158, 'ef5c224c7957409c208bd14239ae799c2504750ffc88e185dbe23a82bb2cd694', '1eb13ffb-1715-4279-8cdc-2e58ab19bbb1', 'ef5c224c7957409c208bd14239ae799c2504750ffc88e185dbe23a82bb2cd694:1eb13ffb-1715-4279-8cdc-2e58ab19bbb1', '052f1b82-7c62-40b6-9f88-e9c7088ce1e1', '2026-12-13 06:17:52.818', '2026-12-13 11:22:27.005', NULL, NULL, 122, '::ffff:127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `user_roles`
--

CREATE TABLE `user_roles` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `user_roles`
--

INSERT INTO `user_roles` (`id`, `user_id`, `role_id`, `created_at`, `updated_at`) VALUES
(4, 2, 4, '2026-12-13 09:23:45.103', '2026-12-13 09:23:45.103'),
(5, 2, 5, '2026-12-13 09:26:16.538', '2026-12-13 09:26:16.538');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `_prisma_migrations`
--

CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) NOT NULL,
  `checksum` varchar(64) NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) NOT NULL,
  `logs` text DEFAULT NULL,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `applied_steps_count` int(10) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `_prisma_migrations`
--

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES
('005e5529-b22c-4855-9996-25f6b51c4566', '61f140f90f0c266967414ae1540d7185b4a714aab7e103acff07cfac98f303b2', '2026-11-27 15:36:40.836', '20261127000600_add_connection_history', NULL, NULL, '2026-11-27 15:36:40.700', 1),
('065beae6-b059-4b41-8869-9a55d2f511dc', '08d021e14eaac904403ffb6337a4e77bb01dd08018ebc1b72eab416dfa9432cd', '2026-12-06 08:44:57.391', '20261206000500_add_item_shelf_life_months', NULL, NULL, '2026-12-06 08:44:57.380', 1),
('110c8a2d-a89f-448b-bcf8-5df1598a3825', '3b7c6d4615c74fb56f8ba87633aab6ea81d287fb3d88f5cceacb0a5b150dca88', '2026-12-07 15:07:23.959', '20261207000400_create_mixing_activity_templates', NULL, NULL, '2026-12-07 15:07:23.929', 1),
('18c86e62-05ee-4777-9231-48725d168597', 'de5fb1a0b65444bcfe71e5b18907c3e9a137f28e0cac6d8c6a874a441d4e6f36', '2026-12-06 08:48:37.066', '20261206000600_add_production_order_code', NULL, NULL, '2026-12-06 08:48:37.053', 1),
('3060a0c7-dbb5-4824-b147-45fbe3eea367', '83d206ad5f22055c87415b165735f4f3a8df335c6393284945dd23b5d1faa587', '2026-12-06 13:29:17.231', '20261206000800_create_production_order_weighing_photos', NULL, NULL, '2026-12-06 13:29:17.201', 1),
('3c0c4d58-fa21-43ac-bf39-2cc3dd486ba7', '25fd5543313bd63859ef03bc3e0d85c195494c07b8170382b2051e2030a6b025', '2026-12-06 07:35:53.257', '20261206000000_add_item_packaging_fields', NULL, NULL, '2026-12-06 07:35:53.236', 1),
('3e498c22-8824-4b12-a8ea-25e16fef2813', '0ff315c021a377ad6a3f4956c9497522f31725e36c56842f67beee487dfd5abd', '2026-11-27 14:21:09.374', '20261127000200_add_user_avatar', NULL, NULL, '2026-11-27 14:21:09.360', 1),
('4479c3c9-768d-4a6d-b178-d102f794e2c1', 'fc3952ccca209675a305c6a8f1cca21bf0573fa5efb87a839b2af3874af5b077', '2026-12-04 15:53:13.010', '20261204000100_seed_item_permissions', NULL, NULL, '2026-12-04 15:53:12.972', 1),
('4acc4cfa-1439-4eb2-98f6-4c338b228350', '32ff57aa3f7650b0a413c08570deef6393f6ef9991a64eb73848ecd1f7b3f2bb', '2026-12-04 16:02:47.153', '20261204000200_seed_user_permissions', NULL, NULL, '2026-12-04 16:02:47.133', 1),
('4f3dd016-73e7-42f5-860c-4c872b0eee3e', 'fc17a4c32c5ca85d95294f53ab5dd681360ee1e48ed06d36a6a4dfef8b123196', '2026-11-27 14:44:07.356', '20261127000400_create_items', NULL, NULL, '2026-11-27 14:44:07.301', 1),
('52554627-ea6e-4378-a500-62dbcd2b1738', '11a2974b1f3f64ae7ac00d8e66810bc5ecde0479f90ed6f9e4b7315f55c3c5cc', '2026-11-27 12:31:45.448', '20261127000100_add_user_name', NULL, NULL, '2026-11-27 12:31:45.388', 1),
('55163950-b4b3-406e-8dcb-df2c86bebefa', 'f576970c5f11f2df9e2e3837c826d75e523ff8b8da5afd313692b2b1610a9928', '2026-12-07 14:15:52.582', '20261207000200_remove_legacy_production_photo_data', NULL, NULL, '2026-12-07 14:15:52.488', 1),
('5ab00f67-6c6b-46eb-a29d-dbb680071173', 'fb47578dc04320e9b074aaaec00b178efd287e8e88ddfa7b8bfceca02886d6f0', '2026-12-07 15:33:01.062', '20261207000600_add_mixing_activity_template_stage_steps', NULL, NULL, '2026-12-07 15:33:01.030', 1),
('5bbb7f01-80fb-4918-b181-4235a829f040', '4f5a18af788f707fa6215028b68e56f095e1c51048ea05c7d935017ea5b32b89', '2026-12-06 07:39:44.199', '20261206000100_add_item_type', NULL, NULL, '2026-12-06 07:39:44.169', 1),
('63284cdd-ef2b-43b5-8c0e-6d284d653b0f', '63c46abc0815843326a54ccbe869492eea7530af957f157f9c3dc23e51779760', '2026-11-27 12:03:19.876', '20261127000000_create_login_tables', NULL, NULL, '2026-11-27 12:03:19.772', 1),
('6a5b938f-1784-4e62-b7a0-ffe371b44a28', '352804d254a70f83e0f7cbc11f803bf9af00a55e3219d72ed3b10aead155eac6', '2026-12-06 13:34:55.927', '20261206000900_add_weighing_photo_photographer', NULL, NULL, '2026-12-06 13:34:55.867', 1),
('6ae9db6a-b8e3-4a17-998b-14dae889c77d', '5ed5d436aa423c938d188aaf1128a965a48a7786ff716754113b779e73aca5fb', '2026-12-07 14:12:01.482', '20261207000100_store_production_photos_in_r2', NULL, NULL, '2026-12-07 14:12:01.340', 1),
('710a95d7-92f8-4f00-90fe-f8ed74e47b67', '958198c14e2eb9d097c00cdf84ba9e2fd63f4b2ea0f75d5de546288c2b9f3404', '2026-12-06 07:47:15.543', '20261206000200_unique_item_code_and_type', NULL, NULL, '2026-12-06 07:47:15.462', 1),
('73be6220-09fb-4148-a12d-ad3b831a4935', '5934293d877b0d8208bb9186edd1e593fd767d8de2869ffdc728692d0c9b529b', '2026-12-06 10:46:50.339', '20261206000700_create_production_order_materials', NULL, NULL, '2026-12-06 10:46:50.312', 1),
('743e3e55-92b5-4f9e-ae67-1bd8d8b4e7be', '02c476a18c7d55ae3c8f0b98add64c3b89307c7ad27c457110c604114d4c873a', '2026-12-04 14:55:07.839', '20261204000000_create_item_images', NULL, NULL, '2026-12-04 14:55:07.804', 1),
('8c767ce2-0ded-4989-8417-58fec54a2084', 'a717c776d8f92f55ea749363079140659065f91cb99a26257a26a2d376c980de', '2026-12-08 14:52:07.424', '20261208000200_restore_actual_export_quantity', NULL, NULL, '2026-12-08 14:52:07.407', 1),
('9f2a51f4-3595-49d1-9bea-baf0a58d5246', '479e627cef63dd41be7766366f8fa047cca8ef530b1d1ba18d1a26b0031a28c9', '2026-12-06 08:41:44.012', '20261206000400_add_production_order_dates', NULL, NULL, '2026-12-06 08:41:43.991', 1),
('b06bd87c-b748-4a12-be9b-f6dcca1b169c', 'd78405a9dd7d04585d2127ad485bdecb11dc81990527af4cf60eeb422b3507c7', '2026-12-06 07:58:03.136', '20261206000300_create_production_orders', NULL, NULL, '2026-12-06 07:58:03.100', 1),
('b7b3fc33-9182-412a-a699-2e6fb9d26f0b', 'c1a06d4e96f93a45479789b7179297da8ac5663d9a698e902284647490ea373a', '2026-12-07 14:22:19.128', '20261207000300_add_refresh_tokens', NULL, NULL, '2026-12-07 14:22:19.078', 1),
('c3d0f655-9b84-4df0-85a4-b912ae6c5b27', '670c0724ee3481ecac57ac07b274035fb756f4a3f0ca3eaf7b5a8c38a12cfea7', '2026-12-07 15:42:27.638', '20261207000700_create_production_order_mixing_records', NULL, NULL, '2026-12-07 15:42:27.562', 1),
('c55db2ea-e854-4442-800e-41125d635699', '1592c0cb08df6c2bf47e4f7e3f1edff9ef8bc0ef5ffed73f214c6078931579fc', '2026-11-27 14:34:40.302', '20261127000300_add_user_email', NULL, NULL, '2026-11-27 14:34:40.260', 1),
('cad9212c-7265-42b2-b0b0-d5ac354535e4', '10ce9359de64d7eb8c25f9b3d0d55cba21d91752852eef8cf64dea15a8df4e61', '2026-12-06 14:50:29.469', '20261206001000_drop_weighing_material_quantities_and_unit', NULL, NULL, '2026-12-06 14:50:29.452', 1),
('d23381e1-745b-4946-a7ee-526bdee6dedf', '559c340cdc15da23aeca7130a8553e857017514f883b589c3fed9499d82232b3', '2026-11-27 15:22:19.227', '20261127000500_create_rbac_tables', NULL, NULL, '2026-11-27 15:22:19.062', 1),
('d7fed2a7-14d0-4800-b0a4-6e03d8e88874', '279bf282c7735de514a4fc03aa72cc79a3702656b532a395d56d5a775cebe109', '2026-12-07 15:19:53.785', '20261207000500_add_mixing_activity_template_stages', NULL, NULL, '2026-12-07 15:19:53.755', 1),
('d957112b-416a-44c0-8eef-aba9637e0923', '7dcfa466e549467a19273afb34c5b571836a19d78cffd2a0cc7c56e70dd5028c', '2026-12-06 15:35:26.153', '20261206001100_create_production_order_hygiene_checks', NULL, NULL, '2026-12-06 15:35:26.099', 1),
('dabe13b4-7cb9-47f0-acad-17b77a67ac5c', 'd4c099ec7a5d9485b6434cdd70c9bc9716f5d15630897e61139a1c4e40a44282', '2026-12-08 14:55:22.395', '20261208000300_restore_weighing_material_unit', NULL, NULL, '2026-12-08 14:55:22.379', 1),
('f0096a2c-f976-40b2-90a9-48d252c48b76', 'b7193d1960f199c50521dd57df2d8cf950d361cc7af58c09f3122c815aa751c5', '2026-12-08 00:19:16.585', '20261208000100_complete_production_order_mixing_records', NULL, NULL, '2026-12-08 00:19:16.531', 1),
('f5e35ba0-0dd8-4f05-9833-36bc898594e9', '1ffefbfb9e31f5a4d767be040de739ac1ba2c16a4c31fd3c2e8722a3b3cc11ed', '2026-11-28 00:38:14.020', '20261128000000_create_audit_logs', NULL, NULL, '2026-11-28 00:38:13.996', 1);

--
-- Chỉ mục cho các bảng đã đổ
--

--
-- Chỉ mục cho bảng `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `audit_logs_created_at_id_idx` (`created_at`,`id`),
  ADD KEY `audit_logs_actor_id_created_at_id_idx` (`actor_id`,`created_at`,`id`),
  ADD KEY `audit_logs_entity_type_created_at_id_idx` (`entity_type`,`created_at`,`id`);

--
-- Chỉ mục cho bảng `connection_logins`
--
ALTER TABLE `connection_logins`
  ADD PRIMARY KEY (`login_key`),
  ADD UNIQUE KEY `connection_logins_refresh_token_hash_key` (`refresh_token_hash`),
  ADD KEY `connection_logins_user_id_idx` (`user_id`);

--
-- Chỉ mục cho bảng `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`name`);

--
-- Chỉ mục cho bảng `items`
--
ALTER TABLE `items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `items_item_code_item_type_key` (`item_code`,`item_type`);

--
-- Chỉ mục cho bảng `mixing_activity_templates`
--
ALTER TABLE `mixing_activity_templates`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `mixing_activity_templates_item_submission_key` (`item_id`,`submission_id`),
  ADD KEY `mixing_activity_templates_item_version_idx` (`item_id`,`version`,`id`);

--
-- Chỉ mục cho bảng `mixing_activity_template_stages`
--
ALTER TABLE `mixing_activity_template_stages`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `mixing_stages_template_order_key` (`template_id`,`stage_order`),
  ADD UNIQUE KEY `mixing_stages_template_submission_key` (`template_id`,`submission_id`);

--
-- Chỉ mục cho bảng `mixing_activity_template_stage_steps`
--
ALTER TABLE `mixing_activity_template_stage_steps`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `mixing_steps_stage_order_key` (`stage_id`,`step_order`),
  ADD UNIQUE KEY `mixing_steps_stage_submission_key` (`stage_id`,`submission_id`);

--
-- Chỉ mục cho bảng `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `permissions_name_key` (`name`);

--
-- Chỉ mục cho bảng `production_orders`
--
ALTER TABLE `production_orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `production_orders_item_id_idx` (`item_id`),
  ADD KEY `production_orders_creator_id_idx` (`creator_id`),
  ADD KEY `production_orders_created_at_id_idx` (`created_at`,`id`);

--
-- Chỉ mục cho bảng `production_order_hygiene_checks`
--
ALTER TABLE `production_order_hygiene_checks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `hygiene_checks_order_submission_key` (`production_order_id`,`submission_id`),
  ADD KEY `hygiene_checks_order_created_at_idx` (`production_order_id`,`created_at`,`id`),
  ADD KEY `hygiene_checks_checker_idx` (`checker_id`);

--
-- Chỉ mục cho bảng `production_order_hygiene_check_photos`
--
ALTER TABLE `production_order_hygiene_check_photos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `hygiene_check_photos_check_upload_idx` (`hygiene_check_id`,`upload_id`);

--
-- Chỉ mục cho bảng `production_order_materials`
--
ALTER TABLE `production_order_materials`
  ADD PRIMARY KEY (`id`),
  ADD KEY `production_order_materials_production_order_id_idx` (`production_order_id`);

--
-- Chỉ mục cho bảng `production_order_mixing_records`
--
ALTER TABLE `production_order_mixing_records`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `po_mixing_order_submission_key` (`production_order_id`,`submission_id`),
  ADD KEY `po_mixing_completed_by_idx` (`completed_by_id`);

--
-- Chỉ mục cho bảng `production_order_mixing_stages`
--
ALTER TABLE `production_order_mixing_stages`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `po_mixing_stage_order_key` (`record_id`,`stage_order`);

--
-- Chỉ mục cho bảng `production_order_mixing_steps`
--
ALTER TABLE `production_order_mixing_steps`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `po_mixing_step_order_key` (`stage_id`,`step_order`);

--
-- Chỉ mục cho bảng `production_order_mixing_step_photos`
--
ALTER TABLE `production_order_mixing_step_photos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `po_mixing_photo_step_upload_idx` (`step_id`,`upload_id`);

--
-- Chỉ mục cho bảng `production_order_weighing_photos`
--
ALTER TABLE `production_order_weighing_photos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `production_order_weighing_photos_material_id_created_at_id_idx` (`material_id`,`created_at`,`id`),
  ADD KEY `production_order_weighing_photos_photographer_id_idx` (`photographer_id`);

--
-- Chỉ mục cho bảng `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `roles_name_key` (`name`);

--
-- Chỉ mục cho bảng `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `role_permissions_role_id_permission_id_key` (`role_id`,`permission_id`),
  ADD KEY `role_permissions_permission_id_idx` (`permission_id`);

--
-- Chỉ mục cho bảng `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_username_key` (`username`),
  ADD UNIQUE KEY `users_email_key` (`email`),
  ADD KEY `users_department_fkey` (`department`);

--
-- Chỉ mục cho bảng `user_app_sessions`
--
ALTER TABLE `user_app_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_app_sessions_active_key_key` (`active_key`),
  ADD KEY `user_app_sessions_login_key_connected_at_idx` (`login_key`,`connected_at`),
  ADD KEY `user_app_sessions_ended_at_last_seen_at_idx` (`ended_at`,`last_seen_at`),
  ADD KEY `user_app_sessions_connected_at_id_idx` (`connected_at`,`id`);

--
-- Chỉ mục cho bảng `user_roles`
--
ALTER TABLE `user_roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_roles_user_id_role_id_key` (`user_id`,`role_id`),
  ADD KEY `user_roles_role_id_idx` (`role_id`);

--
-- Chỉ mục cho bảng `_prisma_migrations`
--
ALTER TABLE `_prisma_migrations`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT cho các bảng đã đổ
--

--
-- AUTO_INCREMENT cho bảng `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=261;

--
-- AUTO_INCREMENT cho bảng `items`
--
ALTER TABLE `items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=106;

--
-- AUTO_INCREMENT cho bảng `mixing_activity_templates`
--
ALTER TABLE `mixing_activity_templates`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT cho bảng `mixing_activity_template_stages`
--
ALTER TABLE `mixing_activity_template_stages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=55;

--
-- AUTO_INCREMENT cho bảng `mixing_activity_template_stage_steps`
--
ALTER TABLE `mixing_activity_template_stage_steps`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=56;

--
-- AUTO_INCREMENT cho bảng `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT cho bảng `production_orders`
--
ALTER TABLE `production_orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=67;

--
-- AUTO_INCREMENT cho bảng `production_order_hygiene_checks`
--
ALTER TABLE `production_order_hygiene_checks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT cho bảng `production_order_hygiene_check_photos`
--
ALTER TABLE `production_order_hygiene_check_photos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT cho bảng `production_order_materials`
--
ALTER TABLE `production_order_materials`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=167;

--
-- AUTO_INCREMENT cho bảng `production_order_mixing_records`
--
ALTER TABLE `production_order_mixing_records`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT cho bảng `production_order_mixing_stages`
--
ALTER TABLE `production_order_mixing_stages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT cho bảng `production_order_mixing_steps`
--
ALTER TABLE `production_order_mixing_steps`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=34;

--
-- AUTO_INCREMENT cho bảng `production_order_mixing_step_photos`
--
ALTER TABLE `production_order_mixing_step_photos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT cho bảng `production_order_weighing_photos`
--
ALTER TABLE `production_order_weighing_photos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=45;

--
-- AUTO_INCREMENT cho bảng `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT cho bảng `role_permissions`
--
ALTER TABLE `role_permissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT cho bảng `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=66;

--
-- AUTO_INCREMENT cho bảng `user_app_sessions`
--
ALTER TABLE `user_app_sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=159;

--
-- AUTO_INCREMENT cho bảng `user_roles`
--
ALTER TABLE `user_roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Các ràng buộc cho các bảng đã đổ
--

--
-- Các ràng buộc cho bảng `connection_logins`
--
ALTER TABLE `connection_logins`
  ADD CONSTRAINT `connection_logins_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `mixing_activity_templates`
--
ALTER TABLE `mixing_activity_templates`
  ADD CONSTRAINT `mixing_activity_templates_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `mixing_activity_template_stages`
--
ALTER TABLE `mixing_activity_template_stages`
  ADD CONSTRAINT `mixing_activity_template_stages_template_id_fkey` FOREIGN KEY (`template_id`) REFERENCES `mixing_activity_templates` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `mixing_activity_template_stage_steps`
--
ALTER TABLE `mixing_activity_template_stage_steps`
  ADD CONSTRAINT `mixing_activity_template_stage_steps_stage_id_fkey` FOREIGN KEY (`stage_id`) REFERENCES `mixing_activity_template_stages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_orders`
--
ALTER TABLE `production_orders`
  ADD CONSTRAINT `production_orders_creator_id_fkey` FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `production_orders_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_hygiene_checks`
--
ALTER TABLE `production_order_hygiene_checks`
  ADD CONSTRAINT `production_order_hygiene_checks_checker_id_fkey` FOREIGN KEY (`checker_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `production_order_hygiene_checks_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_hygiene_check_photos`
--
ALTER TABLE `production_order_hygiene_check_photos`
  ADD CONSTRAINT `production_order_hygiene_check_photos_hygiene_check_id_fkey` FOREIGN KEY (`hygiene_check_id`) REFERENCES `production_order_hygiene_checks` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_materials`
--
ALTER TABLE `production_order_materials`
  ADD CONSTRAINT `production_order_materials_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_mixing_records`
--
ALTER TABLE `production_order_mixing_records`
  ADD CONSTRAINT `production_order_mixing_records_completed_by_id_fkey` FOREIGN KEY (`completed_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `production_order_mixing_records_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `production_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_mixing_stages`
--
ALTER TABLE `production_order_mixing_stages`
  ADD CONSTRAINT `production_order_mixing_stages_record_id_fkey` FOREIGN KEY (`record_id`) REFERENCES `production_order_mixing_records` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_mixing_steps`
--
ALTER TABLE `production_order_mixing_steps`
  ADD CONSTRAINT `production_order_mixing_steps_stage_id_fkey` FOREIGN KEY (`stage_id`) REFERENCES `production_order_mixing_stages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_mixing_step_photos`
--
ALTER TABLE `production_order_mixing_step_photos`
  ADD CONSTRAINT `production_order_mixing_step_photos_step_id_fkey` FOREIGN KEY (`step_id`) REFERENCES `production_order_mixing_steps` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `production_order_weighing_photos`
--
ALTER TABLE `production_order_weighing_photos`
  ADD CONSTRAINT `production_order_weighing_photos_material_id_fkey` FOREIGN KEY (`material_id`) REFERENCES `production_order_materials` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `production_order_weighing_photos_photographer_id_fkey` FOREIGN KEY (`photographer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_department_fkey` FOREIGN KEY (`department`) REFERENCES `departments` (`name`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `user_app_sessions`
--
ALTER TABLE `user_app_sessions`
  ADD CONSTRAINT `user_app_sessions_login_key_fkey` FOREIGN KEY (`login_key`) REFERENCES `connection_logins` (`login_key`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `user_roles`
--
ALTER TABLE `user_roles`
  ADD CONSTRAINT `user_roles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
