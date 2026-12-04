/* MRIDANG intro: "click anywhere" screen -> intro video -> black ink spreads and reveals the website */
(function(){
  var KEY='mr_intro_played';
  var force=/[?&]intro\b/.test(location.search);
  try{ if(!force && sessionStorage.getItem(KEY)==='true') return; }catch(e){}

  var css=[
  "@import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap');",
  "html.mr-lock,html.mr-lock body{overflow:hidden!important;height:100%}",
  "#mr-video-wrap{position:fixed;top:0;left:0;width:100vw;height:100vh;height:100dvh;background:#000;z-index:99997;opacity:1}",
  "#mr-video-wrap video{width:100%;height:100%;object-fit:cover;display:block;background:#000}",
  "#click-overlay{position:fixed;top:0;left:0;width:100vw;height:100vh;height:100dvh;z-index:99999;display:flex;justify-content:center;align-items:flex-end;padding-bottom:50px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;background:#fff;font-family:'Space Mono',monospace;transition:opacity .25s ease}",
  ".bottom-bar-load{position:absolute;bottom:20px;width:90%;display:flex;justify-content:space-between;gap:10px;font-size:11px;color:#333;font-weight:bold;border-top:1px solid #ddd;padding-top:10px}",
  ".pulse-text{color:#000;font-size:14px;font-weight:bold;letter-spacing:4px;animation:pulseOpacity 1.5s infinite;margin-bottom:20px;text-align:center}",
  "@keyframes pulseOpacity{0%,100%{opacity:1}50%{opacity:.3}}",
  "#mr-ink{position:fixed;top:0;left:0;width:100vw;height:100vh;height:100dvh;z-index:100000;pointer-events:none}",
  "@media(max-width:700px){.pulse-text{font-size:12px;letter-spacing:3px}}"
  ].join("\n");
  css=css.replace(/(animation|transition):([^;}]+)/g,'$1:$2!important');
  var st=document.createElement('style');st.id='mr-loader-css';st.textContent=css;document.head.appendChild(st);
  var root=document.documentElement;root.classList.add('mr-lock');

  /* video sits underneath the white click screen */
  var vwrap=document.createElement('div');vwrap.id='mr-video-wrap';
  var vid=document.createElement('video');
  vid.src='images/intro.mp4';vid.muted=true;vid.defaultMuted=true;vid.playsInline=true;vid.preload='auto';
  vid.setAttribute('playsinline','');vid.setAttribute('webkit-playsinline','');vid.setAttribute('muted','');
  vwrap.appendChild(vid);
  document.body.appendChild(vwrap);

  var overlay=document.createElement('div');overlay.id='click-overlay';
  overlay.innerHTML='<div class="bottom-bar-load"><span>&gt;&gt; LOADING // BEYOND_THE_BEAT</span><span>REENA MEHTA COLLEGE</span></div><div class="pulse-text">[ CLICK ANYWHERE TO INITIATE ]</div>';
  document.body.appendChild(overlay);

  var started=false,finished=false,inkCanvas=null,revealing=false;
  function removeAll(){
    if(finished)return;finished=true;
    if(inkCanvas){inkCanvas.remove();inkCanvas=null}
    if(overlay){overlay.remove();overlay=null}
    vwrap.remove();
    var s=document.getElementById('mr-loader-css');if(s)s.remove();
    root.classList.remove('mr-lock');
  }

  /* ---------- ink reveal: last video frame is erased by spreading ink blobs, website shows through ---------- */
  function reveal(){
    if(revealing||finished)return;revealing=true;
    var dpr=Math.min(window.devicePixelRatio||1,1.5);
    var W=window.innerWidth,H=window.innerHeight;
    var c=document.createElement('canvas');c.id='mr-ink';
    c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);
    var g=c.getContext('2d');g.scale(dpr,dpr);
    g.fillStyle='#000';g.fillRect(0,0,W,H);
    try{
      var vw=vid.videoWidth,vh=vid.videoHeight;
      if(vw&&vh){var sc=Math.max(W/vw,H/vh),dw=vw*sc,dh=vh*sc;g.drawImage(vid,(W-dw)/2,(H-dh)/2,dw,dh)}
    }catch(e){}
    document.body.appendChild(c);inkCanvas=c;
    vwrap.style.visibility='hidden';
    g.globalCompositeOperation='destination-out';g.fillStyle='#000';
    var N=15,blobs=[],i,m=Math.min(W,H),x=W/2,y=H/2;
    for(i=0;i<N;i++){
      var bx=i===0?x:x+(Math.random()-.5)*m*.7, by=i===0?y:y+(Math.random()-.5)*m*.7;
      var far=Math.max(Math.hypot(bx,by),Math.hypot(W-bx,by),Math.hypot(bx,H-by),Math.hypot(W-bx,H-by))*1.25;
      blobs.push({x:bx,y:by,max:far,delay:i===0?0:60+Math.random()*420,dur:900+Math.random()*250,
        a:[Math.random()*6.28,Math.random()*6.28,Math.random()*6.28],k:[3+Math.floor(Math.random()*3),6+Math.floor(Math.random()*4),11+Math.floor(Math.random()*5)]});
    }
    var total=1500,t0=performance.now();
    function frame(now){
      if(finished)return;
      var t=now-t0;
      if(t>=total){removeAll();return}
      for(var j=0;j<N;j++){
        var b=blobs[j],p=(t-b.delay)/b.dur;if(p<=0)continue;if(p>1)p=1;
        var r=b.max*(1-Math.pow(1-p,2.2)),w=(1-p)*.55+.06;
        g.beginPath();
        for(var s=0;s<=56;s++){
          var ang=s/56*6.2832;
          var n=1+w*(.5*Math.sin(b.k[0]*ang+b.a[0])+.3*Math.sin(b.k[1]*ang+b.a[1])+.2*Math.sin(b.k[2]*ang+b.a[2]+t*.004));
          var px=b.x+Math.cos(ang)*r*n,py=b.y+Math.sin(ang)*r*n;
          if(s===0)g.moveTo(px,py);else g.lineTo(px,py);
        }
        g.closePath();g.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  vid.addEventListener('ended',reveal);
  vid.addEventListener('error',removeAll);

  function go(){
    if(started)return;started=true;
    try{sessionStorage.setItem(KEY,'true')}catch(_){}
    var pr=vid.play();if(pr&&pr.catch)pr.catch(removeAll);
    overlay.style.pointerEvents='none';overlay.style.opacity='0';
    setTimeout(function(){if(overlay){overlay.remove();overlay=null}},350);
  }
  ['click','touchstart','pointerdown','keydown'].forEach(function(ev){
    overlay.addEventListener(ev,go,{passive:true});window.addEventListener(ev,go,{passive:true});
  });
  /* never leave the visitor stuck on the white screen */
  setTimeout(go,2500);
  /* hard safety nets */
  setTimeout(reveal,12000);
  setTimeout(removeAll,16000);
})();
