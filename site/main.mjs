import {rankings,scheduleLabel} from './rank.mjs?tree=1'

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
const esc=s=>String(s??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=(n,d=1)=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:d}):'—'
const color=['#37e0b2','#62ccff','#b6e775','#ffb15d','#d9afff']
const topics=t(['수학','코딩','과학 추론','지시 이행'],['Math','Coding','Science','Instructions'])
const verdicts={pass:t('정답','Correct'),fail:t('오답','Incorrect'),limit:t('한도 초과','Limit hit')}
const tokens=t('토큰','tokens')
function prepare({record:r,run}){
 const h=r.header,p=h.profile,label=[p.name,p.quant,p.bpw?p.bpw.toFixed(2)+' bpw':''].filter(Boolean).join(' · ')
 const questions=Array.from({length:200},(_,i)=>{
  const variants=run.rows.slice(i*h.mode.count,(i+1)*h.mode.count)
  const status=variants.filter(a=>a.status==='pass').length>=h.mode.need?'pass':variants.every(a=>a.status==='limit')?'limit':'fail'
  const used=variants.every(a=>a.tokens!=null)?variants.reduce((n,a)=>n+a.tokens,0)/h.mode.count:null
  return {status,variants,used}
 })
 let total=0
 for(const q of questions){
  q.before=total
  total=total==null||q.used==null?null:total+q.used
 }
 return {r,h,label,questions,total}
}
function download(r){
 const url=URL.createObjectURL(new Blob([JSON.stringify(r.header,null,2)],{type:'application/json'}))
 const link=document.createElement('a')
 link.href=url;link.download='Truth-'+r.issue+'.json';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function openBoard(entries,valid){
 if(!valid())return
 const data=entries.map(prepare)
 const attempts=Math.max(...data.map(x=>x.h.mode.count))
 const max=Math.max(1,...data.map(x=>x.total??0))
 const replay=t('▶ 재생','▶ Replay')
 $('#reviewTitle').textContent='Truth 200 · '+(data.length>1?t('벤치 비교','Compare runs'):t('벤치 보기','View bench'))
 box.innerHTML=`<div class="transport">
  <button id="rkPlay">${replay}</button>
  <input id="rkQ" aria-label="${t('문항','Question')}" type="range" min="1" max="200" value="1">
  <strong id="rkN"></strong>
  <select id="rkRep" aria-label="${t('회차','Attempt')}" ${attempts===1?'hidden':''}>${Array.from({length:attempts},(_,i)=>'<option value="'+(i+1)+'">'+t((i+1)+'회차','Attempt '+(i+1))+'</option>').join('')}</select>
 </div>
 <div id="rkBars">${data.map(({r,h,label,questions},n)=>`
  <section style="--t:${color[n%color.length]}">
   <div class="model"><strong>${esc(label)}</strong> <span>${esc(scheduleLabel(h.settings,t))} · #${esc(r.issue)} · @${esc(r.user)}</span><b>${r.correct}/200 · ${r.accuracy.toFixed(1)}%</b></div>
   <div class="totals"><strong></strong> <span></span></div>
   <div class="rkTrack"><div></div></div>
   <div class="sheet">${topics.map((topic,j)=>`
    <div><small>${topic} · ${r.areas[j]}/50</small><div class="cells">
     ${questions.slice(j*50,j*50+50).map(({status},k)=>{
      const q=j*50+k+1,desc='#'+q+' · '+verdicts[status]
      return '<button class="'+status+'" data-q="'+q+'" title="'+desc+'" aria-label="'+desc+'"></button>'
     }).join('')}
    </div></div>`).join('')}</div>
  </section>`).join('')}</div>
 <div class="legend">${Object.entries(verdicts).map(([status,label])=>'<span class="'+status+'">'+label+'</span>').join('')}</div>
 <div id="rkInspect"></div>`
 const q=$('#rkQ'),rep=$('#rkRep'),play=$('#rkPlay'),inspect=$('#rkInspect')
 const bars=Array.from(box.querySelectorAll('#rkBars section'),el=>({
  total:el.querySelector('.totals strong'),result:el.querySelector('.totals span'),
  track:el.querySelector('.rkTrack div'),cells:el.querySelectorAll('.cells button')
 }))
 let timer,previous=-1
 function update(frac=1){
  const i=+q.value-1,j=+rep.value-1
  $('#rkN').textContent=topics[Math.floor(i/50)]+' · '+(i+1)+' / 200'
  bars.forEach((b,n)=>{
   const question=data[n].questions[i],a=question.variants[j]
   const cum=question.before==null||question.used==null?null:question.before+question.used*frac
   b.total.textContent=fmt(cum,0)+' '+tokens
   b.track.style.width=(cum==null?0:100*cum/max)+'%'
   if(previous!==i){
    b.cells[previous]?.removeAttribute('aria-current')
    b.cells[i].setAttribute('aria-current','true')
   }
   b.result.className=a?.status||''
   b.result.textContent=a?(a.finish==='loop_reasoning'?t('추론 반복','Reasoning loop'):a.finish==='loop_answer'?t('답변 반복','Answer loop'):verdicts[a.status])+' · +'+fmt(a.tokens,0)+' · '+fmt(a.elapsed_ms/1000)+' s':'—'
  })
  previous=i
  if(timer)return
  inspect.replaceChildren()
  for(const {r,h,label,questions} of data){
   const a=questions[i].variants[j]
   const art=document.createElement('article')
   art.innerHTML=`<b>${esc(label)} · #${esc(r.issue)}</b>
    <small>${esc(scheduleLabel(h.settings,t))} · @${esc(r.user)} ${esc(r.flags.join(' · '))}</small>
    ${a?`<div class="answerTime"><input aria-label="${t('답변 시간','Answer time')}" type="range" min="0" max="${Math.ceil(a.elapsed_ms)}" value="${Math.ceil(a.elapsed_ms)}" ${a.points?.length?'':'disabled'}><small></small></div>
      <pre class="rkText"></pre><details><summary>${t('문항 지표와 실행 설정','Metrics &amp; settings')}</summary><pre></pre></details>`:'<p>'+t('이 회차의 답변이 없습니다.','No answer for this attempt.')+'</p>'}
    <button class="copyConfig">${t('설정 다운로드','Download settings')}</button>`
   inspect.append(art)
   art.querySelector('.copyConfig').onclick=()=>download(r)
   if(!a)continue
   art.querySelector('details pre').textContent=JSON.stringify({...h,question:{...a,points:undefined,answer:undefined}},null,2)
   const slider=art.querySelector('input')
   slider.oninput=()=>{
    const end=+slider.value>=a.elapsed_ms,point=a.points?.findLast(x=>x[0]<=+slider.value)
    art.querySelector('.answerTime small').textContent=fmt(+slider.value/1000)+' s · '+fmt(end?a.tokens:point?.[1])+' '+tokens
    art.querySelector('.rkText').textContent=a.answer==null?t('답변 미공개','Answer not shared'):a.answer.slice(0,end?a.answer.length:point?.[2]??0)
   }
   slider.oninput()
  }
 }
 const pause=()=>{clearInterval(timer);timer=null;play.textContent=replay}
 q.oninput=rep.oninput=()=>{pause();update()}
 $('#rkBars').onclick=e=>{
  const cell=e.target.closest('[data-q]')
  if(cell){q.value=cell.dataset.q;q.oninput()}
 }
 play.onclick=()=>{
  if(timer){pause();update();return}
  if(+q.value===200)q.value=1
  play.textContent=t('Ⅱ 일시정지','Ⅱ Pause')
  inspect.replaceChildren()
  const start=performance.now(),first=+q.value-1
  timer=setInterval(()=>{
   const progress=first+(performance.now()-start)/200
   if(progress>=200){pause();q.value=200;update();return}
   q.value=Math.floor(progress)+1
   update(progress%1)
  },40)
 }
 dialog.onclose=()=>{pause();box.replaceChildren()}
 update()
 dialog.showModal()
 dialog.scrollTop=0
}
rankings($('#app'),read,{t,openBoard})
