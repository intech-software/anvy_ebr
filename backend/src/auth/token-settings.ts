export function tokenLifetime(value: string | undefined, fallback: number) {
  const seconds = Number(value);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : fallback;
}
