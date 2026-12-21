import {boardLabels,displayModelName} from 'app/src/community/rank.mjs'

import 'app/src/style.css'
import 'app/src/workbench.css'
import {Board} from 'app/src/board'
import {group} from 'app/src/domain'
import {publicAttempts} from 'app/src/community'
import {language,dialog,esc,t} from 'app/src/ui'
import {compareAnswers} from 'app/src/compare'
import {compareTokens} from 'app/src/tokenCompare'
import {PACK} from 'app/src/community/format.mjs'
import titles from 'app/scripts/topics.json'
const topics=Object.entries(titles)
topics.splice(100,0,...Array.from({length:50},(_,i)=>['reason-'+i,['GPQA Diamond · #'+(i+1),'GPQA Diamond · #'+(i+1)]]))
const questions={hash:PACK,items:topics.map(([id,[ko,en]],i)=>{
 const category=['math','code','reason','ifeval'][Math.floor(i/50)]
 const source_id=id.split('-').pop()
 return {id,ko,en,category,source_id,platform:/^\d+$/.test(source_id)?'leetcode':'atcoder',prompt:'',source:'Truth 200'}
})}
if(questions.items.length!==200)throw Error('Incomplete Truth 200 index')

let board
window.disposeRanking=()=>board?.dispose()
window.mountRanking=(entries,ko)=>{
 language(ko)
 const hash=PACK
 if(entries.some(e=>e.record.header.pack!==hash))throw Error('Wrong question pack')
 const names:string[]=boardLabels(entries.map(e=>e.record.header.profile))
 const lines=entries.map((entry,i)=>{
  const {issue,header:h}=entry.record
  const label=names[i]+(names.indexOf(names[i])!==names.lastIndexOf(names[i])?' #'+issue:'')
  return group({id:'community-'+issue,label,model:displayModelName(h.profile),created:0,pack:hash,mode:h.mode,settings:h.settings,imported:true},publicAttempts(entry).map(a=>{if(a.published)delete a.published.regrade;return a}),200)
 })

 const mode=lines.map(l=>l.run.mode).reduce((a,b)=>a.count>=b.count?a:b)
 board=new Board(questions,lines,mode)
 board.pos=200
 board.mount()
 const $=id=>document.getElementById(id)
 $('export').style.display='none'
 $('mode').disabled=true
 if(lines.some(l=>l.run.mode.need!==mode.need||l.run.mode.count!==mode.count))$('mode').selectedOptions[0].textContent=t('기록별 기준','Per run')
 $('tokensCompare').onclick=()=>compareTokens(board)
 $('compare').onclick=()=>compareAnswers(board)
 $('params').onclick=()=>dialog(t('실행 설정','Settings'),'<div class="padded">'+entries.map(({record:r})=>'<h3>#'+r.issue+' · '+esc(displayModelName(r.header.profile))+'</h3><pre>'+esc(JSON.stringify(r.header,null,2))+'</pre><button data-save="'+r.issue+'">'+t('설정 다운로드','Download settings')+'</button>').join('')+'</div>')
 $('modal').onclick=e=>{
 const id=e.target.closest('[data-save]')?.dataset.save
 if(!id)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(entries.find(e=>e.record.issue===+id).record.header,null,2)],{type:'application/json'}))
 a.download='Truth-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
}
