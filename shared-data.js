/* Shared, public-only data source for desktop, catalogue and Android.
 * Never reads staff tables or auth/session storage. Public RPCs enforce the
 * publication boundary in PostgreSQL. GPS stays on the user's device. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.GardenData = api.create(root);
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  const PROJECT = 'https://kiravyopkjjtxqkioyes.supabase.co';
  const REF = 'kiravyopkjjtxqkioyes';
  const CACHE_KEY = 'tbg-public-data-v1-' + REF;
  const CONFIG_KEY = 'tbg-v30-supabase-public-config';
  const PAGE_SIZE = 250;
  const MAX_PAGES = 400;
  const EXTRA = ['age','health','planted','sector','height','dbh'];
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const clean = (v, limit=500) => (typeof v === 'string' || typeof v === 'number') ?
    String(v).slice(0,limit).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim() : '';
  function coordinate(v, limit) {
    if (!['number','string'].includes(typeof v) || String(v).trim() === '') return null;
    const n = Number(v);
    return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
  }
  function validPhoto(v) {
    if (typeof v !== 'string' || v.length > 600000) return false;
    if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)) return true;
    try {
      const u = new URL(v);
      return u.href === v && !/[\s<>"'\\]/.test(v) && u.origin === PROJECT && !u.username && !u.password &&
        u.pathname.startsWith('/storage/v1/object/public/') && !u.hash && !u.search;
    } catch { return false; }
  }
  function validPublicKey(key) {
    if (typeof key !== 'string' || key.length > 2048) return false;
    if (/^sb_publishable_[A-Za-z0-9_-]{16,256}$/.test(key)) return true;
    if (!/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false;
    try {
      const p = JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      return p.role === 'anon' && p.ref === REF;
    } catch { return false; }
  }
  function normalizePlant(raw) {
    if (!raw || typeof raw !== 'object' || !UUID.test(raw.id || '')) return null;
    const name = clean(raw.scientific_name ?? raw.name,180);
    const uzName = clean(raw.uzbek_name ?? raw.uzName,180);
    if (!name && !uzName) return null;
    let lat = coordinate(raw.latitude ?? raw.lat,90), lng = coordinate(raw.longitude ?? raw.lng,180);
    // A partial/invalid coordinate never becomes an artificial (0, 0) marker.
    if (lat === null || lng === null) lat = lng = null;
    const extra = raw.botanical_extra && typeof raw.botanical_extra === 'object' ? raw.botanical_extra : raw;
    const photo = raw.photo_url ?? raw.photo;
    const description = clean(raw.description ?? raw.note,4000);
    const plant = {id:raw.id.toLowerCase(), name:name || uzName, uzName,
      family:clean(raw.family,160), kind:clean(raw.plant_kind ?? raw.kind,50) || 'Daraxt',
      lat,lng, inv:clean(raw.inventory_code ?? raw.inv,100), photo:validPhoto(photo) ? photo : '',
      description, note:description};
    EXTRA.forEach(k => { plant[k] = clean(extra[k], k === 'sector' ? 160 : 120); });
    return Object.freeze(plant);
  }
  function normalizeCatalog(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.products)) throw new Error('catalog-format');
    const contact = raw.settings || {}, phone = clean(contact.phone,40), telegram = clean(contact.telegram,100).replace(/^@/,'');
    const seen = new Set(), products = [];
    for (const p of raw.products) {
      if (!p || !UUID.test(p.id || '') || seen.has(p.id.toLowerCase()) || p.active !== true) continue;
      if (![p.price,p.stock].every(v=>['number','string'].includes(typeof v) && String(v).trim()!=='')) continue;
      const name=clean(p.name,120), price=Number(p.price), stock=Number(p.stock);
      if (!name || !Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(stock) || stock < 0) continue;
      seen.add(p.id.toLowerCase());
      products.push(Object.freeze({id:p.id.toLowerCase(),name,latin:clean(p.latin,140),category:clean(p.category,70) || 'Boshqa',
        sku:clean(p.sku,50),price,stock,size:clean(p.size,90),description:clean(p.description,600),
        image:validPhoto(p.image) ? p.image : '',active:true}));
    }
    products.sort((a,b) => a.id.localeCompare(b.id));
    return Object.freeze({version:'1', publishedAt:clean(raw.publishedAt,40),
      settings:Object.freeze({phone:/^\+?[0-9 ()-]+$/.test(phone) && /^\d{9,15}$/.test(phone.replace(/\D/g,'')) ? phone : '',
        telegram:/^[A-Za-z0-9_]{5,32}$/.test(telegram) ? telegram : ''}), products:Object.freeze(products)});
  }
  const emptyCatalog = () => ({version:'1',publishedAt:'',settings:{phone:'',telegram:''},products:[]});
  function create(env) {
    const storage = (() => { try { return env.localStorage; } catch { return null; } })();
    const read = key => { try { return JSON.parse(storage?.getItem(key) || 'null'); } catch { return null; } };
    const saved = read(CONFIG_KEY);
    const bundle = env.GARDEN_PUBLIC_CONFIG || {};
    let publicKey = validPublicKey(bundle.publicKey) ? bundle.publicKey :
      saved?.url === PROJECT && validPublicKey(saved.key) ? saved.key : '';
    let state = {plants:[],catalog:emptyCatalog(),status:publicKey ? 'loading' : 'unconfigured',updatedAt:null,error:'',errorKind:'',revision:0};
    let signature='', epoch=0, running=null, started=false, interval=null, controller=null;
    const listeners=new Set();
    const cached=read(CACHE_KEY);
    if (cached?.version === 1 && cached.project === REF && Array.isArray(cached.plants) && Number.isFinite(Date.parse(cached.updatedAt))) {
      try {
        const plants=Object.freeze(cached.plants.map(normalizePlant).filter(Boolean));
        const catalog=normalizeCatalog(cached.catalog);
        state={...state,plants,catalog,updatedAt:cached.updatedAt,status:publicKey ? 'cached' : 'unconfigured',revision:1};
        signature=JSON.stringify({plants,catalog});
      } catch { /* An invalid public cache is ignored; it is not an empty server response. */ }
    }
    function emit() { for (const fn of listeners) { try { fn(state); } catch (e) { env.console?.error('GardenData subscriber',e); } } }
    function set(patch) { state={...state,...patch}; emit(); }
    async function rpc(name, body, signal, key) {
      const headers={'apikey':key,'Content-Type':'application/json','Accept':'application/json'};
      if (key.startsWith('eyJ')) headers.Authorization='Bearer '+key;
      let response;
      try {
        response=await env.fetch(PROJECT+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),
          cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
      } catch { throw new Error('network'); }
      if (!response.ok) {
        let code=''; try { code=(await response.json())?.code || ''; } catch {}
        const e=new Error('rpc'); e.http=response.status; e.code=code; throw e;
      }
      return response.json();
    }
    async function allPlants(signal,key) {
      let after=null;
      const rows=[], seen=new Set();
      for (let page=0;page<MAX_PAGES;page++) {
        const batch=await rpc('tbg_public_plants_v1',{p_after:after,p_limit:PAGE_SIZE},signal,key);
        if (!Array.isArray(batch) || batch.length>PAGE_SIZE) throw new Error('plant-format');
        let last=after;
        for (const row of batch) {
          if (!UUID.test(row?.id || '') || seen.has(row.id.toLowerCase()) || (last && row.id.toLowerCase()<=last)) throw new Error('plant-pagination');
          last=row.id.toLowerCase(); seen.add(last);
          const normalized=normalizePlant(row);
          if (!normalized) throw new Error('plant-format');
          rows.push(normalized);
        }
        if (batch.length<PAGE_SIZE) return Object.freeze(rows);
        after=last;
      }
      throw new Error('plant-limit');
    }
    function failure(error) {
      if (error?.http===401 || error?.http===403 || error?.code==='42501')
        return {errorKind:'denied',error:'Umumiy bazaga ulanishga ruxsat berilmadi. Administrator ulanish sozlamalarini tekshirishi kerak.'};
      if (error?.code==='PGRST202' || error?.code==='42883' || error?.http===404)
        return {errorKind:'inactive',error:'Umumiy ma’lumot xizmati hali faollashtirilmagan.'};
      if (error?.message==='network' || error?.name==='AbortError')
        return {errorKind:'network',error:'Serverga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.'};
      return {errorKind:'service',error:'Ma’lumotlarni yangilab bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.'};
    }
    function refresh() {
      if (running) return running;
      if (!publicKey) {set({status:'unconfigured',error:'Umumiy bazaning ulanishi hali faollashtirilmagan.'});return Promise.resolve(state);}
      const ticket=++epoch, key=publicKey;
      const requestController=new env.AbortController();
      controller=requestController;
      const signal=requestController.signal;
      const timeout=env.setTimeout(()=>requestController.abort(),30000);
      set({status:'loading',error:'',errorKind:''});
      const work=(async () => {
        try {
          const [plants,catalogRaw]=await Promise.all([allPlants(signal,key),rpc('tbg_public_catalog_v1',{},signal,key)]);
          const catalog=normalizeCatalog(catalogRaw);
          if (ticket!==epoch) return state;
          const nextSignature=JSON.stringify({plants,catalog});
          const changed=nextSignature!==signature;
          const updatedAt=new Date().toISOString();
          if (changed) signature=nextSignature;
          state={...state,...(changed ? {plants,catalog,revision:state.revision+1} : {}),status:'live',updatedAt,error:''};
          try { storage?.setItem(CACHE_KEY,JSON.stringify({version:1,project:REF,plants:state.plants,catalog:state.catalog,updatedAt})); } catch { /* A full device cache must not turn a successful fetch into a network error. */ }
          emit();
        } catch (e) {
          if (ticket!==epoch) return state;
          set({status:state.updatedAt ? 'offline' : 'error',...failure(e)});
        } finally { env.clearTimeout(timeout); if(ticket===epoch) {running=null;controller=null;} }
        return state;
      })();
      running=work;
      return work;
    }
    function configure(key) {
      if (!validPublicKey(key)) throw new Error('Faqat shu loyihaning ommaviy ulanish kaliti qabul qilinadi.');
      if (key===publicKey) return refresh();
      epoch++;controller?.abort();controller=null;running=null;publicKey=key;
      try { storage?.setItem(CONFIG_KEY,JSON.stringify({url:PROJECT,key})); } catch {}
      return refresh();
    }
    function foreground() { if (env.document?.visibilityState!=='hidden') refresh(); }
    function changed() {
      // A mutation must supersede an in-flight pre-mutation read, even if the
      // user changed devices or a response finishes out of order.
      epoch++; controller?.abort(); controller=null; running=null; refresh();
    }
    function start() {
      if (!started) {
        started=true;
        env.addEventListener?.('online',foreground);env.addEventListener?.('focus',foreground);
        env.addEventListener?.('garden:shared-changed',changed);
        env.document?.addEventListener('visibilitychange',foreground);
        interval=env.setInterval(foreground,20000);
      }
      return refresh();
    }
    function stop() {
      started=false;epoch++;controller?.abort();controller=null;running=null;
      if(interval!==null)env.clearInterval(interval);interval=null;
      env.removeEventListener?.('online',foreground);env.removeEventListener?.('focus',foreground);
      env.removeEventListener?.('garden:shared-changed',changed);
      env.document?.removeEventListener('visibilitychange',foreground);
    }
    return Object.freeze({subscribe(fn){listeners.add(fn);fn(state);return()=>listeners.delete(fn);},refresh,start,stop,configure,
      getState:()=>state,normalizePlant,normalizeCatalog,validPhoto,validPublicKey,project:PROJECT});
  }
  return {create,normalizePlant,normalizeCatalog,validPhoto,validPublicKey,coordinate,PROJECT,CACHE_KEY};
});
