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
      let name=p.name&&p.name[0];
      if(!name||!p.tel||!p.tel.length)return;
      contacts[name]=[...new Set([...(contacts[name]||[]),...p.tel])];
      n++;
    });
    localStorage.setItem('gContacts',JSON.stringify(contacts));
    if(n)speak('حفظت '+n+' اسم بكل أرقامهم، قولي كلم مين');
  }catch(e){setStatus('لغيت اختيار جهات الاتصال')}
};
// ===== أوبر =====
function startUber(dest){
  if(!dest){pendingUber=true;speak('رايح فين؟');return}
  speak('حاضر، هفتح أوبر من مكانك لـ '+dest+' وانت اختار العربية وأكد');
  navigator.geolocation.getCurrentPosition(pos=>{
    let url='https://m.uber.com/ul/?action=setPickup'
      +'&pickup[latitude]='+pos.coords.latitude
      +'&pickup[longitude]='+pos.coords.longitude
      +'&dropoff[formatted_address]='+encodeURIComponent(dest);
    setTimeout(()=>openLink(url),1000);
  },()=>{
    setTimeout(()=>openLink('https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]='+encodeURIComponent(dest)),1000);
  },{timeout:5000});
}
// ===== الأوامر =====
function doAction(t){
  let m;
  if(pendingPhone){
    let c=pendingPhone.c,action=pendingPhone.action;
    let phone=c.phones.find(p=>t.includes(networkOf(p).split(' ')[0]))
      ||c.phones[parseInt((t.match(/\d+/)||[])[0])-1];
    if(phone){pendingPhone=null;action(phone);return 1}
    speak('قولي الشبكة: '+c.phones.map(p=>networkOf(p)).join(' ولا '));
    return 1;
  }
  if(pendingUber){pendingUber=false;startUber(t);return 1}
  if(pendingDownload){
    pendingDownload=false;
    speak('بدور لك على '+t);
    openLink('https://www.youtube.com/results?search_query='+encodeURIComponent(t));
    return 1;
  }
  if(m=t.match(/(?:اتصل|كلم|رن على)\s+(.+)/)){
    let c=findContact(m[1]);
    if(!c){speak('مش لاقي '+m[1]+'، افتح جهات الاتصال من الدرج واختاره');return 1}
    choosePhone(c,p=>callContact(c,p));return 1;
  }
  if(m=t.match(/واتساب\s+(?:ل|لـ)?(.+?)(?:\s+وقول[هة]?\s+(.+))?$/)){
    let c=findContact(m[1]);
    if(!c){speak('مش لاقي '+m[1]);return 1}
    choosePhone(c,p=>{
      let phone=p.replace(/\D/g,'');
      if(phone.startsWith('0'))phone='20'+phone.slice(1);
      speak('فتحت واتساب '+c.name+'، دوس إرسال');
      openLink('https://wa.me/'+phone+(m[2]?'?text='+encodeURIComponent(m[2]):''));
    });
    return 1;
  }
  if(/اوبر|أوبر/.test(t)){
    let dest=(t.match(/(?:ل|لـ|الى|إلى)\s+(.+)/)||[])[1];
    startUber(dest);return 1;
  }
  if(/نزل|تنزيل|حمل/.test(t)){
    let what=t.replace(/.*?(?:نزل|تنزيل|حمل)\s*/,'').trim();
    if(what&&what.length>2){pendingDownload=true;doAction(what)}
    else{pendingDownload=true;speak('أنزلك إيه؟')}
    return 1;
  }
  if(/شطرنج/.test(t)){if(window.startChess)startChess();return 1}
  if(/دومينو/.test(t)){if(window.startDomino)startDomino();return 1}
  if(m=t.match(/(?:فكرني|مهمة)\s+(.+)/)){
    tasks.push(m[1]);localStorage.setItem('gTasks',JSON.stringify(tasks));
    speak('حفظتها في مهامك: '+m[1]);return 1;
  }
  if(/مهامي/.test(t)){
    speak(tasks.length?'مهامك: '+tasks.join('، '):'معندكش مهام محفوظة');
    return 1;
  }
  if(/افتح يوتيوب/.test(t)){openLink('https://youtube.com');return 1}
  if(/افتح جوجل/.test(t)){openLink('https://google.com');return 1}
  if(m=t.match(/دور على\s+(.+)/)){
    openLink('https://www.google.com/search?q='+encodeURIComponent(m[1]));
    return 1;
  }
  return 0;
}
// ===== العقل =====
async function sendText(t){
  addMsg('me',t);learn(t);
  if(doAction(t))return;
  setStatus('بيفكر...');
  history.push({role:'user',content:t});
  let sys='انت G مساعد صوتي مصري ودود، رد بالعامية المصرية في جملتين تلاتة بالكتير. '
    +'اللي تعرفه عن صاحبك: '+JSON.stringify(mem);
  try{
    let msgs=[{role:'system',content:sys},...history.slice(-10)];
    let r=await fetch('https://text.pollinations.ai/'+encodeURIComponent(
      msgs.map(x=>x.role+': '+x.content).join('\n')));
    let reply=(await r.text()).trim();
    history.push({role:'assistant',content:reply});
    speak(reply);
  }catch(e){speak('النت قطع مني، جرب تاني')}
}
window.sendText=sendText;window.speak=speak;
// ===== السمع =====
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,heardAt=0;
function startListening(){
  if(!SR){setStatus('المتصفح ده مش بيسمع، افتحني من كروم');return}
  if(rec)return;
  rec=new SR();rec.lang='ar-EG';rec.continuous=true;rec.interimResults=false;
  rec.onresult=e=>{
    let t=e.results[e.results.length-1][0].transcript.trim();
    if(!t||Date.now()-heardAt<800)return;
    heardAt=Date.now();
    let awake=listenAll||pendingPhone||pendingUber||pendingDownload
      ||/جارفيس|جي\b|يا جي/.test(t);
    if(!awake)return;
    t=t.replace(/^(يا\s+)?(جارفيس|جي)\s*/,'').trim();
    if(t)sendText(t);
  };
  rec.onend=()=>{rec=null;setTimeout(startListening,400)};
  rec.onerror=()=>{};
  try{rec.start();setStatus(listenAll?'سامعك، اتكلم':'سامعك لما تناديني بجي')}
  catch(e){rec=null;setTimeout(startListening,1000)}
}
document.addEventListener('pointerdown',()=>startListening(),{once:true});
startListening();
// ===== الكاميرا والساعة والبطارية =====
navigator.mediaDevices&&navigator.mediaDevices.getUserMedia({video:true})
  .then(s=>$('cam').srcObject=s).catch(()=>{});
setInterval(()=>{
  $('clock').textContent=new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});
},1000);
navigator.getBattery&&navigator.getBattery().then(b=>{
  let show=()=>$('battery').textContent='🔋 '+Math.round(b.level*100)+'%';
  show();b.onlevelchange=show;
});
navigator.geolocation&&navigator.geolocation.getCurrentPosition(async pos=>{
  try{
    let r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='
      +pos.coords.latitude+'&longitude='+pos.coords.longitude+'&current=temperature_2m');
    let j=await r.json();
    $('weather').textContent='🌡 '+Math.round(j.current.temperature_2m)+'°';
  }catch(e){}
},()=>{});
// ===== الأزرار اللي تحت =====
$('bSend').onclick=()=>{
  let t=$('chatIn').value.trim();
  if(t){$('chatIn').value='';sendText(t)}
};
$('chatIn').addEventListener('keydown',e=>{if(e.key=='Enter')$('bSend').click()});
$('bMute').onclick=()=>{
  muted=!muted;
  if(muted)speechSynthesis.cancel();
  $('bMute').textContent=muted?'🔇 الصوت ساكت':'🔊 الصوت شغال';
};
$('bCopy').onclick=()=>navigator.clipboard.writeText(lastReply)
  .then(()=>setStatus('نسخت رده'));
$('bPaste').onclick=async()=>{
  try{$('chatIn').value=await navigator.clipboard.readText()}
  catch(e){setStatus('الصق بنفسك في الخانة')}
};
$('bUp').onclick=()=>{fileMode='read';$('fileIn').click()};
$('bMenu').onclick=()=>{
  let d=$('drawer');
  d.style.transform=d.style.transform=='translateX(0px)'?'translateX(115%)':'translateX(0px)';
};
function closeDrawer(){$('drawer').style.transform='translateX(115%)'}
// ===== أزرار الدرج =====
$('bRead').onclick=()=>{closeDrawer();fileMode='read';$('fileIn').click()};
$('fileIn').onchange=async()=>{
  let f=$('fileIn').files[0];if(!f)return;
  if(/\.(txt|md|csv|json)$/i.test(f.name)){
    let text=(await f.text()).slice(0,6000);
    sendText('اقرا الملف ده ولخصهولي: '+text);
  }else speak('الملف ده مش نصي، ابعتلي ملف نصي أقراه');
  $('fileIn').value='';
};
$('bDownload').onclick=()=>{closeDrawer();pendingDownload=true;speak('أنزلك إيه؟')};
$('bJoke').onclick=()=>{closeDrawer();sendText('قول نكتة مصرية قصيرة')};
$('bRiddle').onclick=()=>{closeDrawer();sendText('قول لغز واستنى إجابتي')};
$('bChess').onclick=()=>{closeDrawer();window.startChess&&startChess()};
$('bDomino').onclick=()=>{closeDrawer();window.startDomino&&startDomino()};
$('bFocus').onclick=()=>{
  listenAll=!listenAll;
  $('bFocus').textContent=listenAll?'👥 بيسمع الكل':'🎯 بيسمعك انت بس';
  setStatus(listenAll?'بيسمع الكل':'بيسمعك لما تناديه بجي');
};
$('bTasks').onclick=()=>{closeDrawer();doAction('مهامي')};
$('bMem').onclick=()=>{
  closeDrawer();
  speak(Object.keys(mem).length?'اللي أعرفه عنك: '+JSON.stringify(mem):'لسه ما أعرفش عنك حاجة، عرفني بنفسك');
};
$('bBackup').onclick=()=>{
  closeDrawer();
  let blob=new Blob([JSON.stringify({mem,contacts,tasks})],{type:'application/json'});
  let a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='g-memory.json';a.click();
};
$('bRestore').onclick=()=>{closeDrawer();fileMode='restore';$('fileIn').click()};
$('bAst').onclick=()=>{closeDrawer();speak('مساعدينك هييجوا مع خطوة الحسابات الجاية')};
$('bOwner').onclick=()=>{closeDrawer();speak('قول اسمك وأنا هحفظه، زي اسمي مصطفى')};
$('bUser').onclick=()=>{closeDrawer();speak('إضافة المستخدمين هتيجي مع خطوة الحسابات')};
$('bDel').onclick=()=>{closeDrawer();speak('حذف المستخدمين هييجي مع خطوة الحسابات')};
$('bReset').onclick=()=>{
  closeDrawer();
  if(confirm('أمسح الذاكرة وجهات الاتصال والمهام؟')){
    localStorage.clear();mem={};contacts={};tasks=[];
    speak('مسحت كل حاجة، نبدأ من الأول');
  }
};
speak('أنا صاحي وسامعك');
