import { newId } from './ids.js';
import { PHRASE_CATEGORIES } from '../data/categories.js';

export const MAX_PHRASE_LENGTH = 140;

export class PhraseService {
  constructor(db, clock) { this.db = db; this.clock = clock; }

  #validate({ text, category }) {
    const t = String(text || '').trim();
    if (!t) throw new Error('Escreva a frase.');
    if (t.length > MAX_PHRASE_LENGTH) throw new Error(`Máximo de ${MAX_PHRASE_LENGTH} caracteres.`);
    if (!PHRASE_CATEGORIES[category]) throw new Error('Escolha a categoria da frase.');
    return t;
  }

  async list() {
    const all = await this.db.getAll('custom_phrases');
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async create({ text, category }) {
    const now = this.clock.now().toISOString();
    const rec = { id: newId('phr'), text: this.#validate({ text, category }), category, createdAt: now, updatedAt: now };
    await this.db.add('custom_phrases', rec);
    return rec;
  }

  async update(id, { text, category }) {
    const cur = await this.db.get('custom_phrases', id);
    if (!cur) throw new Error('Frase não encontrada.');
    const rec = { ...cur, text: this.#validate({ text, category }), category, updatedAt: this.clock.now().toISOString() };
    await this.db.put('custom_phrases', rec);
    return rec;
  }

  remove(id) { return this.db.delete('custom_phrases', id); }
}
