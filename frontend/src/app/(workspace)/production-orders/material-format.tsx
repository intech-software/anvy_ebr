const numberFormatter = new Intl.NumberFormat("vi-VN");

export function formatBatchSize(value: string) {
  const [integer, fraction] = value.split(".");
  const whole = numberFormatter.format(BigInt(integer));
  if (!fraction) return whole;
  return `${integer === "-0" ? "-" : ""}${whole},${fraction}`;
}

export function OrderDate({ value }: { value: string | null }) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return <time dateTime={value}>{day}/{month}/{year}</time>;
}
