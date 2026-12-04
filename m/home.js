/* ================= MRIDANG — home (app screens, no scroll effects) ================= */
(function(){
var $=function(i){return document.getElementById(i)||{classList:{toggle:function(){}},addEventListener:function(){}}},E=window.MR_EVENTS,C=window.MR_CATS;
function pad(n){return (n<10?'0':'')+n}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ini(n){var p=String(n).trim().split(/\s+/);return (p[0][0]+(p[1]?p[1][0]:'')).toUpperCase()}

/* ---- countdown ---- */
var T=new Date('2027-01-07T09:00:00'),cd=$('cd');
function tick(){var d=Math.max(0,T-new Date()),p=[['DAYS',d/864e5],['HRS',d/36e5%24],['MIN',d/6e4%60],['SEC',d/1e3%60]];
  cd.innerHTML=p.map(function(x){return '<div><b>'+pad(Math.floor(x[1]))+'</b><span>'+x[0]+'</span></div>'}).join('')}
tick();setInterval(tick,1000);

/* ---- core committee: [role, name, phone(optional)] ---- */
var SH=(window.MR_CONFIG&&MR_CONFIG.SHLOK_PHONE)||'',fp=function(n){return '+'+n.replace(/^91(\d{5})(\d{5})$/,'91 $1 $2')};
var CM=[['General Secretary','Imran Sekh','917679463121'],['Joint Secretary','Roshan Rawal','918097239475'],['Joint Secretary','Gautam Oganiya',''],['Contingent Leader','Muskan Maurya',''],['Contingent Leader','Shlok Sartandel',SH],['Asst. Contingent Leader','Tejal Nimkar',''],['Asst. Contingent Leader','Hoodh Azmi','']];
function call(m){return m[2]?'<a class="callbtn" href="tel:+'+m[2]+'" aria-label="Call '+esc(m[1])+'">📞</a><a class="callbtn wabtn" href="https://wa.me/'+m[2]+'" target="_blank" rel="noopener" aria-label="WhatsApp '+esc(m[1])+'">💬</a>':''}
$('avs').innerHTML=CM.map(function(m){return '<span class="av">'+ini(m[1])+'</span>'}).join('');
var g=CM[0];
$('gsec').innerHTML='';
$('cgrid').innerHTML=CM.map(function(m){return '<div class="mrow glass"><span class="av">'+ini(m[1])+'</span><div><small>'+m[0]+'</small><b>'+esc(m[1])+'</b></div>'+call(m)+'</div>'}).join('');
$('callbox').innerHTML='<h3>Call or WhatsApp us</h3>'+CM.filter(function(m){return m[2]}).map(function(m){return '<div class="callrow"><a class="callmain" href="tel:+'+m[2]+'"><span><b>'+esc(m[1])+'</b><small>'+m[0]+'</small></span><em>+'+m[2].replace(/^91(\d{5})(\d{5})$/,'91 $1 $2')+'</em></a><a class="wachip" target="_blank" rel="noopener" href="https://wa.me/'+m[2]+'">💬 WhatsApp</a></div>'}).join('');

/* ---- department heads ---- */
var DP=[["Performing Arts", "Sarah Massey", "Kashish Shah"], ["Fine Arts", "Sayali Yelve", "Suman Saroj"], ["Media Events", "Shyam Mishra", "Parwesh Yadav"], ["LAN Gaming", "Nitin Solanki", "Shivam Pal"], ["Management Events", "Himanshu Arora", "Pushkar Thaker"], ["Informal Events", "Palak Jha", "Samiksha Upadhyay"], ["Sports", "", "Sohil Khan"], ["Registration", "Altamash Shaikh", "Manish Kumar"], ["Public Relations", "Aarti Rajpurohit", "Smriti Mondal"], ["Marketing", "Sanskriti Pandey", "Afsha Kotwal"], ["Sponsorship", "Sahil Ansari", "Sheikh Ayaan"], ["Creative", "Farhad Siddiqui", "Preeti Jha"], ["Hospitality", "Payal Kumari", "Ranjeeta Rathod"], ["I.T", "Tushar Singh", ""], ["Security", "Ayush Pandey", "Sahil Sayyed"]];
$('dcount').textContent='('+DP.length+')';
$('dgrid').innerHTML=DP.map(function(d){return '<div class="dep-row"><small>'+esc(d[0])+'</small>'+(d[1]?'<p><em>Head</em> '+esc(d[1])+'</p>':'')+(d[2]?'<p><em>Co-head</em> '+esc(d[2])+'</p>':'')+'</div>'}).join('');

/* FAQ chatbot */
var ct=$('ct'),ms=$('ms'),q=$('q');
$('cb').onclick=function(){ct.classList.toggle('on')};
function add(t,c){var d=document.createElement('div');d.className='m '+c;d.textContent=t;ms.appendChild(d);ms.scrollTop=1e9}
function ans(v){v=v.toLowerCase();
  for(var i=0;i<E.length;i++){var e=E[i];if(v.indexOf(e.title.toLowerCase())>-1||(e.sub&&v.indexOf(e.sub.toLowerCase())>-1))
    return e.title+(e.sub?' ('+e.sub+')':'')+'\n'+e.tag+'\nCategory: '+C[e.cat].name+'\nFee: '+(e.fee?'₹'+e.fee:'not listed')+'\nDuration: '+(e.duration||'—')+'\nTeam size: '+(e.team||'—')+'\nMax entries per college: '+(e.max||'—')}
  if(/date|when|day|jan/.test(v))return 'Mridang is on 07th & 08th January 2027.';
  if(/where|venue|location|address|college/.test(v))return 'Reena Mehta College, 150 Feet Road, Opp. Maxus Mall, Bhayander West, Thane 401101.';
  if(/theme|beyond/.test(v))return 'This year\'s theme is Beyond the Beat: a celebration of talent and creativity.';
  if(/rule|id card|receipt|costume|dress/.test(v))return 'A valid college ID card and fee receipt are compulsory. Be present one hour before your event. Open any event page for its full rules.';
  if(/lost|forgot|my pass|get pass|gmail|email|mail/.test(v))return 'Open Get my pass (Registration page > Get my pass), enter the Gmail and mobile number you registered with and your entry QR will show again. A copy is also emailed to your Gmail.';
  if(/pay|upi|screenshot|qr/.test(v))return 'Pay using the QR code on the registration page and upload the payment screenshot. It is compulsory.';
  if(/regist|sign|join/.test(v))return 'Tap Register, fill your name, username (CC code), mobile number and college, upload your ID card, pick your events, pay by QR and upload the screenshot. You get a QR entry pass instantly.';
  if(/contact|phone|call|number|instagram/.test(v))return 'Instagram: @mridang_official, @rmc_india\n'+CM.filter(function(m){return m[2]}).map(function(m){return m[1]+' ('+(m[0]==='General Secretary'?'GS':m[0]==='Joint Secretary'?'JS':'CL')+'): '+fp(m[2])}).join('\n');
  if(/event|list|categor|what/.test(v))return C.map(function(c,i){return c.name+': '+E.filter(function(e){return e.cat==i}).map(function(e){return e.title}).join(', ')}).join('\n\n');
  if(/hi|hello|hey/.test(v))return 'Hello! Ask me about events, fees, dates or rules.';
  return 'Sorry, I do not know that yet. Try asking about an event name, fees, dates, venue or rules.'}
function send(){var v=q.value.trim();if(!v)return;add(v,'me');q.value='';setTimeout(function(){add(ans(v),'bot')},300)}
$('gs2').onclick=send;q.addEventListener('keydown',function(e){if(e.key==='Enter')send()});
})();
