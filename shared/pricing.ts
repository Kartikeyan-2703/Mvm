import { parsePaise } from './listingValidation.ts';

export function calculatePrice(owner: number, type: string, commission: string, override = '') {
  const units = parsePaise(commission);
  if (units === null || !Number.isSafeInteger(owner) || owner < 0 || !['percent', 'fixed'].includes(type))
    return null;
  const fee = type === 'percent' ? (BigInt(owner) * BigInt(units) + 5000n) / 10000n : BigInt(units);
  const calculated = owner + Number(fee);
  const final = override ? parsePaise(override) : calculated;
  return Number.isSafeInteger(calculated) && final !== null ? { calculated, final, units } : null;
}
