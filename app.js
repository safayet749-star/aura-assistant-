(()=>{
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),K='aura.v1';
const def={chats:[],cur:null,s:{name:'AURA',voice:true,lang:'en-US',theme:'cyan'},notes:'',tasks:[]};
let D;try{D={...def,...JSON.parse(localStorage.getItem(K))};D.s={...def.s,...D.s}}catch{D=structuredClone(def)}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch{toast('Storage is full or blocked.')}};
const esc=t=>t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const md=t=>t.split('```').map((p,i)=>i%2?'<pre><code>'+esc(p.replace(/^\w*\n/,''))+'</code></pre>':esc(p).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')).join('');
let tt;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3200)}
const setS=x=>{document.body.dataset.s=x;$('#status').textContent=x.toUpperCase()};

/* chats */
function cur(){let c=D.chats.find(x=>x.id===D.cur);if(!c){c={id:Date.now().toString(36),title:'New chat',m:[]};D.chats.push(c);D.cur=c.id;save()}return c}
function render(){const c=cur(),l=$('#log');l.innerHTML='';
 if(!c.m.length)l.innerHTML=`<div class="hello">Hello. I’m ${esc(D.s.name)}.<br>Ask me anything — বাংলা বা English.</div>`;
 c.m.forEach(m=>{const d=document.createElement('div');d.className='msg '+m.r;d.innerHTML=m.r==='u'?esc(m.t).replace(/\n/g,'<br>'):md(m.t);l.append(d)});
 l.scrollTop=l.scrollHeight}
function typing(){const d=document.createElement('div');d.className='msg a dots';d.innerHTML='<span></span><span></span><span></span>';$('#log').append(d);$('#log').scrollTop=1e9}
function drawChats(){const l=$('#chats');l.innerHTML='';
 D.chats.filter(c=>c.m.length||c.id===D.cur).reverse().forEach(c=>{
  const r=document.createElement('div');r.className='ch'+(c.id===D.cur?' on':'');
  const t=document.createElement('button');t.textContent=c.title;t.onclick=()=>{D.cur=c.id;save();render();openP(null)};
  const e=document.createElement('button');e.textContent='✎';e.onclick=()=>{const n=prompt('Rename chat',c.title);if(n&&n.trim()){c.title=n.trim().slice(0,40);save();drawChats()}};
  const x=document.createElement('button');x.textContent='✕';x.onclick=()=>{if(!confirm('Delete this chat?'))return;D.chats=D.chats.filter(z=>z.id!==c.id);if(D.cur===c.id)D.cur=null;save();render();drawChats()};
  r.append(t,e,x);l.append(r)})}
$('#newc').onclick=()=>{if(cur().m.length){D.cur=null;render()}openP(null)};
$('#clr').onclick=()=>{const c=cur();if(!c.m.length)return;if(confirm('Clear this conversation?')){c.m=[];c.title='New chat';save();render()}};

/* AI */
async function ask(messages,mode){
 let r;try{r=await fetch('/.netlify/functions/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,mode,name:D.s.name})})}catch{throw new Error('Can’t reach the AI backend. Check your connection.')}
 let j={};try{j=await r.json()}catch{}
 if(!r.ok)throw new Error(j.error||(r.status===404?'AI backend not found. Deploy this project to Netlify with its functions folder (see README) — it can’t run from a plain static host.':'Server error '+r.status));
 return j.reply}
let busy=false;
async function send(t){t=t.trim();if(!t||busy)return;busy=true;stopSpeak();const c=cur();
 c.m.push({r:'u',t});if(c.title==='New chat')c.title=t.slice(0,32);save();render();setS('thinking');typing();
 try{const rep=await ask(c.m.filter(x=>x.r!=='e').slice(-30).map(x=>({role:x.r==='u'?'user':'assistant',content:x.t})));
  c.m.push({r:'a',t:rep});save();setS('online');render();if(D.s.voice)speak(rep)}
 catch(e){c.m.push({r:'e',t:e.message});save();setS('online');render()}
 busy=false}
$('#send').onclick=()=>{const v=$('#inp').value;$('#inp').value='';send(v)};
$('#inp').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#send').click()}};

/* voice */
function speak(t){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(t.replace(/```[\s\S]*?```/g,' code block. ').replace(/[*`#]/g,''));
 u.lang=/[\u0980-\u09FF]/.test(t)?'bn-BD':D.s.lang;u.onstart=()=>setS('speaking');u.onend=u.onerror=()=>{if(document.body.dataset.s==='speaking')setS('online')};speechSynthesis.speak(u)}
function stopSpeak(){if('speechSynthesis' in window)speechSynthesis.cancel();if(document.body.dataset.s==='speaking')setS('online')}
$('#stop').onclick=stopSpeak;
$('#vt').onclick=()=>{D.s.voice=!D.s.voice;if(!D.s.voice)stopSpeak();save();applyS()};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
$('#mic').onclick=()=>{
 if(!SR)return toast('Speech recognition isn’t supported here. Try Chrome on Android.');
 if(rec){rec.stop();return}
 stopSpeak();const r=rec=new SR();r.lang=D.s.lang;r.interimResults=true;
 r.onstart=()=>{setS('listening');$('#mic').classList.add('on')};
 r.onresult=e=>{$('#inp').value=[...e.results].map(x=>x[0].transcript).join('')};
 r.onerror=e=>toast('Mic: '+(e.error==='not-allowed'?'permission denied':e.error));
 r.onend=()=>{rec=null;$('#mic').classList.remove('on');setS('online');const v=$('#inp').value;if(v.trim()){$('#inp').value='';send(v)}};
 r.start()};

/* panels */
const P=['hist','tools','set'];
function openP(id){P.forEach(p=>$('#'+p).classList.toggle('on',p===id));$('#bd').classList.toggle('on',!!id)}
$('#bHist').onclick=()=>{drawChats();openP('hist')};$('#bTools').onclick=()=>openP('tools');$('#bSet').onclick=()=>openP('set');$('#bd').onclick=()=>openP(null);
$$('[data-x]').forEach(b=>b.onclick=()=>openP(null));
$$('.tabs .chip').forEach(b=>b.onclick=()=>{$$('.tabs .chip').forEach(x=>x.classList.toggle('on',x===b));$$('.tp').forEach(p=>p.classList.toggle('on',p.id===b.dataset.t))});

/* settings */
let col='#00e5ff';
function applyS(){document.documentElement.dataset.theme=D.s.theme;col=getComputedStyle(document.documentElement).getPropertyValue('--a').trim()||col;
 $('#name').textContent=D.s.name.toUpperCase();document.title=D.s.name;$('#vt').classList.toggle('on',D.s.voice);$('#vt').textContent=D.s.voice?'🔊 Voice on':'🔇 Voice off'}
$('#sN').value=D.s.name;$('#sV').checked=D.s.voice;$('#sL').value=D.s.lang;$('#sT').value=D.s.theme;
$('#sN').onchange=e=>{D.s.name=e.target.value.trim().slice(0,20)||'AURA';save();applyS();render()};
$('#sV').onchange=e=>{D.s.voice=e.target.checked;if(!D.s.voice)stopSpeak();save();applyS()};
$('#sL').onchange=e=>{D.s.lang=e.target.value;save()};
$('#sT').onchange=e=>{D.s.theme=e.target.value;save();applyS()};
$('#wipe').onclick=()=>{if(confirm('Delete all chats, notes, tasks and settings on this device?')){localStorage.removeItem(K);location.reload()}};
$('#tc').onclick=async()=>{const o=$('#cs');o.textContent='Checking…';try{const r=await fetch('/.netlify/functions/chat');const j=await r.json();o.textContent=j.configured?'✓ Connected — API key found.':'Backend is live, but ANTHROPIC_API_KEY is missing.'}catch{o.textContent='Backend not reachable. Deploy to Netlify first.'}};

/* calculator */
const kp=$('#kp'),cd=$('#cd');let ex='';
['C','(',')','⌫','7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'].forEach(k=>{const b=document.createElement('button');b.textContent=k==='*'?'×':k==='/'?'÷':k;b.onclick=()=>{
 if(k==='C')ex='';else if(k==='⌫')ex=ex.slice(0,-1);
 else if(k==='='){if(/^[\d+\-*/().\s]+$/.test(ex)){try{const v=Function('"use strict";return('+ex+')')();ex=Number.isFinite(v)?String(+v.toFixed(10)):'';if(!ex)toast('Cannot divide by zero')}catch{toast('Invalid expression')}}}
 else ex+=k;cd.value=ex||'0'};kp.append(b)});
/* notes */
$('#nt').value=D.notes;$('#nt').oninput=e=>{D.notes=e.target.value;save()};
/* tasks */
function tasks(){const l=$('#tkL');l.innerHTML='';D.tasks.forEach((t,i)=>{const d=document.createElement('div');d.className='tki'+(t.d?' d':'');
 const c=document.createElement('input');c.type='checkbox';c.checked=t.d;c.onchange=()=>{t.d=c.checked;save();tasks()};
 const s=document.createElement('span');s.textContent=t.t;const x=document.createElement('button');x.textContent='✕';x.onclick=()=>{D.tasks.splice(i,1);save();tasks()};
 d.append(c,s,x);l.append(d)})}
const addT=()=>{const v=$('#tk').value.trim();if(!v)return;D.tasks.push({t:v.slice(0,120),d:false});$('#tk').value='';save();tasks()};
$('#tkA').onclick=addT;$('#tk').onkeydown=e=>{if(e.key==='Enter')addT()};
/* clock */
const tick=()=>{const n=new Date();$('#ck').textContent=n.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});$('#cdt').textContent=n.toLocaleDateString([],{weekday:'long',year:'numeric',month:'long',day:'numeric'}).toUpperCase()};
tick();setInterval(tick,1000);
/* code helper */
$('#cr').onclick=async()=>{const code=$('#ci').value.trim();if(!code)return toast('Paste some code or a request first.');
 const o=$('#co');o.style.display='block';o.innerHTML='<span class="dots"><span></span><span></span><span></span></span>';setS('thinking');
 try{o.innerHTML=md(await ask([{role:'user',content:$('#cm').value+'\n\n'+code}],'code'))}catch(e){o.textContent=e.message}setS('online')};

/* particles */
const cv=$('#fx'),cx=cv.getContext('2d');let W,H,ps=[];
const rs=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight;ps=Array.from({length:Math.min(50,W/9|0)},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.4+.3,v:Math.random()*.3+.05,o:Math.random()*.5+.15}))};
addEventListener('resize',rs);rs();
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)(function f(){if(!document.hidden){cx.clearRect(0,0,W,H);cx.fillStyle=col;ps.forEach(p=>{p.y-=p.v;if(p.y<0){p.y=H;p.x=Math.random()*W}cx.globalAlpha=p.o;cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.3);cx.fill()})}requestAnimationFrame(f)})();

applyS();render();tasks();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
