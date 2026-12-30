(() => {
'use strict';
const D=JSON.parse(document.getElementById('pageData').textContent);
const $=id=>document.getElementById(id);
const t=k=>D.t[k]||k;
const lang=D.lang;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(n,d=2)=>new Intl.NumberFormat(lang,{maximumFractionDigits:d}).format(n);
const money=(n,c)=>c+' '+new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const DAY=86400000;
const parse=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const d=new Date(s+'T00:00:00Z');return Number.isNaN(+d)||d.toISOString().slice(0,10)!==s?null:d;};
const iso=d=>d.toISOString().slice(0,10);
const add=(d,n)=>new Date(+d+n*DAY);
const fmtDate=d=>new Intl.DateTimeFormat(lang,{year:'numeric',month:'long',day:'numeric',weekday:'short',timeZone:'UTC'}).format(d);
const val=id=>$(id).value;
const row=(a,b)=>'<div class="result-row"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>';
const big=(a,b)=>'<div class="big-result"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>';
const copy=$('copy');
if(copy)copy.addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(location.href.split('#')[0]);$('copyStatus').textContent=t('copied');}
 catch{$('copyStatus').textContent=t('copyFail');}
});
if(D.page==='home')return;
const tool=$('tool');
const controls=[...tool.querySelectorAll('input,select,textarea')];
const initial=controls.map(c=>({value:c.value,checked:c.checked}));
let errors=[];
function fail(message,ids=[]){
 errors.push(message);
 ids.forEach(id=>$(id).setAttribute('aria-invalid','true'));
 return null;
}
function valid(id){
 const c=$(id);
 let ok=c.value!==''&&c.checkValidity();
 if(c.type==='number')ok=ok&&Number.isFinite(Number(c.value));
 if(c.type==='date')ok=ok&&!!parse(c.value);
 if(!ok){c.setAttribute('aria-invalid','true');if(!errors.includes(t('error')))errors.push(t('error'));}
 return ok;
}
function values(ids){
 const ok=ids.map(valid).every(Boolean);
 if(!ok)return null;
 return Object.fromEntries(ids.map(id=>[id,Number(val(id))]));
}
function clear(ids){ids.forEach(id=>{if($(id))$(id).textContent='';});}
function isoWeek(d){
 const x=new Date(d);const day=x.getUTCDay()||7;
 x.setUTCDate(x.getUTCDate()+4-day);
 const start=new Date(Date.UTC(x.getUTCFullYear(),0,1));
 return {year:x.getUTCFullYear(),week:Math.ceil(((x-start)/DAY+1)/7)};
}
function calendarUpdate(){
 const selectedOK=valid('selected');
 if(selectedOK){
  const d=parse(val('selected')),m=d.getUTCMonth();
  $('month').value=String(m+1);
  const start=Number(val('weekStart'));
  const first=new Date(Date.UTC(2027,m,1));
  const offset=(first.getUTCDay()-start+7)%7;
  const count=new Date(Date.UTC(2027,m+1,0)).getUTCDate();
  const names=Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2027,0,3+(i+start)%7))));
  let h='<table class="cal"><caption>'+esc(new Intl.DateTimeFormat(lang,{year:'numeric',month:'long',timeZone:'UTC'}).format(first))+'</caption><thead><tr>'+names.map(n=>'<th scope="col">'+esc(n)+'</th>').join('')+'</tr></thead><tbody>';
  for(let i=0;i<Math.ceil((offset+count)/7)*7;i++){
   if(i%7===0)h+='<tr>';
   const day=i-offset+1;
   if(day<1||day>count)h+='<td></td>';
   else{
    const dd=new Date(Date.UTC(2027,m,day)),s=iso(dd),wd=dd.getUTCDay();
    h+='<td><button type="button" data-day="'+day+'" data-date="'+s+'" class="'+(wd===0||wd===6?'weekend ':'')+(s===val('selected')?'selected':'')+'" aria-label="'+esc(fmtDate(dd))+'" aria-pressed="'+(s===val('selected'))+'">'+day+'</button></td>';
   }
   if(i%7===6)h+='</tr>';
  }
  $('calendar').innerHTML=h+'</tbody></table>';
  $('prev').disabled=m===0;$('next').disabled=m===11;
  const w=isoWeek(d),doy=Math.round((d-Date.UTC(2027,0,1))/DAY)+1;
  $('dateStats').innerHTML=[
   [t('selected'),fmtDate(d)],
   [t('dayOfYear'),doy+' / 365'],
   [t('isoWeek'),w.year+' · '+w.week],
   [t('daysLeft'),num(365-doy,0)]
  ].map(a=>'<div><dt>'+esc(a[0])+'</dt><dd>'+esc(a[1])+'</dd></div>').join('');
 }else{clear(['dateStats']);}
 $('print').disabled=!selectedOK;
 const a=valid('from'),b=valid('to');
 if(a&&b){
  const days=Math.abs(Math.round((parse(val('to'))-parse(val('from')))/DAY))+($('inclusive').checked?1:0);
  $('diff').textContent=num(days,0)+' '+t('daysUnit');
 }else $('diff').textContent='—';
}
function budgetUpdate(){
 const c=val('currency');
 const b=values(['income','needs','wants','savings']);
 if(b){
  ['needs','wants','savings'].forEach((id,i)=>$(id+'Suggested').textContent=money(b.income*[.5,.3,.2][i],c));
  const remaining=Math.round((b.income-b.needs-b.wants-b.savings)*100)/100;
  $('budgetResult').innerHTML=big(t(remaining<0?'over':'remaining'),money(Math.abs(remaining),c));
  $('budgetResult').classList.toggle('negative',remaining<0);
  const total=Math.max(b.income,b.needs+b.wants+b.savings);
  $('stack').innerHTML=total?['needs','wants','savings'].map(id=>'<span class="seg-'+id+'" style="width:'+(b[id]/total*100)+'%"></span>').join(''):'';
 }else{clear(['budgetResult','needsSuggested','wantsSuggested','savingsSuggested','stack']);}
 const s=values(['target','saved','months']);
 if(s){
  const monthly=Math.max(0,Math.ceil(((s.target-s.saved)/s.months-1e-9)*100)/100);
  $('savingsResult').innerHTML=big(t('perMonth'),money(monthly,c))+(s.saved>=s.target?'<p>'+esc(t('goalDone'))+'</p>':'')+row(t('savedProgress'),num(Math.min(100,s.saved/s.target*100),1)+'%');
  $('savingsBar').style.width=Math.min(100,s.saved/s.target*100)+'%';
 }else{clear(['savingsResult']);$('savingsBar').style.width='0';}
}
function allowed(d,s){const w=d.getUTCDay();return s==='everyday'||(s==='weekdays'?w!==0&&w!==6:w===0||w===6);}
function readingUpdate(){
 const mode=val('readMode');
 $('to').closest('.field').hidden=mode!=='date';
 $('dailyMinutes').closest('.field').hidden=mode!=='time';
 $('to').disabled=mode!=='date';$('dailyMinutes').disabled=mode!=='time';
 const out=$('readingResult');out.textContent='';$('readingBar').style.width='0';
 const r=values(['totalPages','currentPage','pace',mode==='time'?'dailyMinutes':'pace'].filter((v,i,a)=>a.indexOf(v)===i));
 const startOK=valid('from'),endOK=mode!=='date'||valid('to');
 if(!r||!startOK||!endOK)return;
 if(r.currentPage>r.totalPages){fail(t('badPages'),['currentPage']);return;}
 const left=r.totalPages-r.currentPage;
 $('readingBar').style.width=(r.currentPage/r.totalPages*100)+'%';
 if(left===0){out.innerHTML=big(t('progress'),'100%')+'<p>'+esc(t('finished'))+'</p>';return;}
 const start=parse(val('from')),schedule=val('schedule');
 let days=0,finish,pages;
 if(mode==='date'){
  finish=parse(val('to'));
  const span=Math.round((finish-start)/DAY);
  if(span<0||span>3660){fail(t('badRange'),['to']);return;}
  for(let d=start;d<=finish;d=add(d,1))if(allowed(d,schedule))days++;
  if(!days){fail(t('noDays'),['to']);return;}
  pages=Math.ceil(left/days);
 }else{
  pages=Math.max(1,Math.floor(r.dailyMinutes*r.pace+1e-9));
  // If the available daily time is less than one page, retain fractional progress.
  if(r.dailyMinutes*r.pace<1)pages=r.dailyMinutes*r.pace;
  days=Math.ceil(left/pages-1e-9);
  let count=0;finish=new Date(start);
  while(count<days){if(allowed(finish,schedule))count++;if(count<days)finish=add(finish,1);}
 }
 const minutes=mode==='date'?pages/r.pace:Math.min(r.dailyMinutes,pages/r.pace);
 out.innerHTML=big(t('finishDate'),fmtDate(finish))+
 row(t('pagesLeft'),num(left,0))+row(t('readingDays'),num(days,0))+
 row(t('pagesDay'),num(pages,2))+row(t('minutesDay'),num(Math.ceil(minutes*10-1e-9)/10,1))+
 row(t('totalTime'),num(left/r.pace/60,1)+' '+t('hours'))+
 row(t('progress'),num(r.currentPage/r.totalPages*100,1)+'%');
}
function travelUpdate(){
 const out=$('travelResult');out.textContent='';
 const v=values(['travelers','days','rate','transport','lodging','food','activities','contingency','prepaid']);
 if(!v)return;
 if(val('destCurrency')===val('homeCurrency')&&v.rate!==1){fail(t('sameCurrency'),['rate']);return;}
 const subtotal=(v.transport+v.lodging+(v.food+v.activities)*v.travelers*v.days)*v.rate;
 const reserve=subtotal*v.contingency/100;
 const cents=Math.round((subtotal+reserve+v.prepaid+Number.EPSILON)*100);
 const each=Math.floor(cents/v.travelers),extra=cents%v.travelers,c=val('homeCurrency');
 let shares=row(extra?num(v.travelers-extra,0)+' × '+t('traveler'):t('shares'),money(each/100,c));
 if(extra){
  shares=(v.travelers>extra?row((v.travelers-extra)+' × '+t('traveler'),money(each/100,c)):'')+row(extra+' × '+t('traveler'),money((each+1)/100,c));
 }else shares=row(t('shares'),money(each/100,c));
 out.innerHTML=big(t('total'),money(cents/100,c))+row(t('subtotal'),money(subtotal,c))+row(t('reserve'),money(reserve,c))+row(t('prepaid'),money(v.prepaid,c))+'<div class="share-list">'+shares+'</div>';
}
function drawTitle(canvas,background){
 const vertical=val('format')==='vertical';
 const w=vertical?720:1280,h=vertical?1280:720;
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);
 if(background){
  if(val('background')==='checker'){
   for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){ctx.fillStyle=((x+y)/32)%2?'#ddd8cc':'#f5f1e8';ctx.fillRect(x,y,32,32);}
  }else{
   const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#9eafa5');g.addColorStop(.55,'#d8c9a7');g.addColorStop(1,'#6d7963');
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#eee0b9';ctx.beginPath();ctx.arc(w*.73,h*.25,w*.09,0,Math.PI*2);ctx.fill();
   const layers=[['#87988a',.48,.12],['#647e70',.61,.10],['#405f53',.76,.08],['#2e493f',.91,.05]];
   layers.forEach((a,j)=>{ctx.fillStyle=a[0];ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=w;x+=8){const y=h*a[1]-Math.sin(x/w*5+j*1.7)*h*a[2]-Math.cos(x/w*9+j)*h*.025;ctx.lineTo(x,y);}ctx.lineTo(w,h);ctx.closePath();ctx.fill();});
  }
 }
 const title=val('titleText').trim(),sub=val('subtitle').trim();
 if(!title)return;
 const margin=vertical?48:72,max=w-margin*2;
 const font=lang==='zh-CN'?'"Noto Sans SC", "Microsoft YaHei", sans-serif':'"Noto Sans TC", "Microsoft JhengHei", sans-serif';
 let size=vertical?52:58;
 const measure=(text,px,weight)=>{ctx.font=weight+' '+px+'px '+font;return ctx.measureText(text).width;};
 while(size>12&&measure(title,size,700)>max-64)size--;
 let ss=vertical?27:29;
 while(ss>10&&measure(sub,ss,400)>max-64)ss--;
 const tw=measure(title,size,700),sw=sub?measure(sub,ss,400):0;
 const bw=Math.min(max,Math.max(tw,sw)+64),bh=sub?158:100;
 const x=margin,y=h-bh-(val('position')==='raised'?(vertical?260:150):(vertical?110:64));
 ctx.textBaseline='alphabetic';ctx.textAlign='left';
 if(val('style')==='bar'){ctx.fillStyle=val('accent');ctx.fillRect(x,y,bw,bh);}
 else{ctx.fillStyle=val('accent');ctx.fillRect(x+28,y+bh-8,bw-56,6);}
 ctx.fillStyle=val('textColor');
 ctx.font='700 '+size+'px '+font;ctx.fillText(title,x+32,y+72);
 if(sub){ctx.font='400 '+ss+'px '+font;ctx.fillText(sub,x+32,y+122);}
}
function titlesUpdate(){
 drawTitle($('preview'),true);
 $('preview').classList.toggle('vertical',val('format')==='vertical');
 $('download').disabled=!val('titleText').trim();
 $('titleStatus').textContent=val('titleText').trim()?'':' '+t('needTitle');
}
function habitsUpdate(){
 let counted=0,total=0,details='';
 for(let i=0;i<3;i++){
  const target=Number(val('habitTarget'+i));
  const name=val('habitName'+i).trim()||t('habitName')+' '+(i+1);
  let count=0;
  for(let j=0;j<7;j++){
   const c=$('habitCheck'+i+'_'+j);
   if(c.checked)count++;
   c.setAttribute('aria-label',t('habitDay'+j)+' — '+name);
  }
  total+=target;counted+=Math.min(count,target);
  details+=row(name,num(count,0)+' / '+num(target,0)+(count>=target?' · '+t('habitDone'):''));
 }
 const pct=total?counted/total*100:0;
 $('habitResult').innerHTML=big(t('habitTotal'),num(pct,1)+'%')+row(t('habitCount'),num(counted,0)+' / '+num(total,0))+details;
 $('habitBar').style.width=pct+'%';
}
function update(){
 errors=[];controls.forEach(c=>c.removeAttribute('aria-invalid'));
 ({calendar:calendarUpdate,budget:budgetUpdate,reading:readingUpdate,travel:travelUpdate,titles:titlesUpdate,habits:habitsUpdate}[D.page])();
 $('error').hidden=!errors.length;
 $('error').textContent=[...new Set(errors)].join(' ');
}
tool.addEventListener('input',ev=>{
 if(D.page==='calendar'&&ev.target.id==='month'){
  const old=parse(val('selected'));const day=old?old.getUTCDate():1;
  const m=Number(val('month'));const max=new Date(Date.UTC(2027,m,0)).getUTCDate();
  $('selected').value=iso(new Date(Date.UTC(2027,m-1,Math.min(day,max))));
 }
 update();
});
tool.addEventListener('change',ev=>{if(ev.target.type!=='number') { /* input handles most controls; selects also dispatch input */ }});
if(D.page==='calendar'){
 $('calendar').addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-date]');if(!b)return;
  $('selected').value=b.dataset.date;update();
  const next=[...$('calendar').querySelectorAll('button')].find(x=>x.dataset.date===b.dataset.date);
  if(next)next.focus({preventScroll:true});
 });
 const move=n=>{
  const m=Number($('month').value)+n;if(m<1||m>12)return;
  $('month').value=String(m);$('month').dispatchEvent(new Event('input',{bubbles:true}));
 };
 $('prev').addEventListener('click',()=>move(-1));$('next').addEventListener('click',()=>move(1));
 const preparePrint=()=>{
  if(!valid('selected'))return;
  const sheet=$('printSheet');
  if(sheet.parentElement!==document.body)document.body.appendChild(sheet);
  sheet.innerHTML='<p>'+esc(t('brand'))+'</p><h1>'+esc(fmtDate(parse(val('selected'))))+'</h1><h2>'+esc(t('priorities'))+'</h2><div class="print-lines">'+esc(val('priorities'))+'</div><h2>'+esc(t('notes'))+'</h2><div class="print-lines notes">'+esc(val('notes'))+'</div>';
 };
 window.addEventListener('beforeprint',preparePrint);
 $('print').addEventListener('click',()=>{preparePrint();window.print();});
}
if(D.page==='titles'){
 $('style').addEventListener('change',()=>{
  if(val('style')==='line'&&val('textColor')==='#243b32')$('textColor').value='#ffffff';
  else if(val('style')==='bar'&&val('textColor')==='#ffffff')$('textColor').value='#243b32';
  update();
 });
 $('download').addEventListener('click',()=>{
  if(!val('titleText').trim())return;
  const c=document.createElement('canvas');drawTitle(c,false);
  c.toBlob(blob=>{
   if(!blob){$('titleStatus').textContent=t('downloadFail');return;}
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='lower-third-'+val('format')+'.png';document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   $('titleStatus').textContent=t('downloaded');
  },'image/png');
 });
}
$('reset').addEventListener('click',()=>{controls.forEach((c,i)=>{c.value=initial[i].value;c.checked=initial[i].checked;});update();});
document.querySelectorAll('[data-lang]').forEach(a=>a.addEventListener('click',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
 const state={};
 controls.forEach((c,i)=>{
  if(D.page==='titles'&&['titleText','subtitle'].includes(c.id)&&c.value===initial[i].value)return;
  if(D.page==='habits'&&c.id.startsWith('habitName')&&c.value===initial[i].value)return;
  state[c.id]={value:c.value,checked:c.checked};
 });
 try{sessionStorage.setItem('desk-drawer-transfer',JSON.stringify({page:D.page,state}));}catch{}
}));
try{
 const saved=JSON.parse(sessionStorage.getItem('desk-drawer-transfer')||'null');
 sessionStorage.removeItem('desk-drawer-transfer');
 if(saved&&saved.page===D.page)controls.forEach(c=>{if(saved.state[c.id]){c.value=saved.state[c.id].value;c.checked=saved.state[c.id].checked;}});
}catch{}
update();
})();
