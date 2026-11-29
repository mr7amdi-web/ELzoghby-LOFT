import test from 'node:test';
import assert from 'node:assert/strict';
const required = ['birds','foster','pairs','eggs','health','tasks','feed','finance'];
function unwrapBackup(raw) { const x = raw.data || raw; if (!x || typeof x !== 'object' || !required.every(k => Array.isArray(x[k]))) throw new Error('invalid backup'); return x; }
test('accepts versioned backup envelope', () => { const data = Object.fromEntries(required.map(k => [k, []])); assert.equal(unwrapBackup({app:'MY-LOFT',backupVersion:1,data}), data); });
test('accepts legacy raw database object', () => { const data = Object.fromEntries(required.map(k => [k, []])); assert.equal(unwrapBackup(data), data); });
test('rejects incomplete backup without accepting partial collections', () => { assert.throws(() => unwrapBackup({birds:[],pairs:[],eggs:[]}), /invalid backup/); });
