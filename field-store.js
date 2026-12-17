/* Device-local survey drafts only. Separate from visitor data and the central register. */
(() => {
  'use strict';
  const format = 'tbg-dala-1', dbName = 'tbg-garden-notebook-v1';
  const MiB = 1024 * 1024, maxBackup = 64 * MiB, jpegPrefix = 'data:image/jpeg;base64,';
  const error = code => Object.assign(new Error(code), {code});
  function check(ok, code = 'invalid') { if (!ok) throw error(code); }
  function shape(obj, keys) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj) &&
      Object.keys(obj).length === keys.length && keys.every(k => Object.prototype.hasOwnProperty.call(obj, k)));
  }
  function text(value, max, optional = false) {
    check(typeof value === 'string' && value.length <= max &&
      !/[<>\x00-\x09\x0b-\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(value));
    check(optional || (value.trim() && !/[\n\r]/.test(value)));
    return value.trim();
  }
  const stamp = n => Number.isFinite(n) && n > 0 && n <= 8640000000000000;
  function point(x) {
    shape(x, ['p', 'a', 't', 'source']);
    const {p, a, t, source} = x;
    check(Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
      p[0] >= 69.3097 && p[0] <= 69.3238 && p[1] >= 41.3375 && p[1] <= 41.3508 && stamp(t));
    check(source === 'map' ? a === null : source === 'gps' && Number.isFinite(a) && a > 0 && a <= 20);
    return {p: [...p], a, t, source};
  }
  function distance([lon, lat], [x, y]) {
    const rad = Math.PI / 180;
    const h = Math.sin((y - lat) * rad / 2) ** 2 + Math.cos(lat * rad) *
      Math.cos(y * rad) * Math.sin((x - lon) * rad / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  }
  // Backups only accept bounded JPEGs, without EXIF, comments or embedded objects.
  function checkPhoto(url) {
    check(typeof url === 'string' && url.length < 4 * MiB && url.startsWith(jpegPrefix), 'photo');
    const encoded = url.slice(jpegPrefix.length);
    let bytes;
    try { bytes = atob(encoded); } catch { throw error('photo'); }
    check(btoa(bytes) === encoded && bytes.startsWith('\xff\xd8') && bytes.endsWith('\xff\xd9'), 'photo');
    const u16 = i => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
    let dimensions = false;
    for (let i = 2; i + 4 < bytes.length;) {
      const tag = u16(i), size = u16(i + 2);
      check(size >= 2 && i + 2 + size < bytes.length, 'photo');
      if (tag === 0xffda && dimensions) return;
      check([0xffe0, 0xffe2, 0xffdb, 0xffc0, 0xffc2, 0xffc4, 0xffdd].includes(tag), 'photo');
      if (tag === 0xffc0 || tag === 0xffc2) {
        check(!dimensions && size >= 8 && u16(i+5) > 0 && u16(i+7) > 0 &&
          u16(i+5) <= 1300 && u16(i+7) <= 1300, 'photo');
        dimensions = true;
      }
      i += size + 2;
    }
    throw error('photo');
  }
  function normalize(r) {
    shape(r, ['id', 'name', 'inv', 'tree', 'view', 'side', 'note', 'photo', 'updated', 'qr']);
    const {id, side, updated, qr} = r;
    check(typeof id === 'string' && /^[a-z0-9_.:-]{1,96}$/i.test(id) && stamp(updated) &&
      ['left','right','ahead','unknown'].includes(side) && typeof qr === 'boolean');
    const tree = point(r.tree), view = point(r.view);
    check(distance(tree.p, view.p) <= 100, 'distance');
    if (r.photo !== '') checkPhoto(r.photo);
    return {id, name:text(r.name, 100), inv:text(r.inv, 48), tree, view,
      side, note:text(r.note, 280, true), photo:r.photo, updated, qr};
  }
  const key = r => r.inv.normalize('NFKC').toUpperCase();
  function validate(rows) {
    check(Array.isArray(rows));
    check(rows.length <= 10000, 'size');
    const ids = new Set(), invs = new Set();
    return rows.map(row => {
      const r = normalize(row);
      check(!ids.has(r.id), 'conflict');
      check(!invs.has(key(r)), 'duplicate');
      ids.add(r.id);
      invs.add(key(r));
      return r;
    });
  }
  function backup(records) {
    check(records.length <= 10000, 'size');
    const blob = new Blob([JSON.stringify({format, records})], {type:'application/json'});
    check(blob.size <= maxBackup, 'size');
    return blob;
  }
  async function image(src) {
    const img = new Image();
    img.src = src;
    try { await img.decode(); } catch { throw error('photo'); }
    return img;
  }
  async function photo(file) {
    check(file instanceof Blob && file.size > 0, 'photo');
    check(file.size <= 25 * MiB, 'size');
    const header = String.fromCharCode(...new Uint8Array(await file.slice(0,12).arrayBuffer()));
    const type = header.startsWith('\xff\xd8\xff') ? 'image/jpeg' :
      header.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png' :
      header.startsWith('RIFF') && header.endsWith('WEBP') ? 'image/webp' : '';
    check(type && (!file.type || file.type === type), 'photo');
    const url = URL.createObjectURL(file.slice(0, file.size, type));
    try {
      const img = await image(url);
      const w = img.naturalWidth, h = img.naturalHeight;
      const scale = Math.min(1, 1300 / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      check(ctx, 'photo');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL('image/jpeg', .8);
      checkPhoto(jpeg);
      return jpeg;
    } finally { URL.revokeObjectURL(url); }
  }
  async function read(file) {
    check(file instanceof Blob && file.size > 0);
    check(file.size <= maxBackup, 'size');
    let obj;
    try { obj = JSON.parse(await file.text()); } catch { throw error('invalid'); }
    shape(obj, ['format', 'records']);
    check(obj.format === format);
    const rows = validate(obj.records);
    for (const r of rows) if (r.photo) await image(r.photo);
    return rows;
  }
  function download(records) {
    const blob = backup(validate(records));
    const a = document.createElement('a'), now = new Date();
    const day = new Date(now.getTime() - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    a.href = URL.createObjectURL(blob);
    a.download = 'tbg-dala-' + day + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  // Run conflict checks and writes in one transaction, including across tabs.
  function transaction(write, apply) {
    return new Promise((resolve, reject) => {
      const fail = () => reject(error('storage'));
      let open;
      try { open = indexedDB.open(dbName, 1); } catch { return fail(); }
      open.onerror = fail;
      open.onupgradeneeded = () => open.result.createObjectStore('plants', {keyPath:'id'});
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction('plants', write ? 'readwrite' : 'readonly');
          const store = tx.objectStore('plants'), query = store.getAll();
          let result, reason;
          tx.oncomplete = () => resolve(result);
          tx.onabort = () => reject(reason || error('storage'));
          query.onsuccess = () => {
            try { result = apply(store, query.result); }
            catch (err) { reason = err; tx.abort(); }
          };
        } catch { fail(); }
        finally { db.close(); }
      };
    });
  }
  const list = () => transaction(false, (_, rows) => rows.sort((a, b) => b.updated - a.updated));
  const remove = id => transaction(true, store => { store.delete(id); });
  async function save(record) {
    const row = normalize(record);
    return transaction(true, (store, rows) => {
      const others = rows.filter(r => r.id !== row.id);
      check(!others.some(r => key(r) === key(row)), 'duplicate');
      backup([...others, row]);
      store.put(row);
      return row;
    });
  }
  async function merge(records) {
    const incoming = validate(records);
    return transaction(true, (store, rows) => {
      const existing = new Map(rows.map(r => [r.id, r])), invs = new Set(rows.map(key));
      const fresh = incoming.filter(r => {
        if (existing.has(r.id)) {
          check(JSON.stringify(existing.get(r.id)) === JSON.stringify(r), 'conflict');
          return false;
        }
        check(!invs.has(key(r)), 'duplicate');
        return true;
      });
      backup(rows.concat(fresh));
      for (const r of fresh) store.add(r);
      return fresh.length;
    });
  }
  window.GardenNotebook = Object.freeze({list, save, remove, download, read, merge, photo});
})();
