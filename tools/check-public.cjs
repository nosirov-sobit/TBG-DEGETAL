'use strict';
// Read-only release gate. Does not log a key, private row, or staff account.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {validPublicKey,PROJECT,normalizePlant,normalizeCatalog}=require('../shared-data.js');
const context={window:{}};vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../shared-config.js'),'utf8'),context);
const key=context.window.GARDEN_PUBLIC_CONFIG?.publicKey;
if(!validPublicKey(key)){
  console.error('NOT ACTIVATED: shared-config.js has no valid public key for the fixed project.');process.exitCode=2;
}else (async()=>{
  const headers={apikey:key,'Content-Type':'application/json'};
  if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
  async function read(name,body){
    const response=await fetch(PROJECT+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error(name+' returned HTTP '+response.status);
    return response.json();
  }
  let after=null,count=0,withoutCoordinates=0;
  for(let page=0;page<400;page++){
    const rows=await read('tbg_public_plants_v1',{p_after:after,p_limit:250});
    if(!Array.isArray(rows))throw Error('Plant RPC did not return a list.');
    for(const raw of rows){
      const plant=normalizePlant(raw);if(!plant)throw Error('Malformed public plant.');
      for(const privateField of ['created_by','laboratory_id','sync_revision','status'])if(privateField in raw)throw Error('Private field exposed: '+privateField);
      if('by' in (raw.botanical_extra||{}))throw Error('Private planter field exposed.');
      if(plant.lat===null)withoutCoordinates++;count++;
    }
    if(rows.length<250)break;
    const next=rows.at(-1).id;if(!next || next===after || page===399)throw Error('Incomplete pagination.');after=next;
  }
  const catalog=normalizeCatalog(await read('tbg_public_catalog_v1',{}));
  for(const table of ['tbg_staff','tbg_plants','tbg_catalog_products','tbg_catalog_settings']){
    const r=await fetch(PROJECT+'/rest/v1/'+table+'?select=*&limit=0',{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
    const denial=await r.json().catch(()=>null);
    if(![401,403].includes(r.status) || denial?.code!=='42501')throw Error('Anonymous base-table access not denied for '+table+' (HTTP '+r.status+').');
  }
  console.log(JSON.stringify({readOnly:true,publicRpc:'verified',plants:count,plantsWithoutCoordinates:withoutCoordinates,
    activeProducts:catalog.products.length,anonymousBaseTables:'denied',checkedAt:new Date().toISOString()},null,2));
})().catch(error=>{console.error('NOT READY:',error.message);process.exitCode=1;});
