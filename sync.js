// Lesni evidence: safe, opt-in sync. Existing localStorage remains authoritative offline.
const FIREBASE_CONFIG={apiKey:'AIzaSyCa97ZsSSTZwM-Prm-1qHX2HAcguLbRStc',authDomain:'lesni-evidence.firebaseapp.com',projectId:'lesni-evidence',storageBucket:'lesni-evidence.firebasestorage.app',messagingSenderId:'1061777844631',appId:'1:1061777844631:web:dc0f0a34b7ebced0993cd2'};
const SYNC_LOCAL_KEY='lesniEvidenceV2';
let auth,store,user=null,busy=false,pending=false,timer=null,baseline={},baseKey='',lastStatus='';
const el=id=>document.getElementById(id);
const stable=obj=>JSON.stringify(obj);
const digest=obj=>{const text=stable(obj);let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)};
function status(text){lastStatus=text;const target=el('syncStatus');if(target)target.textContent=text}
function local(){try{const d=JSON.parse(localStorage.getItem(SYNC_LOCAL_KEY)||'[]');return Array.isArray(d)?d:[]}catch(e){return []}}
function saveLocal(data){localStorage.setItem(SYNC_LOCAL_KEY,JSON.stringify(data));window.dispatchEvent(new Event('lesni:remote-merged'))}
function baselineSave(){try{localStorage.setItem(baseKey,JSON.stringify(baseline))}catch(e){status('Nelze uložit stav synchronizace')}}
function schedule(){if(!user||!navigator.onLine||localStorage.getItem('lesniSyncOwnerUid')!==user.uid)return;clearTimeout(timer);timer=setTimeout(()=>syncNow(),1200)}
async function syncNow(){if(!user||!store||!navigator.onLine){status('Offline · čeká na internet');return}if(localStorage.getItem('lesniSyncOwnerUid')!==user.uid){status('Jiný Google účet: synchronizace zablokována');return}if(busy){pending=true;return}busy=true;status('Synchronizuji…');let conflicts=[];try{
 const col=store.collection('users').doc(user.uid).collection('records');const snapshot=await col.get({source:'server'});const remote=new Map(snapshot.docs.map(doc=>[doc.id,doc.data()]));const localRows=local();const localMap=new Map(localRows.map(j=>[String(j.id),j]));const ids=new Set([...remote.keys(),...localMap.keys(),...Object.keys(baseline)]);let merged=new Map(localMap),operations=[];
 for(const id of ids){const l=localMap.get(id),r=remote.get(id),base=baseline[id],lh=l?digest(l):null,rh=r?(r.deleted?null:r.hash):null;
  if(l&&r&&!r.deleted&&lh===rh){baseline[id]=lh;continue}
  const lc=base===undefined?Boolean(l):lh!==base,rc=base===undefined?Boolean(r):rh!==base;
  if(base===undefined){if(l&&r){conflicts.push(id);continue}if(l&&!r){operations.push({id,data:l,expected:null});continue}if(r&&!r.deleted){merged.set(id,r.payload);baseline[id]=rh;continue}continue}
  if(lc&&rc){if(lh===rh){baseline[id]=lh;continue}conflicts.push(id);continue}
  if(lc){operations.push({id,data:l||null,expected:r?r.hash:null,expectDeleted:r?.deleted||false});continue}
  if(rc){if(r&&!r.deleted)merged.set(id,r.payload);else merged.delete(id);baseline[id]=rh;continue}
 }
 // Preserve changes made during sync. Never overwrite locally modified rows.
 const fresh=local();const freshMap=new Map(fresh.map(j=>[String(j.id),j]));for(const [id,j] of merged){const original=localMap.get(id);if(!original&&!freshMap.has(id))freshMap.set(id,j);else if(original&&freshMap.has(id)&&digest(original)===digest(freshMap.get(id)))freshMap.set(id,j)}for(const id of localMap.keys())if(!merged.has(id)&&freshMap.has(id)&&digest(freshMap.get(id))===digest(localMap.get(id)))freshMap.delete(id);
 // Prevent duplicate annual log numbers when combining phone and PC.
 const used=new Map();for(const [id,j] of freshMap){const year=String(j.date||'').slice(0,4);for(const e of j.entries||[]){if(e.mode!=='kul')continue;const k=year+':'+e.seq;if(used.has(k)&&used.get(k)!==id){conflicts.push(id);if(!localMap.has(id))freshMap.delete(id);break}used.set(k,id)}}
 if(stable([...freshMap.values()])!==stable(fresh))saveLocal([...freshMap.values()]);
 for(const op of operations){const current=local().find(j=>String(j.id)===op.id);if((current?digest(current):null)!==(op.data?digest(op.data):null)){pending=true;continue}
  try{await store.runTransaction(async tx=>{const ref=col.doc(op.id),doc=await tx.get(ref),d=doc.exists?doc.data():null;if(d&&(d.hash!==op.expected||Boolean(d.deleted)!==Boolean(op.expectDeleted)))throw Error('Konflikt souběžné úpravy');if(!d&&op.expected!==null)throw Error('Záznam se mezitím změnil');tx.set(ref,{payload:op.data||null,hash:op.data?digest(op.data):null,deleted:!op.data,updatedAt:firebase.firestore.FieldValue.serverTimestamp()})});baseline[op.id]=op.data?digest(op.data):null}catch(e){conflicts.push(op.id)}}
 baselineSave();status(conflicts.length?'Pozor: '+conflicts.length+' konflikt(ů), nic nepřepsáno':'Synchronizováno ✓');
 }catch(e){console.error('Firestore sync',e);status('Chyba synchronizace: '+(e.code||e.message))}finally{busy=false;if(pending){pending=false;schedule()}}}
function loggedIn(u){user=u;el('syncLogin').hidden=!!u;el('syncLogout').hidden=!u;el('syncName').textContent=u?(u.displayName||u.email||'Přihlášen'):'Nepřihlášen';if(!u){baseline={};status('Pouze místní data');return}const owner=localStorage.getItem('lesniSyncOwnerUid');if(owner&&owner!==u.uid){status('Jiný Google účet: data tohoto zařízení jsou již přiřazena jinému pracovníkovi.');return}if(!owner)localStorage.setItem('lesniSyncOwnerUid',u.uid);baseKey='lesniSyncBase:'+u.uid;try{baseline=JSON.parse(localStorage.getItem(baseKey)||'{}')}catch(e){baseline={}}status(navigator.onLine?'Připraveno k synchronizaci':'Offline');schedule()}
async function login(){if(!auth){status('Google přihlášení není dostupné');return}try{const provider=new firebase.auth.GoogleAuthProvider();await auth.signInWithPopup(provider)}catch(e){if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment'].includes(e.code)){await auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider());return}status('Přihlášení: '+(e.code||e.message))}}
async function initialize(){if(!window.firebase){status('Firebase knihovna se nenačetla. Evidence funguje místně.');return}try{firebase.initializeApp(FIREBASE_CONFIG);auth=firebase.auth();store=firebase.firestore();auth.onAuthStateChanged(loggedIn);auth.getRedirectResult().catch(e=>status('Přihlášení: '+e.code));el('syncLogin').onclick=login;el('syncLogout').onclick=()=>auth.signOut();el('syncNow').onclick=syncNow;window.addEventListener('online',schedule);window.addEventListener('offline',()=>status('Offline · čeká na internet'));window.addEventListener('lesni:local-saved',schedule);document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});}catch(e){status('Firebase: '+e.message)}}
initialize();
