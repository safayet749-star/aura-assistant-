const H={'Content-Type':'application/json'};
const out=(s,o)=>({statusCode:s,headers:H,body:JSON.stringify(o)});
const SYS=n=>`You are ${n}, a personal AI assistant. You are calm, intelligent, helpful and professional. Reply in the language the user writes in (Bengali or English). Explain difficult things simply. Be concise unless asked for detail. Put code in Markdown code blocks.`;
const CODE='You are an expert software engineer. Be precise and practical. Reply in the language the user writes in. Put all code in Markdown code blocks and keep explanations short.';
exports.handler=async ev=>{
  const key=process.env.ANTHROPIC_API_KEY;
  if(ev.httpMethod==='GET')return out(200,{configured:!!key});
  if(ev.httpMethod!=='POST')return out(405,{error:'Method not allowed'});
  if(!key)return out(503,{error:'AI is not configured yet. In Netlify open Site configuration → Environment variables, add ANTHROPIC_API_KEY, then redeploy.'});
  let b;try{b=JSON.parse(ev.body||'{}')}catch{return out(400,{error:'Bad request'})}
  const m=(Array.isArray(b.messages)?b.messages:[]).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string'&&x.content.trim()).slice(-30).map(x=>({role:x.role,content:x.content.slice(0,8000)}));
  while(m.length&&m[0].role!=='user')m.shift();
  if(!m.length)return out(400,{error:'No message provided'});
  try{
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',
      headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},
      body:JSON.stringify({model:process.env.AURA_MODEL||'claude-sonnet-4-6',max_tokens:1500,system:b.mode==='code'?CODE:SYS(String(b.name||'AURA').slice(0,30)),messages:m})});
    const j=await r.json();
    if(!r.ok)return out(502,{error:'AI provider error: '+((j.error&&j.error.message)||r.status)});
    return out(200,{reply:(j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('')});
  }catch(e){return out(502,{error:'Could not reach the AI provider.'})}
};
