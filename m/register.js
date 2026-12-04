/* MRIDANG — event registration (no login) */
(function(){
window.MRSavePass=function(src,id){fetch(src).then(function(r){return r.blob()}).then(function(b){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Mridang-pass-'+id+'.png';document.body.appendChild(a);a.click();a.remove()}).catch(function(){window.open(src,'_blank')})};
var $=function(i){return document.getElementById(i)},E=MR_EVENTS,C=MR_CATS,CFG=window.MR_CONFIG||{},form=$('form'),pre=(new URLSearchParams(location.search).get('event')||'').split(',');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
$('groups').innerHTML=C.map(function(c,i){return '<div class="grp"><b>'+c.icon+' '+esc(c.name)+'</b>'+E.filter(function(e){return e.cat==i}).map(function(e){
  return '<label class="chk"><input type="checkbox" name="ev" value="'+esc(e.title)+'" data-fee="'+(e.fee||0)+'"'+(pre.indexOf(e.key)>-1?' checked':'')+'><span>'+esc(e.title)+'<small>'+esc(e.sub||c.name)+(e.team?' · team '+esc(e.team):'')+(e.fee?' · ₹'+e.fee:'')+'</small></span></label>'}).join('')+'</div>'}).join('');
function sel(){return Array.prototype.slice.call(document.querySelectorAll('input[name=ev]:checked'))}
function recalc(){var s=sel(),t=s.reduce(function(a,c){return a+(+c.dataset.fee||0)},0);$('t-amt').textContent='₹'+t;$('t-sub').textContent=s.length?s.length+' event'+(s.length>1?'s':'')+' selected':'No events selected yet'}
var SLOTS={};
function applySlots(){Array.prototype.forEach.call(document.querySelectorAll('input[name=ev]'),function(i){var s=SLOTS[i.value],full=!!(s&&s.full),l=i.closest('.chk'),b=l.querySelector('.fulltag');
  i.disabled=full;if(full)i.checked=false;l.classList.toggle('full',full);
  if(full&&!b){b=document.createElement('em');b.className='fulltag';b.textContent='SLOTS FULL';l.appendChild(b)}else if(!full&&b)b.remove()});recalc()}
function loadSlots(){if(!CFG.SCRIPT_URL)return;fetch(CFG.SCRIPT_URL+'?action=slots').then(function(r){return r.json()}).then(function(j){if(j&&j.ok&&j.slots){SLOTS=j.slots;applySlots()}}).catch(function(){})}
document.addEventListener('change',function(e){if(e.target.name==='ev')recalc()});recalc();loadSlots();
$('idcard').onchange=function(){var f=this.files[0],p=$('id-prv');if(f){p.src=URL.createObjectURL(f);p.classList.remove('hidden')}else p.classList.add('hidden')};
$('utr').oninput=function(){this.value=this.value.replace(/\D/g,'').slice(0,12)};
$('pay').onchange=function(){var f=this.files[0],p=$('pay-prv');if(f){p.src=URL.createObjectURL(f);p.classList.remove('hidden')}else p.classList.add('hidden')};
function toData(file,max,q){return new Promise(function(res,rej){
  if(!file)return res(null);
  function out(u){res({base64:u.split(',')[1],mimeType:u.slice(5,u.indexOf(';')),fileName:file.name,dataUrl:u})}
  if(!/^image\//.test(file.type)){var r=new FileReader();r.onload=function(){out(r.result)};r.onerror=rej;r.readAsDataURL(file);return}
  var img=new Image(),u=URL.createObjectURL(file);
  img.onload=function(){var s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);out(c.toDataURL('image/jpeg',q))};
  img.onerror=function(){var r=new FileReader();r.onload=function(){out(r.result)};r.onerror=rej;r.readAsDataURL(file)};img.src=u})}



form.addEventListener('submit',function(ev){ev.preventDefault();
  var f=form.elements,er=function(m){$('err').textContent=m;$('err').scrollIntoView({block:'center',behavior:'smooth'})},v=function(n){return f[n].value.trim()},s=sel(),pay=$('pay').files[0],idc=$('idcard').files[0];
  if(!v('name'))return er('Please enter your full name.');if(!/^[a-z0-9._%+\-]+@gmail\.com$/i.test(v('email')))return er('Please enter a valid Gmail address (example@gmail.com). Your entry pass is saved to it.');if(!v('cc'))return er('Please enter your username (CC code).');if(!v('college'))return er('Please enter your college name.');
  if(!/^\d{10}$/.test(v('phone')))return er('Mobile number must be exactly 10 digits.');
  if(!idc)return er('Uploading your college ID card photo is compulsory.');if(!s.length)return er('Please select at least one event.');if(!/^\d{12}$/.test(v('utr')))return er('Please enter the 12-digit UTR / UPI reference number of your payment (see "What is a UTR number?").');if(!pay)return er('Uploading the payment screenshot is compulsory.');
  $('err').textContent='';var b=$('go');b.disabled=true;b.textContent='SAVING... PLEASE WAIT A FEW SECONDS';
  var fee=s.reduce(function(a,c){return a+(+c.dataset.fee||0)},0),evs=s.map(function(c){return c.value}),id='MRD-'+Math.random().toString(36).slice(2,8).toUpperCase();
  var rec={id:id,email:v('email').toLowerCase(),passUrl:new URL('admin.html?id='+id,location.href).href,name:v('name'),cc:v('cc'),college:v('college'),phone:v('phone'),events:evs,totalFee:fee,utr:v('utr'),eventFees:s.reduce(function(o,c){o[c.value]=+c.dataset.fee||0;return o},{}),submittedAt:new Date().toISOString()};
  Promise.all([toData(pay,900,.55),toData(idc,900,.55)]).then(function(x){var r=x[0],ic=x[1];
    if(CFG.SCRIPT_URL)return fetch(CFG.SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action:'register'},rec,{paymentProof:{base64:r.base64,mimeType:r.mimeType,fileName:r.fileName},idCard:{base64:ic.base64,mimeType:ic.mimeType,fileName:ic.fileName}}))}).then(function(x){return x.json()});
    try{var a=JSON.parse(localStorage.getItem('mr_regs')||'[]');a.push(rec);localStorage.setItem('mr_regs',JSON.stringify(a))}catch(e){}return{ok:true}
  }).then(function(j){
    if(!j.ok){b.disabled=false;b.textContent='CONFIRM REGISTRATION';if(j.full){j.full.forEach(function(t){SLOTS[t]={full:true}});applySlots()}return er(j.error||'Could not save. Please try again.')}
    try{var sv=JSON.parse(localStorage.getItem('mr_passes')||'[]');sv=sv.filter(function(x){return x.id!==id});sv.push({id:id,name:rec.name,cc:rec.cc,college:rec.college,events:evs.join(', '),fee:fee,email:rec.email,passUrl:rec.passUrl});localStorage.setItem('mr_passes',JSON.stringify(sv))}catch(e){}
    $('p-mail').textContent=CFG.SCRIPT_URL?'Your pass is being emailed to '+rec.email+' and reaches your inbox within a few seconds (check Spam / Promotions too). Not there? Open Get my pass and tap Email again.':'Demo mode: nothing was emailed.';
    $('p-save').onclick=function(){MRSavePass($('p-qr').src,id)};
    form.classList.add('hidden');$('done').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});
    $('p-name').textContent=rec.name;$('p-cc').textContent=rec.cc;$('p-ev').textContent=evs.join(', ');$('p-fee').textContent='₹'+fee;
    $('p-qr').src='https://api.qrserver.com/v1/create-qr-code/?size=400x400&format=png&data='+encodeURIComponent(new URL('admin.html?id='+id,location.href).href)
  }).catch(function(){b.disabled=false;b.textContent='CONFIRM REGISTRATION';er('Could not reach the server. Check your internet and try again.')})});
})();