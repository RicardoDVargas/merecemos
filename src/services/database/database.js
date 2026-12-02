// Camada de persistência IndexedDB, com migrações versionadas.
export const DB_NAME = 'merecemos';
export const DB_VERSION = 1;

/** Cada migração leva o banco da versão (n-1) para n. Nunca editar migrações publicadas: adicionar novas. */
export const MIGRATIONS = {
  1(db) {
    const j = db.createObjectStore('judgments', { keyPath: 'id' });
    j.createIndex('localDate', 'localDate', { unique: true }); // no máximo um julgamento por data
    const t = db.createObjectStore('temptations', { keyPath: 'id' });
    t.createIndex('localDate', 'localDate');
    t.createIndex('occurredAt', 'occurredAt');
    const a = db.createObjectStore('temptation_audit', { keyPath: 'id' });
    a.createIndex('temptationId', 'temptationId');
    db.createObjectStore('custom_phrases', { keyPath: 'id' });
    db.createObjectStore('settings', { keyPath: 'id' });
    db.createObjectStore('rules_versions', { keyPath: 'version' });
    const b = db.createObjectStore('backups', { keyPath: 'id' });
    b.createIndex('createdAt', 'createdAt');
  },
};

const req = (r) => new Promise((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});

export class Database {
  constructor(raw) { this.raw = raw; }

  /**
   * Executa fn dentro de UMA transação. fn recebe { storeName: IDBObjectStore } e pode
   * retornar um valor (ou promessa de requisições). Resolve só quando a transação completa.
   */
  tx(storeNames, mode, fn) {
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];
    return new Promise((resolve, reject) => {
      const t = this.raw.transaction(names, mode);
      const stores = Object.fromEntries(names.map((n) => [n, t.objectStore(n)]));
      let result;
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Transação abortada'));
      Promise.resolve()
        .then(() => fn(stores, t))
        .then((r) => { result = r; })
        .catch((e) => { try { t.abort(); } catch { /* já finalizada */ } reject(e); });
    });
  }

  get(store, key) { return this.tx(store, 'readonly', (s) => req(s[store].get(key))); }
  getAll(store) { return this.tx(store, 'readonly', (s) => req(s[store].getAll())); }
  getByIndex(store, index, value) { return this.tx(store, 'readonly', (s) => req(s[store].index(index).get(value))); }
  getAllByIndex(store, index, query) { return this.tx(store, 'readonly', (s) => req(s[store].index(index).getAll(query))); }
  put(store, value) { return this.tx(store, 'readwrite', (s) => req(s[store].put(value))); }
  add(store, value) { return this.tx(store, 'readwrite', (s) => req(s[store].add(value))); }
  delete(store, key) { return this.tx(store, 'readwrite', (s) => req(s[store].delete(key))); }
  close() { this.raw.close(); }
}

export { req as idbRequest };

export function openDatabase({ name = DB_NAME, idb = globalThis.indexedDB } = {}) {
  if (!idb) return Promise.reject(new Error('IndexedDB indisponível neste navegador.'));
  return new Promise((resolve, reject) => {
    const r = idb.open(name, DB_VERSION);
    r.onupgradeneeded = (e) => {
      const db = r.result;
      for (let v = e.oldVersion + 1; v <= DB_VERSION; v++) MIGRATIONS[v](db, r.transaction);
    };
    r.onsuccess = () => {
      const db = r.result;
      // Outra aba abriu versão mais nova: fecha para não bloquear a migração.
      db.onversionchange = () => db.close();
      resolve(new Database(db));
    };
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('Feche outras abas do MERECEMOS? para atualizar o banco de dados.'));
  });
}
