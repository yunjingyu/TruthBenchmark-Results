import {PACK,CHALLENGE,scopeRecords,packLength} from './format.mjs?v=159'
import {rankings} from './rank.mjs?v=sampling15'

const $=s=>document.querySelector(s)
const preference=new URLSearchParams(location.search).get('lang')
const ko=preference?preference==='ko':navigator.language.startsWith('ko')
const t=(kr,en)=>ko?kr:en
document.documentElement.lang=t('ko','en')
if(ko){
 document.title='월드 랭킹 · Truth Benchmark'
 $('.dialogHead h2').textContent='월드 랭킹'
 $('#locale').textContent='EN'
 $('#locale').lang='en'
 $('#locale').href='?lang=en'
 $('#desktop').textContent='데스크톱 앱 ↗'
 $('#method').textContent='각 모델의 내부 1위가 대표로 표시됩니다. 동점은 공동 순위이며 최고 비트 평균 정답률은 하위 순위에서 확인할 수 있습니다.'
 $('#privacy').textContent='집계 방식 및 공개 범위 ↗'
}

async function read(id){
 if(id!=='rankings'&&!/^[a-f0-9]{32}\/[a-f0-9]{40}$/.test(id))throw Error('Invalid reference')
 const url=id==='rankings'?'index.json':'https://api.github.com/gists/'+id
 const res=await fetch(url,{credentials:'omit',cache:'no-cache'})
 if(!res.ok)throw Error('GitHub HTTP '+res.status)
 return res.json()
}
const dialog=$('#review'),box=$('#board')
$('#close').ariaLabel=t('닫기','Close')
$('#close').onclick=()=>dialog.close()

async function openBoard(entries,valid,index){
 if(!valid())return
 const frame=document.createElement('iframe')
 frame.title=$('#reviewTitle').textContent=t('벤치 대시보드','Benchmark dashboard')
 const ready=new Promise((resolve,reject)=>{
  frame.onload=()=>frame.contentWindow.mountRanking?resolve():reject(Error('Dashboard unavailable'))
  frame.onerror=reject
 })
 frame.src='./dashboard.html?v=159'
 box.replaceChildren(frame)
 await ready
 if(!valid()){frame.remove();return}
 dialog.onclose=()=>{frame.contentWindow?.disposeRanking?.();box.replaceChildren()}
 dialog.showModal()
 try{frame.contentWindow.mountRanking(entries,ko,index)}catch(e){dialog.close();throw e}
}
const packs=$('#pack'),parts=$('#part')
packs.ariaLabel=t('문제집','Question pack')
parts.ariaLabel=t('영역','Section')
const query=new URLSearchParams(location.search)
const requestedPack=query.get('pack')
if(requestedPack==='truth200'||requestedPack==='challenge')packs.value=requestedPack
else if(!requestedPack&&(location.hash==='#truth200'||query.has('section')))packs.value='truth200'
function choosePack(index){
 const hash=packs.value==='challenge'?CHALLENGE:PACK
 const categories=hash===PACK?[t('수학','Math'),t('코딩','Coding'),t('과학 추론','Science'),t('지시 이행','Instructions')]:
  [t('툴 호출','Tool calls'),t('상황 추론','Situations'),t('지시 이행','Instructions'),t('코딩','Coding')]
 parts.replaceChildren(new Option(t('전체','All')+' · '+packLength(hash),'-1'),
  ...categories.map((label,i)=>new Option(label+' · '+(hash===PACK?50:i===3?30:40),String(i))))
 const challenge=hash===CHALLENGE
 const leaders=challenge?[t('전체 1등','Overall #1'),...categories.map(label=>label+t(' 1등',' #1'))]:null
 parts.value=String([-1,0,1,2,3].includes(index)?index:challenge?3:-1)
 let snapshot
 function changeSection(focus=false){
  const index=Number(parts.value)
  const host=document.createElement('div')
  host.id='app'
  host.hidden=location.hash==='#performance'
  $('#app').replaceWith(host)
  const url=new URL(location.href)
  url.searchParams.set('pack',packs.value)
  if(index<0&&!challenge)url.searchParams.delete('section')
  else url.searchParams.set('section',index)
  history.replaceState(null,'',url)
  url.searchParams.set('lang',t('en','ko'))
  $('#locale').href=url.href
  // All five rankings must use the same published set of submissions.
  const readScoped=async id=>{
   if(id!=='rankings')return read(id)
   if(!challenge)return scopeRecords(await read(id),hash,index)
   snapshot??=await read(id)
   return scopeRecords(snapshot,hash,index)
  }
  const onLeader=next=>{
   parts.value=String(next)
   changeSection(true)
  }
  rankings(host,readScoped,{t,scope:hash,section:index<0?null:{index},leaders,onLeader,
   openBoard:(entries,valid)=>openBoard(entries,()=>host.isConnected&&valid(),index)})
   .then(()=>{if(focus&&host.isConnected)host.querySelector('[data-leader][aria-pressed=true]')?.focus({preventScroll:true})})
 }
 parts.onchange=()=>changeSection()
 changeSection()
}
packs.onchange=()=>choosePack()
choosePack(/^(?:-1|[0-3])$/.test(query.get('section'))?Number(query.get('section')):undefined)

const originalMethod=$('#method').textContent
let loaded=false
async function changeSuite(){
 const perf=location.hash==='#performance'
 $('#scope').hidden=perf
 $('#app').hidden=perf
 $('#perf').hidden=!perf
 $('.rkBrand').lastChild.textContent=perf?'Truth Performance':'Truth Benchmark'
 $('#method').textContent=perf?t('평균 디코드는 대화·구조화 출력·산문 기준입니다. 측정 실패와 미측정 항목은 해당 순위에서 제외합니다.','Mean decode covers conversation, structured output and prose. Failed and unmeasured metrics are unranked.'):originalMethod
 $('#locale').hash=perf?'performance':'truth200'
 document.querySelectorAll('#suites a').forEach(a=>a.setAttribute('aria-current',String(a.hash===(perf?'#performance':'#truth200'))))
 if(perf&&!loaded){
  loaded=true
  try{await (await import('./performance.mjs?v=sampling15')).performanceRanks($('#perf'),ko,async()=>{const res=await fetch('./performance.json',{cache:'no-cache'});if(!res.ok)throw Error(res.status);return res.json()})}
  catch(e){$('#perf').textContent=t('성능 기록을 불러오지 못했습니다.','Unable to load performance records.');loaded=false}
 }
}
window.addEventListener('hashchange',changeSuite)
changeSuite()
