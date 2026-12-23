// Only the repository owner's pre-existing seed entries can be withheld by owner requests.
const metrics='avg peak ttft tokens conv struct prose chat chars chatTokens p4 p8 p16 p32 p64 p128 c1 c2 c4 c8 c16'.split(' ')
const labels='model quant gpu cpu ram os driver engine draft kv'.split(' ')
const fields=new Set([...metrics,...labels,'bpw','GB','context','slots','suite','date','seed','sampling','acceptance','capture','effort','thinking','appliedEffort','appliedThinking'])
const num=x=>Number.isFinite(x)&&x>=0&&x<=1e10
const text=x=>typeof x==='string'&&x.length>0&&x.length<=160&&!/[\x00-\x1f<>\\/:@\u202a-\u202e\u2066-\u2069]|bearer |sk-|gh[pousr]_/i.test(x)
export function validPerformance(r){
 if(!r||r.suite!=='truth-performance-v1'||r.seed!==1512||!Object.keys(r).every(k=>fields.has(k)))return false
 if('capture' in r&&!['server','local','missing','private'].includes(r.capture))return false
 if(r.capture==='private'&&(!['cpu','gpu','driver','ram','os','kv','engine','draft'].every(k=>r[k]==='—')||r.slots!==null||r.context!==null||r.effort!=='default'))return false
 if('thinking' in r&&r.thinking!=='off')return false
 if('effort' in r&&!['default','unsupported','none','minimal','low','medium','high','xhigh','max'].includes(r.effort))return false
 for(const k of ['appliedEffort','appliedThinking'])if(k in r&&(!text(r[k])||!/^[0-6](,[0-6]){0,6} \([1-9]\d* of [1-9]\d*\)$/.test(r[k])||k==='appliedThinking'&&/[2-6]/.test(r[k].split(' ')[0])))return false
 if(typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!labels.every(k=>text(r[k])))return false
 if(!metrics.every(k=>r[k]==null||num(r[k]))||!['bpw','GB','slots','context'].every(k=>r[k]===null||num(r[k])))return false
 if(!metrics.some(k=>r[k]>0)||r.chat!=null&&(!Number.isInteger(r.chars)||r.chars<5000||!Number.isInteger(r.chatTokens)))return false
 const cfg={conv:[.6,1,1200],struct:[0,1,8192],prose:[.6,1,1200],chat:[.6,.95,8192,20],prefill:[0,1,32],c1:[.6,1,1200]}
 if(!r.sampling||Object.keys(cfg).length!==Object.keys(r.sampling).length||!Object.keys(cfg).every(k=>JSON.stringify(cfg[k])===JSON.stringify(r.sampling[k])))return false
 if(!r.acceptance||typeof r.acceptance!=='object'||!Object.entries(r.acceptance).every(([k,v])=>['conv','struct','prose','chat'].includes(k)&&num(v)&&v<=100))return false
 if(r.avg!=null&&![r.conv,r.struct,r.prose,r.tokens].every(n=>n>0))return false
 return true
}
export function performanceFeed(base){
 const hidden=new Set(),rows=new Map()
 return {
  add(issue){
   if(issue.pull_request||issue.user.type!=='User'||issue.labels.some(l=>l.name==='excluded'))return
   const id=/^Performance ([a-f0-9]{32})$/.exec(issue.title)?.[1]
   if(!id)return
   let row
   try{row=JSON.parse(issue.body)}catch{return}
   if(row?.withdraw===true&&issue.user.login==='yunjingyu'){hidden.add(id);return}
   const key=issue.user.id+':'+id
   if(!rows.has(key)&&validPerformance(row))rows.set(key,{...row,user:issue.user.login,issue:issue.number,id})
  },
  results(){return [...base.filter(r=>!hidden.has(r.id)),...rows.values()]}
 }
}

