import {rankings} from './rank.mjs?v=148'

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
 frame.src='./dashboard.html?v=148'
 box.replaceChildren(frame)
 await ready
 if(!valid()){frame.remove();return}
 dialog.onclose=()=>{frame.contentWindow?.disposeRanking?.();box.replaceChildren()}
 dialog.showModal()
 try{frame.contentWindow.mountRanking(entries,ko)}catch(e){dialog.close();throw e}
}
rankings($('#app'),read,{t,openBoard})
