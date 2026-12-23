import {rankingIdentity,displayModelName} from 'app/src/community/rank.mjs'

import 'app/src/style.css'
import 'app/src/workbench.css'
import {Board} from 'app/src/board'
import {group} from 'app/src/domain'
import {publicAttempts} from 'app/src/community'
import {language,dialog,esc,t} from 'app/src/ui'
import {compareAnswers} from 'app/src/compare'
import {compareTokens} from 'app/src/tokenCompare'
import {projectAttempts} from 'app/src/packScope'
import challenge from './challenge-titles.json'
import {PACK,CHALLENGE,sectionIndex} from 'app/src/community/format.mjs'
import titles from 'app/scripts/topics.json'
const topics=Object.entries(titles)
topics.splice(100,0,...Array.from({length:50},(_,i)=>['reason-'+i,['GPQA Diamond · #'+(i+1),'GPQA Diamond · #'+(i+1)]]))
const truth={hash:PACK,items:topics.map(([id,[ko,en]],i)=>{
 const category=['math','code','reason','ifeval'][Math.floor(i/50)]
 const source_id=id.split('-').pop()
 return {id,ko,en,category,source_id,platform:/^\d+$/.test(source_id)?'leetcode':'atcoder',prompt:'',source:'Truth 200'}
})}
if(truth.items.length!==200||challenge.length!==150)throw Error('Incomplete Truth 200 index')

let board
window.disposeRanking=()=>board?.dispose()
window.mountRanking=(entries,ko,index=-1)=>{
 language(ko)
 const hash=entries[0].record.header.pack
 if(hash!==PACK&&hash!==CHALLENGE)throw Error('Unknown question pack')
 const items=hash===PACK?truth.items:challenge
 const indexes=items.map((_,i)=>i).filter(i=>index<0||sectionIndex(hash,i)===index)
 const questions={hash,items:indexes.map(i=>({...items[i],original_index:i}))}
 if(entries.some(e=>e.record.header.pack!==hash))throw Error('Wrong question pack')
 const lines=entries.map(entry=>{
  const {issue,header:h}=entry.record
  const rankingLabel=rankingIdentity(entry.record,t)
  return group({id:'community-'+issue,rankingLabel,label:rankingLabel.label,model:displayModelName(h.profile),created:0,pack:hash,mode:h.mode,settings:h.settings,imported:true},projectAttempts(publicAttempts(entry),indexes).map(a=>{if(a.published)delete a.published.regrade;return a}),indexes.length)
 })

 const mode=lines.map(l=>l.run.mode).reduce((a,b)=>a.count>=b.count?a:b)
 board=new Board(questions,lines,mode)
 board.pos=indexes.length
 board.mount()
 const $=id=>document.getElementById(id)
 $('export').style.display='none'
 $('mode').disabled=true
 if(lines.some(l=>l.run.mode.need!==mode.need||l.run.mode.count!==mode.count))$('mode').selectedOptions[0].textContent=t('기록별 기준','Per run')
 $('tokensCompare').onclick=()=>compareTokens(board)
 $('compare').onclick=()=>compareAnswers(board)
 $('params').onclick=()=>dialog(t('실행 설정','Settings'),'<div class="padded">'+entries.map(({record:r})=>{
  const {profile:p,settings:s,mode}=r.header
  const fields=[[t('추론 강도','Reasoning effort'),s.extra?.reasoning_effort??t('미기록','Not recorded')],
    [t('생각 모드','Thinking'),s.extra?.chat_template_kwargs?.enable_thinking==null?t('미기록','Not recorded'):s.extra.chat_template_kwargs.enable_thinking?t('켜짐','On'):t('꺼짐','Off')],['GPU',p.hardware?.gpu],[t('엔진','Engine'),p.engine],[t('평가 모드','Mode'),mode.kind],
    [t('동시 요청','Concurrent requests'),s.concurrency],['Temperature',s.temperature],['Top-P',s.top_p],
    ['Top-K',s.extra?.top_k],['Seed',s.seed],['Max tokens',hash===CHALLENGE?t('문항별 권장량 × 4','4 × recommended per question'):s.max_tokens]]
  return '<h3>'+esc(rankingIdentity(r,t).label)+'</h3>'+fields.filter(([,v])=>v!=null).map(([k,v])=>'<p>'+k+'　'+esc(String(v))+'</p>').join('')
 }).join('')+'</div>')
}
