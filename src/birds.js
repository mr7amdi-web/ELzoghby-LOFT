import { insertRecord, listRecords, deleteRecord, uid } from './db.js';

// Separate main and foster records; biological and foster parents are distinct.
export async function addBird(input) {
  if (!input.name?.trim()) throw new Error('اسم الحمامة مطلوب');
  if (!['main','foster'].includes(input.category)) throw new Error('نوع السجل غير صحيح');
  return insertRecord('birds', {
    bird_code: input.bird_code || uid('ELZ'), category: input.category,
    name: input.name.trim(), ring_number: input.ring_number || null,
    sex: input.sex || 'unknown', breed: input.breed || null,
    hatch_date: input.hatch_date || null,
    father_id: input.father_id || null, mother_id: input.mother_id || null,
    foster_father_id: input.foster_father_id || null, foster_mother_id: input.foster_mother_id || null,
    photo_uri: input.photo_uri || null, purchase_price: input.purchase_price ?? null,
    estimated_value: input.estimated_value ?? null, status: 'active', notes: input.notes || null
  });
}
export const getMainBirds = () => listRecords('birds', { category: 'main', orderBy: 'name' });
export const getFosterBirds = () => listRecords('birds', { category: 'foster', orderBy: 'name' });
export const removeBird = id => deleteRecord('birds', id);
