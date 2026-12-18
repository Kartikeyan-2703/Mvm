// Commercial terms are read-only during owner corrections.
export const lockedTerms = [
  'deposit_paise',
  'negotiable',
  'taxes',
  'setup_paise',
  'other_charges',
  'delivery',
  'delivery_charge',
  'delivery_paise',
];
export function lockedField(path: string) {
  return lockedTerms.some((key) => path === 'vehicle.' + key);
}
