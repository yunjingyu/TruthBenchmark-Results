import fs from 'node:fs/promises'
import {unpack,validate,stable,median} from './site/check.mjs'
const repo='yunjingyu/TruthBenchmark-Results'
async function get(route,login=false){
 const r=await fetch('https://api.github.com/'+route,{headers:login?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{},redirect:'error',signal:AbortSignal.timeout(30000)})
 if(r.status===403&&login&&route.startsWith('gists/'))return get(route,false)
 if(!r.ok){if(r.status===404||r.status===410||r.status===422)return null;throw Error('GitHub HTTP '+r.status)}
 return r.json()
}
import {performanceFeed} from './performance-feed.mjs'
const performance=performanceFeed(JSON.parse(await fs.readFile('site/performance.json','utf8')))
const records=[],seen=new Set(),nonces=new Set(),gists=new Set()
let rejected=0
for(let page=1;;page++){
 const issues=await get('repos/'+repo+'/issues?state=open&sort=created&direction=asc&per_page=100&page='+page,true)
 if(!issues)throw Error('Issues unavailable')
 for(const issue of issues){
  performance.add(issue)
  if(issue.pull_request||!/^Run [0-9a-f]{32}$/.test(issue.title)||issue.user.type!=='User'||issue.labels.some(l=>l.name==='excluded'))continue
  let ref
  try{ref=JSON.parse(issue.body)}catch{continue}
  const {gist,sha,rev}=ref||{}
  if(!/^[a-f0-9]{32}$/.test(gist)||issue.title!=='Run '+gist||!/^[a-f0-9]{64}$/.test(sha)||!/^[a-f0-9]{40}$/.test(rev)||gists.has(gist))continue
  const g=await get('gists/'+gist+'/'+rev,true)
  if(!g?.public||g.owner?.id!==issue.user.id||!g.files?.['start.json']){rejected++;continue}
  const history=g.history??(await get('gists/'+gist,true))?.history
  const first=history?.at(-1)
  if(!first||!/^[a-f0-9]{40}$/.test(first.version)){rejected++;continue}
  const initial=await get('gists/'+gist+'/'+first.version,true)
  try{
   const run=await unpack(g.files,sha)
   if(initial?.owner?.id!==issue.user.id||stable(JSON.parse(initial.files['start.json'].content))!==stable(run.header))throw Error('Header changed')
   const stats=await validate(run)
   if(seen.has(stats.fingerprint)||nonces.has(run.header.nonce))throw Error('Duplicate')
   if(!run.header.legacy&&run.duration>Date.parse(issue.created_at)-Date.parse(g.created_at)+3000)stats.flags.push('start time')
   if(run.header.parent&&!records.some(x=>x.header.pack===run.header.pack&&x.issue===run.header.parent&&stable(x.header.mode)===stable(run.header.mode)&&stable(x.header.settings)===stable(run.header.settings)))stats.flags.push('changed settings')
   records.push({...stats,issue:issue.number,uid:issue.user.id,user:issue.user.login,at:issue.created_at,gist,sha,rev})
   seen.add(stats.fingerprint);nonces.add(run.header.nonce);gists.add(gist)
  }catch{console.log('Rejected issue #'+issue.number);rejected++}
 }
 if(issues.length<100)break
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
console.log(records.length+' valid, '+rejected+' rejected')

await fs.writeFile('site/performance.json',JSON.stringify(performance.results()))
