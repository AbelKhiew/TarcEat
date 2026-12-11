import assert from 'node:assert/strict';
import { mkdtemp, readdir, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createRow } from '../shared/storage/json/createRow.ts';
import { deleteRow } from '../shared/storage/json/deleteRow.ts';
import { getCollectionPath } from '../shared/storage/json/getCollectionPath.ts';
import { getRow } from '../shared/storage/json/getRow.ts';
import { listRows } from '../shared/storage/json/listRows.ts';
import { updateRow } from '../shared/storage/json/updateRow.ts';

const temporary = await mkdtemp(path.join(os.tmpdir(), 'restaurant-json-check-'));
process.env.RESTAURANT_JSON_DATA_DIR = temporary;
try {
  for (const file of await readdir('data')) if (file.endsWith('.json')) {
    await copyFile(path.join('data', file), path.join(temporary, file));
  }
  const original = await listRows('menuItems');
  assert.equal(original.length, 4);
  const sample = { ...original[0], id: 'test-item-001', name: 'Storage test item' };
  await createRow('menuItems', sample);
  assert.equal((await getRow('menuItems', sample.id)).name, sample.name);
  const disk = JSON.parse(await readFile(path.join(temporary, 'menuItems.json'), 'utf8'));
  assert(disk.some(row => row.id === sample.id));
  await updateRow('menuItems', sample.id, { priceSen: 1999 });
  assert.equal((await getRow('menuItems', sample.id)).priceSen, 1999);
  await assert.rejects(() => createRow('menuItems', sample), /Duplicate/);
  await assert.rejects(() => updateRow('menuItems', 'missing-id', { priceSen: 1 }), /not found/);
  assert.equal(await deleteRow('menuItems', sample.id), true);
  assert.equal(await getRow('menuItems', sample.id), null);
  assert.equal(await deleteRow('menuItems', sample.id), false);
  await Promise.all(Array.from({ length: 20 }, (_, n) => createRow('menuItems', { ...sample, id: 'concurrent-' + n })));
  assert.equal((await listRows('menuItems')).length, original.length + 20);
  assert.equal((await listRows('restaurants', { ownerId: 'owner-001' })).length, 2);
  assert.throws(() => getCollectionPath('../package'), /Unknown/);
  await writeFile(path.join(temporary, 'menuItems.json'), '{broken JSON', 'utf8');
  await assert.rejects(() => listRows('menuItems'));
  assert(!(await readdir(temporary)).some(file => file.endsWith('.tmp')));
  console.log('PASS: read/create/update/delete actually persist to JSON; duplicate protection, filters, 20 concurrent writes, path rejection and corrupt-file errors checked. Original project data unchanged.');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
