/* ================= MRIDANG — shared UI (nav, scroll, reveal, sparkles) - no login ================= */
(function(){
function $(i){return document.getElementById(i)}
var box=$('nav-auth');if(box)box.innerHTML='<a class="btn b1 sm" href="register.html">Register</a>';
/* ---- mobile menu ---- */
var burger=$('burger'),links=$('links'),bd=$('bd');
if(burger){
  var close=function(){links.classList.remove('open');burger.classList.remove('open');bd&&bd.classList.remove('show')};
  burger.onclick=function(){var o=links.classList.toggle('open');burger.classList.toggle('open',o);bd&&bd.classList.toggle('show',o)};
  bd&&(bd.onclick=close);links.addEventListener('click',function(e){if(e.target.closest('a'))close()})}

/* ---- nav scroll state ---- */
var nav=$('nav');
function onScroll(){if(nav)nav.classList.toggle('scrolled',scrollY>30);var pg=$('progress');if(pg){var h=document.documentElement;pg.style.width=(scrollY/Math.max(1,h.scrollHeight-h.clientHeight)*100)+'%'}
  var f=$('float-reg');if(f)f.style.display=(scrollY>innerHeight*.8)?'block':'none'}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ---- reveal ---- */
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1});
  document.querySelectorAll('.reveal').forEach(function(x){io.observe(x)})}
else document.querySelectorAll('.reveal').forEach(function(x){x.classList.add('in')});

/* ---- sparkles ---- */
var cv=$('sparks');
if(cv&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  var g=cv.getContext('2d'),W,H,P=[];
  function rs(){W=cv.width=innerWidth;H=cv.height=innerHeight}rs();addEventListener('resize',rs);
  for(var i=0;i<26;i++)P.push({x:Math.random(),y:Math.random(),r:Math.random()*1.8+.5,v:Math.random()*.0005+.0002,n:Math.random()<.1,a:Math.random()*6});
  (function sp(){g.clearRect(0,0,W,H);P.forEach(function(q){q.y-=q.v;q.a+=.03;if(q.y<-.05){q.y=1.05;q.x=Math.random()}
    g.globalAlpha=.35+Math.sin(q.a)*.35;
    if(q.n){g.fillStyle='#ffd88a';g.font='16px serif';g.fillText('♪',q.x*W,q.y*H)}else{g.fillStyle='#cfe0ff';g.beginPath();g.arc(q.x*W+Math.sin(q.a)*6,q.y*H,q.r,0,7);g.fill()}});
    if(document.hidden){setTimeout(sp,500)}else setTimeout(function(){requestAnimationFrame(sp)},33)})()}

/* ---- toast ---- */
window.MRToast=function(t){var d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},2600)};
})();
