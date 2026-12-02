import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPhrase } from '../src/domain/phrases/phrase-selector.js';
import { SYSTEM_PHRASES } from '../src/data/phrases/system-phrases.js';
import { seeded } from './helpers.js';

const custom = [
  { id: 'a', text: 'Condenados!', category: 'condemnation' },
  { id: 'b', text: 'Livres!', category: 'release' },
  { id: 'c', text: 'Tanto faz.', category: 'any' },
];

test('restringe frases conforme o resultado', () => {
  const rng = seeded(1);
  for (let i = 0; i < 200; i++) {
    const p = selectPhrase({ verdict: 'LIBERADOS', systemPhrases: SYSTEM_PHRASES, customPhrases: custom, rng });
    if (p.source === 'custom') assert.ok(['custom:b', 'custom:c'].includes(p.id));
    else assert.ok(SYSTEM_PHRASES.find((s) => s.id === p.id).verdict === 'LIBERADOS');
  }
});

test('não repete dentro da janela e alterna sistema/casal', () => {
  const rng = seeded(2);
  const recent = [];
  let last = null;
  for (let i = 0; i < 60; i++) {
    const p = selectPhrase({ verdict: 'NAO_MERECEM', systemPhrases: SYSTEM_PHRASES, customPhrases: custom, recent, lastSource: last, rng });
    assert.ok(!recent.slice(0, 5).includes(p.id), 'repetiu cedo demais');
    const customFree = ['custom:a', 'custom:c'].some((id) => !recent.slice(0, 5).includes(id));
    if (last === 'system' && customFree) assert.equal(p.source, 'custom', 'deveria alternar');
    if (last === 'custom') assert.equal(p.source, 'system', 'deveria alternar');
    recent.unshift(p.id);
    last = p.source;
  }
});

test('repete quando esgota alternativas', () => {
  const p = selectPhrase({ verdict: 'LIBERADOS', systemPhrases: [], customPhrases: [custom[1]], recent: ['custom:b'] });
  assert.equal(p.id, 'custom:b');
});
