// Offline (opt-in, Wi-Fi only): @mlc-ai/web-llm 0.2.89, vendored. Rules from build spec section 4.
export const MODELS={
  base16:{id:'SmolLM2-360M-Instruct-q4f16_1-MLC',label:'SmolLM2-360M (q4f16_1)',dl:'207 MB download',vram:'376 MB GPU memory',f16:true,upgrade:false},
  base32:{id:'SmolLM2-360M-Instruct-q4f32_1-MLC',label:'SmolLM2-360M (q4f32_1)',dl:'',vram:'579.61 MB GPU memory',f16:false,upgrade:false},
  gemma:{id:'gemma3-1b-it-q4f16_1-MLC',label:'Gemma 3 1B (q4f16_1)',dl:'602 MB download',vram:'711 MB GPU memory',f16:true,upgrade:true},
  llama:{id:'Llama-3.2-1B-Instruct-q4f16_1-MLC',label:'Llama-3.2-1B (q4f16_1)',dl:'704.5 MB download',vram:'879 MB GPU memory',f16:true,upgrade:true}};
// Qwen3-0.6B (1,403 MB GPU memory) is deliberately never offered.
const LS=window.localStorage,SS=window.sessionStorage,SENT='rca.sentinel';
export const state=()=>JSON.parse(LS.getItem('rca.offline')||'{"enabled":false,"passed":{},"failed":{},"active":null}');
const put=s=>LS.setItem('rca.offline',JSON.stringify(s));
export async function detect(){if(!('gpu' in navigator))return {gpu:false,f16:false,why:'This browser has no WebGPU (navigator.gpu is missing).'};
  let a=null;try{a=await navigator.gpu.requestAdapter()}catch(e){}if(!a)return {gpu:false,f16:false,why:'WebGPU is present but no GPU adapter was returned.'};
  return {gpu:true,f16:a.features.has('shader-f16')}}
export function baseFor(det){if(!det.gpu)return null;return det.f16?'base16':'base32'}
// Crash sentinel: set before each on-device stage, cleared after. If it survives a reload, that stage crashed the tab.
export function checkSentinel(){const s=SS.getItem(SENT);if(!s)return null;SS.removeItem(SENT);const v=JSON.parse(s);const st=state();st.failed[v.key]=true;delete st.passed[v.key];if(st.active===v.key)st.active=null;put(st);return v}
const arm=(key,stage)=>SS.setItem(SENT,JSON.stringify({key,stage,t:Date.now()}));const disarm=()=>SS.removeItem(SENT);
let wl=null;async function lib(){if(!wl)wl=await import('../vendor/web-llm-0.2.89.js');return wl}
export function busy(){return !!SS.getItem(SENT)}
async function load(key,onProgress){const m=MODELS[key];const w=await lib();
  return w.CreateMLCEngine(m.id,{initProgressCallback:p=>onProgress&&onProgress(p.text||'',p.progress||0)},{context_window_size:2048})}
export function wifiOk(){const c=navigator.connection;if(c&&(c.type==='cellular'||c.saveData))return false;return true}
// On-device test: load, generate 200 tokens, no tab reload. Passing unlocks the model.
export async function runTest(key,onProgress){if(!wifiOk())throw new Error('You look to be on cellular data or Data Saver. Connect to Wi-Fi first.');
  const st=state();if(MODELS[key].upgrade&&!Object.keys(st.passed).some(k=>!MODELS[k].upgrade))throw new Error('Pass the SmolLM2 test first. Upgrades unlock only after the base model works on this device.');
  arm(key,'test');let eng=null;try{eng=await load(key,onProgress);onProgress&&onProgress('Generating 200 test tokens…',1);
    const r=await eng.chat.completions.create({messages:[{role:'user',content:'Write a short motivational paragraph about building a business.'}],max_tokens:200,ignore_eos:true,temperature:0.7});
    const n=(r.usage&&r.usage.completion_tokens)||0;await eng.unload();eng=null;disarm();
    if(n<200)throw new Error('Test generated only '+n+' of 200 tokens.');
    const s=state();s.passed[key]=true;delete s.failed[key];s.enabled=true;if(!s.active||MODELS[key].upgrade===false&&!s.active)s.active=key;put(s);return n}
  catch(e){if(eng)try{await eng.unload()}catch(x){}disarm();const s=state();s.failed[key]=true;delete s.passed[key];put(s);throw e}}
export function setActive(key){const s=state();if(!s.passed[key])throw new Error('That model has not passed the on-device test.');s.active=key;put(s)}
export function disable(){const s=state();s.enabled=false;s.active=null;put(s)}
export function ready(){const s=state();return s.enabled&&s.active&&s.passed[s.active]?s.active:null}
export const OFFLINE_PROMPT='You are Rickey Carter\'s AI running offline as a small on-device model. Be brief and practical. Say clearly when a question needs the full online model or current information.';
// One stage at a time: load, answer, unload.
export async function* chat(messages,onProgress){const key=ready();if(!key)throw new Error('No offline model is ready.');arm(key,'chat');let eng=null;
  try{eng=await load(key,onProgress);const hist=messages.slice(-6).map(m=>({role:m.role,content:m.content}));
    const it=await eng.chat.completions.create({messages:[{role:'system',content:OFFLINE_PROMPT},...hist],stream:true,max_tokens:400,temperature:0.6});
    for await(const c of it){const d=c.choices&&c.choices[0]&&c.choices[0].delta&&c.choices[0].delta.content;if(d)yield d}}
  finally{if(eng)try{await eng.unload()}catch(e){}disarm()}}
