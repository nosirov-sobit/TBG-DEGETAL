/* Connect the original desktop forms/map to the same database as mobile.html.
 * Staff data exists only in memory, follows existing RLS, and clears on logout.
 * Existing local records are retained for a deliberate, idempotent draft import. */
(() => {
  'use strict';
  const model=window.GardenData;
  if(!model)return;
  const plantColumns='id,scientific_name,uzbek_name,inventory_code,status,created_by,laboratory_id,created_at,latitude,longitude,family,description,plant_kind,photo_url,botanical_extra,sync_revision';
  const productColumns='id,name,latin,category,sku,price,stock,size,description,image,active,updated_at';
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const getContext=()=>window.GardenCloud?.getSessionContext() || null;
  let account=null,staffRows=[],catalogRows=[],catalogSettings=null,privateGeneration=0,accountGeneration=0;
  let lastPublicRevision=-1,publicState=model.getState(),writing=false,editing=null,coverDraft='',imageTicket=0;
  let privateError='',catalogError='',catalogLoaded=false,productEditVersion=null;
  let contactsDirty=false,contactsVersion=null,shopImageTicket=0;
  let fieldWatch=null,fieldTimer=null,fieldTicket=0;
  const oldRender=render,oldDetail=renderDetail,oldEdit=edit,oldGallery=renderGallery;
  const oldShopAdmin=renderShopAdmin;
  const currentAccount=(c,generation)=>generation===accountGeneration && getContext()?.user.id===c.user.id;
  function failure(e) {
    if(e?.code==='42501')return 'Bazada bu amal uchun ruxsat yo‘q. Xodim roli va laboratoriyasini tekshiring.';
    if(e?.code==='23505')return 'Bu inventar yoki mahsulot kodi avval saqlangan. Mavjud yozuvni tahrirlang.';
    if(e?.code==='23514')return 'Nom, narx, qoldiq, koordinata yoki surat qiymatini tekshiring.';
    if(e?.code==='PGRST116' || e?.conflict)return 'Yozuv boshqa xodim tomonidan o‘zgartirilgan yoki endi ruxsat yo‘q. Ro‘yxatni yangilab qayta oching.';
    if(e?.code==='PGRST204' || e?.code==='42P01' || e?.code==='42703')return 'Umumiy bazaning yangilanishi hali faollashtirilmagan. Administratorga murojaat qiling.';
    return e?.userMessage || 'Server tasdig‘i olinmadi. Internetni tekshiring va qayta saqlashdan oldin ro‘yxatni yangilang.';
  }
  function checked(result) {if(result.error)throw result.error;return result.data;}
  function rowResult(result) {const row=checked(result);if(!row?.id)throw {conflict:true};return row;}
  function requireContext(permission) {
    const c=getContext();
    if(!c || !c[permission]){toast('Bu amal uchun vakolatli xodim sifatida kiring.');tab('cloud');return null;}
    return c;
  }
  function editable(x,c=getContext()) {
    return !!c && (c.admin || (c.canWrite && x?._status==='draft' && x._createdBy===c.user.id && x._laboratoryId===c.staff.laboratory_id));
  }
  function record(raw) {
    const p=model.normalizePlant(raw);
    return p ? {...p,_shared:true,_status:raw.status,_createdBy:raw.created_by,
      _laboratoryId:raw.laboratory_id,_revision:raw.sync_revision,
      by:typeof raw.botanical_extra?.by==='string' ? raw.botanical_extra.by : ''} : null;
  }
  function mergedRows() {
    if(!editorView || !getContext())return publicState.plants;
    const m=new Map(publicState.plants.map(p=>[p.id,p]));
    staffRows.forEach(p=>m.set(p.id,p));return [...m.values()];
  }
  render=function(){data=mergedRows();oldRender();};
  renderDetail=function(){
    oldDetail();
    const x=byId($('passportSelect').value),c=getContext();
    const editButton=$('passEdit');if(editButton)editButton.hidden=!editable(x,c);
    if(x?._status && editorView){
      const p=document.createElement('p');p.className='shared-record-status';
      const names={draft:'Qoralama',submitted:'Tekshiruvda',approved:'Tasdiqlangan',published:'Chop etilgan'};
      p.textContent='Umumiy baza · '+(names[x._status]||x._status);
      $('passportBox').prepend(p);
    }
  };
  renderGallery=function(x){
    if(!editorView){$('passportGallery').replaceChildren();return;}
    oldGallery(x);
    const h=$('passportGallery').querySelector('h3');if(h)h.textContent='Shu qurilmadagi ilmiy fotogalereya';
  };
  const originalSetMode=setEditorMode;
  setEditorMode=function(next,interactive=false){
    if(next && !getContext()){tab('cloud');toast('Avval xodim akkauntingizga kiring.');return;}
    originalSetMode(next,false);
    roleTabs();
    if(interactive)tab(next?'dashboard':'home');
    if(next)refreshPrivate();
  };
  editorRequired=function(){
    if(editorView && getContext())return true;
    toast('Avval xodim akkauntingizga kiring.');tab('cloud');return false;
  };
  function roleTabs(){
    const c=getContext();
    document.querySelector('[data-tab="shop-admin"]').style.display=editorView && c?.canManageCatalog?'inline-block':'none';
    document.querySelector('[data-tab="manage"]').style.display=editorView && c?.canWrite?'inline-block':'none';
  }
  function syncStatus(){
    const labels={loading:'Yangilanmoqda…',live:'Umumiy baza ulangan',cached:'Saqlangan nusxa',offline:'Internet yo‘q yoki yangilanish olinmadi',unconfigured:'Umumiy ulanish faollashtirilmagan',error:'Yangilanish olinmadi'};
    const last=publicState.updatedAt ? new Date(publicState.updatedAt).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'}) : '';
    $('sharedStatus').textContent=(labels[publicState.status]||'')+(last?' · Oxirgi yangilanish: '+last:'');
    $('sharedStatus').dataset.state=publicState.status;
    $('sharedError').textContent=publicState.error||'';
    $('sharedRefresh').disabled=publicState.status==='loading';
    if($('sharedPrivateStatus'))$('sharedPrivateStatus').textContent=privateError||'Kompyuter va telefon chop etilgan yozuvlarni bitta bazadan oladi.';
  }
  function refreshViews(){
    render();
    window.GardenUI?.refreshRegistry?.(walkRows());
    if(document.getElementById('view-monitor').classList.contains('active'))renderMonitor();
    if(editorView)renderShopAdmin();
    renderLegacy();
  }
  async function pageAll(client,table,columns){
    const result=[];let after=null;
    for(let page=0;page<400;page++){
      let q=client.from(table).select(columns).order('id',{ascending:true}).limit(250);
      if(after)q=q.gt('id',after);
      const rows=checked(await q);
      if(!Array.isArray(rows))throw Error('format');
      result.push(...rows);
      if(rows.length<250)return result;
      const next=rows[rows.length-1]?.id;if(!next || next===after)throw Error('cursor');after=next;
    }
    throw Error('limit');
  }
  async function refreshPrivate(){
    const c=getContext();if(!c)return;
    const ticket=++privateGeneration,userId=c.user.id;
    const requests=[pageAll(c.client,'tbg_plants',plantColumns)];
    if(c.canManageCatalog)requests.push(pageAll(c.client,'tbg_catalog_products',productColumns),
      c.client.from('tbg_catalog_settings').select('id,phone,telegram,updated_at').eq('id',1).single());
    const results=await Promise.allSettled(requests);
    if(ticket!==privateGeneration || getContext()?.user.id!==userId)return;
    if(results[0].status==='fulfilled'){staffRows=results[0].value.map(record).filter(Boolean);privateError='';}
    else privateError=failure(results[0].reason);
    if(c.canManageCatalog){
      if(results[1].status==='fulfilled' && results[2].status==='fulfilled' && !results[2].value.error){
        catalogRows=results[1].value;catalogSettings=results[2].value.data;catalogLoaded=true;catalogError='';
      }else{
        const rejected=results.slice(1).find(r=>r.status==='rejected');
        catalogError=failure(rejected?.reason||results[2].value?.error);catalogLoaded=false;
      }
    }
    syncStatus();refreshViews();
  }
  async function afterMutation(plantChanged=false){
    window.dispatchEvent(new CustomEvent('garden:shared-changed'));
    await Promise.all([privateReload,plantChanged ? window.GardenCloud?.refreshPlants?.() : null]);
  }
  let privateReload=Promise.resolve();
  window.addEventListener('garden:account',event=>{
    accountGeneration++;
    privateGeneration++;
    account=event.detail;
    staffRows=[];catalogRows=[];catalogSettings=null;catalogLoaded=false;
    privateError='';catalogError='';editing=null;coverDraft='';imageTicket++;
    shopDraft=null;contactsDirty=false;contactsVersion=null;shopResetForm();$('reset').click();
    $('shopDraftList').replaceChildren();$('shopDraftStatus').textContent='';
    $('shopPhone').value='';$('shopTelegram').value='';$('legacyResult').textContent='';
    $('reportPrintArea').replaceChildren();
    if(!account){originalSetMode(false,false);if($('view-shop-admin').classList.contains('active')||$('view-manage').classList.contains('active'))tab('home');}
    roleTabs();refreshViews();syncStatus();renderMonitor();renderScienceChooser();
    if(account)refreshPrivate();
  });
  model.subscribe(next=>{
    publicState=next;syncStatus();
    if(next.revision===lastPublicRevision)return;
    lastPublicRevision=next.revision;
    shopPublished=cleanShop(next.catalog);renderShop();refreshViews();
  });
  $('sharedRefresh').onclick=()=>{model.refresh();refreshPrivate();};
  // A verified staff save causes immediate desktop readback; visitors on other
  // devices see it on the next foreground poll or manual refresh.
  window.addEventListener('garden:shared-changed',()=>{privateReload=refreshPrivate();});
  window.addEventListener('focus',()=>{if(editorView)refreshPrivate();});
  let lastPrivatePoll=0;
  window.setInterval(()=>{if(editorView && document.visibilityState!=='hidden' && Date.now()-lastPrivatePoll>=20000){lastPrivatePoll=Date.now();refreshPrivate();}},20000);

  function photoPreview(){
    $('photoPreview').innerHTML=model.validPhoto(coverDraft)?'<img alt="Pasport surati" src="'+safe(coverDraft)+'" style="max-width:180px;max-height:140px">':'';
  }
  edit=function(x){
    if(!editable(x)){toast('Bu yozuvni tahrirlash huquqi yo‘q. Xodim kabinetida holatini tekshiring.');return;}
    editing={...x};coverDraft=x.photo||'';imageTicket++;
    oldEdit(x);$('sharedFamily').value=x.family||'';photoPreview();
    $('remove').hidden=!(getContext()?.admin && x._status==='published');
  };
  const originalReset=$('reset').onclick;
  $('reset').onclick=()=>{stopFieldGps();originalReset();editing=null;coverDraft='';imageTicket++;$('sharedFamily').value='';$('remove').hidden=true;};
  $('sharedPhotoClear').onclick=()=>{coverDraft='';imageTicket++;$('photoInput').value='';photoPreview();};
  $('photoInput').onchange=async e=>{
    const ticket=++imageTicket,file=e.target.files?.[0];if(!file)return;
    if(!requireContext('canWrite'))return;
    try{const image=await compressGalleryImage(file);if(ticket!==imageTicket)return;if(!model.validPhoto(image))throw {userMessage:'Surat juda katta. Kichikroq rasm tanlang.'};coverDraft=image;photoPreview();toast('Surat tayyor. Obyektni saqlang.');}
    catch(err){alert(failure(err));}
  };
  function stopFieldGps(){
    fieldTicket++;
    if(fieldWatch!==null)navigator.geolocation?.clearWatch(fieldWatch);
    if(fieldTimer!==null)clearTimeout(fieldTimer);
    fieldWatch=fieldTimer=null;$('formGPS').disabled=false;
  }
  $('formGPS').onclick=()=>{
    const c=requireContext('canWrite');if(!c)return;
    if(!navigator.geolocation)return toast('Qurilmada GPS mavjud emas. Xaritadan nuqta tanlang.');
    stopFieldGps();const ticket=fieldTicket,userId=c.user.id;
    const status=$('sharedFieldGpsStatus');status.textContent='Daraxt koordinatasi uchun ±20 m yoki yaxshiroq GPS kutilmoqda…';
    $('formGPS').disabled=true;
    fieldTimer=setTimeout(()=>{if(ticket!==fieldTicket)return;stopFieldGps();status.textContent='Aniq GPS olinmadi. Ochiq joyda yana sinang yoki xaritada daraxt nuqtasini tanlang.';},30000);
    fieldWatch=navigator.geolocation.watchPosition(p=>{
      if(ticket!==fieldTicket)return;
      if(getContext()?.user.id!==userId || !$('view-manage').classList.contains('active') || document.visibilityState==='hidden'){stopFieldGps();return;}
      const lat=p.coords?.latitude,lng=p.coords?.longitude,accuracy=p.coords?.accuracy;
      if(!Number.isFinite(lat)||!Number.isFinite(lng)||!Number.isFinite(accuracy)||accuracy<=0||Math.abs(lat)>90||Math.abs(lng)>180)return;
      if(!Number.isFinite(p.timestamp)||Date.now()-p.timestamp>30000||p.timestamp>Date.now()+5000)return;
      status.textContent='GPS ±'+Math.ceil(accuracy)+' m. '+(accuracy>20?'Aniqroq natija kutilmoqda…':'Koordinata formaga olindi; daraxt turgan joyni tekshirib saqlang.');
      if(accuracy>20)return;
      $('lat').value=lat.toFixed(7);$('lng').value=lng.toFixed(7);stopFieldGps();renderFormValidation();
    },error=>{
      if(ticket!==fieldTicket)return;stopFieldGps();
      status.textContent=error.code===1?'GPS ruxsati berilmadi. Koordinatani xaritadan tanlash mumkin.':'GPS aniqlanmadi. Ochiq joyda qayta urinib ko‘ring.';
    },{enableHighAccuracy:true,maximumAge:0,timeout:30000});
  };
  ['lat','lng'].forEach(id=>$(id).addEventListener('input',stopFieldGps));
  map?.on('click',stopFieldGps);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')stopFieldGps();});
  function plantPayload(x,c){
    const lat=model.normalizePlant({id:'00000000-0000-4000-8000-000000000001',name:x.name,lat:x.lat,lng:x.lng});
    const extra={};for(const k of ['age','health','planted','sector','height','dbh','by'])extra[k]=String(x[k]??'').trim().slice(0,160);
    return {scientific_name:String(x.name||'').trim().slice(0,180),uzbek_name:String(x.uzName||'').trim().slice(0,180),
      inventory_code:String(x.inv||'').trim().slice(0,100)||null,
      latitude:lat?.lat??null,longitude:lat?.lng??null,family:String(x.family||'').trim().slice(0,180),
      description:String(x.note||x.description||'').trim().slice(0,4000),plant_kind:String(x.kind||'Daraxt').slice(0,60),
      photo_url:model.validPhoto(x.photo)?x.photo:'',botanical_extra:extra};
  }
  $('form').onsubmit=async e=>{
    e.preventDefault();if(writing)return;
    const c=requireContext('canWrite');if(!c)return;const generation=accountGeneration;
    const x=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]));
    x.family=$('sharedFamily').value.trim();x.photo=coverDraft;
    if(!x.name)return alert('O‘simlik nomini kiriting.');
    if((x.lat==='' && x.lng!=='') || (x.lng==='' && x.lat!=='') || (x.lat!=='' && !valid(x)))return alert('Ikkala koordinatani to‘g‘ri kiriting yoki ikkalasini ham bo‘sh qoldiring.');
    if(x.lat!=='' && !checkBeforeSave(x))return;
    if(x.id && (!editing || editing.id!==x.id || !editable(editing,c)))return alert('Yozuvni ro‘yxatdan qayta oching.');
    if(duplicateInv(x))return alert('Bu inventar raqami mavjud. Avvalgi yozuvni tekshiring.');
    const payload=plantPayload(x,c),button=$('form').querySelector('[type="submit"]');
    writing=true;button.disabled=true;
    try{
      if(x.id){rowResult(await c.client.from('tbg_plants').update(payload).eq('id',x.id).eq('sync_revision',editing._revision).select('id').single());}
      else{rowResult(await c.client.from('tbg_plants').insert({...payload,id:crypto.randomUUID(),created_by:c.user.id,laboratory_id:c.staff.laboratory_id||null,status:'draft'}).select('id').single());}
      if(!currentAccount(c,generation))return;
      const wasPublished=editing?._status==='published';
      $('reset').click();await afterMutation(true);toast(wasPublished?'Umumiy pasport yangilandi. Telefon keyingi yangilanishda oladi.':'Umumiy bazaga saqlandi. Qoralamani xodim kabinetidan tekshiruvga yuboring.');
    }catch(err){if(currentAccount(c,generation))alert(failure(err));}finally{writing=false;button.disabled=false;}
  };
  $('remove').onclick=async()=>{
    const c=requireContext('admin');if(!c || !editing || editing._status!=='published' || writing)return;
    const generation=accountGeneration;
    if(!confirm('Bu daraxtni tashrifchilar xaritasi va telefon ilovasida yashirib, qoralamaga qaytarasizmi? Yozuv saqlanib qoladi.'))return;
    writing=true;
    try{rowResult(await c.client.from('tbg_plants').update({status:'draft'}).eq('id',editing.id).eq('sync_revision',editing._revision).select('id').single());if(!currentAccount(c,generation))return;$('reset').click();await afterMutation(true);toast('E’lon to‘xtatildi. Yozuv qoralamada saqlandi.');}
    catch(err){if(currentAccount(c,generation))alert(failure(err));}finally{writing=false;}
  };

  function readyCatalog(){const c=requireContext('canManageCatalog');if(c && !catalogLoaded){alert(catalogError||'Avval umumiy katalogni yangilang.');return null;}return c;}
  const originalShopReset=shopResetForm;
  shopResetForm=function(){originalShopReset();productEditVersion=null;shopImageTicket++;};
  $('shopFormClear').onclick=shopResetForm;
  for(const id of ['shopPhone','shopTelegram'])$(id).addEventListener('input',()=>{
    if(!contactsDirty)contactsVersion=catalogSettings?.updated_at;
    contactsDirty=true;
  });
  renderShopAdmin=function(){
    if(!editorView)return;
    const c=getContext();
    if(!c?.canManageCatalog){$('shopDraftList').textContent='Savdo mas’uli yoki administrator akkaunti kerak.';return;}
    const contactInput=contactsDirty?{phone:$('shopPhone').value,telegram:$('shopTelegram').value}:null;
    shopDraft={version:'1',publishedAt:'',settings:catalogSettings||{phone:'',telegram:''},products:catalogRows};
    oldShopAdmin();
    if(contactInput){$('shopPhone').value=contactInput.phone;$('shopTelegram').value=contactInput.telegram;}
    $('shopDraftStatus').textContent=catalogError||(catalogLoaded?'Umumiy bazada '+catalogRows.length+' ta mahsulot. Saqlangan e’lonlar telefon katalogida avtomatik yangilanadi.':'Umumiy katalog yuklanmoqda…');
    $('shopProductForm').querySelector('[type="submit"]').disabled=writing || !catalogLoaded;
    $('shopContactsSave').disabled=writing || !catalogLoaded;
    $('shopDraftList').querySelectorAll('[data-shop-edit]').forEach(b=>{
      const open=b.onclick;
      b.onclick=()=>{const p=catalogRows.find(x=>x.id===b.dataset.shopEdit);productEditVersion=p?{id:p.id,updated_at:p.updated_at}:null;shopImageTicket++;open();};
    });
    $('shopDraftList').querySelectorAll('[data-shop-delete]').forEach(b=>{
      b.textContent='Sotuvdan yashirish';const p=catalogRows.find(x=>x.id===b.dataset.shopDelete);b.disabled=!p?.active;
      b.onclick=()=>deactivateProduct(p);
    });
    // Public rendering uses only GardenData. The manager's unpublished rows
    // never overwrite the visitor catalogue or its public cache.
  };
  $('shopProductForm').onsubmit=async e=>{
    e.preventDefault();if(writing)return;const c=readyCatalog();if(!c)return;const generation=accountGeneration;
    const id=$('shopEditId').value,old=catalogRows.find(p=>p.id===id);
    if(id && (!old || productEditVersion?.id!==id))return alert('Mahsulotni yangilangan ro‘yxatdan qayta oching.');
    const payload={name:$('shopName').value.trim(),latin:$('shopLatin').value.trim(),category:$('shopType').value,
      sku:$('shopSku').value.trim(),price:Number($('shopPrice').value),stock:Number($('shopStock').value),
      size:$('shopSize').value.trim(),description:$('shopDesc').value.trim(),image:model.validPhoto(shopImageData)?shopImageData:'',active:$('shopActive').checked};
    if(!payload.name || !Number.isSafeInteger(payload.price) || payload.price<=0 || !Number.isSafeInteger(payload.stock) || payload.stock<0)return alert('Nom, musbat butun narx va 0 yoki undan katta butun qoldiqni kiriting.');
    if(payload.sku && catalogRows.some(p=>p.id!==id && p.sku.trim().toLowerCase()===payload.sku.toLowerCase()))return alert('Mahsulot kodi avval ishlatilgan.');
    writing=true;renderShopAdmin();
    try{
      if(id)rowResult(await c.client.from('tbg_catalog_products').update(payload).eq('id',id).eq('updated_at',productEditVersion.updated_at).select('id').single());
      else rowResult(await c.client.from('tbg_catalog_products').insert({...payload,id:crypto.randomUUID(),created_by:c.user.id}).select('id').single());
      if(!currentAccount(c,generation))return;
      shopResetForm();await afterMutation();toast(payload.active?'Mahsulot umumiy katalogga saqlandi.':'Mahsulot bazaga saqlandi, tashrifchilardan yashirilgan.');
    }catch(err){if(currentAccount(c,generation))alert(failure(err));}finally{writing=false;renderShopAdmin();}
  };
  async function deactivateProduct(p){
    const c=readyCatalog();if(!c || !p?.active || writing)return;
    const generation=accountGeneration;
    if(!confirm('«'+p.name+'» kompyuter va telefondagi ommaviy katalogdan yashirilsinmi?'))return;
    writing=true;
    try{rowResult(await c.client.from('tbg_catalog_products').update({active:false}).eq('id',p.id).eq('updated_at',p.updated_at).select('id').single());if(!currentAccount(c,generation))return;await afterMutation();toast('Mahsulot sotuvdan yashirildi.');}
    catch(err){if(currentAccount(c,generation))alert(failure(err));}finally{writing=false;renderShopAdmin();}
  }
  $('shopContactsSave').onclick=async()=>{
    const c=readyCatalog();if(!c || writing)return;
    const generation=accountGeneration;
    const phone=$('shopPhone').value.trim(),telegram=$('shopTelegram').value.trim().replace(/^@/,'');
    if(phone && !shopPhoneLink(phone))return alert('Telefon raqamini xalqaro formatda kiriting.');
    if(telegram && !shopTelegramLink(telegram))return alert('Telegram username qiymatini tekshiring.');
    writing=true;
    try{rowResult(await c.client.from('tbg_catalog_settings').update({phone,telegram}).eq('id',1).eq('updated_at',contactsDirty?contactsVersion:catalogSettings.updated_at).select('id').single());if(!currentAccount(c,generation))return;contactsDirty=false;contactsVersion=null;await afterMutation();toast('Aloqa ma’lumotlari umumiy katalogga saqlandi.');}
    catch(err){if(currentAccount(c,generation))alert(failure(err));}finally{writing=false;renderShopAdmin();}
  };
  $('shopImportPublic').onclick=()=>refreshPrivate();
  $('shopExport').onclick=()=>download('TBG-umumiy-katalog.json',JSON.stringify(publicState.catalog,null,2),'application/json');
  $('shopImage').onchange=async e=>{
    const ticket=++shopImageTicket,file=e.target.files?.[0];if(!file || !readyCatalog())return;
    try{const image=await compressGalleryImage(file);if(ticket!==shopImageTicket)return;if(!model.validPhoto(image))throw {userMessage:'Surat hajmi katta. Kichikroq rasm tanlang.'};shopImageData=image;shopShowPreview();toast('Surat tayyor. Mahsulotni saqlang.');}
    catch(err){alert(failure(err));}
  };
  const previousShopImageClear=$('shopImageClear').onclick;
  $('shopImageClear').onclick=()=>{shopImageTicket++;previousShopImageClear();};

  function legacyRows(){const v=load(KEY,[]);return Array.isArray(v)?v:[];}
  function renderLegacy(){
    const rows=legacyRows();
    $('legacyCount').textContent='Shu brauzerda avval saqlangan '+rows.length+' ta yozuv. Ular ko‘chirish tugmasi bosilmaguncha umumiy bazaga yuborilmaydi.';
    $('legacyPlantsImport').disabled=writing || !getContext()?.canWrite || !rows.length;
    $('legacyCatalogImport').disabled=writing || !getContext()?.canManageCatalog || !catalogLoaded;
  }
  async function stableId(kind,oldId){
    if(UUID.test(oldId||''))return oldId.toLowerCase();
    if(!oldId)throw {userMessage:'Eski yozuvda ID yo‘q. JSON zaxirasini tekshiring.'};
    const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('TBG-unified-import-v1:'+kind+':'+oldId)));
    b[6]=(b[6]&15)|80;b[8]=(b[8]&63)|128;
    const h=[...b.slice(0,16)].map(n=>n.toString(16).padStart(2,'0')).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  }
  $('legacyBackup').onclick=()=>{
    const payload={version:'2.8',objects:legacyRows(),monitoring:load(MKEY,[]),photos:load(PHOTO_KEY,{}),gallery:load(GALLERY_KEY,{}),scienceLinks:load(SCIENCE_KEY,{}),shopDraft:load(SHOP_DRAFT_KEY,null)};
    download('TBG-eski-mahalliy-zaxira.json',JSON.stringify(payload,null,2),'application/json');
  };
  $('legacyPlantsImport').onclick=async()=>{
    const c=requireContext('canWrite');if(!c || writing)return;
    const generation=accountGeneration;
    const old=legacyRows().filter(p=>p && typeof p.name==='string' && p.name.trim());
    if(!old.length)return;
    if(!confirm(old.length+' ta mahalliy yozuvni umumiy bazaga QORALAMA sifatida ko‘chirasizmi? Eski nusxa saqlanadi. Tekshirib chop etilmaguncha telefonda tashrifchiga ko‘rinmaydi.'))return;
    writing=true;renderLegacy();let imported=0,skipped=0;
    try{
      await refreshPrivate();
      if(privateError)throw {userMessage:privateError};
      const existing=new Set(staffRows.map(p=>p.id));
      for(const oldRow of old){
        if(!currentAccount(c,generation))return;
        const id=await stableId('plant',oldRow.id);
        if(!currentAccount(c,generation))return;
        if(existing.has(id)){skipped++;continue;}
        if((String(oldRow.lat??'').trim() || String(oldRow.lng??'').trim()) && !valid(oldRow))throw {userMessage:'«'+oldRow.name+'» koordinatalarini oldin tekshiring. Qolgan yozuvlar o‘zgarmadi.'};
        const publicCover=(Array.isArray(gallery[oldRow.id])?gallery[oldRow.id]:[]).find(p=>p?.public===true && model.validPhoto(p.image))?.image||'';
        const payload=plantPayload({...oldRow,photo:publicCover||(model.validPhoto(photos[oldRow.id])?photos[oldRow.id]:'')},c);
        rowResult(await c.client.from('tbg_plants').insert({...payload,id,status:'draft',created_by:c.user.id,laboratory_id:c.staff.laboratory_id||null}).select('id').single());
        imported++;existing.add(id);
      }
      if(currentAccount(c,generation))$('legacyResult').textContent=imported+' ta qoralama ko‘chirildi. '+skipped+' ta avval ko‘chirilgan yozuv takrorlanmadi. Xodim kabinetida tekshiring.';
    }catch(err){if(currentAccount(c,generation))$('legacyResult').textContent=imported+' ta ko‘chirildi. '+failure(err)+' Qayta urinish avvalgi yozuvlarni takrorlamaydi.';}
    finally{writing=false;if(currentAccount(c,generation))await afterMutation(true);renderLegacy();}
  };
  $('legacyCatalogImport').onclick=async()=>{
    const c=readyCatalog();if(!c || writing)return;
    const generation=accountGeneration;
    const local=load(SHOP_DRAFT_KEY,null);
    let source=local?.products?.length?local:null;
    try{
      if(!source){const r=await fetch('./shop-catalog.json',{cache:'no-store',credentials:'omit'});if(!r.ok)throw Error('fetch');source=await r.json();}
      if(!currentAccount(c,generation))return;
      const checkedSource=cleanShop(source);
      if(!checkedSource.products.length)return alert('Ko‘chiriladigan eski mahsulot yo‘q.');
      if(!confirm(checkedSource.products.length+' ta eski mahsulotni umumiy bazaga YASHIRILGAN holatda ko‘chirasizmi? Narx, qoldiq va aloqani tekshirib, har birini sotuvga e’lon qilasiz.'))return;
      writing=true;renderLegacy();let imported=0;
      await refreshPrivate();if(!catalogLoaded)throw {userMessage:catalogError};
      for(const p of checkedSource.products){
        if(!currentAccount(c,generation))return;
        const id=await stableId('product',p.id);
        if(!currentAccount(c,generation))return;
        if(catalogRows.some(r=>r.id===id || (p.sku && r.sku.toLowerCase()===p.sku.toLowerCase())))continue;
        if(!p.name || !Number.isSafeInteger(p.price) || p.price<=0 || !Number.isSafeInteger(p.stock) || p.stock<0)continue;
        rowResult(await c.client.from('tbg_catalog_products').insert({...p,id,active:false,created_by:c.user.id}).select('id').single());imported++;
      }
      if(!currentAccount(c,generation))return;
      if(!catalogSettings.phone && !catalogSettings.telegram){
        rowResult(await c.client.from('tbg_catalog_settings').update(checkedSource.settings).eq('id',1).eq('updated_at',catalogSettings.updated_at).select('id').single());
      }
      if(currentAccount(c,generation))$('legacyResult').textContent=imported+' ta mahsulot ko‘chirildi. Sotuvni boshqarishda tekshirib, e’lon qilish belgisini yoqing.';
    }catch(err){if(currentAccount(c,generation))$('legacyResult').textContent=failure(err)+' Avval ko‘chirilgan mahsulotlar qayta yaratilmaydi.';}
    finally{writing=false;if(currentAccount(c,generation))await afterMutation();renderLegacy();}
  };
  const originalTab=tab;
  tab=function(id,...args){if(id!=='manage')stopFieldGps();return originalTab(id,...args);};
  // Restoring an old JSON remains a local staging operation. render() cannot
  // make such rows public; publication always goes through the shared database.
  originalSetMode(false,false);roleTabs();renderLegacy();model.start();
})();
