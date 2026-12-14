/* Tashkent Botanical Garden — authenticated workspace. Existing PostgreSQL RLS
 * determines access. This module never reads or publishes the local demo data. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const show = (id, on) => el(id).classList.toggle('hidden', !on);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const configKey = 'tbg-v30-supabase-public-config';
  const project = 'https://kiravyopkjjtxqkioyes.supabase.co';
  const home = 'https://nosirov-sobit.github.io/TBG-DEGETAL/';
  const staffFields = 'id,full_name,role,active,laboratory_id';
  const plantFields = 'id,scientific_name,uzbek_name,inventory_code,status,created_by,laboratory_id,created_at';
  const roles = {super_admin:'Bosh administrator', lab_head:'Laboratoriya mudiri', researcher:'Ilmiy xodim', sales_manager:'Savdo mas’uli'};
  const statuses = {draft:'Qoralama', submitted:'Tekshiruvda', approved:'Tasdiqlangan', published:'E’lon qilingan'};
  const pageSize = 20;
  let client, user, staff, editing, keyInUse, subscription;
  let labs = [], people = [], plants = [];
  let epoch = 0, listRequest = 0, page = 0, writing = false, connecting = false, authBusy = false;
  const signedIn = () => Boolean(user && user.email_confirmed_at && staff?.active && user.id === staff.id);
  const admin = () => signedIn() && staff.role === 'super_admin';
  const canWrite = () => admin() || (signedIn() && staff.laboratory_id &&
    ['researcher','lab_head'].includes(staff.role));
  const mine = p => canWrite() && p.status === 'draft' && p.created_by === user.id &&
    (admin() || p.laboratory_id === staff.laboratory_id);
  const labName = id => labs.find(row => row.id === id)?.name || (id ? 'Laboratoriya nomi mavjud emas' : 'Laboratoriya biriktirilmagan');

  function notice(message, error=false, reveal=false) {
    const box = el('cloudMessage');
    box.textContent = message;
    box.classList.toggle('cloudError', error);
    if (reveal && el('view-cloud').classList.contains('active')) box.scrollIntoView({block:'nearest'});
  }
  function report(error, fallback) {
    const messages = {
      invalid_credentials:'Elektron pochta yoki parol noto‘g‘ri.',
      email_not_confirmed:'Elektron pochtangizga kelgan taklifni tasdiqlang.',
      same_password:'Yangi parol avvalgi paroldan farq qilishi kerak.',
      weak_password:'Kuchliroq parol tanlang.',
      '42501':'Server amalni rad etdi. Huquqlaringiz va laboratoriyangizni tekshiring.',
      '23505':'Bunday yozuv avval saqlangan. Inventar raqami yoki nomini tekshiring.',
      PGRST116:'Yozuv o‘zgargan yoki unga ruxsat yo‘q. Ro‘yxatni yangilang.'
    };
    const message = messages[error?.code] || (error?.name === 'TypeError' || !navigator.onLine ?
      'Server javobi olinmadi. Internetni tekshiring va qayta saqlashdan oldin ro‘yxatni yangilang.' : fallback);
    notice(message, true, true);
  }
  function checked(result) {
    if (result.error) throw result.error;
    return result.data;
  }
  function requiredRow(result) {
    const row = checked(result);
    if (!row?.id) throw {code:'PGRST116'};
    return row;
  }
  function validPublicKey(key) {
    if (typeof key !== 'string' || key.length > 2048) return false;
    if (/^sb_publishable_[A-Za-z0-9_-]{16,256}$/.test(key)) return true;
    if (!/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false;
    try {
      const token = JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      return token.role === 'anon' && token.ref === new URL(project).hostname.split('.')[0];
    } catch { return false; }
  }
  function savedConfig() {
    try { return JSON.parse(localStorage.getItem(configKey)) || {}; } catch { return {}; }
  }
  function openWorkspace() {
    const tab = document.querySelector('#tabs [data-tab="cloud"]');
    if (tab.onclick) tab.click();
    else {
      // A blocked map CDN must not prevent an employee from signing in.
      document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b === tab));
      document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-cloud'));
      document.querySelector('.wrap').classList.add('shop-layout');
    }
    el('view-cloud').scrollIntoView({block:'start'});
  }
  el('cloudOpen').onclick = openWorkspace;
  const cloudTab = document.querySelector('#tabs [data-tab="cloud"]');
  if (!cloudTab.onclick) cloudTab.addEventListener('click', openWorkspace);
  // Only a fixed, trusted project may be set up by a link. Never use an
  // incoming project URL or reuse an authentication callback as a share URL.
  const fragment = new URLSearchParams(location.hash.slice(1));
  const setup = fragment.get('xodim');
  const callback = fragment.has('access_token') || fragment.has('refresh_token') ||
    new URLSearchParams(location.search).has('code');
  const queryParams = new URLSearchParams(location.search);
  let linkError = [fragment,queryParams].some(params=>params.has('error') || params.has('error_code'));
  let passwordRequested = !linkError && ['invite','recovery'].includes(fragment.get('type'));
  const failedInvite = 'Taklif havolasi yaroqsiz yoki muddati tugagan. Administratordan yangi havola so‘rang.';
  if (setup !== null || callback || linkError || passwordRequested) openWorkspace();
  if (!callback && (setup !== null || linkError)) {
    window.history.replaceState(null, '', location.pathname + '#xodim');
  }

  function loginEnabled(on) {
    for (const id of ['cloudEmail','cloudPassword','cloudLoginButton']) el(id).disabled = !on;
  }
  function workspaceMode(manage) {
    const staffView = manage && admin();
    show('cloudAdminBox', staffView);
    show('cloudRegistry', !staffView);
    el('cloudRegistryTab').setAttribute('aria-pressed', String(!staffView));
    el('cloudStaffTab').setAttribute('aria-pressed', String(staffView));
  }
  function clearEdit() {
    editing = null;
    el('cloudPlantForm').reset();
    el('cloudEditTitle').textContent = 'Yangi o‘simlik pasporti';
    el('cloudNewPlant').textContent = 'Qoralamani saqlash';
    show('cloudCancelEdit', false);
  }
  function discardAccount() {
    ++epoch;
    ++listRequest;
    user = staff = null;
    labs = []; people = []; plants = []; page = 0; writing = false;
    for (const id of ['cloudWho','cloudRoleStatus','cloudLabStatus','cloudLabHint','cloudStaffTable','cloudPlantsList','cloudPlantCount']) el(id).textContent = '';
    for (const id of ['cloudAccountBox','cloudPlantBox','cloudAdminBox','cloudStaffTab','cloudSignOut','cloudLinkFallback','cloudPages']) show(id, false);
    for (const id of ['cloudLoginBox','cloudPasswordForm','cloudLabForm']) el(id).reset();
    el('cloudSetupLink').value = '';
    el('cloudStatus').value = ''; el('cloudScope').value = 'all';
    el('cloudPasswordArea').open = false;
    el('cloudFields').disabled = true;
    el('cloudNewPlant').disabled = false;
    el('cloudRecordPanel').removeAttribute('aria-busy');
    el('cloudPlantBox').inert = false;
    show('cloudLoginBox', true);
    clearEdit(); workspaceMode(false);
    loginEnabled(!!client && !authBusy);
  }
  function connected(on) {
    el('cloudSettings').open = !on;
    el('cloudAccess').classList.toggle('connected', on);
    show('cloudConnectButton', !on);
    show('cloudResetConfig', on);
    el('cloudPublicKey').disabled = on;
    loginEnabled(on && !authBusy);
  }
  async function connect() {
    if (client || connecting) return;
    const key = el('cloudPublicKey').value.trim();
    if (!validPublicKey(key)) return notice('Administrator bergan ommaviy kalitni tekshiring. Maxfiy kalitdan foydalanmang.', true);
    if (!window.supabase?.createClient) return notice('Kirish xizmati yuklanmadi. Internetga ulanib sahifani yangilang.', true);
    connecting = true;
    el('cloudConnectButton').disabled = true;
    try {
      client = window.supabase.createClient(project, key, {auth:{
        autoRefreshToken:true, persistSession:true, detectSessionInUrl:true
      }});
      keyInUse = key;
      connected(true);
      try { localStorage.setItem(configKey, JSON.stringify({url:project,key})); } catch {}
      subscription = client.auth.onAuthStateChange((event,session) => {
        // Keep auth event handlers synchronous. Defer server calls until the SDK releases its lock.
        if (event === 'SIGNED_OUT') {
          linkError = false;
          passwordRequested = false;
          discardAccount();
          notice('Akkauntdan chiqildi.');
        } else if (event === 'PASSWORD_RECOVERY') {
          passwordRequested = true;
          openWorkspace();
          el('cloudPasswordArea').open = true;
          if (!connecting) setTimeout(refreshAccount, 0);
        } else if (event === 'SIGNED_IN' && !authBusy && !connecting && session?.user?.id !== user?.id) {
          discardAccount();
          setTimeout(refreshAccount, 0);
        }
      }).data.subscription;
      await refreshAccount();
    } catch (error) {
      subscription?.unsubscribe();
      client = null; keyInUse = '';
      discardAccount(); connected(false);
      report(error, 'Ulanishni sozlab bo‘lmadi. Ommaviy kalitni tekshiring.');
    } finally { connecting = false; el('cloudConnectButton').disabled = false; }
  }
  async function refreshAccount() {
    if (!client || writing) return;
    const request = ++epoch;
    ++listRequest;
    const current = () => request === epoch;
    show('cloudPlantBox',false);
    show('cloudAccountBox',false);
    show('cloudLoginBox',false);
    staff = null;
    notice('Akkaunt va vakolatlar tekshirilmoqda…');
    try {
      const session = checked(await client.auth.getSession())?.session;
      if (!current()) return;
      if (!session) {
        discardAccount();
        if (linkError || passwordRequested || callback) notice(failedInvite,true);
        else notice('Elektron pochta va parolingiz bilan kiring.');
        return;
      }
      const verified = checked(await client.auth.getUser())?.user;
      if (!current()) return;
      if (!verified?.id || verified.id !== session.user.id) throw new Error('session mismatch');
      if (user?.id && verified.id !== user.id) { discardAccount(); return refreshAccount(); }
      user = verified;
      show('cloudAccountBox',true); show('cloudSignOut',true);
      el('cloudWho').textContent = user.email || 'Xodim';
      el('cloudRoleStatus').textContent = 'Profil tekshirilmoqda…';
      el('cloudLabStatus').textContent = '';
      el('cloudPasswordArea').open = passwordRequested;
      const result = await client.from('tbg_staff').select(staffFields).eq('id',user.id).maybeSingle();
      if (!current()) return;
      staff = checked(result);
      const label = roles[staff?.role] || 'Xodim';
      el('cloudRoleStatus').textContent = !staff ? 'Profil topilmadi' :
        label + (staff.active ? ' · faol' : ' · faollashtirilmagan');
      el('cloudWho').textContent = [staff?.full_name, user.email].filter(Boolean).join(' · ') || label;
      if (linkError) {
        notice(failedInvite+' Hozir boshqa seans ochiq. Akkaunt nomini tekshiring.',true);
        return;
      }
      if (!signedIn()) {
        const tip = !user.email_confirmed_at ? 'Avval elektron pochtangizni tasdiqlang.' :
          'Administrator profilingizni faollashtirgach, «Huquqlarni tekshirish»ni bosing.';
        notice((passwordRequested ? 'Avval shaxsiy parolingizni belgilang. ' : '') + tip);
        return;
      }
      const queries = [client.from('tbg_laboratories').select('id,name').order('name')];
      if (admin()) queries.push(client.from('tbg_staff').select(staffFields).order('created_at',{ascending:false}));
      const results = await Promise.all(queries);
      if (!current()) return;
      labs = checked(results[0]) || [];
      people = admin() ? checked(results[1]) || [] : [];
      el('cloudLabStatus').textContent = labName(staff.laboratory_id);
      el('cloudLabHint').textContent = canWrite() ? labName(staff.laboratory_id)
        : staff.role === 'sales_manager' ? 'Savdo mas’uli uchun reyestrni ko‘rish rejimi.'
        : 'Pasport yaratish uchun administrator sizni laboratoriyaga biriktirishi kerak.';
      el('cloudFields').disabled = !canWrite();
      const labOption = el('cloudScope').querySelector('[value="lab"]');
      labOption.disabled = !staff.laboratory_id;
      if (!staff.laboratory_id && el('cloudScope').value === 'lab') el('cloudScope').value = 'all';
      show('cloudStaffTab',admin());
      if (!admin()) workspaceMode(false);
      renderStaff();
      show('cloudPlantBox',true);
      const msg = passwordRequested ? 'Shaxsiy parolingizni belgilang.' :
        canWrite() ? 'Akkaunt tasdiqlandi. Markaziy reyestr bilan ishlashingiz mumkin.' : el('cloudLabHint').textContent;
      notice(msg);
      await loadPlants();
    } catch (error) {
      if (!current()) return;
      staff = null;
      show('cloudPlantBox',false);
      show('cloudSignOut',true);
      if (user) {
        show('cloudAccountBox',true);
        el('cloudRoleStatus').textContent = 'Huquqlarni tekshirib bo‘lmadi';
      } else show('cloudLoginBox',true);
      report(error,'Akkaunt yoki xodim ma’lumoti olinmadi. Ulanishni tekshirib, qayta urinib ko‘ring.');
    }
  }

  function renderStaff() {
    el('cloudStaffTable').innerHTML = !admin() ? '' : people.map(person => {
      const self = person.id === user.id;
      const options = Object.entries(roles).map(([value, label]) =>
        '<option value="'+value+'"'+(value===person.role?' selected':'')+'>'+label+'</option>').join('');
      const departments = labs.map(l =>
        '<option value="'+escape(l.id)+'"'+(l.id===person.laboratory_id?' selected':'')+'>'+escape(l.name)+'</option>').join('');
      return '<div class="cloudStaffRow" data-staff="'+escape(person.id)+'">'+
        '<div><b>'+escape(person.full_name || 'Ism kiritilmagan')+(self?' (siz)':'')+'</b>'+
        '<details><summary>Profil ID</summary><small>'+escape(person.id)+'</small></details></div>'+
        '<label>F.I.Sh.<input data-field="name" maxlength="180" value="'+escape(person.full_name)+'"></label>'+
        '<label>Rol<select data-field="role"'+(self?' disabled':'')+'>'+options+'</select></label>'+
        '<label>Laboratoriya<select data-field="lab"><option value="">Tanlanmagan</option>'+departments+'</select></label>'+
        '<label class="cloudActive"><input data-field="active" type="checkbox"'+(person.active?' checked':'')+(self?' disabled':'')+'> Faol</label>'+
        '<button type="button" data-save-staff="'+escape(person.id)+'">Saqlash</button></div>';
    }).join('');
  }
  function actions(p) {
    const commands = [];
    if (mine(p)) commands.push(['edit','Tahrirlash'], ['submitted','Tekshiruvga yuborish']);
    if (admin()) {
      if (p.status === 'submitted') commands.push(['draft','Qaytarish']);
      if (p.status === 'submitted') commands.push(['approved','Tasdiqlash']);
      if (p.status === 'approved') commands.push(['published','E’lon qilish']);
    }
    return commands;
  }
  function renderPlants(count) {
    const first = page * pageSize;
    el('cloudPlantCount').textContent = count ? (first+1)+'–'+(first+plants.length)+' / '+count+' ta yozuv' : '';
    show('cloudPages',count > pageSize);
    el('cloudPrev').disabled = page===0;
    el('cloudNext').disabled = first+plants.length >= count;
    if (!plants.length) {
      el('cloudPlantsList').textContent = el('cloudStatus').value || el('cloudScope').value!=='all'
        ? 'Tanlangan shartlarga mos yozuv topilmadi.' : 'Sizga ko‘rinadigan yozuvlar hozircha yo‘q.';
      return;
    }
    el('cloudPlantsList').innerHTML = plants.map(p => {
      const author = p.created_by===user.id ? 'Men' : people.find(s=>s.id===p.created_by)?.full_name;
      const date = p.created_at ? new Date(p.created_at).toLocaleDateString('uz-UZ') : '';
      const details = [labName(p.laboratory_id),author,date].filter(Boolean).join(' · ');
      const buttons = actions(p).map(([code,label]) =>
        '<button type="button" class="'+(['draft','edit'].includes(code)?'secondary':'')+
        '" data-plant="'+escape(p.id)+'" data-action="'+code+'">'+label+'</button>').join('');
      return '<div class="cloudPlantRow"><div class="cloudInfo"><strong>'+escape(p.scientific_name)+'</strong>'+
        (p.uzbek_name?' · '+escape(p.uzbek_name):'')+'<small>Inventar raqami: '+escape(p.inventory_code||'—')+
        '</small><small>'+escape(details)+'</small></div><span class="cloudState" data-status="'+escape(p.status)+'">'+
        escape(statuses[p.status]||p.status)+'</span>'+(buttons?'<div class="cloudCommands">'+buttons+'</div>':'')+'</div>';
    }).join('');
  }
  async function loadPlants(afterSave='') {
    if (!signedIn()) return;
    const req = ++listRequest, stamp = epoch;
    const current = () => req===listRequest && stamp===epoch;
    const panel = el('cloudRecordPanel');
    panel.setAttribute('aria-busy','true');
    plants = [];
    el('cloudPlantsList').textContent = 'Yozuvlar yuklanmoqda…';
    el('cloudPlantCount').textContent = '';
    show('cloudPages',false);
    try {
      const scope = el('cloudScope').value, status = el('cloudStatus').value;
      let q = client.from('tbg_plants').select(plantFields,{count:'exact'});
      if (scope==='own') q=q.eq('created_by',user.id);
      if (scope==='lab' && staff.laboratory_id) q=q.eq('laboratory_id',staff.laboratory_id);
      if (status) q=q.eq('status',status);
      const result=await q.order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*pageSize,(page+1)*pageSize-1);
      if (!current()) return;
      const rows = checked(result) || [];
      if (page && !rows.length) {page=0; return loadPlants(afterSave);}
      plants = rows;
      renderPlants(result.count ?? rows.length);
    } catch {
      if (!current()) return;
      el('cloudPlantsList').textContent = 'Ro‘yxatni yuklab bo‘lmadi. «Yangilash»ni bosing.';
      notice(afterSave + ' Reyestrni yuklab bo‘lmadi. Ulanishni tekshiring.',true,true);
    } finally { if (current()) panel.removeAttribute('aria-busy'); }
  }
  // One in-flight write. A late response must never repopulate another employee’s view.
  async function mutate(send, success) {
    if (writing || !signedIn()) return;
    const stamp = epoch;
    writing = true;
    el('cloudPlantBox').inert = true;
    el('cloudNewPlant').disabled = true;
    try {
      const result = await send();
      if (stamp!==epoch) return;
      const row = requiredRow(result);
      await success(row);
    } catch (error) {
      if (stamp===epoch) report(error,'Server amalni tasdiqlamadi. Qayta saqlashdan oldin ro‘yxatni yangilang.');
    } finally {
      if(stamp===epoch) { writing=false; el('cloudPlantBox').inert=false; el('cloudNewPlant').disabled=false; }
    }
  }
  function originalValues(q,row,fields) {
    for (const field of fields) q = row[field]==null ? q.is(field,null) : q.eq(field,row[field]);
    return q;
  }
  function updatePlant(patch, source) {
    // Besides RLS, compare the exact state seen by the reviewer to avoid stale approvals.
    return originalValues(client.from('tbg_plants').update(patch).eq('id',source.id),
      source,['status','created_by','laboratory_id','scientific_name','uzbek_name','inventory_code'])
      .select(plantFields).single();
  }
  function form(id,action) {
    el(id).onsubmit = e => { e.preventDefault(); return action(); };
  }
  form('cloudPlantForm', async () => {
    if (!canWrite() || writing) return;
    const patch = {scientific_name:el('cloudScientific').value.trim(),uzbek_name:el('cloudUz').value.trim()||null,
      inventory_code:el('cloudInv').value.trim()||null};
    if (patch.scientific_name.length < 3) return notice('Ilmiy nomni to‘liq kiriting.',true,true);
    const source = editing;
    if (source && !mine(source)) return notice('Ushbu qoralamani tahrirlash huquqi yo‘q.',true,true);
    const send = () => source ? updatePlant(patch,source) :
      client.from('tbg_plants').insert({...patch,laboratory_id:staff.laboratory_id || null,created_by:user.id,status:'draft'}).select(plantFields).single();
    await mutate(send, async row => {
      if (row.status!=='draft') throw {code:'PGRST116'};
      clearEdit();
      if (!source) {
        page=0; el('cloudScope').value='own'; el('cloudStatus').value='draft';
      }
      const msg=(source?'Qoralama yangilandi. ':'Qoralama serverga saqlandi. ')+row.scientific_name+' · '+(row.inventory_code||row.id.slice(0,8));
      notice(msg,false,true);
      await loadPlants(msg);
    });
  });
  el('cloudCancelEdit').onclick=clearEdit;
  el('cloudPlantsList').onclick = async e => {
    const btn = e.target.closest('button[data-plant]');
    if (!btn || writing || !signedIn()) return;
    const p = plants.find(row=>row.id===btn.dataset.plant), action=btn.dataset.action;
    if (!p || !actions(p).some(([code])=>code===action)) return;
    if (action==='edit') {
      if ((editing || ['cloudScientific','cloudUz','cloudInv'].some(id=>el(id).value)) &&
          !confirm('Formadagi saqlanmagan o‘zgarishlar bekor qilinsinmi?')) return;
      editing=p;
      el('cloudScientific').value=p.scientific_name;
      el('cloudUz').value=p.uzbek_name||'';
      el('cloudInv').value=p.inventory_code||'';
      el('cloudEditTitle').textContent='Qoralamani tahrirlash';
      el('cloudNewPlant').textContent='O‘zgarishlarni saqlash';
      show('cloudCancelEdit',true);
      el('cloudScientific').focus();
      return;
    }
    if (editing?.id===p.id) return notice('Avval tahrirni saqlang yoki bekor qiling.',true,true);
    const prompts={
      submitted:'Tekshiruvga yuborasizmi? Qaytarilmaguncha tahrirlash yopiladi.',
      draft:'Tahrirlash uchun muallifga qaytarasizmi?',
      approved:'Ushbu yozuvni tasdiqlaysizmi?',
      published:'Yozuvga «E’lon qilingan» holatini berasizmi? Tashrifchilar xaritasi hozircha avtomatik yangilanmaydi.'
    };
    if (!confirm(p.scientific_name+' · '+(p.inventory_code||p.id.slice(0,8))+'\n'+prompts[action])) return;
    await mutate(()=>updatePlant({status:action},p),async row=>{
      if(row.status!==action) throw {code:'PGRST116'};
      const msg=p.scientific_name+' · '+statuses[row.status]+'.';
      notice(msg,false,true);
      await loadPlants(msg);
    });
  };
  el('cloudRefreshList').onclick=()=>loadPlants();
  el('cloudStatus').onchange=el('cloudScope').onchange=()=>{page=0;return loadPlants();};
  el('cloudPrev').onclick=()=>{page=Math.max(0,page-1);return loadPlants();};
  el('cloudNext').onclick=()=>{page++;return loadPlants();};
  el('cloudRegistryTab').onclick=()=>{workspaceMode(false);return loadPlants();};
  el('cloudStaffTab').onclick=()=>workspaceMode(true);

  form('cloudLabForm',async()=>{
    if (!admin()) return;
    const name=el('cloudLabName').value.trim();
    if (name.length<3) return notice('Laboratoriya nomini kiriting.',true,true);
    if (labs.some(l=>l.name.toLowerCase()===name.toLowerCase())) return notice('Bu laboratoriya mavjud.',true,true);
    await mutate(()=>client.from('tbg_laboratories').insert({name}).select('id,name').single(),row=>{
      labs.push(row); labs.sort((a,b)=>a.name.localeCompare(b.name));
      el('cloudLabName').value='';
      for (const select of el('cloudStaffTable').querySelectorAll('select[data-field="lab"]')) select.add(new Option(row.name,row.id));
      notice('Laboratoriya qo‘shildi.',false,true);
    });
  });
  el('cloudStaffTable').onclick=async e=>{
    const btn=e.target.closest('[data-save-staff]');
    if (!btn || !admin()) return;
    const id=btn.dataset.saveStaff, old=people.find(p=>p.id===id), row=btn.closest('[data-staff]');
    if (!old || !row) return;
    const field=k=>row.querySelector('[data-field="'+k+'"]');
    const next={full_name:field('name').value.trim(),role:field('role').value,
      active:field('active').checked,laboratory_id:field('lab').value||null};
    if (id===user.id && (!next.active||next.role!=='super_admin')) return notice('O‘z administrator vakolatingizni o‘zgartira olmaysiz.',true,true);
    if (next.active && ['researcher','lab_head'].includes(next.role) && !next.laboratory_id)
      return notice('Faol ilmiy xodim yoki mudir uchun laboratoriya tanlang.',true,true);
    if (!confirm((next.full_name||id)+' · '+roles[next.role]+' · '+(next.active?'faol':'nofaol')+'\n'+labName(next.laboratory_id)+'\nVakolatlarni saqlaysizmi?')) return;
    await mutate(()=>originalValues(client.from('tbg_staff').update(next).eq('id',id),old,
      ['full_name','role','active','laboratory_id']).select(staffFields).single(), saved=>{
      Object.assign(old,saved);
      row.querySelector('b').textContent=(saved.full_name||'Ism kiritilmagan')+(id===user.id?' (siz)':'');
      if (id===user.id) {
        staff=saved;
        el('cloudScope').querySelector('[value="lab"]').disabled=!staff.laboratory_id;
        if (!staff.laboratory_id && el('cloudScope').value==='lab') el('cloudScope').value='all';
        el('cloudLabStatus').textContent=el('cloudLabHint').textContent=labName(staff.laboratory_id);
        el('cloudWho').textContent=[staff.full_name,user.email].filter(Boolean).join(' · ');
      }
      notice((saved.full_name||'Xodim')+' · '+roles[saved.role]+' · '+(saved.active?'faol':'nofaol')+'. Vakolatlar saqlandi.',false,true);
    });
  };
  el('cloudCopyLink').onclick=async()=>{
    if (!admin() || !validPublicKey(keyInUse)) return;
    const url=home+'#xodim='+encodeURIComponent(keyInUse);
    const stamp=epoch;
    try {
      await navigator.clipboard.writeText(url);
      if (stamp===epoch) notice('Ulanish havolasi nusxalandi. Xodim uni taklif kelgan brauzerda ochishi kerak.',false,true);
    } catch {
      if (stamp!==epoch) return;
      show('cloudLinkFallback',true);
      el('cloudSetupLink').value=url;
      el('cloudSetupLink').select();
    }
  };

  form('cloudLoginBox', async()=>{
    if (!client || authBusy || user) return;
    const email=el('cloudEmail').value.trim(), password=el('cloudPassword').value;
    if (!email || !password) return notice('Elektron pochta va parolni kiriting.',true);
    authBusy=true;loginEnabled(false);
    notice('Akkaunt tekshirilmoqda…');
    try {
      checked(await client.auth.signInWithPassword({email,password}));
      passwordRequested=false; linkError=false;
      await refreshAccount();
    } catch (error) {
      report(error,'Kirish amalga oshmadi. Elektron pochta, parol va ulanishni tekshiring.');
    } finally {
      authBusy=false;
      el('cloudPassword').value='';
      loginEnabled(!!client && !user);
    }
  });
  form('cloudPasswordForm', async()=>{
    if (!client || !user || authBusy || linkError) return;
    const password=el('cloudNewPassword').value;
    if (password.length<12 || password!==el('cloudNewPassword2').value)
      return notice('Kamida 12 belgidan iborat bir xil parolni ikki marta kiriting.',true,true);
    const stamp=epoch;
    authBusy=true; el('cloudSetPasswordButton').disabled=true;
    try {
      checked(await client.auth.updateUser({password}));
      if (stamp!==epoch) return;
      passwordRequested=false;
      el('cloudPasswordForm').reset();
      el('cloudPasswordArea').open=false;
      notice('Parol saqlandi.'+(signedIn()?'':' Xodim profilini administrator faollashtiradi.'),false,true);
    } catch (error) {
      if(stamp===epoch) report(error,'Parol saqlanmadi. Qayta kiring va urinib ko‘ring.');
    } finally {
      authBusy=false;el('cloudSetPasswordButton').disabled=false;
      if(!user)loginEnabled(!!client);
    }
  });
  async function leave(reset=false) {
    if (authBusy) return;
    if (reset && !confirm('Ushbu brauzerdagi ulanishni unutasizmi? Serverdagi yozuvlar saqlanadi.')) return;
    authBusy=true;
    discardAccount();
    try {
      if (client) checked(await client.auth.signOut({scope:'local'}));
      passwordRequested=false;
      if (reset) {
        subscription?.unsubscribe();
        localStorage.removeItem(configKey);
        el('cloudPublicKey').value='';
        window.location.replace(location.pathname+'#xodim');
        window.location.reload();
        return;
      }
      notice('Akkauntdan chiqildi.');
    } catch {
      show('cloudSignOut',true);
      notice('Server chiqishni tasdiqlamadi. Internetni tekshirib, «Chiqish»ni yana bosing.',true);
    } finally {authBusy=false;loginEnabled(!!client);}
  }
  el('cloudConnectButton').onclick=connect;
  el('cloudSignOut').onclick=()=>leave();
  el('cloudResetConfig').onclick=()=>leave(true);
  el('cloudReload').onclick=()=>refreshAccount();
  el('cloudProjectUrl').value=project;
  const stored=savedConfig();
  if(stored.url===project && validPublicKey(stored.key)) {
    el('cloudPublicKey').value=stored.key;
    connect();
  } else if (setup && validPublicKey(setup) && !callback) {
    el('cloudPublicKey').value=setup;
    notice('Bog‘ning ommaviy kaliti tayyor. Avval «Ulanish»ni bosing, keyin o‘z akkauntingiz bilan kiring.');
  } else if (linkError || setup) {
    notice('Havola yaroqsiz. Administratordan yangi havola so‘rang.',true);
  } else if (callback) {
    notice('Taklifni yakunlash uchun sahifani yopmay, administrator bergan ommaviy kalitni kiriting va «Ulanish»ni bosing.');
  } else {
    notice('Ushbu brauzerni bir marta sozlang. Keyingi kirishda ulanish ma’lumotlari saqlanadi.');
  }
})();
