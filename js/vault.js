// PIN vault: PBKDF2-SHA256 (600,000 iterations) -> AES-GCM 256. Keys never leave this device.
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export const ITER=600000;const SLOT='rca.vault';
let ck=null,salt=null;
async function derive(pin,s,iter){const base=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey']);
return crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export const hasVault=()=>!!localStorage.getItem(SLOT);
export const unlocked=()=>!!ck;
export async function create(pin,data){salt=crypto.getRandomValues(new Uint8Array(16));ck=await derive(pin,salt,ITER);await save(data)}
export async function save(data){if(!ck)throw new Error('Locked');const iv=crypto.getRandomValues(new Uint8Array(12));
const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},ck,enc.encode(JSON.stringify(data)));
localStorage.setItem(SLOT,JSON.stringify({v:1,kdf:'PBKDF2-SHA256',iter:ITER,salt:b64(salt),iv:b64(iv),ct:b64(ct)}))}
export async function unlock(pin){const v=JSON.parse(localStorage.getItem(SLOT));const s=unb64(v.salt);const k=await derive(pin,s,v.iter);
const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(v.iv)},k,unb64(v.ct));ck=k;salt=s;return JSON.parse(dec.decode(pt))}
export function lock(){ck=null;salt=null}
export function wipe(){lock();localStorage.removeItem(SLOT)}
