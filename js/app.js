import {md,plain,esc} from './md.js';
import * as V from './vault.js';
import * as B from './brain.js';
import * as Voice from './voice.js';
import * as Off from './offline.js';
export const VERSION='2026.12.12-3';
const $=s=>document.querySelector(s);const LS=localStorage;
function h(tag,a={},...kids){const e=document.createElement(tag);for(const k in a){const v=a[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v===true)e.setAttribute(k,'');else e.setAttribute(k,v)}
  for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}return e}
const ext=(href,txt)=>h('a',{href,target:'_blank',rel:'noopener noreferrer'},txt);
function toast(t,ms=2600){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,ms)}
const money=v=>'$'+(v<0.01&&v>0?v.toFixed(4):v.toFixed(2));
const d2=n=>Number.isInteger(n)?String(n):n.toFixed(2);
const fmtP=m=>m.tier==='free'?'Free':'$'+d2(m.in)+' / $'+d2(m.out)+' per 1M tokens';
const S={keys:{},models:null,content:null,lessons:null,prompts:null,chats:[],cur:null,busy:false,web:LS.getItem('rca.web')==='1',speak:LS.getItem('rca.speak')!=='0',view:'chat'};
const KEYS=[
 {k:'openrouter',name:'OpenRouter',need:'Main brain (one key, every top model)',ph:'sk-or-…'},
 {k:'groq',name:'Groq',need:'Voice: turns your speech into text (free plan)',ph:'gsk_…'},
 {k:'anthropic',name:'Anthropic (optional)',need:'Direct Claude access ($5 minimum prepay)',ph:'sk-ant-…'},
 {k:'openai',name:'OpenAI (optional)',need:'Direct GPT access',ph:'sk-…'},
 {k:'xai',name:'xAI (optional)',need:'Direct Grok access',ph:'xai-…'},
 {k:'gemini',name:'Gemini, paid (optional)',need:'Direct Gemini access on a billed key',ph:'AIza… or auth key'},
 {k:'geminifree',name:'Gemini, free tier (optional)',need:'Free fallback brain. Google may use prompts and humans may review them.',ph:'AI Studio key'},
 {k:'tavily',name:'Tavily (optional)',need:'Web search for non-OpenRouter models (1,000 free credits/month)',ph:'tvly-…'}];
// ---------- boot ----------
async function boot(){
  if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(e=>console.warn('SW',e.message))}
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  const crash=Off.checkSentinel();if(crash)LS.setItem('rca.crashnote',JSON.stringify(crash));
  const [m,c,l,p]=await Promise.all(['data/models.json','data/content.json','data/lessons.json','data/prompts.json'].map(u=>fetch(u).then(r=>r.json())));
  S.models=m;S.content=c;S.lessons=l;S.prompts=p;S.chats=JSON.parse(LS.getItem('rca.chats')||'[]');
  window.addEventListener('online',status);window.addEventListener('offline',status);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)S.hiddenAt=Date.now();else if(S.hiddenAt&&Date.now()-S.hiddenAt>10*60000&&V.unlocked())lockNow()});
  if(!V.hasVault())setupScreen();else lockScreen()}
// ---------- gate: setup + lock ----------
function gate(...kids){const g=$('#gate');g.replaceChildren(h('img',{class:'logo',src:'icons/icon-512.png',alt:''}),...kids);g.hidden=false;$('#shell').hidden=true}
function setupScreen(){const p1=h('input',{type:'password',inputmode:'numeric',autocomplete:'new-password',class:'pin',placeholder:'••••••',maxlength:'12','aria-label':'New PIN'});
  const p2=h('input',{type:'password',inputmode:'numeric',autocomplete:'new-password',class:'pin',placeholder:'••••••',maxlength:'12','aria-label':'Repeat PIN'});const err=h('p',{class:'mut'});
  gate(h('h1',{},"Rickey Carter's AI"),h('p',{class:'sub'},'Your private AI. No subscription: you pay only for what you use, straight to the AI company.'),
   h('div',{class:'card'},h('h3',{},'Step 1 of 2: create your PIN'),h('p',{class:'mut'},'Your PIN locks your API keys with strong encryption (PBKDF2 + AES-GCM) on this device. Keys and chats never leave your phone or laptop except to talk to the AI you pick. If you forget the PIN, you re-enter your keys.'),
    h('label',{class:'f'},'PIN (6 to 12 digits)'),p1,h('label',{class:'f'},'Repeat PIN'),p2,err,
    h('button',{class:'btn pri',id:'mkpin',onclick:async e=>{const a=p1.value,b=p2.value;if(!/^\d{6,12}$/.test(a)){err.textContent='Use 6 to 12 digits.';return}if(a!==b){err.textContent="The PINs don't match.";return}
      e.target.disabled=true;e.target.textContent='Encrypting…';await V.create(a,{});S.keys={};keysScreen(true)}},'Create PIN')))}
function howTo(){return h('div',{class:'card'},h('h3',{},'How to get your keys (about 5 minutes)'),
  h('p',{},h('b',{},'1. OpenRouter key (the brain)')),h('ol',{class:'steps'},
   h('li',{},'Go to ',ext('https://openrouter.ai','openrouter.ai'),' and sign in (Google sign-in works).'),
   h('li',{},'Open ',ext('https://openrouter.ai/settings/credits','Credits'),' and add money. Minimum $5; OpenRouter adds a 5.5% card fee. It is a prepaid wallet, not a subscription.'),
   h('li',{},'Open ',ext('https://openrouter.ai/settings/keys','Keys'),', tap Create Key, give it a credit limit (for example $10), and copy it. It starts with sk-or-.'),
   h('li',{},'Paste it below.')),
  h('p',{},h('b',{},'2. Groq key (your voice, free)')),h('ol',{class:'steps'},
   h('li',{},'Go to ',ext('https://console.groq.com/keys','console.groq.com/keys'),' and sign in.'),
   h('li',{},'Tap Create API Key, name it "Rickey AI", copy it (starts with gsk_).'),
   h('li',{},'Free plan: 20 voice messages a minute, 2,000 a day.')),
  h('p',{},h('b',{},'3. Optional: free backup brain')),h('p',{class:'mut'},'Get a key at ',ext('https://aistudio.google.com/api-keys','aistudio.google.com/api-keys'),'. ',h('b',{},'Privacy warning: '),'on Google\'s free tier your prompts may be used to improve Google products and humans may review them. Don\'t use it for private business or family details.'))}
function keyInputs(){const box=h('div',{});const ins={};for(const d of KEYS){const i=h('input',{type:'password',autocomplete:'off',spellcheck:'false',placeholder:S.keys[d.k]?'Saved ✓ (paste to replace)':d.ph,'data-k':d.k,'aria-label':d.name+' key'});ins[d.k]=i;
  box.append(h('label',{class:'f'},h('b',{},d.name),' · ',d.need),i)}return {box,ins}}
async function saveKeys(ins){let n=0;for(const k in ins){const v=ins[k].value.trim();if(v){S.keys[k]=v;n++}ins[k].value=''}await V.save(S.keys);return n}
function keysScreen(first){const {box,ins}=keyInputs();
  gate(h('h1',{},first?'Step 2 of 2: add your keys':'Your keys'),h('p',{class:'sub'},'Paste the keys you have. You can add the rest later in Settings.'),howTo(),
   h('div',{class:'card'},box,h('div',{class:'row'},h('button',{class:'btn pri',onclick:async()=>{const n=await saveKeys(ins);toast(n?n+' key(s) encrypted and saved':'No new keys entered');enterApp()}},'Save and open the app'),
    h('button',{class:'btn',onclick:()=>enterApp()},'Skip for now'))))}
function lockScreen(){const p=h('input',{type:'password',inputmode:'numeric',autocomplete:'current-password',class:'pin',placeholder:'PIN',maxlength:'12','aria-label':'PIN'});const err=h('p',{class:'mut'});
  const go=async()=>{const wait=+(LS.getItem('rca.locku')||0);if(Date.now()<wait){err.textContent='Too many tries. Wait '+Math.ceil((wait-Date.now())/1000)+'s.';return}
    err.textContent='Unlocking…';try{S.keys=await V.unlock(p.value);LS.removeItem('rca.fails');enterApp()}catch(e){const f=+(LS.getItem('rca.fails')||0)+1;LS.setItem('rca.fails',f);if(f>=5)LS.setItem('rca.locku',Date.now()+Math.min(300,15*2**(f-5))*1000);err.textContent='Wrong PIN.';p.value=''}};
  p.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  gate(h('h1',{},"Rickey Carter's AI"),h('p',{class:'sub'},'Locked. Enter your PIN.'),h('div',{class:'card'},p,err,h('button',{class:'btn pri',id:'unlock',onclick:go},'Unlock'),
    h('p',{class:'mut'},'Forgot it? ',h('button',{class:'btn sm bad',onclick:()=>{if(confirm('Erase saved keys and set a new PIN? Your chats stay.')){V.wipe();setupScreen()}}},'Reset PIN and keys'))));setTimeout(()=>p.focus(),50)}
function lockNow(){V.lock();S.keys={};Voice.stopSpeaking();lockScreen()}
function enterApp(){$('#gate').hidden=true;$('#shell').hidden=false;if(!S.built){buildShell();S.built=true}status();show(S.view);
  const cn=LS.getItem('rca.crashnote');if(cn){LS.removeItem('rca.crashnote');const v=JSON.parse(cn);alert('Heads up: the on-device model '+Off.MODELS[v.key].label+' crashed the app during its '+v.stage+'. It has been turned off. The app will use the cloud brain instead.')}}
// ---------- shell ----------
function buildShell(){$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)});
  $('#lockBtn').onclick=lockNow;$('#setBtn').onclick=()=>show('settings');renderChat();renderWealth();renderLearn();renderApps();renderBrief()}
function show(v){S.view=v;for(const s of document.querySelectorAll('.view'))s.hidden=s.id!=='v-'+v;for(const b of document.querySelectorAll('#tabs button'))b.classList.toggle('on',b.dataset.v===v);if(v==='settings')renderSettings()}
function status(){const on=navigator.onLine;const local=useLocal();$('#offBadge').hidden=!local;$('#status').textContent=!on?(Off.ready()?'Offline · on-device model':'Offline · saved content only'):'Online · '+curModel().label;
  const send=$('#send');if(send){const blocked=!on&&!Off.ready();send.disabled=blocked||S.busy;$('#inp').placeholder=blocked?"You're offline. Download the small on-device model in Settings over Wi-Fi, or wait for signal.":'Message your AI…'}}
// ---------- models ----------
function allModels(){const L=S.models.models.slice();const k=Off.ready();if(k)L.push({key:'local:'+k,provider:'local',id:Off.MODELS[k].id,label:'On-device: '+Off.MODELS[k].label,tier:'local',in:0,out:0,note:'Offline, small model. Short tasks only, no web search.'});return L}
function curModel(){const k=LS.getItem('rca.model')||S.models.defaults.mid;return allModels().find(m=>m.key===k)||S.models.models.find(m=>m.key===S.models.defaults.mid)}
const hasKey=m=>m.provider==='local'||!!S.keys[m.provider];
const useLocal=()=>curModel().provider==='local'||(!navigator.onLine&&!!Off.ready());
function setModel(k){LS.setItem('rca.model',k);const m=curModel();if(m.tier==='free'&&!LS.getItem('rca.freeok')){if(!confirm('Free tier privacy warning: Google may use what you send to improve its products, and human reviewers may read it. Use it only for non-private questions. Continue?')){LS.setItem('rca.model',S.models.defaults.mid);return}LS.setItem('rca.freeok','1')}renderChatBar();status()}
function pickerSheet(){const cur=curModel();const PN={openrouter:'OpenRouter',anthropic:'Anthropic',openai:'OpenAI',xai:'xAI',gemini:'Gemini (paid)',geminifree:'Gemini free-tier'};const groups={openrouter:'OpenRouter (your main key)',anthropic:'Anthropic direct',openai:'OpenAI direct',xai:'xAI direct',gemini:'Google Gemini direct',geminifree:'Free fallback',local:'On this device'};const box=h('div',{});
  box.append(h('h3',{},'Pick a brain'),h('p',{class:'mut'},'Prices are per 1 million tokens (input / output). A typical message is a few thousand tokens, so most replies cost well under a cent to a few cents.'));
  for(const g in groups){const ms=allModels().filter(m=>m.provider===g);if(!ms.length)continue;box.append(h('p',{class:'mut'},h('b',{},groups[g])));
    for(const m of ms){const ok=hasKey(m);box.append(h('button',{class:'mrow'+(m.key===cur.key?' on':''),disabled:!ok,onclick:()=>{closeSheet();setModel(m.key)}},
      h('div',{},h('div',{},m.label,' ',m.key===S.models.defaults.mid?h('span',{class:'badge gold'},'Default'):null,m.tier==='top'?h('span',{class:'badge'},'Top-tier'):null),h('small',{},m.provider==='local'?'Free · runs on your device':fmtP(m)),m.note?h('small',{},m.note):null,!ok?h('small',{},'Add your '+PN[g]+' key in Settings to use this'):null)))}}
  const mo=S.models.monthly;box.append(h('div',{class:'card'},h('b',{},'Rough monthly cost'),h('p',{class:'mut'},'Mid-frontier (Sonnet 5.5, Grok 4.7, GPT-6.2 Sol): light use about '+mo.mid.light+', heavy about '+mo.mid.heavy+'. Top-tier (Fable 5.2, GPT-6.2 Astra): light about '+mo.top.light+', heavy about '+mo.top.heavy+'. Estimates from your team\'s research, Dec 5, 2026.')));
  openSheet(box)}
function openSheet(el){$('#sheetbox').replaceChildren(el,h('button',{class:'btn',onclick:closeSheet},'Close'));$('#sheet').hidden=false}
function closeSheet(){$('#sheet').hidden=true}
// ---------- chat ----------
function saveChats(){LS.setItem('rca.chats',JSON.stringify(S.chats.slice(0,60)))}
function curChat(){if(!S.cur){S.cur={id:Date.now().toString(36),title:'New chat',created:Date.now(),messages:[]};S.chats.unshift(S.cur)}return S.cur}
function renderChat(){const v=$('#v-chat');v.replaceChildren(h('div',{class:'chatbar',id:'chatbar'}),h('div',{class:'msgs',id:'msgs'}),composer());renderChatBar();renderMsgs()}
function renderChatBar(){const m=curModel(),top=m.key===S.models.defaults.top;const bar=$('#chatbar');if(!bar)return;
  bar.replaceChildren(h('button',{class:'modelchip',id:'modelchip',onclick:pickerSheet},m.label+' · '+(m.provider==='local'?'on-device':fmtP(m).replace(' per 1M tokens','/1M'))),
   h('button',{class:'tog'+(top?' on':''),title:'One tap: smartest model',onclick:()=>setModel(top?S.models.defaults.mid:S.models.defaults.top)},top?'★ Smartest':'☆ Smartest'),
   h('button',{class:'tog'+(S.web?' on':''),title:'Web search',onclick:()=>{S.web=!S.web;LS.setItem('rca.web',S.web?'1':'0');renderChatBar();toast(S.web?'Web search on (OpenRouter web search adds a small per-search fee)':'Web search off')}},'🌐'),
   h('button',{class:'tog',title:'Chats',onclick:historySheet},'☰'),h('button',{class:'tog',title:'New chat',onclick:()=>{S.cur=null;renderMsgs()}},'＋'));spendLine()}
function spendLine(){const e=$('#spend');if(!e)return;const s=B.getSpend(),cap=B.getCap();e.textContent='This month: '+money(s.usd)+' of your '+money(cap)+' cap · '+s.calls+' paid replies';if(s.usd>=cap*0.8)e.style.color='var(--warn)'}
function composer(){const ta=h('textarea',{id:'inp',rows:'1',placeholder:'Message your AI…','aria-label':'Message'});
  ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,140)+'px'});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();send()}});
  const mic=h('button',{class:'mic',id:'mic','aria-label':'Hold to talk'},'🎙️');const lbl=h('div',{class:'miclbl',id:'miclbl'},'Hold to talk · tap again to stop');
  const rec=new Voice.Recorder();let recording=false,downAt=0;
  const start=async()=>{if(recording||S.busy)return;if(!Voice.supported()){toast('Voice recording is not available in this browser');return}if(Off.busy()){toast('Wait: the on-device model is working');return}
    Voice.stopSpeaking();Voice.ttsUnlock();try{recording=true;downAt=Date.now();mic.classList.add('rec');lbl.textContent='Listening… let go to send';await rec.start()}catch(e){recording=false;mic.classList.remove('rec');lbl.textContent='Hold to talk';toast('Microphone blocked: allow it in Settings › Safari › Microphone')}};
  const stop=async()=>{if(!recording)return;recording=false;mic.classList.remove('rec');const r=await rec.stop();if(!r||r.ms<400){lbl.textContent='Too short. Hold the button while you talk.';return}
    lbl.textContent='Turning speech into text…';try{let text='';if(S.keys.groq)text=await Voice.groqTranscribe(r.blob,S.keys.groq);else if(S.keys.gemini||S.keys.geminifree)text=await Voice.geminiTranscribe(r.blob,S.keys.gemini||S.keys.geminifree);else throw new Error('Add your free Groq key in Settings to talk to me.');
      lbl.textContent='Hold to talk · tap again to stop';if(!text){toast("I didn't catch that");return}send(text,true)}catch(e){lbl.textContent='Hold to talk';toast(e.message,5000)}};
  mic.addEventListener('pointerdown',e=>{e.preventDefault();if(recording){stop();return}start()});
  mic.addEventListener('pointerup',()=>{if(recording&&Date.now()-downAt>600)stop()});mic.addEventListener('pointercancel',()=>{if(recording)stop()});mic.addEventListener('contextmenu',e=>e.preventDefault());
  return h('div',{class:'composer'},h('div',{class:'inrow'},ta,h('button',{class:'btn pri',id:'send',onclick:()=>send()},'Send')),h('div',{class:'micwrap'},mic,lbl),h('div',{class:'spend',id:'spend'}))}
function suggestions(){const acts=S.content.wealth.match(/## 6\.[^\n]*\n([\s\S]*?)\n## /);return ['Walk me through this week\'s first 5 actions from my Wealth Blueprint and help me do #1 right now.','Write 3 short, personal pitch messages for a Reno barbershop offering a Deep End Studio Starter video ($500).','Quiz me on Lesson 1 from my AI course, one question at a time.','What\'s the smartest way to use ChatGPT, Grok, Claude and Gemini together for The Deep End?']}
function renderMsgs(){const box=$('#msgs');if(!box)return;const c=S.cur;box.replaceChildren();
  if(!c||!c.messages.length){const e=h('div',{class:'empty'},h('p',{},h('b',{},'What are we building today, Rickey?')),h('p',{class:'mut'},'Type, or hold the mic and talk. '+(Object.keys(S.keys).length?'':'First add your keys in Settings (⚙︎).')));
    for(const s of suggestions())e.append(h('button',{class:'btn sug',onclick:()=>send(s)},s));box.append(e);return}
  for(const m of c.messages)box.append(msgEl(m));box.scrollTop=box.scrollHeight}
function msgEl(m){const e=h('div',{class:'msg '+m.role+(m.err?' err':'')});if(m.role==='user')e.textContent=m.content;else{const b=h('div',{class:'md',html:md(m.content||'…')});e.append(b);
  e.append(h('div',{class:'meta'},m.model?h('span',{},m.model):null,m.usd!=null?h('span',{},m.usd?money(m.usd):'free'):null,
    h('button',{onclick:()=>{navigator.clipboard.writeText(m.content).then(()=>toast('Copied'))}},'Copy'),h('button',{onclick:()=>Voice.speak(plain(m.content),+(LS.getItem('rca.rate')||1))},'Speak'),
    m.err&&S.keys.geminifree?h('button',{onclick:()=>{setModel('geminifree:gemini-4-hydrogen');retry()}},'Retry with free Gemini'):null))}return e}
function retry(){const c=S.cur;if(!c)return;while(c.messages.length&&c.messages[c.messages.length-1].role==='assistant')c.messages.pop();const last=c.messages.pop();if(last)send(last.content)}
async function send(text,voiced){const ta=$('#inp');text=(text!=null?text:ta.value).trim();if(!text||S.busy)return;const m=useLocal()&&curModel().provider!=='local'?allModels().find(x=>x.provider==='local'):curModel();
  if(!m){toast("You're offline and no on-device model is ready");return}
  if(m.provider!=='local'&&!hasKey(m)){toast('Add your '+({openrouter:'OpenRouter',anthropic:'Anthropic',openai:'OpenAI',xai:'xAI',gemini:'Gemini',geminifree:'Gemini free-tier'}[m.provider])+' key in Settings first',4000);show('settings');return}
  const c=curChat();const hist=c.messages.filter(x=>!x.err);const outgoing=[...hist,{role:'user',content:text}];
  const capMsg=B.capCheck(m,outgoing);if(capMsg){toast(capMsg,6000);return}
  ta.value='';ta.style.height='auto';Voice.ttsUnlock();c.messages.push({role:'user',content:text});if(c.title==='New chat')c.title=text.slice(0,48);
  const a={role:'assistant',content:'',model:m.label};c.messages.push(a);renderMsgs();S.busy=true;status();
  const box=$('#msgs');const el=box.lastChild;const body=el.querySelector('.md');let raf=0;const paint=()=>{body.innerHTML=md(a.content||'…');box.scrollTop=box.scrollHeight;raf=0};
  try{if(m.provider==='local'){Voice.stopSpeaking();for await(const d of Off.chat(outgoing,(t)=>{$('#status').textContent=t.slice(0,60)})){a.content+=d;if(!raf)raf=requestAnimationFrame(paint)}a.usd=0}
    else{for await(const ev of B.chat({model:m,keys:S.keys,messages:outgoing,web:S.web})){if(ev.t==='delta'){a.content+=ev.text;if(!raf)raf=requestAnimationFrame(paint)}else a.usd=ev.usd}}
    if(!a.content)a.content='(No text came back. Try again or pick another model.)'}
  catch(e){a.err=true;a.content='**That did not go through.** '+e.message+(e.status===402?' Add credits at https://openrouter.ai/settings/credits':'')+(e.status===401?' Check the key in Settings.':'')}
  S.busy=false;saveChats();renderMsgs();status();spendLine();if(S.speak&&!a.err&&(voiced||LS.getItem('rca.speakall')==='1'))Voice.speak(plain(a.content),+(LS.getItem('rca.rate')||1))}
function historySheet(){const box=h('div',{},h('h3',{},'Your chats'),h('p',{class:'mut'},'Saved only on this device.'));if(!S.chats.length)box.append(h('p',{class:'mut'},'No chats yet.'));
  for(const c of S.chats)box.append(h('button',{class:'mrow',onclick:()=>{S.cur=c;closeSheet();renderMsgs()}},h('div',{},c.title,h('small',{},new Date(c.created).toLocaleString()+' · '+c.messages.length+' messages'))));
  if(S.chats.length)box.append(h('button',{class:'btn bad sm',onclick:()=>{if(confirm('Delete all chats on this device?')){S.chats=[];S.cur=null;saveChats();closeSheet();renderMsgs()}}},'Delete all chats'));openSheet(box)}
function ask(text){show('chat');S.cur=null;renderMsgs();const ta=$('#inp');ta.value=text;ta.dispatchEvent(new Event('input'));ta.focus()}
// ---------- wealth ----------
function section(mdText,head){const re=new RegExp('^## '+head+'[^\\n]*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))','m');const m=mdText.match(re);return m?m[1].trim():''}
function renderWealth(){const w=S.content.wealth;const path=section(w,'3\\. Recommendation');const acts=section(w,'6\\. ').split('\n').filter(l=>/^\d+\./.test(l)).map(l=>l.replace(/^\d+\.\s*/,''));
  const done=JSON.parse(LS.getItem('rca.actions')||'{}');const list=h('div',{});
  acts.forEach((t,i)=>{const cb=h('input',{type:'checkbox',id:'act'+i});cb.checked=!!done[i];cb.onchange=()=>{done[i]=cb.checked;LS.setItem('rca.actions',JSON.stringify(done))};
    list.append(h('div',{class:'check'},cb,h('label',{for:'act'+i,html:md(t).replace(/^<p>|<\/p>$/g,'')}),h('button',{class:'btn sm',onclick:()=>ask('Help me do this action from my Wealth Blueprint right now, step by step: '+t)},'Do it')))});
  const pm=path.match(/### #1 path: ([^\n]+)\n([\s\S]*?)(?=\n### )/);
  $('#v-wealth').replaceChildren(h('div',{class:'card hero'},h('span',{class:'badge gold'},'#1 path'),h('h3',{},pm?pm[1]:'Deep End Studio'),h('div',{class:'md',html:md(pm?pm[2]:'')})),
   h('div',{class:'card'},h('h3',{},'This week\'s first 5 actions'),list,h('p',{class:'mut'},'Checkmarks save on this device.')),
   h('div',{class:'card'},h('h3',{},'Full AI Wealth Blueprint v1.1'),h('div',{class:'md',html:md(w)})))}
// ---------- learn ----------
function renderLearn(tab){tab=tab||S.learnTab||'lessons';S.learnTab=tab;const v=$('#v-learn');const tabs=h('div',{class:'chips'});
  for(const [k,l] of [['lessons','Lessons ('+S.lessons.lesson_count+')'],['prompts','Prompts ('+S.prompts.template_count+')'],['cheat','Cheat sheet']])tabs.append(h('button',{class:'chip'+(k===tab?' on':''),onclick:()=>renderLearn(k)},l));
  const body=h('div',{});v.replaceChildren(tabs,body);
  if(tab==='lessons'){const prog=JSON.parse(LS.getItem('rca.quiz')||'{}');body.append(h('p',{class:'mut'},S.lessons.title+' · '+S.lessons.lesson_count+' lessons, '+S.lessons.quiz_question_count+' quiz questions · checked '+S.lessons.last_verified));
    for(const L of S.lessons.lessons){const sc=prog[L.id];body.append(h('button',{class:'mrow lesson',onclick:()=>lessonView(L)},h('div',{},L.order+'. '+L.title),sc!=null?h('span',{class:'badge '+(sc===L.quiz.length?'ok':'')},sc+'/'+L.quiz.length):h('span',{class:'badge'},'Start')))}}
  if(tab==='prompts'){const cats=S.prompts.categories;const f=S.pcat||'all';const chips=h('div',{class:'chips'},h('button',{class:'chip'+(f==='all'?' on':''),onclick:()=>{S.pcat='all';renderLearn('prompts')}},'All'));
    for(const c of cats)chips.append(h('button',{class:'chip'+(f===c.id?' on':''),onclick:()=>{S.pcat=c.id;renderLearn('prompts')}},c.name+' ('+c.count+')'));body.append(chips);
    for(const p of S.prompts.templates.filter(p=>f==='all'||p.category===f))body.append(h('div',{class:'card'},h('h3',{},p.id+' · '+p.title),h('p',{class:'mut'},'When: '+p.when_to_use),h('pre',{class:'md'},p.template),
      h('details',{},h('summary',{class:'mut'},'Example filled in'),h('p',{class:'mut'},p.example_fill)),h('div',{class:'row'},h('button',{class:'btn sm',onclick:()=>navigator.clipboard.writeText(p.template).then(()=>toast('Copied'))},'Copy'),h('button',{class:'btn sm pri',onclick:()=>ask(p.template)},'Use in chat'))))}
  if(tab==='cheat')body.append(h('div',{class:'card md',html:md(S.content.cheatsheet)}))}
function lessonView(L){const v=$('#v-learn');const q=h('div',{class:'quiz'});let score=0,answered=0;
  L.quiz.forEach((x,qi)=>{const card=h('div',{class:'card'},h('b',{},'Q'+(qi+1)+'. '+x.question));const fb=h('p',{class:'mut'});
    x.options.forEach(o=>{const letter=o.trim()[0];const b=h('button',{class:'btn',onclick:()=>{if(card.dataset.done)return;card.dataset.done='1';answered++;const right=letter===x.answer;if(right)score++;b.classList.add(right?'right':'wrong');
      for(const bb of card.querySelectorAll('button'))if(bb.textContent.trim()[0]===x.answer)bb.classList.add('right');fb.textContent=(right?'Correct. ':'Not quite. ')+x.explanation;
      if(answered===L.quiz.length){const p=JSON.parse(LS.getItem('rca.quiz')||'{}');p[L.id]=score;LS.setItem('rca.quiz',JSON.stringify(p));toast('Score: '+score+'/'+L.quiz.length)}}},o);card.append(b)});card.append(fb);q.append(card)});
  v.replaceChildren(h('button',{class:'btn sm',onclick:()=>renderLearn('lessons')},'‹ All lessons'),h('div',{class:'card'},h('h3',{},L.order+'. '+L.title),h('div',{class:'md',html:md(L.explanation)}),
    h('p',{},h('b',{},'Example: '),L.example),h('p',{},h('b',{},'Trick: '),L.trick)),
   h('div',{class:'card'},h('h3',{},'Prompt to try'),h('pre',{class:'md'},L.prompt_template),h('button',{class:'btn sm pri',onclick:()=>ask(L.prompt_template)},'Use in chat')),
   h('h3',{},'Quiz'),q,h('div',{class:'card'},h('h3',{},'Sources'),h('ul',{},(L.sources||[]).map(s=>h('li',{},s.url?ext(s.url,s.title||s.url):s.title)))));v.scrollTop=0}
// ---------- apps ----------
function renderApps(id){id=id||S.app||'universal-method';S.app=id;const pbs=S.content.playbooks;const chips=h('div',{class:'chips'});
  for(const p of pbs)chips.append(h('button',{class:'chip'+(p.id===id?' on':''),onclick:()=>renderApps(p.id)},p.label));const p=pbs.find(x=>x.id===id);
  $('#v-apps').replaceChildren(chips,h('div',{class:'card'},h('div',{class:'row'},h('span',{class:'badge ok'},'Checked for iPhone 13 · iOS 27.2.1'),h('button',{class:'btn sm',onclick:()=>ask('Using my '+p.label+' playbook as a starting point, teach me the 3 highest-leverage tricks I should use today for Carter Risings and The Deep End.')},'Ask AI to coach me')),h('div',{class:'md',html:md(p.md)})));$('#v-apps').scrollTop=0}
// ---------- briefing ----------
function renderBrief(){const b=S.content.briefing;$('#v-brief').replaceChildren(h('div',{class:'card hero'},h('span',{class:'badge gold'},'From your AI Intelligence Desk'),h('h3',{},b.title+' · '+new Date(b.date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})),
  h('p',{class:'mut'},'Latest briefing your team has verified. For news since then, ask for a fresh brief (uses web search; costs a few cents on OpenRouter).'),
  h('button',{class:'btn pri',onclick:()=>{S.web=true;LS.setItem('rca.web','1');renderChatBar();ask('Give me today\'s AI briefing: the 5 most useful AI developments from the last 7 days for a faceless creator and animated-series studio (video generation, voice, editing, monetization). For each: what changed, the date, the source link, and one way I can use it this week. Mark anything you could not confirm.')}},'Get a fresh brief')),
  h('div',{class:'card md',html:md(b.md)}))}
// ---------- settings ----------
function renderSettings(){const v=$('#v-settings');const {box,ins}=keyInputs();const keyList=h('div',{});
  for(const d of KEYS)if(S.keys[d.k])keyList.append(h('div',{class:'mrow'},h('div',{},d.name,h('small',{},'Saved, encrypted')),h('div',{class:'row'},
    h('button',{class:'btn sm',onclick:e=>{if(confirm('Show this key on screen? Anyone who can see your screen, or a screenshot or screen recording, could copy it and spend your money. Only continue somewhere private.'))e.target.closest('.mrow').querySelector('small').textContent=S.keys[d.k]}},'Reveal'),
    h('button',{class:'btn sm bad',onclick:async()=>{if(confirm('Remove the '+d.name+' key from this device?')){delete S.keys[d.k];await V.save(S.keys);renderSettings();renderChatBar()}}},'Remove'))));
  const cap=h('input',{type:'number',min:'1',step:'1',value:String(B.getCap()),'aria-label':'Monthly cap in dollars'});const s=B.getSpend();
  const rate=h('input',{type:'range',min:'0.7',max:'1.4',step:'0.1',value:LS.getItem('rca.rate')||'1','aria-label':'Voice speed'});rate.onchange=()=>LS.setItem('rca.rate',rate.value);
  const sp=h('input',{type:'checkbox',id:'sp'});sp.checked=S.speak;sp.onchange=()=>{S.speak=sp.checked;LS.setItem('rca.speak',sp.checked?'1':'0')};
  const spa=h('input',{type:'checkbox',id:'spa'});spa.checked=LS.getItem('rca.speakall')==='1';spa.onchange=()=>LS.setItem('rca.speakall',spa.checked?'1':'0');
  const offBox=h('div',{});offlineCard(offBox);const gu=Voice.groqUsage();
  const np1=h('input',{type:'password',inputmode:'numeric',class:'pin',placeholder:'New PIN',maxlength:'12','aria-label':'New PIN'});
  v.replaceChildren(h('button',{class:'btn sm',onclick:()=>show('chat')},'‹ Back to chat'),h('h2',{},'Settings'),
   h('div',{class:'card'},h('h3',{},'Your keys'),h('p',{class:'mut'},'Encrypted with your PIN and stored only on this device.'),keyList,box,h('button',{class:'btn pri',onclick:async()=>{const n=await saveKeys(ins);toast(n?n+' key(s) saved':'Nothing new to save');renderSettings();renderChatBar()}},'Save keys'),h('details',{},h('summary',{class:'mut'},'How to get keys'),howTo())),
   h('div',{class:'card'},h('h3',{},'Spending'),h('p',{},'This month: ',h('b',{},money(s.usd)),' across '+s.calls+' paid replies (estimate; OpenRouter replies use the exact cost it reports).'),h('label',{class:'f'},'Hard monthly cap in US$ (the app refuses to send past it)'),cap,
    h('div',{class:'row'},h('button',{class:'btn',onclick:()=>{const x=parseFloat(cap.value);if(!(x>0)){toast('Enter a dollar amount');return}B.setCap(x);toast('Cap set to '+money(x));spendLine()}},'Save cap')),
    h('p',{class:'mut'},'Also set a credit limit on your key at ',ext('https://openrouter.ai/settings/keys','openrouter.ai/settings/keys'),' so a stolen key cannot drain your wallet.')),
   h('div',{class:'card'},h('h3',{},'Prices'),h('div',{class:'md',html:md('| Model | Input / Output per 1M tokens |\n|---|---|\n'+S.models.models.filter(m=>m.provider==='openrouter').map(m=>'| '+m.label+' | $'+d2(m.in)+' / $'+d2(m.out)+(m.note?' · '+m.note:'')+' |').join('\n')+'\n| Gemini 4 Hydrogen (free tier) | Free, with the privacy warning |')}),h('p',{class:'mut'},S.models.source)),
   h('div',{class:'card'},h('h3',{},'Voice'),h('p',{class:'mut'},'Speech-to-text: Groq Whisper on your own key. Used today: '+gu.count+' of 2,000 (free plan: 20 a minute). Replies are read aloud by your device\'s built-in voice.'),
    h('div',{class:'check'},sp,h('label',{for:'sp'},'Read replies aloud after I talk')),h('div',{class:'check'},spa,h('label',{for:'spa'},'Read every reply aloud, even typed ones')),h('label',{class:'f'},'Voice speed'),rate),
   h('div',{class:'card'},h('h3',{},'Offline mode (optional)'),offBox),
   h('div',{class:'card'},h('h3',{},'Security'),h('div',{class:'row'},h('button',{class:'btn',onclick:lockNow},'Lock now')),h('label',{class:'f'},'Change PIN (6 to 12 digits)'),np1,
    h('button',{class:'btn',onclick:async()=>{if(!/^\d{6,12}$/.test(np1.value)){toast('Use 6 to 12 digits');return}await V.create(np1.value,S.keys);np1.value='';toast('PIN changed')}},'Change PIN'),
    h('p',{class:'mut'},'Auto-locks after 10 minutes in the background.'),h('button',{class:'btn bad',onclick:()=>{if(confirm('Erase everything on this device: keys, chats, progress?')){LS.clear();V.wipe();location.reload()}}},'Erase everything')),
   h('p',{class:'mut'},"Rickey Carter's AI · build "+VERSION))}
async function offlineCard(box){const det=await Off.detect();const st=Off.state();const base=Off.baseFor(det);const prog=h('p',{class:'mut'});
  box.append(h('p',{class:'mut'},'A small AI that runs on your device with no signal. Wi-Fi only download. Short tasks only, no web search. It never runs at the same time as voice.'));
  if(!det.gpu){box.append(h('p',{},'Not available here: '+det.why+' The app stays cloud-only.'));return}
  box.append(h('p',{class:'mut'},'This device: WebGPU yes, shader-f16 '+(det.f16?'yes':'no')+'.'));
  const row=(key)=>{const m=Off.MODELS[key];const passed=st.passed[key],failed=st.failed[key];const lockedUp=m.upgrade&&!Object.keys(st.passed).some(k=>!Off.MODELS[k].upgrade);
    return h('div',{class:'mrow'},h('div',{},m.label+(st.active===key?' · in use':''),h('small',{},[m.dl,m.vram].filter(Boolean).join(' · ')),h('small',{},passed?'Passed on-device test':failed?'Failed or crashed on this device':lockedUp?'Unlocks after the SmolLM2 test passes':'Not downloaded')),
      passed?(st.active===key?h('span',{class:'badge ok'},'Active'):h('button',{class:'btn sm',onclick:()=>{Off.setActive(key);renderSettings();status()}},'Use')):
      h('button',{class:'btn sm pri',disabled:lockedUp,onclick:async e=>{if(!confirm('Download and test '+m.label+'? '+(m.dl?m.dl+'. ':'')+'Use Wi-Fi. The test loads it and writes 200 words; if your device crashes, it gets turned off automatically.'))return;
        e.target.disabled=true;try{Voice.stopSpeaking();const n=await Off.runTest(key,(t,p)=>{prog.textContent=Math.round(p*100)+'% · '+t.slice(0,80)});toast('Passed: '+n+' tokens on-device');renderSettings();status();renderChatBar()}catch(x){prog.textContent='Did not pass: '+x.message;e.target.disabled=false}}},'Download & test'))};
  box.append(row(base));if(det.f16){box.append(h('p',{class:'mut'},'Bigger, smarter upgrades (only after the base model works here):'),row('gemma'),row('llama'))}
  box.append(prog);if(st.enabled)box.append(h('button',{class:'btn sm',onclick:()=>{Off.disable();renderSettings();status();renderChatBar()}},'Turn offline mode off'))}
document.addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
window.__rca={V,B,Off,S,VERSION};
boot().catch(e=>{console.error(e);document.body.append(h('p',{class:'card'},'Could not start: '+e.message))});
