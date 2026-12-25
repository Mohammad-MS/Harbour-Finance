// How Harbour looks. Kept apart from the financial workspace, so changing a colour
// can never touch holdings, plans or transactions.
export const LOOKS={
  stone:{name:'Stone',accent:'#D8C7B4',bg:'#14110F'},
  ember:{name:'Ember',accent:'#FF4D00',bg:'#070605'},
  midnight:{name:'Midnight',accent:'#5B8CFF',bg:'#05070F'},
  forest:{name:'Forest',accent:'#3DDC84',bg:'#04100A'},
  blush:{name:'Blush',accent:'#FF5FA2',bg:'#12050B'},
  violet:{name:'Violet',accent:'#A66BFF',bg:'#0B0614'},
  paper:{name:'Paper',accent:'#FF4D00',bg:'#F3EFEA'},
  sky:{name:'Sky',accent:'#0A84FF',bg:'#EEF4FB'}
};
export const LOOK_KEY='harbour.look.v1';
export const MAX_STYLES=24;
const BACKDROPS=['glow','wash','solid'];
const hex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value)?value.toUpperCase():fallback;
const clamp=(value,low,high,fallback)=>typeof value==='number'&&Number.isFinite(value)?Math.min(high,Math.max(low,value)):fallback;
const style=o=>({accent:hex(o?.accent,LOOKS.stone.accent),bg:hex(o?.bg,LOOKS.stone.bg),backdrop:BACKDROPS.includes(o?.backdrop)?o.backdrop:'glow',glass:clamp(o?.glass,2,18,7),radius:clamp(o?.radius,0,34,22)});

/** Accepts anything (old, edited or damaged data) and always returns a usable look. */
export function cleanLook(input){
  const o=input&&typeof input==='object'?input:{},seen=new Set();
  const saved=(Array.isArray(o.saved)?o.saved:[]).filter(s=>s&&typeof s.id==='string'&&/^my-[\w-]{1,60}$/.test(s.id)&&typeof s.name==='string'&&s.name.trim()&&!seen.has(s.id)&&seen.add(s.id)).slice(0,MAX_STYLES).map(s=>({id:s.id,name:s.name.trim().slice(0,24),...style(s)}));
  const active=Object.hasOwn(LOOKS,o.active??'')||saved.some(s=>s.id===o.active)?o.active:o.accent?'':'stone';
  return {active,...style(o),motion:o.motion!==false,saved};
}
export function pickLook(look,id){
  if(Object.hasOwn(LOOKS,id))return {...look,active:id,accent:LOOKS[id].accent,bg:LOOKS[id].bg};
  const own=look.saved.find(s=>s.id===id);
  return own?{...look,...style(own),active:id}:look;
}
/** Saves the current look under a name. The same name updates that style. */
export function saveStyle(look,name,id){
  name=name.trim().slice(0,24);if(!name)throw new Error('Give your style a name first.');
  const old=look.saved.find(s=>s.name.toLowerCase()===name.toLowerCase());
  if(!old&&look.saved.length>=MAX_STYLES)throw new Error(`You can keep ${MAX_STYLES} styles. Remove one first.`);
  const item={id:old?.id||id,name,...style(look)};
  return {...look,active:item.id,saved:old?look.saved.map(s=>s===old?item:s):[...look.saved,item]};
}
export const removeStyle=(look,id)=>({...look,active:look.active===id?'':look.active,saved:look.saved.filter(s=>s.id!==id)});

/* ---------- colours that stay readable on any background ---------- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const luminance=h=>{const [r,g,b]=rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
export const contrast=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
const readableOn=(bg,light='#FFFFFF',dark='#14110F')=>contrast(light,bg)>=contrast(dark,bg)?light:dark;
const fit=(color,ink,surfaces)=>{let c=color;for(let t=0;t<=1;t+=.05){c=mix(color,ink,t);if(surfaces.every(s=>contrast(c,s)>=4.5))break;}return c;};
export function palette({accent,bg,backdrop='glow',glass=7}){
  const soft=readableOn(bg,'#FAF7F2'),ink=contrast(soft,bg)>=7?soft:readableOn(bg,'#FFFFFF','#000000'),light=luminance(ink)<.5,tint=(backdrop==='wash'?.34:.2)*(light?.7:1),surfaces=[bg,mix(mix(bg,accent,tint),light?'#ffffff':ink,glass/100)];
  const tone=(dark,bright)=>fit(light?dark:bright,ink,surfaces);
  // White reads better on strong colours like orange and blue even when dark scores slightly higher.
  const onAccent=contrast('#FFFFFF',accent)>=3?'#FFFFFF':'#14110F';
  return {light,ink,onAccent,muted:tone(mix(ink,bg,.36),mix(ink,bg,.38)),accentText:fit(accent,ink,surfaces),green:tone('#1D7A4B','#93CFA9'),red:tone('#B93A30','#F2958A'),amber:tone('#8A5D00','#E2B866'),
    crypto:light?'#3F73B5':'#8FB0D8',etf:light?'#3E9468':'#93C9A9',gold:light?'#C08A1E':'#E2B866'};
}
const svg=(color,width,path)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${color}' stroke-width='${width}' stroke-linecap='round' stroke-linejoin='round'><path d='${path}'/></svg>`)}")`;
export function applyLook(look){
  const root=document.documentElement,p=palette(look),set=(name,value)=>root.style.setProperty('--'+name,value);
  for(const [name,value] of Object.entries({accent:look.accent,bg:look.bg,ink:p.ink,muted:p.muted,'on-accent':p.onAccent,'accent-text':p.accentText,green:p.green,red:p.red,amber:p.amber,crypto:p.crypto,etf:p.etf,gold:p.gold,radius:look.radius+'px',g:(p.light?Math.min(92,look.glass*7):look.glass)+'%',tick:svg(p.onAccent,3.4,'m5 12.5 4.5 4.5L19 7.5'),arrow:svg(p.muted,2.4,'m6 9 6 6 6-6')}))set(name,value);
  root.style.colorScheme=root.dataset.theme=p.light?'light':'dark';
  root.dataset.motion=look.motion?'on':'off';
  document.querySelector('.backdrop').dataset.mode=look.backdrop;
  document.querySelector('meta[name=theme-color]').content=look.bg;
}
