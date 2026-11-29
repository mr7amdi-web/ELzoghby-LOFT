import { initDatabase, insertRecord, listRecords, uid } from './db.js';

// One-time migration helper for the existing MY - LOFT localStorage format.
// It is intentionally not auto-run: caller must obtain consent and create a backup first.
export async function migrateLegacyLocalStorage({ storage = localStorage, key = 'myloft-v1' } = {}) {
  await initDatabase();
  const raw = storage.getItem(key);
  if (!raw) return { migrated: false, reason: 'no-legacy-data' };
  const legacy = JSON.parse(raw);
  const required = ['birds','foster','pairs','eggs','health','tasks','feed','finance'];
  if (!legacy || !required.every(k => Array.isArray(legacy[k]))) throw new Error('Legacy data is incomplete');
  const existing = await listRecords('birds');
  if (existing.length) throw new Error('Target database is not empty; migration stopped to avoid overwriting records');
  const birdIds = new Map();
  const pairIds = new Map();
  const created = { birds: 0, pairs: 0, incubations: 0, health_records: 0, preventive_tasks: 0, feed_records: 0, finance_entries: 0 };
  for (const [category, rows] of [['main', legacy.birds], ['foster', legacy.foster]]) {
    for (const b of rows) {
      const id = b.id || uid('BIRD'); birdIds.set(b.id || `${category}:${b.name}:${b.ring||''}`, id);
      await insertRecord('birds', { id, bird_code: b.uid || uid('ELZ'), category, name: b.name || 'بدون اسم', ring_number: b.ring || null, sex: b.sex || null, breed: b.breed || null, hatch_date: b.dob || null, photo_uri: b.photo || null, status: b.status || 'active', notes: b.notes || null, created_at: b.createdAt || new Date().toISOString(), updated_at: new Date().toISOString() }); created.birds++;
    }
  }
  for (const p of legacy.pairs) {
    const id = p.id || uid('PAIR'); pairIds.set(p.id || p.name, id);
    await insertRecord('pairs', { id, name: p.name || 'زوج', male_id: birdIds.get(p.maleId) || null, female_id: birdIds.get(p.femaleId) || null, box_number: p.box || null, start_date: p.date || null, status: 'active', created_at: p.createdAt || new Date().toISOString(), updated_at: new Date().toISOString() }); created.pairs++;
  }
  for (const e of legacy.eggs) {
    await insertRecord('incubations', { id: e.id || uid('INC'), source_pair_id: pairIds.get(e.sourcePairId) || null, foster_pair_id: pairIds.get(e.fosterPairId) || null, egg1_date: e.egg1, egg2_date: e.egg2 || null, incubation_start: e.incubationStart || null, expected_hatch_date: e.hatchDue || null, egg_count: 2, hatched_count: Number(e.hatchedCount || 0), box_number: e.box || null, status: 'active', notes: e.notes || null, created_at: e.createdAt || new Date().toISOString(), updated_at: new Date().toISOString() }); created.incubations++;
  }
  // Legacy medical/feeding/finance schemas are not normalized enough to migrate safely
  // without user review; return them for a reviewed follow-up rather than guessing fields.
  return { migrated: true, created, reviewRequired: { health: legacy.health, tasks: legacy.tasks, feed: legacy.feed, finance: legacy.finance }, message: 'Bird, pair and incubation records migrated. Remaining legacy sections require field review.' };
}
