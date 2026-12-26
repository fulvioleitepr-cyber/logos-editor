const allowed = 'https://fulvioleitepr-cyber.github.io';
export default { async fetch(request) {
  const origin = request.headers.get('Origin');
  const headers = new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'});
  const reply = (status, data) => new Response(JSON.stringify(data), {status,headers});
  if (origin && origin !== allowed) return reply(403,{error:'origin_not_allowed'});
  if (origin === allowed) headers.set('Access-Control-Allow-Origin',allowed);
  if (new URL(request.url).pathname !== '/health') return reply(404,{error:'not_found'});
  if (request.method === 'OPTIONS') {
    if (request.headers.get('Access-Control-Request-Method') !== 'GET') return reply(405,{error:'method_not_allowed'});
    if (origin !== allowed || request.headers.get('Access-Control-Request-Headers')?.trim()) return reply(403,{error:'preflight_not_allowed'});
    headers.set('Access-Control-Allow-Methods','GET, OPTIONS');
    return new Response(null,{status:204,headers});
  }
  if (request.method !== 'GET') { headers.set('Allow','GET, OPTIONS'); return reply(405,{error:'method_not_allowed'}); }
  return reply(200,{service:'logos-backend',status:'ok',apiVersion:1,contextualAI:false});
}};

