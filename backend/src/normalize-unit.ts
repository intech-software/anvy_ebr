export function normalizeUnit(value: string) {
  return value.normalize('NFC').toLowerCase() === 'lọ' ? 'Chai' : value;
}
