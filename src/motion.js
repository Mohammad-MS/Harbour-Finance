// Movement for Harbour. Screens are redrawn as plain HTML, so each redraw is compared
// with what was on the page before: only things that changed move, and a background
// price refresh never replays the entrance.
const EASE='cubic-bezier(.2,.8,.2,1)';
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden||document.documentElement.dataset.motion==='off';
const all=(root,selector)=>[...root.querySelectorAll(selector)];
let enterTimer;

export function capture(root){
  const active=root.querySelector('.nav-link.active');
  return {
    nav:active?.getBoundingClientRect(),
    navId:active?.dataset.view,
    bars:all(root,'.progress i').map(el=>el.style.width),
    counts:new Map(all(root,'[data-count]').map(el=>[el.dataset.key,Number(el.dataset.count)])),
    chart:root.querySelector('.chart-wrap')?.dataset.key
  };
}

export function play(root,before,entering,format){
  syncHeader();
  if(still())return;
  slideNav(root,before);
  if(entering)enter(root);
  all(root,'.progress i').forEach((el,i)=>{
    const from=entering?'0%':before.bars[i];
    if(from!=null&&from!==el.style.width)el.animate([{width:from},{width:el.style.width}],{duration:800,delay:entering?160+i*35:0,easing:EASE,fill:'backwards'});
  });
  all(root,'[data-count]').forEach(el=>{
    const to=Number(el.dataset.count),from=entering?0:before.counts.get(el.dataset.key);
    if(from!=null&&from!==to)count(el,from,to,format);
  });
  const chart=root.querySelector('.chart-wrap');
  if(chart&&(entering||chart.dataset.key!==before.chart))chart.querySelector('svg').animate([{clipPath:'inset(-20px 100% -20px 0)'},{clipPath:'inset(-20px -10px -20px 0)'}],{duration:1100,delay:entering?200:0,easing:EASE,fill:'backwards'});
}

function enter(root){ // cards light up from the top middle of the screen outward
  const cx=innerWidth/2;
  all(root,'.page-intro,.panel,.stat-card,.welcome-banner,.demo-banner,.import-steps,.privacy-card').forEach(el=>{
    const r=el.getBoundingClientRect(),dx=Math.max(r.left-cx,0,cx-r.right);
    el.style.setProperty('--delay',Math.round(Math.min(420,Math.hypot(dx,Math.max(0,r.top))*.42))+'ms');
  });
  root.classList.add('enter');clearTimeout(enterTimer);
  enterTimer=setTimeout(()=>root.classList.remove('enter'),1500);
}

function slideNav(root,before){ // the white pill glides to the tab you picked
  const active=root.querySelector('.nav-link.active');
  if(!active||!before.nav?.width||before.navId===active.dataset.view)return;
  const now=active.getBoundingClientRect();
  active.animate([{left:before.nav.left-now.left+'px',width:before.nav.width+'px'},{left:'0px',width:now.width+'px'}],{duration:420,easing:EASE,pseudoElement:'::before'});
}

function count(el,from,to,format){
  const final=el.textContent,start=performance.now(),length=750;let done=false;
  const finish=()=>{done=true;el.textContent=final;};
  const step=now=>{if(done||!el.isConnected)return;const p=Math.min(1,Math.max(0,(now-start)/length));if(p===1)return finish();el.textContent=format(from+(to-from)*(1-(1-p)**4));requestAnimationFrame(step);};
  requestAnimationFrame(step);setTimeout(finish,length+150); // the real figure always lands, even if frames stop
}

function syncHeader(){document.querySelector('.topbar')?.classList.toggle('scrolled',scrollY>30);}
addEventListener('scroll',syncHeader,{passive:true});
