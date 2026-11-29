import { db } from 'sdk';
import { eq, sql } from 'sdk/db';
import { settings } from '../schema.js';

// Afghanistan only: prices are stored and shown in Afghani (AFN).
export const CURRENCIES = ['AFN'];

// Values used when a key has not been saved yet.
export const DEFAULTS = {
  admin_tg_id: 7566522940,
  shop_name: '',
  support_text: '',
  shipping_fee: 0, // Afghani
  default_currency: 'AFN',
  toman_per_afn: null, // not used any more (kept so old saved settings do not break)
  webapp_url: null, // https URL of the Mini App (set with /seturl or in the admin settings)
  pay_irt: null, // not used any more
  pay_afn: null, // { number, holder, bank?, note? }
  slides: [], // max 10
  promos: [], // max 2
  hero_stats: null, // [{ value, label }], max 6
  storage_chat_id: null,
  shop_chat_id: null,
  pending_action: null,
};

// Keys the admin may read and write from the Mini App (adminGetSettings / adminSaveSettings).
export const EDITABLE_KEYS = [
  'shop_name',
  'support_text',
  'shipping_fee',
  'default_currency',
  'toman_per_afn',
  'webapp_url',
  'pay_irt',
  'pay_afn',
  'slides',
  'promos',
  'hero_stats',
];

export async function getSetting(key) {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get();
  if (row && row.value !== undefined && row.value !== null) return row.value;
  return Object.hasOwn(DEFAULTS, key) ? DEFAULTS[key] : null;
}

export async function getSettings() {
  const rows = await db.select().from(settings).all();
  const out = { ...DEFAULTS };
  for (const r of rows) {
    if (r.value !== undefined && r.value !== null) out[r.key] = r.value;
  }
  return out;
}

export async function setSetting(key, value) {
  await db
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } })
    .run();
  return value;
}

export async function getAdminId() {
  return Number(await getSetting('admin_tg_id'));
}

// Afghanistan only: every value maps to AFN (old clients that still send 'IRT' keep working).
export function normalizeCurrency() {
  return 'AFN';
}

// Old exchange rate (kept for old rows). Prices no longer use it.
export async function getRate() {
  const rate = Number(await getSetting('toman_per_afn'));
  return rate > 0 ? rate : null;
}

// Money = { irt, afn }. The base price is already Afghani, so both keys hold the same number.
// (The extra argument is ignored; it only exists so older callers keep working.)
export function toMoney(price) {
  const n = Math.round(Number(price) || 0);
  return { irt: n, afn: n };
}

// Returns a sync converter: const money = await getMoneyConverter(); money(price)
export async function getMoneyConverter() {
  return (price) => toMoney(price);
}

// Where the customer must pay (Afghani only).
export async function getPayInfo() {
  return getSetting('pay_afn');
}
