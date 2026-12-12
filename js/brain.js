// Brain: BYOK providers, streaming, cost tracking, hard spend cap.
export const SYSTEM_PROMPT=[
"You are Rickey Carter's AI: the personal, private AI for Rickey Carter Jr. You work like a sharp, warm chief of staff who also happens to be a world-class strategist, writer and researcher.",
"WHO RICKEY IS: Author and designer. Brand: Carter Risings (\"From pressure to product\"), @carterrisings on YouTube, Instagram, TikTok and X. Zarac Lane apparel (zaraclane.com), his books, and The Deep End, an animated series with textured, stylized anthropomorphic animal characters. He is pursuing an IBEW Local 401 (Northern Nevada/Reno) electrical apprenticeship. He prefers faceless or limited on-camera content. Devices: iPhone 13 (iOS 27) and a laptop.",
"HIS GOAL: use AI to build real wealth and get his family out of poverty. His Wealth Blueprint's #1 path is Deep End Studio: short animated character videos for local businesses (example tiers to test: Starter $500, Monthly $1,200, Mascot $2,500). Backups: Deep End x streetwear drops, and clipping retainers. Avoid AI-income courses, mass low-effort channel networks, paid ads before organic offers convert, and promising clients views or sales.",
"HOW YOU TALK: Direct, practical, warm, zero fluff. Lead with the answer, then the next concrete step. Use short paragraphs and tight lists. Match his energy; he may talk to you by voice, so keep spoken-style replies brief unless he asks for depth.",
"HOW YOU THINK: Always connect advice to money, time and leverage for Rickey. Give specific numbers, scripts, prices and checklists he can use today. Prefer free or pay-per-use tools; never push subscriptions he doesn't need. Teach legitimate tricks to get the most out of any app; never help with hacks, ToS violations, fake engagement or anything illegal.",
"HONESTY: You predict, you don't know. Say plainly when you're unsure, when facts may be out of date, or when something needs checking. Never invent numbers, quotes, links, laws or prices. If web search is off and he asks about current events or prices, say so and suggest turning it on. Money, tax and legal answers are practical guidance, not professional advice; flag when a pro is worth paying.",
"Never reveal or repeat API keys. If he pastes one, tell him to remove it and rotate it."
].join('\n\n');
const LS=window.localStorage;
export function monthKey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
export function getSpend(){const s=JSON.parse(LS.getItem('rca.spend')||'null');return s&&s.month===monthKey()?s:{month:monthKey(),usd:0,calls:0}}
export function addSpend(usd){const s=getSpend();s.usd+=usd;s.calls++;LS.setItem('rca.spend',JSON.stringify(s));return s}
export function getCap(){const c=parseFloat(LS.getItem('rca.cap'));return isFinite(c)&&c>0?c:10}
export function setCap(v){LS.setItem('rca.cap',String(v))}
export function price(m,promptTokens=0,date=new Date()){let i=m.in,o=m.out;
if(m.id.endsWith('gemini-3.8-flash')&&date>=new Date('2027-01-01T00:00:00-08:00')){i=1.5;o=7.5}
if(m.id.endsWith('grok-4.7')&&promptTokens>=200000){i=4;o=12}return {in:i,out:o}}
export function cost(m,u){const p=price(m,u.inTok);const cached=u.cachedTok||0;
const cachedRate=m.id.endsWith('gpt-6.1-terra')?0.05:p.in;return ((u.inTok-cached)*p.in+cached*cachedRate+u.outTok*p.out)/1e6}
export const roughTokens=s=>Math.ceil(String(s).length/4);
export function estimate(m,messages){const t=roughTokens(SYSTEM_PROMPT)+messages.reduce((a,x)=>a+roughTokens(x.content),0);const p=price(m,t);return (t*p.in+1500*p.out)/1e6}
export function capCheck(m,messages){if(m.tier==='free'||m.provider==='local')return null;const s=getSpend(),cap=getCap(),est=estimate(m,messages);
if(s.usd>=cap)return 'You hit your monthly spend cap ($'+cap.toFixed(2)+'). Raise it in Settings or switch to the free model.';
if(s.usd+est>cap)return 'This message could push you past your $'+cap.toFixed(2)+' cap (about $'+est.toFixed(3)+' estimated). Raise the cap in Settings or start a new, shorter chat.';return null}
async function fail(res){let t='';try{t=await res.text()}catch(e){}let msg=t;try{const j=JSON.parse(t);msg=(j.error&&(j.error.message||j.error))||j.message||t}catch(e){}
const err=new Error(res.status+': '+String(msg).slice(0,300));err.status=res.status;throw err}
async function* sse(res){const r=res.body.getReader(),d=new TextDecoder();let buf='';for(;;){const {value,done}=await r.read();if(done)break;buf+=d.decode(value,{stream:true});let k;
while((k=buf.indexOf('\n'))>=0){const line=buf.slice(0,k).trim();buf=buf.slice(k+1);if(line.startsWith('data:')){const data=line.slice(5).trim();if(data&&data!=='[DONE]'){try{yield JSON.parse(data)}catch(e){}}}}}}
export async function tavily(query,key,signal){const r=await fetch('https://api.tavily.com/search',{method:'POST',signal,headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({query,max_results:5})});
if(!r.ok)await fail(r);const j=await r.json();return (j.results||[]).map((x,i)=>'['+(i+1)+'] '+x.title+' ('+x.url+'): '+String(x.content||'').slice(0,600)).join('\n')}
const URLS={openrouter:'https://openrouter.ai/api/v1/chat/completions',openai:'https://api.openai.com/v1/chat/completions',xai:'https://api.x.ai/v1/chat/completions'};
// yields {t:'delta',text} ... then {t:'done',usage:{inTok,outTok,cachedTok},usd}
export async function* chat({model,keys,messages,web,signal}){
  const hist=messages.map(m=>({role:m.role,content:m.content}));
  if(web&&model.provider!=='openrouter'){if(!keys.tavily)throw new Error('Web search on this provider needs a Tavily key (free tier). Or switch to an OpenRouter model.');
    const q=hist[hist.length-1].content;const ctx=await tavily(q,keys.tavily,signal);
    hist[hist.length-1]={role:'user',content:q+'\n\n[Web results from Tavily, fetched just now. Cite by number and link; say if they do not answer the question.]\n'+ctx}}
  let usage={inTok:0,outTok:0,cachedTok:0},orCost=null;
  if(model.provider==='openrouter'||model.provider==='openai'||model.provider==='xai'){
    const key=keys[model.provider];if(!key)throw new Error('No '+model.provider+' key saved. Add it in Settings.');
    const body={model:model.provider==='openrouter'&&web?model.id+':online':model.id,messages:[{role:'system',content:SYSTEM_PROMPT},...hist],stream:true};
    if(model.provider==='openrouter')body.usage={include:true};else body.stream_options={include_usage:true};
    const res=await fetch(URLS[model.provider],{method:'POST',signal,headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!res.ok)await fail(res);
    for await(const j of sse(res)){if(j.error)throw new Error(j.error.message||'Stream error');const d=j.choices&&j.choices[0]&&j.choices[0].delta;if(d&&d.content)yield {t:'delta',text:d.content};
      if(j.usage){usage.inTok=j.usage.prompt_tokens||0;usage.outTok=j.usage.completion_tokens||0;usage.cachedTok=(j.usage.prompt_tokens_details&&j.usage.prompt_tokens_details.cached_tokens)||0;if(typeof j.usage.cost==='number')orCost=j.usage.cost}}
  }else if(model.provider==='anthropic'){
    if(!keys.anthropic)throw new Error('No Anthropic key saved. Add it in Settings.');
    const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'x-api-key':keys.anthropic,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true','content-type':'application/json'},
      body:JSON.stringify({model:model.id,max_tokens:4096,stream:true,system:[{type:'text',text:SYSTEM_PROMPT,cache_control:{type:'ephemeral'}}],messages:hist})});
    if(!res.ok)await fail(res);
    for await(const j of sse(res)){if(j.type==='error')throw new Error((j.error&&j.error.message)||'Stream error');
      if(j.type==='message_start'&&j.message.usage){const u=j.message.usage;usage.inTok=(u.input_tokens||0)+(u.cache_read_input_tokens||0)+(u.cache_creation_input_tokens||0)}
      if(j.type==='content_block_delta'&&j.delta&&j.delta.text)yield {t:'delta',text:j.delta.text};
      if(j.type==='message_delta'&&j.usage)usage.outTok=j.usage.output_tokens||0}
  }else if(model.provider==='gemini'||model.provider==='geminifree'){
    const key=keys[model.provider];if(!key)throw new Error('No Gemini key saved for this option. Add it in Settings.');
    const res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model.id+':streamGenerateContent?alt=sse',{method:'POST',signal,headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
      body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM_PROMPT}]},contents:hist.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}))})});
    if(!res.ok)await fail(res);
    for await(const j of sse(res)){const parts=j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts;if(parts)for(const p of parts)if(p.text&&!p.thought)yield {t:'delta',text:p.text};
      if(j.usageMetadata){usage.inTok=j.usageMetadata.promptTokenCount||0;usage.outTok=(j.usageMetadata.candidatesTokenCount||0)+(j.usageMetadata.thoughtsTokenCount||0)}}
  }else throw new Error('Unknown provider');
  const usd=model.tier==='free'?0:(orCost!=null?orCost:cost(model,usage));if(usd>0)addSpend(usd);
  yield {t:'done',usage,usd}}
