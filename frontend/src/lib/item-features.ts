import { z } from "zod";

export const featuresSchema = z.array(z.object({
  key: z.string(),
  label: z.string(),
  kind: z.enum(["action", "section"]),
  section: z.string().nullable(),
  enabled: z.boolean(),
  required: z.boolean(),
  order: z.int32().nonnegative(),
}));

export type Feature = z.infer<typeof featuresSchema>[number];

export function selectedFeatures(features: Feature[], kind: Feature["kind"]) {
  return features.filter(f => f.kind === kind && f.enabled).sort((a, b) => a.order - b.order);
}
