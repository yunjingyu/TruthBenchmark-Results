import fs from 'node:fs/promises'
import {unpack,validate,stable,median} from './site/check.mjs'
import {performanceFeed} from './performance-feed.mjs'
import {previousIndex,issuesPage,gistVersion,Unavailable} from './ranking-source.mjs'

const performance=performanceFeed(JSON.parse(await fs.readFile('site/performance.json','utf8')))
const records=[],seen=new Set(),nonces=new Set(),gists=new Set()
let rejected=0,reused=0,deferred=0
const previous=await previousIndex()
const pending=[]
const validator=1 // Bump on incompatible validation changes. Original index is v1.
const audit=process.env.GITHUB_EVENT_NAME==='schedule'

function sameRun(row,issue,{gist,rev,sha}){
 return row&&row.issue===issue.number&&row.uid===issue.user.id&&row.at===issue.created_at&&
  row.gist===gist&&row.rev===rev&&row.sha===sha&&(row.validator??1)===validator
}

async function verify({issue,gist,rev,sha}){
 const g=await gistVersion(gist,rev)
 if(!g?.public||g.owner?.id!==issue.user.id||!g.files?.['start.json'])throw Error('Gist missing or owner mismatch')
 const history=g.history??(await gistVersion(gist))?.history
 const first=history?.at(-1)
 if(!first||!/^[a-f0-9]{40}$/.test(first.version))throw Error('Missing history')
 const initial=first.version===rev?g:await gistVersion(gist,first.version)
 const run=await unpack(g.files,sha)
 if(!initial?.public||initial.owner?.id!==issue.user.id||stable(JSON.parse(initial.files['start.json'].content))!==stable(run.header))throw Error('Header changed')
 const stats=await validate(run)
 if(!run.header.legacy&&run.duration>Date.parse(issue.created_at)-Date.parse(g.created_at)+3000)stats.flags.push('start time')
 return {...stats,issue:issue.number,uid:issue.user.id,user:issue.user.login,at:issue.created_at,gist,sha,rev,validator,verifiedAt:Date.now()}
}

for(let page=1;;page++){
 const issues=await issuesPage(page)
 if(!Array.isArray(issues))throw Error('Issues unavailable')
 for(const issue of issues){
  performance.add(issue)
  if(issue.pull_request||!/^Run [0-9a-f]{32}$/.test(issue.title)||issue.user.type!=='User'||issue.labels.some(l=>l.name==='excluded'))continue
  let ref
  try{ref=JSON.parse(issue.body)}catch{continue}
  const {gist,sha,rev}=ref??{}
  if(!/^[a-f0-9]{32}$/.test(gist)||issue.title!=='Run '+gist||!/^[a-f0-9]{64}$/.test(sha)||!/^[a-f0-9]{40}$/.test(rev))continue
  const old=previous.get(issue.number)
  pending.push({issue,gist,sha,rev,row:sameRun(old,issue,ref)?old:null})
 }
 if(issues.length<100)break
}

// Spend reads on new and edited submissions first. A scheduled audit rotates
// through the oldest pinned versions without exhausting the public API quota.
const fresh=pending.filter(item=>!item.row)
const audits=audit?pending.filter(item=>item.row).sort((a,b)=>(a.row.verifiedAt||0)-(b.row.verifiedAt||0)).slice(0,8):[]
for(const item of [...fresh,...audits]){
 try{
  item.row=await verify(item)
 }catch(e){
  if(e instanceof Unavailable){
   deferred++
   console.warn('::warning::Issue #'+item.issue.number+' deferred: '+e.message)
  }else{
   item.row=null
   console.log('Rejected issue #'+item.issue.number)
   rejected++
  }
 }
}

// Recompute cross-run decisions in issue order, even for cached summaries.
for(const {issue,row} of pending){
 if(!row||gists.has(row.gist))continue
 const {header:h}=row
 if(seen.has(row.fingerprint)||nonces.has(h.nonce)){rejected++;continue}
 if(previous.get(issue.number)===row)reused++
 row.user=issue.user.login
 row.flags=row.flags.filter(flag=>flag!=='changed settings'&&!flag.startsWith('review '))
 if(h.parent&&!records.some(x=>x.header.pack===h.pack&&x.issue===h.parent&&stable(x.header.mode)===stable(h.mode)&&stable(x.header.settings)===stable(h.settings)))row.flags.push('changed settings')
 records.push(row)
 seen.add(row.fingerprint);nonces.add(h.nonce);gists.add(row.gist)
}
for(const r of records){
 const others=records.filter(q=>q.key===r.key&&q.uid!==r.uid)
 const peers=[...Map.groupBy(others,q=>q.uid).values()]
 if(peers.length<3)continue
 for(const k of ['decode','accuracy']){
  const v=peers.map(p=>median(p.map(q=>q[k]))).filter(Number.isFinite)
  if(v.length<3||!Number.isFinite(r[k]))continue
  const m=median(v),mad=median(v.map(x=>Math.abs(x-m)))
  if(Math.abs(r[k]-m)>Math.max(6*mad,k==='decode'?m*.5:10))r.flags.push('review '+k)
 }
}
await fs.writeFile('site/index.json',JSON.stringify({updated:new Date().toISOString(),records}))
console.log(records.length+' valid, '+rejected+' rejected, '+reused+' reused, '+deferred+' deferred')

await fs.writeFile('site/performance.json',JSON.stringify(performance.results()))
