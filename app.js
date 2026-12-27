const $=x=>document.getElementById(x),app=$('app'),err=$('err'),statusEl=$('status'),custom=$('custom')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let target=location.hash.slice(1),peer,conn,state,owner,link,qr,clients=new Map()
const chip=(x,i)=>'<span class="chip c'+i%6+'">'+esc(x.name)+(x.ready?' ✓':'')+'</span>'
const mask='<div class="mask"><i></i><i></i></div>'
function fail(msg){err.textContent=msg}
function connect(){
 statusEl.textContent='جاري الاتصال…'
 peer=new Peer()
 peer.on('error',()=>fail('تعذّر الاتصال. تأكد من الإنترنت ورابط الغرفة وجرّب تحديث الصفحة.'))
 peer.on('disconnected',()=>{if(!peer.destroyed)peer.reconnect()})
 peer.on('open',pid=>{
 if(!target){
 if(owner)return
 owner=run({action:'create'})
 link=location.href.split('#')[0]+'#'+pid
 let code=qrcode(0,'M');code.addData(link);code.make();qr=code.createSvgTag(6)
 peer.on('connection',c=>{
 c.on('data',m=>{
 try{
 if(!m||!['join','fake','vote','resume'].includes(m.action))return
 let key=clients.get(c)||m.key
 if(key===owner.key||m.action==='join'&&clients.has(c))return
 let s=run({room:owner.room,key,action:m.action,round:m.round,value:m.value})
 clients.set(c,s.key);broadcast()
 }catch(e){c.send({error:e.message})}
 })
 c.on('close',()=>clients.delete(c))
 })
 broadcast()
 }else{
 if(conn?.open)return
 conn=peer.connect(target,{reliable:true})
 conn.on('open',()=>{
 statusEl.textContent='متصل بالغرفة'
 let key=sessionStorage.getItem(target)
 if(key)conn.send({action:'resume',key})
 else join()
 })
 conn.on('data',s=>{if(s.error){if(!state&&sessionStorage.getItem(target)){sessionStorage.removeItem(target);join()}return fail(s.error)}
 sessionStorage.setItem(target,s.key);render(s)})
 conn.on('close',()=>fail('انقطع الاتصال بشاشة العرض. حدّث الصفحة للرجوع.'))
 conn.on('error',()=>fail('تعذّر الاتصال بشاشة العرض'))
 }
 })
}
function join(){app.innerHTML=mask+'<h1>شو اسمك؟</h1>'+form('join','اكتب اسمك','دخول الغرفة',20)}
function form(a,ph,label,max=80){return '<form onsubmit="event.preventDefault();send(\''+a+'\',this.elements[0].value)"><input required maxlength="'+max+'" placeholder="'+ph+'"><button>'+label+'</button></form>'}
function broadcast(){
 let room=owner.room
 render(run({room,key:owner.key}))
 for(let [c,key] of clients)if(c.open)c.send(run({room,key}))
}
function send(action,value=''){
 fail('')
 let m={action,value,round:state?.round}
 if(target){if(conn?.open)conn.send(m);else fail('حدّث الصفحة لإعادة الاتصال');return}
 try{run({...m,room:owner.room,key:owner.key});broadcast()}catch(e){fail(e.message)}
}
function render(s){
 let {players:p,phase:f,h,round,total}=s
 let same=state?.phase===f&&state.round===round
 let input=same?app.querySelector('form'):null
 if(input&&!s.done){state=s;$('progress').innerHTML=p.map(chip).join('');app.querySelector('p').textContent='اكتب جواب غلط بس مقنع · '+p.filter(x=>x.ready).length+' / '+p.length;return}
 if(!same)fail('')
 state=s
 statusEl.textContent=(h?'شاشة العرض':s.name)+' • '+p.length+' لاعبين'
 custom.hidden=!(h&&f==='lobby')
 let people=p.map(chip).join('')
 if(f==='lobby'){
 app.innerHTML=h?'<div class="grid"><section>امسح الرمز لتدخل اللعبة'+qr+'<button class="alt" onclick="copyLink(this)">نسخ رابط الدعوة</button></section><section><h1>مين جاهز؟</h1>'+ (people||'<p>بانتظار اللاعبين…</p>')+'<p>لاعبين على الأقل</p><button '+(p.length<2?'disabled':'')+' onclick="send(\'start\',$(\'qs\').value)">ابدأ اللعبة ←</button></section></div>':mask+'<h1>أهلاً '+esc(s.name)+'</h1><p>بانتظار بدء اللعبة</p>'+people
 return
 }
 let ranking=[...p].sort((a,b)=>b.score-a.score)
 let board=ranking.map(x=>'<div class="card c'+p.indexOf(x)%6+'">'+esc(x.name)+'　<b>'+x.score+' نقاط</b>'+(f==='result'?'<br><small>اختار '+esc(x.vote||'—')+' · كسب '+x.gain+'</small>':'')+'</div>').join('')
 if(f==='end'){
 app.innerHTML=mask+'<p>صدارة اللعبة</p><h1>'+ranking.filter(x=>x.score===ranking[0].score).map(x=>esc(x.name)).join(' و ')+'</h1>'+board+(h?'<button onclick="location.reload()">غرفة جديدة</button>':'')
 return
 }
 let html='<b>الجولة '+(round+1)+' من '+total+'</b><h1 class="question">'+esc(s.q)+'</h1>'
 if(f==='result'){
 html+='<div class="right">✓ الصح هو '+esc(s.answer)+'</div>'+p.filter(x=>x.fake).map(x=>'<p>'+esc(x.name)+' كتب «'+esc(x.fake)+'» — صدّقه '+(p.filter(y=>y.vote===x.fake).map(y=>esc(y.name)).join('، ')||'ولا حدا')+'</p>').join('')+board
 if(h)html+='<button onclick="send(\'next\')">'+(round+1===total?'النتيجة النهائية':'السؤال التالي')+'</button>'
 }else{
 html+='<p>'+(f==='write'?'اكتب جواب غلط بس مقنع':'اختار الجواب الصح')+' · '+p.filter(x=>x.ready).length+' / '+p.length+'</p>'
 if(f==='vote')html+='<div class="tiles">'+s.options.map((o,i)=>h?'<div class="tile c'+i%6+'">'+esc(o)+'</div>':'<button class="tile c'+i%6+'" '+(s.done||o===s.mine?'disabled':'')+' onclick="send(\'vote\',state.options['+i+'])">'+esc(o)+(o===s.mine?' (جوابك)':'')+'</button>').join('')+'</div>'
 else if(!h&&!s.done)html+=form('fake','جوابك المموّه','إرسال')
 if(s.done)html+='<b>وصل! نستنّى الباقي</b><br>'
 html+='<div id="progress">'+people+'</div>'
 if(h)html+='<button class="alt" onclick="if(confirm(\'نكمل بدون اللي ما شاركوا؟\'))send(\'skip\',state.phase)">إنهاء المرحلة الآن</button>'
 }
 app.innerHTML=html
 if(input&&app.querySelector('form')){app.querySelector('form').replaceWith(input);input.elements[0].focus()}
}
async function copyLink(btn){try{await navigator.clipboard.writeText(link);btn.textContent='تم النسخ ✓'}catch{prompt('رابط الدعوة',link)}}
if(target){app.innerHTML='<p>جاري الدخول للغرفة…</p>';connect()}
else app.innerHTML=mask+'<h1>مين بصدّقك؟</h1><p>اخترع جواب مقنع، واكتشف الصح بين إجابات أصحابك.</p><button onclick="this.disabled=true;connect()">إنشاء غرفة لعب ←</button><p><b>+٢</b> للجواب الصح　 •　 <b>+١</b> عن كل لاعب صدّقك</p>'
