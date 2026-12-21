export function lengthGauge(chars,active,ko){
 const base=5000, over=Math.max(0,chars-base)
 const scale=Math.max(3,Math.ceil(chars/base)), stop=chars/base*120/scale
 const fmt=n=>n.toLocaleString('en-US')
 const percent=(chars/50).toFixed(1)
 const risk=chars>=base*2?['높음','High','#ff707b']:over?['주의','Caution','#ffc15a']:['기준 이내','Within target','#37dfbd']
 const label=ko?'분량 위험도 '+risk[0]:'Length risk · '+risk[1]
 const count=ko?fmt(chars)+'자 / 5,000자':fmt(chars)+' / 5,000 chars'
 const extra=over?(ko?' · '+fmt(over)+'자 초과':' · '+fmt(over)+' over'):''
 const cells=Array.from({length:120},(_,i)=>{
  const ratio=i*scale/120
  const shade=ratio<1?'#32dcb9':ratio>=2?'#ff5969':'hsl('+Math.round(44-40*(ratio-1))+' 96% 61%)'
  return '<i '+(i<stop?'style="background:'+shade+'"':active&&i===Math.ceil(stop)?'class="cursor"':'')+'></i>'
 }).join('')
 return '<div class="pfprogress" style="--risk:'+risk[2]+'"><small>'+count+extra+'</small><div class="pfled" style="--target:'+100/scale+'%">'+cells+'</div><strong>'+label+'</strong><b>'+percent+'%</b></div>'
}
export async function performanceRanks(host,ko){
 const t=(a,b)=>ko?a:b, n=(x,d=1)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const res=await fetch('./performance.json',{cache:'no-cache'})
 if(!res.ok)throw Error(res.status)
 const rows=await res.json()
 const names={avg:t('평균 디코드','Mean decode'),peak:t('최고 3초','Peak 3s'),ttft:t('첫 토큰','TTFT'),chat:'Real Chat',accept:t('초안 수락률','Draft acceptance'),conv:t('대화','Conversation'),struct:t('구조화 출력','Structured'),prose:t('산문','Prose'),prefill:t('프리필','Prefill')}
 const decode=['conv','struct','prose','chat'],pp=[4,8,16,32,64,128].map(x=>'p'+x),cc=[1,2,4,8,16].map(x=>'c'+x)
 const label=k=>names[k]||(k[0]==='p'?k.slice(1)+'K':k.slice(1)+t('개','×'))
 const unit=k=>k==='ttft'?'ms':k==='accept'?'%':'tok/s'
 const metrics=['avg','peak','ttft','accept',...decode,...pp,...cc]
 host.innerHTML='<div class="speedTools"><input type="search" placeholder="'+t('모델명, GPU, 엔진 검색','Search model, GPU or engine')+'"><select aria-label="'+t('정렬 기준','Order by')+'">'+metrics.map(k=>'<option value="'+k+'">'+(pp.includes(k)?names.prefill+' ':cc.includes(k)?t('동시 요청 ','Concurrency '):'')+label(k)+'</option>').join('')+'</select><button>'+t('초기화','Reset')+'</button></div><div id="speedRows"></div>'
 const input=host.querySelector('input'),sort=host.querySelector('select')
 function render(){
  const k=sort.value,valid=r=>Number.isFinite(r[k])
  const items=rows.filter(r=>[r.model,r.quant,r.engine,r.gpu,r.draft].join(' ').toLowerCase().includes(input.value.trim().toLowerCase())).sort((a,b)=>Number(valid(b))-Number(valid(a))||(valid(a)?(k==='ttft'?1:-1)*(a[k]-b[k]):0))
  host.querySelector('#speedRows').innerHTML=items.map((r,i)=>{
   const value=j=>Number.isFinite(r[j])?n(r[j],j==='accept'?2:j==='ttft'?0:1):r.failures?.[j]?t('측정 실패','Failed'):'—'
   const group=(name,keys)=>{
    const max=Math.max(1,...keys.map(j=>r[j]||0))
    return '<section><h3>'+name+'<small>tok/s</small></h3><div class="meters">'+keys.map(j=>'<span>'+label(j)+'</span><i><b style="width:'+100*(r[j]||0)/max+'%"></b></i><strong class="'+(r.failures?.[j]?'failed':'')+'">'+value(j)+'</strong>').join('')+'</div></section>'
   }
   const rank=valid(r)?'#'+(items.findIndex(x=>x[k]===r[k])+1):'—'
   return '<article><div class="speedHead"><b>'+rank+'</b><div><h2>'+esc(r.model)+' · '+esc(r.quant)+'</h2>'+esc([r.gpu,r.engine,r.draft,r.kv+' KV'].join('　·　'))+'</div><strong>'+value(k)+' <small>'+ (valid(r)?unit(k):'')+'</small></strong></div>'+
   '<div class="speedStats">'+['avg','peak','ttft','accept'].map(j=>'<div>'+label(j)+'<b>'+value(j)+' <small>'+unit(j)+'</small></b></div>').join('')+'</div>'+
   '<section><h3>Real Chat　/　Navier–Stokes Equations <small>'+value('chat')+' tok/s · '+n(r.chatTokens,0)+t(' 토큰',' tokens')+'</small></h3>'+lengthGauge(r.chars,false,ko)+'</section>'+
   '<div class="speedGroups">'+group(t('작업별 디코드','Decode'),decode)+group(t('장문 프리필','Long prefill'),pp)+group(t('동시 요청 · 합산','Concurrent · total'),cc)+'</div>'+
   '<p>'+esc(r.draft)+' · '+names.accept+' <b>'+value('accept')+'%</b>　'+decode.slice(0,3).map(label).join(' · ')+'　/　'+n(r.tokens,0)+t(' 생성 토큰',' generated tokens')+'</p>'+
   '<details><summary>'+t('장비 및 실행 설정','Hardware & settings')+'</summary><p>'+esc([r.cpu,r.ram,r.os,'Driver '+r.driver,r.GB+' GB',r.bpw+' bpw',r.context+' ctx',r.slots+' slot','Seed '+r.seed,r.date].join(' · '))+'</p>'+Object.entries(r.sampling).map(([j,[temp,p,cap,top]])=>'<div>'+esc(label(j))+'　T '+temp+' · Top-P '+p+(top?' · Top-K '+top:'')+' · Max '+cap+'</div>').join('')+'</details></article>'
  }).join('')||t('검색 결과 없음','No results')
 }
 input.oninput=sort.onchange=render
 host.querySelector('button').onclick=()=>{input.value='';sort.value='avg';render()}
 render()
}
