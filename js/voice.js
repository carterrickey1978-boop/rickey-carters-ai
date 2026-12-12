// Voice: MediaRecorder -> Groq Whisper (user's own key). Replies via speechSynthesis. No Web Speech recognition.
export const supported=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
export class Recorder{
  async start(){this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    const type=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
    this.rec=new MediaRecorder(this.stream,type?{mimeType:type}:undefined);this.chunks=[];this.rec.ondataavailable=e=>{if(e.data&&e.data.size)this.chunks.push(e.data)};this.rec.start();this.t0=Date.now()}
  stop(){return new Promise(res=>{if(!this.rec)return res(null);this.rec.onstop=()=>{this.stream.getTracks().forEach(t=>t.stop());const b=new Blob(this.chunks,{type:this.rec.mimeType||'audio/mp4'});this.rec=null;res({blob:b,ms:Date.now()-this.t0})};this.rec.stop()})}
  cancel(){try{if(this.rec)this.rec.stop();if(this.stream)this.stream.getTracks().forEach(t=>t.stop())}catch(e){}this.rec=null}}
const LS=window.localStorage;
function usage(){const d=new Date().toISOString().slice(0,10);const u=JSON.parse(LS.getItem('rca.groq')||'null');return u&&u.day===d?u:{day:d,count:0,recent:[]}}
export function groqUsage(){return usage()}
export async function groqTranscribe(blob,key){const u=usage();const now=Date.now();u.recent=u.recent.filter(t=>now-t<60000);
  if(u.count>=2000)throw new Error('Groq free plan limit reached: 2,000 transcriptions per day. Type instead, or try tomorrow.');
  if(u.recent.length>=20)throw new Error('Groq free plan limit: 20 transcriptions per minute. Wait a few seconds.');
  const ext=blob.type.includes('webm')?'webm':blob.type.includes('ogg')?'ogg':'m4a';const fd=new FormData();fd.append('file',blob,'speech.'+ext);fd.append('model','whisper-large-v3-turbo');fd.append('response_format','json');
  const r=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{'Authorization':'Bearer '+key},body:fd});
  u.count++;u.recent.push(now);LS.setItem('rca.groq',JSON.stringify(u));
  if(!r.ok){let t=await r.text();try{t=JSON.parse(t).error.message}catch(e){}throw new Error('Groq '+r.status+': '+String(t).slice(0,200))}
  return ((await r.json()).text||'').trim()}
// Fallback: the model's own audio input (Gemini key).
export async function geminiTranscribe(blob,key){const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=0x8000)s+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent',{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{role:'user',parts:[{text:'Transcribe this audio exactly. Reply with only the transcript.'},{inline_data:{mime_type:blob.type.split(';')[0]||'audio/mp4',data:btoa(s)}}]}]})});
  if(!r.ok){let t=await r.text();try{t=JSON.parse(t).error.message}catch(e){}throw new Error('Gemini '+r.status+': '+String(t).slice(0,200))}
  const j=await r.json();return ((j.candidates&&j.candidates[0].content.parts.map(p=>p.text||'').join(''))||'').trim()}
let voice=null;function pick(){const vs=speechSynthesis.getVoices();voice=vs.find(v=>/en-US/i.test(v.lang)&&/enhanced|premium|natural/i.test(v.name))||vs.find(v=>/en-US/i.test(v.lang))||vs[0]||null}
export function ttsUnlock(){if(!('speechSynthesis' in window))return;try{const u=new SpeechSynthesisUtterance('');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
export function speak(text,rate=1){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();if(!voice)pick();
  const parts=String(text).match(/[^.!?\n]+[.!?]*\s*/g)||[text];for(const p of parts){const u=new SpeechSynthesisUtterance(p.trim());if(voice)u.voice=voice;u.rate=rate;speechSynthesis.speak(u)}}
export function stopSpeaking(){if('speechSynthesis' in window)speechSynthesis.cancel()}
if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',pick);
