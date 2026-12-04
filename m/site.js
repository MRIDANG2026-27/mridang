/* ================= MRIDANG — shared UI: bottom tab bar + toast (no scroll effects) ================= */
(function(){
var tabs=[['home','Home','🏠','index.html'],['events','Events','🎭','events.html'],['team','Team','👥','team.html'],['register','Register','📝','register.html'],['contact','Contact','📞','contact.html']];
var page=(location.pathname.split('/').pop()||'index.html').toLowerCase(),cur;
if(page==='events.html'||page==='event-detail.html')cur='events';
else if(page==='register.html')cur='register';
else if(page==='team.html')cur='team';
else if(page==='contact.html')cur='contact';
else cur='home';
var bar=document.createElement('nav');bar.className='tabbar';bar.setAttribute('aria-label','Main');
bar.innerHTML=tabs.map(function(t){return '<a href="'+t[3]+'" data-t="'+t[0]+'"'+(t[0]==='register'?' class="reg"':'')+'><i>'+t[2]+'</i>'+t[1]+'</a>'}).join('');
document.body.appendChild(bar);
window.MRTab=function(n){[].forEach.call(bar.querySelectorAll('a'),function(a){a.classList.toggle('on',a.dataset.t===n)})};
window.MRTab(cur);
window.MRToast=function(t){var d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},2600)};
})();
