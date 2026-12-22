import {rankings} from './rank.mjs?v=1413'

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
 $('#method').textContent='모델 통합 정답률은 주 가중치의 최고 비트가 같은 200문항 기록의 평균입니다. 양자화별 보기에서는 개별 팩을 확인할 수 있습니다.'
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

async function openBoard(entries,valid){
 if(!valid())return
 const frame=document.createElement('iframe')
 frame.title=$('#reviewTitle').textContent=t('벤치 대시보드','Benchmark dashboard')
 const ready=new Promise((resolve,reject)=>{
  frame.onload=()=>frame.contentWindow.mountRanking?resolve():reject(Error('Dashboard unavailable'))
  frame.onerror=reject
 })
 frame.src='./dashboard.html?v=mobile1'
 box.replaceChildren(frame)
 await ready
 if(!valid()){frame.remove();return}
 dialog.onclose=()=>{frame.contentWindow?.disposeRanking?.();box.replaceChildren()}
 dialog.showModal()
 try{frame.contentWindow.mountRanking(entries,ko)}catch(e){dialog.close();throw e}
}
rankings($('#app'),read,{t,openBoard})

const originalMethod=$('#method').textContent
let loaded=false
async function changeSuite(){
 const perf=location.hash==='#performance'
 $('#app').hidden=perf
 $('#perf').hidden=!perf
 $('.rkBrand').lastChild.textContent=perf?'Truth Performance':'Truth Benchmark'
 $('#method').textContent=perf?t('평균 디코드는 대화·구조화 출력·산문 기준입니다. 측정 실패와 미측정 항목은 해당 순위에서 제외합니다.','Mean decode covers conversation, structured output and prose. Failed and unmeasured metrics are unranked.'):originalMethod
 $('#locale').hash=perf?'performance':'truth200'
 document.querySelectorAll('#suites a').forEach(a=>a.setAttribute('aria-current',String(a.hash===(perf?'#performance':'#truth200'))))
 if(perf&&!loaded){
  loaded=true
  try{await (await import('./performance.mjs?v=1413')).performanceRanks($('#perf'),ko,async()=>{const res=await fetch('./performance.json',{cache:'no-cache'});if(!res.ok)throw Error(res.status);return res.json()})}
  catch(e){$('#perf').textContent=t('성능 기록을 불러오지 못했습니다.','Unable to load performance records.');loaded=false}
 }
}
window.addEventListener('hashchange',changeSuite)
changeSuite()
