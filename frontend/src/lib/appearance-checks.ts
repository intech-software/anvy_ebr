import { z } from "zod";

const tabletRequirement = [
  "- Tần suất kiểm tra: 60 phút/lần.",
  "- Hình thức: viên đều, không sứt cạnh, không bong mặt, không tách lớp, không xước.",
  "- Màu sắc: màu sắc viên đồng nhất, không có chấm trên viên.",
].join("\n");

const packagingRequirement = (unit: "vỉ" | "túi") => [
  "- Tần suất kiểm tra: 60 phút/lần.",
  `- Hình thức: ${unit} nguyên vẹn, không móp méo, không rách, không hở mép hàn, không dính bẩn.`,
  "- Màu sắc: màu sắc đồng nhất, không lem màu, không có vết bẩn hoặc bất thường về màu sắc.",
].join("\n");

export const appearanceKinds = {
  DATE_PRINT: { label: "Theo dõi in date", subject: "in date", unit: "", requirement: "" },
  TABLET: { label: "Viên nén", subject: "hình thức viên nén", unit: "Viên", requirement: tabletRequirement },
  FILM_COATED_TABLET: {
    label: "Viên bao phim",
    subject: "cảm quan viên bao phim",
    unit: "Viên",
    requirement: "Đánh giá cảm quan 10 viên bao phim theo tiêu chuẩn của sản phẩm.",
  },
  BLISTER: { label: "Vỉ", subject: "hình thức vỉ", unit: "Vỉ", requirement: packagingRequirement("vỉ") },
  BAG: { label: "Túi", subject: "cảm quan túi", unit: "Túi", requirement: packagingRequirement("túi") },
  BOTTLE: {
    label: "Chai",
    subject: "cảm quan chai",
    unit: "Chai",
    requirement: [
      "- Tần suất kiểm tra: 60 phút/lần.",
      "- Hình thức: chai tròn đều, không trầy xước, không móp méo hoặc biến dạng, gioăng không bị đứt.",
      "- Màu sắc: đồng nhất, không có vết bẩn hoặc chấm đen.",
    ].join("\n"),
  },
  AMPOULE: {
    label: "Ống",
    subject: "cảm quan ống",
    unit: "Ống",
    requirement: [
      "- Tần suất kiểm tra: 30 phút/lần.",
      "- Hình thức: vỉ không bị cắt lệch, ống không bẩn, không dính dịch, ngày in rõ ràng.",
      "- Khả năng bẻ ống: ống bẻ được rời hẳn.",
    ].join("\n"),
  },
} as const;
export type AppearanceKind = keyof typeof appearanceKinds;

export const appearanceStatuses = { PASS: "Đạt", FAIL: "Không đạt" } as const;

export const appearanceUnitKeys = [
  "unit_1_result",
  "unit_2_result",
  "unit_3_result",
  "unit_4_result",
  "unit_5_result",
  "unit_6_result",
  "unit_7_result",
  "unit_8_result",
  "unit_9_result",
  "unit_10_result",
] as const;

const appearanceResult = z.enum(["PASS", "FAIL"]).nullable();

export const appearanceCheckSchema = z.object({
  id: z.int32().positive(),
  kind: z.enum(["TABLET", "BLISTER", "FILM_COATED_TABLET", "BAG", "BOTTLE", "AMPOULE", "DATE_PRINT"]),
  requirement: z.string().nullish(),
  status: appearanceResult,
  unit_1_result: appearanceResult,
  unit_2_result: appearanceResult,
  unit_3_result: appearanceResult,
  unit_4_result: appearanceResult,
  unit_5_result: appearanceResult,
  unit_6_result: appearanceResult,
  unit_7_result: appearanceResult,
  unit_8_result: appearanceResult,
  unit_9_result: appearanceResult,
  unit_10_result: appearanceResult,
  checker_name: z.string(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
  photos: z.array(z.object({ id: z.int32().positive() })),
});

export type AppearanceCheck = z.infer<typeof appearanceCheckSchema>;
export const appearanceChecksSchema = z.array(appearanceCheckSchema);

export function appearanceUnits(kind: AppearanceKind, check?: AppearanceCheck) {
  const limit = ["BLISTER", "BAG", "BOTTLE", "AMPOULE"].includes(kind) ? 4 : 10;
  return appearanceUnitKeys
    .map((key, index) => ({ key, number: index + 1 }))
    .filter(({ key, number }) => number <= limit || check?.[key] != null);
}

export function appearanceChecksPath(orderId: number) {
  return `/${orderId}/appearance-checks` as const;
}

export const appearanceIdSchema = z.int32().positive();
