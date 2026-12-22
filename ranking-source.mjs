import {setTimeout as wait} from 'node:timers/promises'

const pages='https://yunjingyu.github.io/TruthBenchmark-Results/'
const api='https://api.github.com/'
const repo='yunjingyu/TruthBenchmark-Results'
const token=process.env.GITHUB_TOKEN
let publicOnly=false
const paused=new Map()

export class Unavailable extends Error {}

// A repository token may be unable to read public Gists. Respect rate limits
// on each client and don't retry the same permission failure for every file.
async function read(url,kind){
 const key=kind==='pages'?'pages':kind==='gist'&&publicOnly||!token?'public':'authenticated'
 if(paused.get(key)>Date.now())throw new Unavailable(key+' API rate limited')
 const headers=key==='authenticated'?{Authorization:'Bearer '+token}:{}
 for(let attempt=0;;attempt++){
  let res
  try{
   res=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(30000)})
   if(res.ok)return await res.json()
  }catch{
   if(attempt>=2)throw new Unavailable(kind+' network or JSON error')
   await wait(1000*2**attempt)
   continue
  }
  const code=res.status,remaining=res.headers.get('x-ratelimit-remaining')
  const retry=res.headers.get('retry-after'),reset=res.headers.get('x-ratelimit-reset')
  const info=await res.json().catch(()=>({}))
  if(kind==='gist'&&[404,410,422].includes(code))return null
  const limited=code===429||code===403&&(remaining==='0'||retry!=null||/rate limit/i.test(info.message||''))
  if(limited){
   const until=retry!=null?Date.now()+Number(retry)*1000:
    remaining==='0'&&reset?Number(reset)*1000+1000:Date.now()+60000
   paused.set(key,until)
   console.warn(key+' '+kind+' HTTP '+code+' remaining='+remaining+' reset='+reset+' retry-after='+retry)
   if(!attempt&&until>Date.now()&&until-Date.now()<65000){
    await wait(Math.max(0,until-Date.now())+500)
    continue
   }
  }else if(kind==='gist'&&key==='authenticated'&&code===403){
   console.warn('Repository token cannot read Gists. Using public reads for this build.')
   publicOnly=true
   return read(url,kind)
  }else if(code>=500&&attempt<2){
   await wait(1000*2**attempt)
   continue
  }
  throw new Unavailable(key+' '+kind+' HTTP '+code)
 }
}

export const issuesPage=page=>read(api+'repos/'+repo+'/issues?state=open&sort=created&direction=asc&per_page=100&page='+page,'issues')
export const gistVersion=(id,rev)=>read(api+'gists/'+id+(rev?'/'+rev:''),'gist')

// Only reuse summaries from this repository's deployed Pages index. Never
// accept a cached score, cache URL or validator version from an issue.
export async function previousIndex(){
 const index=await read(pages+'index.json?build='+Date.now(),'pages')
 if(!Array.isArray(index.records))throw Error('Published ranking index unavailable')
 return new Map(index.records.map(row=>[row.issue,row]))
}
