/* MRIDANG - get my pass (Gmail + mobile) */
(function(){
var $=function(i){return document.getElementById(i)},CFG=window.MR_CONFIG||{};
if(window.MRTab)window.MRTab('register');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function qr(id){return 'https://api.qrserver.com/v1/create-qr-code/?size=400x400&format=png&data='+encodeURIComponent(new URL('admin.html?id='+id,location.href).href)}
function card(p){return '<div class="glass ticket" style="position:static;margin-bottom:16px"><h3 class="disp">MRIDANG 2026-27</h3><small style="letter-spacing:.3em;color:var(--mute);font-size:11px">ENTRY PASS</small><br>'+
 '<img class="qrc" alt="Entry QR" src="'+qr(p.id)+'"><p style="font-size:11px;color:var(--mute);letter-spacing:.16em;margin-bottom:12px">SHOW THIS QR AT THE ENTRY DESK</p>'+
 '<div class="row"><span>Name</span><strong>'+esc(p.name)+'</strong></div>'+
 '<div class="row"><span>Username</span><strong>'+esc(p.cc)+'</strong></div><div class="row"><span>Events</span><strong style="text-align:right">'+esc(p.events)+'</strong></div>'+
 '<div class="row"><span>Total fee</span><strong style="color:var(--gold)">₹'+esc(p.fee)+'</strong></div><div class="row"><span>Dates</span><strong>07 &amp; 08 Jan 2027</strong></div>'+
 '<button type="button" class="btn b2 sm sv" data-id="'+esc(p.id)+'" style="width:100%;margin-top:14px">Save QR image</button></div>'}
function save(src,id){fetch(src).then(function(r){return r.blob()}).then(function(b){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Mridang-pass.png';document.body.appendChild(a);a.click();a.remove()}).catch(function(){window.open(src,'_blank')})}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.sv');if(b)save(qr(b.dataset.id),b.dataset.id)});
/* passes saved on this phone/browser at registration time */
/* saved passes: show instantly from this phone; if there are any, hide the search form (a small link brings it back) */
var pfEl=$('pf'),lede=document.querySelector('.lede'),more=document.createElement('p');
more.style.cssText='text-align:center;margin:6px 0 18px';
more.innerHTML='<a href="#" id="showform" style="color:var(--gold);font-weight:700">Lost it / another pass? Search with Gmail →</a>';
$('saved').parentNode.insertBefore(more,pfEl);
function formMode(hasSaved){pfEl.style.display=hasSaved?'none':'';more.style.display=hasSaved?'':'none';if(lede)lede.style.display=hasSaved?'none':''}
more.querySelector('a').addEventListener('click',function(e){e.preventDefault();formMode(false)});
function drawSaved(l){$('saved').innerHTML=l.length?'<h3 style="margin:0 0 12px;color:var(--gold)">Your pass</h3>'+l.map(card).join(''):'';formMode(l.length>0)}
formMode(false);
try{var sv=JSON.parse(localStorage.getItem('mr_passes')||'[]');if(sv.length)drawSaved(sv)}catch(e){}
/* LIVE sync: every few seconds (and the moment the tab/app comes back) ask the server which passes still exist.
   If admin deleted a registration, its pass vanishes from this page by itself - no refresh needed. */
function shownIds(){var a=[];Array.prototype.forEach.call(document.querySelectorAll('.sv'),function(b){if(a.indexOf(b.dataset.id)<0)a.push(b.dataset.id)});return a}
function dropDead(alive){
  /* pass cards from the search result */
  Array.prototype.forEach.call(document.querySelectorAll('.sv'),function(b){if(alive.indexOf(b.dataset.id)<0){var c=b.closest('.ticket');if(c)c.remove()}});
  /* passes saved on this phone */
  try{var cur=JSON.parse(localStorage.getItem('mr_passes')||'[]'),keep=cur.filter(function(p){return alive.indexOf(p.id)>-1});
    if(keep.length!==cur.length){localStorage.setItem('mr_passes',JSON.stringify(keep));drawSaved(keep)}}catch(e){}
  var o=$('out');if(o&&!o.querySelector('.ticket'))o.innerHTML='';
}
var syncing=false;
function sync(){
  if(!CFG.SCRIPT_URL||syncing)return;
  var ids=shownIds();if(!ids.length)return;
  syncing=true;
  fetch(CFG.SCRIPT_URL+'?action=alive&ids='+encodeURIComponent(ids.join(','))+'&_='+Date.now(),{cache:'no-store'})
    .then(function(r){return r.json()})
    .then(function(j){syncing=false;if(j&&j.ok&&Array.isArray(j.alive))dropDead(j.alive)})
    .catch(function(){syncing=false}); /* offline / server busy: keep what is shown, try again next time */
}
sync();
setInterval(function(){if(!document.hidden)sync()},4000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)sync()});
window.addEventListener('focus',sync);
window.addEventListener('pageshow',sync);
window.addEventListener('online',sync);
$('pf').addEventListener('submit',function(ev){ev.preventDefault();
  var f=$('pf').elements,em=f.email.value.trim().toLowerCase(),ph=f.phone.value.replace(/\D/g,''),er=$('perr'),out=$('out'),b=$('pgo');
  if(!/^[a-z0-9._%+\-]+@gmail\.com$/.test(em))return er.textContent='Enter the Gmail address you registered with.';
  if(ph.length!==10)return er.textContent='Mobile number must be exactly 10 digits.';
  if(!CFG.SCRIPT_URL)return er.textContent='Demo mode: no server connected.';
  er.textContent='';out.innerHTML='';b.disabled=true;b.textContent='SEARCHING...';
  fetch(CFG.SCRIPT_URL+'?action=mypass&email='+encodeURIComponent(em)+'&phone='+ph).then(function(r){return r.json()}).then(function(j){
    b.disabled=false;b.textContent='SHOW MY PASS';
    if(!j.ok)return er.textContent=j.error||'Not found.';
    out.innerHTML=j.passes.map(card).join('')+'<button type="button" id="rsend" class="btn b1 sm" style="width:100%;margin:6px 0 4px">Email these '+j.passes.length+' pass(es) to my Gmail again</button><p id="rmsg" style="text-align:center;font-size:13px;color:var(--gold);min-height:18px"></p>';
    $('rsend').onclick=function(){var rb=this,rm=$('rmsg');rb.disabled=true;rm.textContent='Sending...';fetch(CFG.SCRIPT_URL+'?action=resend&email='+encodeURIComponent(em)+'&phone='+ph).then(function(r){return r.json()}).then(function(x){rb.disabled=false;rm.textContent=x.ok?'Sent '+x.sent+' mail(s) to '+em+'. Check Inbox, Spam and Promotions.':(x.error||'Could not send.')}).catch(function(){rb.disabled=false;rm.textContent='Could not reach the server. Try again.'})};
    out.scrollIntoView({behavior:'smooth',block:'start'})
  }).catch(function(){b.disabled=false;b.textContent='SHOW MY PASS';er.textContent='Could not reach the server. Check your internet and try again.'})});
})();
