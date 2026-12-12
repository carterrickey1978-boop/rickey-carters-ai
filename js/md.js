const E={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>E[c]);
function inline(t){const codes=[];t=t.replace(/\x60([^\x60]+)\x60/g,(m,c)=>{codes.push(c);return '\u0000'+(codes.length-1)+'\u0000'});
t=esc(t);
t=t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,a,u)=>'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+a+'</a>');
t=t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:])/g,(m,p,u)=>p+'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+u+'</a>');
t=t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g,'$1<em>$2</em>').replace(/(^|[\s(])_([^_\n]+?)_(?=[\s).,;:!?]|$)/g,'$1<em>$2</em>');
return t.replace(/\u0000(\d+)\u0000/g,(m,i)=>'<code>'+esc(codes[+i])+'</code>')}
const row=s=>s.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'));
const isList=l=>/^\s*([-*+]|\d+[.)])\s+/.test(l);
const isBlock=l=>/^\x60\x60\x60/.test(l)||/^#{1,6}\s/.test(l)||/^\s*>/.test(l)||isList(l)||/^\s*\|/.test(l)||/^\s*(-{3,}|\*{3,})\s*$/.test(l);
export function md(src){const L=String(src).replace(/\r/g,'').split('\n');const o=[];let i=0;
while(i<L.length){const l=L[i];
if(/^\x60\x60\x60/.test(l)){const b=[];i++;while(i<L.length&&!/^\x60\x60\x60/.test(L[i]))b.push(L[i++]);i++;o.push('<pre><code>'+esc(b.join('\n'))+'</code></pre>');continue}
if(/^\s*$/.test(l)){i++;continue}
const h=l.match(/^(#{1,6})\s+(.*)$/);if(h){const n=Math.min(h[1].length+1,6);o.push('<h'+n+'>'+inline(h[2])+'</h'+n+'>');i++;continue}
if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)){o.push('<hr>');i++;continue}
if(/^\s*\|/.test(l)&&i+1<L.length&&/^\s*\|?\s*:?-{2,}/.test(L[i+1])){const hd=row(l);i+=2;const rs=[];while(i<L.length&&/^\s*\|/.test(L[i]))rs.push(row(L[i++]));
o.push('<div class="tw"><table><thead><tr>'+hd.map(c=>'<th>'+inline(c)+'</th>').join('')+'</tr></thead><tbody>'+rs.map(r=>'<tr>'+r.map(c=>'<td>'+inline(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');continue}
if(/^\s*>/.test(l)){const b=[];while(i<L.length&&/^\s*>/.test(L[i]))b.push(L[i++].replace(/^\s*>\s?/,''));o.push('<blockquote>'+md(b.join('\n'))+'</blockquote>');continue}
if(isList(l)){const it=[];while(i<L.length){const m=L[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);if(m){it.push({ind:m[1].length,ord:/\d/.test(m[2]),t:m[3]});i++;continue}
if(/^\s{2,}\S/.test(L[i])&&it.length){it[it.length-1].t+=' '+L[i].trim();i++;continue}break}
let h2='';const st=[];for(const x of it){while(st.length&&x.ind<st[st.length-1].ind)h2+='</li></'+st.pop().tag+'>';const top=st[st.length-1];
if(!top||x.ind>top.ind){const tag=x.ord?'ol':'ul';st.push({ind:x.ind,tag});h2+='<'+tag+'><li>'}else h2+='</li><li>';h2+=inline(x.t)}
while(st.length)h2+='</li></'+st.pop().tag+'>';o.push(h2);continue}
const b=[l];i++;while(i<L.length&&!/^\s*$/.test(L[i])&&!isBlock(L[i]))b.push(L[i++]);o.push('<p>'+inline(b.join(' '))+'</p>')}
return o.join('\n')}
export const plain=s=>String(s).replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g,' ').replace(/[*_#>\x60|]/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/https?:\/\/\S+/g,'link');
