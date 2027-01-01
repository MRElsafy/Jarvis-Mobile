// ===== G Jarvis =====
const $=id=>document.getElementById(id);
const statusEl=$('status'),chatEl=$('chat'),orb=$('orb');
let muted=false,listenAll=true,lastReply='',fileMode='read';
let pendingPhone=null,pendingUber=false,pendingDownload=false;
let mem=JSON.parse(localStorage.getItem('gMem')||'{}');
let contacts=JSON.parse(localStorage.getItem('gContacts')||'{}');
let tasks=JSON.parse(localStorage.getItem('gTasks')||'[]');
let history=[];
function saveMem(){localStorage.setItem('gMem',JSON.stringify(mem))}
function setStatus(t){statusEl.textContent=t}
function addMsg(who,text){
  let d=document.createElement('div');
  d.className='msg '+(who=='me'?'me':'jarvis');d.textContent=text;
  chatEl.appendChild(d);chatEl.scrollTop=chatEl.scrollHeight;
  if(who=='jarvis')lastReply=text;
}
function speak(text){
  addMsg('jarvis',text);setStatus(text);
  if(muted||!window.speechSynthesis)return;
  speechSynthesis.cancel();
  let u=new SpeechSynthesisUtterance(text);
  u.lang='ar-EG';u.rate=1;
  let v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ar'));
  if(v)u.voice=v;
  u.onstart=()=>orb.classList.add('live');
  u.onend=()=>orb.classList.remove('live');
  speechSynthesis.speak(u);
}
function openLink(url){window.open(url,'_blank')}
// ===== الذاكرة =====
function learn(t){
  let m;
  if(m=t.match(/اسمي\s+(\S+)/)){mem.name=m[1];saveMem()}
  if(m=t.match(/بحب\s+(.+)/)){mem.likes=m[1];saveMem()}
  if(m=t.match(/ساكن في\s+(.+)/)){mem.city=m[1];saveMem()}
}
// ===== جهات الاتصال =====
function networkOf(phone){
  let p=phone.replace(/\D/g,'');
  if(p.startsWith('20'))p='0'+p.slice(2);
  return {'010':'فودافون','011':'اتصالات','012':'أورانج موبينيل','015':'وي'}[p.slice(0,3)]||'شبكة مش معروفة';
}
function findContact(name){
  name=name.trim();
  for(let k in contacts)
    if(name.toLowerCase().includes(k.toLowerCase())||k.toLowerCase().includes(name.toLowerCase()))
      return{name:k,phones:contacts[k]};
  let num=name.match(/[\d+]{8,}/);
  return num?{name:num[0],phones:[num[0]]}:null;
}
function callContact(c,phone){
  speak('حاضر، بتصل بـ '+c.name+' على '+networkOf(phone)+'، اختار الشريحة من شاشة الاتصال');
  setTimeout(()=>openLink('tel:'+phone),1200);
}
function choosePhone(c,action){
  if(c.phones.length==1){action(c.phones[0]);return}
  pendingPhone={c:c,action:action};
  let list=c.phones.map(p=>networkOf(p)+' '+p).join(' ولا ');
  speak(c.name+' له '+c.phones.length+' أرقام: '+list+'؟ قولي الشبكة');
}
$('bContacts').onclick=async()=>{
  $('drawer').style.transform='translateX(115%)';
  if(!navigator.contacts||!navigator.contacts.select){
    speak('المتصفح ده مش بيفتح جهات الاتصال، افتحني من كروم');
    return;
  }
  try{
    let picked=await navigator.contacts.select(['name','tel'],{multiple:true});
    let n=0;
    picked.forEach(p=>{
      let name=p.name&&p
