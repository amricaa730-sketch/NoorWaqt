export interface ZakatInput {
  cash: string | number;
  gold: string | number;
  silver: string | number;
  business: string | number;
  debts: string | number;
  nisab: string | number;
}

export interface ZakatResult {
  valid: boolean;
  errorKey?: 'invalid_number' | 'negative_value' | 'invalid_nisab';
  totalAssets: number;
  debts: number;
  netWealth: number;
  nisab: number;
  aboveNisab: boolean;
  zakatPayable: number;
}

export const SILVER_NISAB_GRAMS = 612.36;
export const GOLD_NISAB_GRAMS = 87.48;

function parseField(val: string | number): { ok: boolean; value: number; negative?: boolean } {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { ok: false, value: 0 };
    if (val < 0) return { ok: false, value: val, negative: true };
    return { ok: true, value: val };
  }
  const trimmed = val.trim();
  if (trimmed === '') return { ok: true, value: 0 };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return { ok: false, value: 0 };
  if (parsed < 0) return { ok: false, value: parsed, negative: true };
  return { ok: true, value: parsed };
}

export function calculateZakat(input: ZakatInput): ZakatResult {
  const fields = {
    cash: parseField(input.cash),
    gold: parseField(input.gold),
    silver: parseField(input.silver),
    business: parseField(input.business),
    debts: parseField(input.debts),
    nisab: parseField(input.nisab),
  };

  for (const field of Object.values(fields)) {
    if (!field.ok) {
      return {
        valid: false,
        errorKey: field.negative ? 'negative_value' : 'invalid_number',
        totalAssets: 0,
        debts: 0,
        netWealth: 0,
        nisab: 0,
        aboveNisab: false,
        zakatPayable: 0,
      };
    }
  }

  const totalAssets =
    fields.cash.value + fields.gold.value + fields.silver.value + fields.business.value;
  const debts = fields.debts.value;
  const nisab = fields.nisab.value;

  const netWealth = Math.max(0, totalAssets - debts);
  const aboveNisab = nisab > 0 && netWealth >= nisab;
  const zakatPayable = aboveNisab ? Math.round(netWealth * 0.025 * 100) / 100 : 0;

  return {
    valid: true,
    totalAssets,
    debts,
    netWealth,
    nisab,
    aboveNisab,
    zakatPayable,
  };
}
