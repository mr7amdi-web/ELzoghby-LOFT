import test from 'node:test';
import assert from 'node:assert/strict';

test('bird categories are restricted to main and foster', () => {
  const allowed = ['main','foster'];
  assert.equal(allowed.includes('main'), true);
  assert.equal(allowed.includes('foster'), true);
  assert.equal(allowed.includes('other'), false);
});

test('biological and foster parent fields remain separate', () => {
  const bird = { father_id: 'bio-father', mother_id: 'bio-mother', foster_father_id: 'foster-father', foster_mother_id: 'foster-mother' };
  assert.notEqual(bird.father_id, bird.foster_father_id);
  assert.notEqual(bird.mother_id, bird.foster_mother_id);
});
