const id=()=>crypto.randomUUID()
const rooms=new Map()
const bank=`ما عاصمة بوتان؟|تيمفو
ما اسم أعمق نقطة معروفة في محيطات الأرض؟|تشالنجر ديب
أي عنصر كيميائي رمزه W؟|التنغستن
أي قمر في المجموعة الشمسية له غلاف جوي كثيف وبحيرات ميثان؟|تيتان
ما اسم أول قمر صناعي دار حول الأرض؟|سبوتنيك 1
في أي دولة تقع مدينة تمبكتو؟|مالي
ما اسم المضيق الذي يفصل آسيا عن أمريكا الشمالية؟|مضيق بيرينغ
أي عظمة هي الأصغر في جسم الإنسان؟|الركاب
ما العملة الرسمية في جورجيا؟|اللاري
ما اسم البحر الذي تحدّه تيارات المحيط الأطلسي من جميع الجهات؟|بحر سارجاسو
من ألّف رواية مئة عام من العزلة؟|غابرييل غارسيا ماركيز
ما اسم أكبر أقمار نبتون؟|تريتون
في أي مدينة يقع متحف البرادو؟|مدريد
ما اسم الصبغة التي تعطي الجزر لونه البرتقالي بشكل رئيسي؟|بيتا كاروتين
ما اسم أقدم جامعة قائمة في مدينة فاس؟|القرويين`.split('\n').map(x=>x.split('|'))
function mix(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const norm=x=>x.toLowerCase().replace(/[أإآ]/g,'ا').replace(/[ً-ْـ\s\p{P}]/gu,'')
function check(ok,msg='حدّث الصفحة وحاول مجدداً'){if(!ok)throw Error(msg)}
function run({action,room,key,value='',round},host){
let r=rooms.get(room)
if(action==='create'){
do room=String(Math.floor(10000+Math.random()*90000));while(rooms.has(room))
key=id();r={owner:key,p:[],phase:'lobby',i:-1};rooms.set(room,r)
}
check(r,'الغرفة غير موجودة')
const p=r.p,h=r.owner===key,l=r.phase==='lobby'
value=value.trim()
if(action==='join'){
check(l,'اللعبة بدأت');check(value&&value.length<=20&&!p.some(x=>norm(x.name)===norm(value)),'اختار اسم مختلف')
key=id();p.push({name:value,key,score:0})
}
let me=p.find(x=>x.key===key)
check(h||me,'ادخل الغرفة من جديد')
if(action==='start'||action==='next'){
check(h&&((action==='start'&&l)||(action==='next'&&r.phase==='result'&&round===r.i)))
if(l){
check(p.length>=2,'لازم لاعبين على الأقل')
let qs=value?value.split('\n').filter(x=>x.trim()).map(x=>x.split('|').map(y=>y.trim())):mix([...bank]).slice(0,5)
check(qs.length&&qs.every(x=>x.length===2&&x.every(y=>norm(y))),'اكتب كل سؤال وجوابه بسطر وافصل بينهم بعلامة |')
r.qs=qs
}
if(++r.i===r.qs.length)r.phase='end'
else{r.phase='write';r.options=[];p.forEach(x=>{x.fake='';x.vote='';x.gain=0})}
}
const [q,a]=r.qs?.[r.i]||[]
if(action==='skip'&&h&&r.phase==='write'){check(p.some(x=>x.fake),'استنى جواب واحد على الأقل');r.options=mix([a,...p.map(x=>x.fake).filter(Boolean)]);r.phase='vote'}
if(action==='fake'){
check(me&&round===r.i&&r.phase==='write'&&!me.fake)
check(norm(value)&&value.length<=80&&![a,...p.map(x=>x.fake)].some(x=>norm(x)===norm(value)),'جرّب جواب مختلف')
me.fake=value
if(p.every(x=>x.fake)){r.options=mix([a,...p.map(x=>x.fake)]);r.phase='vote'}
}
if(action==='vote'||(action==='skip'&&h&&r.phase==='vote'&&round===r.i&&value==='vote')){
if(action==='vote'){
check(me&&round===r.i&&r.phase==='vote'&&!me.vote&&r.options.includes(value)&&value!==me.fake)
me.vote=value
}
if(action==='skip'||p.every(x=>x.vote)){
for(let x of p){x.gain=2*(x.vote===a)+p.filter(y=>y.vote&&y.vote===x.fake).length;x.score+=x.gain}
r.phase='result'
}
}
let show=r.phase==='result',field=r.phase==='write'?'fake':'vote'
return {room,key,h,phase:r.phase,q,round:r.i,total:r.qs?.length,options:r.options,answer:show?a:undefined,name:me?.name,mine:me?.fake,done:!!me?.[field],players:p.map(x=>({name:x.name,score:x.score,ready:!!x[field],...(show?{fake:x.fake,vote:x.vote,gain:x.gain}:{})}))}
}
