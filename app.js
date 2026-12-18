{
const K=['pop','rock','indie','electro','disco','hiphop','latino','country'];
const KL={pop:'Pop',rock:'Rock clásico',indie:'Indie y alternativo',electro:'Electrónica',disco:'Disco, funk y soul',hiphop:'Hip hop y rap',latino:'Latino',country:'Country'};
const ERAS=[[1965,1979,'60 y 70'],[1980,1989,'80'],[1990,1999,'90'],[2000,2009,'2000'],[2010,2021,'2010 en adelante']];
const ANDA=130; // por debajo de esta cadencia, el bloque principal es caminar
const coop=()=>S.w===5&&S.r===12&&S.c===5&&S.cad>=ANDA;
const PRE={caminata:{w:5,r:40,c:5,prog:false,cad:110},cooper:{w:5,r:12,c:5,prog:true},rodaje:{w:5,r:30,c:5,prog:false},largo:{w:6,r:50,c:6,prog:true}};
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mm=s=>{s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
let S={st:['rock','pop'],era:[],w:5,r:12,c:5,cad:165,prog:true,seed:1,alt:165};
try{Object.assign(S,JSON.parse(localStorage.getItem('playlist-carrera')||'{}'))}catch(e){}
// Velocidad de cinta aproximada: pasos por minuto × longitud del paso, estimada con la altura
// (unas 0,48 veces la altura corriendo y 0,41 caminando).
const vel=c=>c*(c<ANDA?.41:.48)*(S.alt||165)/100*.06,v1=x=>x.toFixed(1).replace('.',','),velTxt=c=>`${v1(vel(c))} km/h · ${v1(vel(c)/1.609344)} mph`;
const save=()=>{try{localStorage.setItem('playlist-carrera',JSON.stringify(S))}catch(e){}};

let DB=[],plan=[],MIAS=null,vistos=new Set(),quitadas=new Set(),ultima=null; // quitadas: canciones que la persona ha quitado a mano
// // vistos: canciones que ya salieron en mezclas anteriores. MIAS: {ids:Set, extra:[filas], total:n}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\(.*?\)|\[.*?\]/g,' ').replace(/\s-\s.*(remaster|version|edit|mix|live|mono|stereo).*$/,' ').replace(/[^a-z0-9]+/g,' ').trim();
const art1=a=>norm(String(a||'').split(/\s+(?:featuring|feat\.?|ft\.?|with|x|and)\s+|[,&;\/]|\s+y\s+/i)[0]);
const key=(a,ti)=>art1(a)+'|'+norm(ti);
let BYID,BYKEY;
function index(){BYID=new Map();BYKEY=new Map();DB.forEach(s=>{BYID.set(s[6],s);const k=key(s[1],s[0]);if(!BYKEY.has(k))BYKEY.set(k,s)})}
// Convierte un tempo en pasos por minuto y en fase: correr (140-195) o caminar (95-125).
function fila(ti,ar,bpm,ms,id,fecha){
  const b=+bpm;if(!(b>0)||!(ms>0))return null;
  const pasos=b>=140&&b<=195?b:b*2>=140&&b*2<=195?b*2:b,run=pasos>=140&&pasos<=195?1:0;
  if(!run&&(b<95||b>125))return null;
  return[ti,ar,Math.round(b),Math.round(pasos),run,Math.round(ms/1000),id||'',0,parseInt(fecha)||''];
}
function csv(txt){
  const sep=[',',';','\t'].sort((a,b)=>txt.split('\n')[0].split(b).length-txt.split('\n')[0].split(a).length)[0];
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===sep){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x.trim()))rows.push(row);row=[]}else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);
  return rows;
}
function leer(txt){
  txt=String(txt||'').replace(/^\uFEFF/,'').trim();if(!txt)return null;
  if(/^[\[{]/.test(txt)){try{
    // JSON de la descarga de datos de Spotify (YourLibrary.json o historial de escucha)
    const L=[],walk=o=>{if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){const n=o.track||o.trackName||o.master_metadata_track_name,a=o.artist||o.artistName||o.master_metadata_album_artist_name;if(typeof n==='string'&&typeof a==='string')L.push({n,a,u:o.uri||o.spotify_track_uri||''});else Object.values(o).forEach(walk)}};
    walk(JSON.parse(txt));
    const ids=new Set(),seen=new Set();let total=0;
    for(const x of L){const k=key(x.a,x.n);if(seen.has(k))continue;seen.add(k);total++;const id=(String(x.u).match(/[A-Za-z0-9]{22}/)||[])[0];const s=(id&&BYID.get(id))||BYKEY.get(k);if(s)ids.add(s[6])}
    return{ids,extra:[],total};
  }catch(e){}}
  const ids=new Set(),extra=[],seen=new Set();let total=0;
  const usa=s=>{if(s)ids.add(s[6])};
  const cab=txt.split(/\r?\n/)[0].toLowerCase();
  if(/(track|song|título|titulo|name|nombre)/.test(cab)&&/(artist|artista)/.test(cab)&&/[,;\t]/.test(cab)){
    const R=csv(txt),H=R.shift().map(h=>h.toLowerCase().trim());
    const col=(...re)=>H.findIndex(h=>re.some(x=>x.test(h)));
    const cU=col(/uri/,/spotify id/,/^id$/),cN=col(/track name/,/song/,/^name$/,/t[ií]tulo/,/nombre/),cA=col(/artist name/,/^artist/,/artista/),cT=col(/tempo/,/bpm/),cD=col(/duration/,/duraci/),cF=col(/release date/,/date/,/a[nñ]o/,/year/);
    for(const x of R){total++;
      const id=(String(x[cU]||'').match(/[A-Za-z0-9]{22}/)||[])[0],n=x[cN],a=String(x[cA]||'').replace(/\\,/g,',');
      let s=(id&&BYID.get(id))||BYKEY.get(key(a,n));
      if(s){usa(s);continue}
      if(cT>=0&&cD>=0){let d=+x[cD];if(d&&d<3600)d*=1000;const nf=fila(n,a,x[cT],d,id,x[cF]);if(nf){const k=nf[6]||key(a,n);if(!seen.has(k)){seen.add(k);nf[6]=nf[6]||'x'+extra.length;extra.push(nf)}}}
    }
  }else{
    for(const l of txt.split(/\r?\n/)){const v=l.trim();if(!v)continue;total++;
      const id=(v.match(/track[\/:]([A-Za-z0-9]{22})/)||[])[1];
      if(id){usa(BYID.get(id));continue}
      const p=v.split(/\s+[-–—]\s+|\t/);
      if(p.length>=2)usa(BYKEY.get(key(p[0],p.slice(1).join(' - ')))||BYKEY.get(key(p.at(-1),p.slice(0,-1).join(' - '))));
    }
  }
  return{ids,extra,total};
}
const guardaMias=()=>{try{MIAS?localStorage.setItem('playlist-carrera-mias',JSON.stringify({ids:[...MIAS.ids],extra:MIAS.extra,total:MIAS.total})):localStorage.removeItem('playlist-carrera-mias')}catch(e){}};
const usaMias=()=>{
  const on=!!MIAS;$('mias-on').hidden=!on;$('mias-d').hidden=on;$('filt').hidden=on;$('solo').checked=!!S.solo;
  if(on){const L=[...DB.filter(s=>MIAS.ids.has(s[6])),...MIAS.extra],c=L.filter(s=>s[4]).length;
    $('mias-st').innerHTML=`<b>Usando ${L.length} de tus ${MIAS.total} canciones.</b> `+(c===1?'1 sirve':`${c} sirven`)+` para correr y ${L.length-c} para caminar.`+(L.length<MIAS.total?(MIAS.total-L.length>1?` Las otras ${MIAS.total-L.length} no están`:' La otra no está')+' en la base de tempos o su ritmo no sirve para correr ni caminar.':'')}
};

$('sty').innerHTML=K.map(k=>`<button type="button" class="chip" data-s="${k}">${KL[k]}</button>`).join('');
$('era').innerHTML=ERAS.map((e,i)=>`<button type="button" class="chip" data-e="${i}">${e[2]}</button>`).join('');

function sync(){
  document.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',S.st.includes(b.dataset.s)));
  document.querySelectorAll('[data-e]').forEach(b=>b.setAttribute('aria-pressed',S.era.includes(+b.dataset.e)));
  $('w').value=S.w;$('r').value=S.r;$('c').value=S.c;$('cad').value=S.cad;if($('alt'))$('alt').value=S.alt||165;$('cadv').textContent=S.cad;const z=$('cadz');if(z)z.textContent=S.cad<100?'Paseo tranquilo':S.cad<ANDA?'Caminata a paso vivo · intensidad moderada':S.cad<150?'Marcha muy rápida o trote muy suave':'Carrera';$('prog').checked=S.prog;
  document.querySelectorAll('[data-p]').forEach(b=>{const q=PRE[b.dataset.p];b.setAttribute('aria-pressed',q.w===S.w&&q.r===S.r&&q.c===S.c&&(q.cad?S.cad===q.cad:S.cad>=ANDA))});
}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function build(){
  const mask=S.st.reduce((m,k)=>m|1<<K.indexOf(k),0);
  const inEra=y=>!S.era.length||S.era.some(i=>y>=ERAS[i][0]&&y<=ERAS[i][1]);
  const mine=s=>(!mask||s[7]&mask)&&inEra(s[8]);
  const DB=MIAS?(S.solo?[]:window.CANCIONES.filter(s=>!MIAS.ids.has(s[6]))).concat(window.CANCIONES.filter(s=>MIAS.ids.has(s[6])),MIAS.extra):window.CANCIONES;
  const rnd=rng(S.seed*9973+S.cad),cad=S.cad,noise=DB.map(()=>rnd()*6),used=new Set();
  const own=DB.map(s=>MIAS?MIAS.ids.has(s[6])||MIAS.extra.includes(s):mine(s)),eff=DB.map(s=>s[5]);
  // Coste de una canción: distancia al tempo objetivo, estilo ajeno y algo de azar.
  const cost=(i,run,tg)=>{
    const d=Math.abs(DB[i][3]-tg);
    if(d>16||used.has(i)||quitadas.has(DB[i][6]))return Infinity;
    return d+Math.max(0,d-6)*2+(own[i]?0:25)+(vistos.has(DB[i][6])?20:0)+noise[i];
  };
  // Elige canciones enteras cuya suma se acerque a T segundos.
  const fill=(T,run,tgt,min)=>{
    if(T<=0)return[];const G=min?T+20:T;
    const n0=Math.max(1,Math.round(T/205));let best=[],bc=Infinity;
    for(const n of new Set([Math.max(1,n0-1),n0,n0+1])){
      const tg=k=>tgt(n>1?k/(n-1):.5),ids=[];let sum=0,ok=true;
      const choose=(k,w,goal)=>{let b=-1,bs=Infinity;for(let i=0;i<DB.length;i++){const c=cost(i,run,tg(k));if(c===Infinity||ids.includes(i))continue;const v=c+w*Math.abs(eff[i]-goal);if(v<bs){bs=v;b=i}}return b};
      for(let k=0;k<n;k++){const i=choose(k,k===n-1?.6:.08,(G-sum)/(n-k));if(i<0){ok=false;break}ids.push(i);sum+=eff[i]}
      if(!ok)continue;
      for(let pass=0;pass<2;pass++)for(let k=0;k<n;k++){
        const old=ids[k];ids[k]=-1;sum-=eff[old];
        const i=choose(k,.6,G-sum);ids[k]=i;sum+=eff[i];
      }
      const c=ids.reduce((x,i,k)=>x+cost(i,run,tg(k)),0)/n+.6*Math.abs(G-sum)+(min&&sum<T?200+5*(T-sum):0);
      if(c<bc){bc=c;best=ids.map((i,k)=>({i,tg:tg(k)}))}
    }
    best.forEach(b=>used.add(b.i));
    return best;
  };
  const out=[];let t=0;
  const add=(list,ph)=>{const s0=t;for(const{i,tg}of list){out.push({s:DB[i],own:own[i],ph,at:t,play:eff[i],tg});t+=eff[i]}return t-s0};
  const run=fill(S.r*60,1,x=>S.prog?cad-6+14*x:cad,coop());
  const r0=add(fill(S.w*60,1,x=>cad-16+8*x),'warm'),rd=add(run,'run');
  const c0=Math.min(112,cad-8);add(fill(S.c*60,0,x=>c0-12*x),'calm');

  return{out,r0,rd,end:t,cad,pool:DB,own};
}

// Cada diseño escucha este evento para pintar sus resúmenes.
const avisa=(P,ext)=>window.dispatchEvent(new CustomEvent('sesion',{detail:window.ultimaSesion={n:plan.length,end:P?P.end:0,r0:P?P.r0:0,rd:P?P.rd:0,cad:S.cad,prog:S.prog,w:S.w,r:S.r,c:S.c,estilos:S.st.map(k=>KL[k]),era:S.era.map(i=>ERAS[i][2]),mias:!!MIAS,ext}}));
function render(){
  sync();save();
  if(!DB.length)return;
  pinta(build());
}
function pinta(P){
  ultima=P;plan=P.out;
  if(!plan.length){avisa(null,0);$('tit').textContent='No hay canciones para esta combinación';$('sum').textContent='';$('chart').innerHTML='';$('list').innerHTML=`<p class="empty">${MIAS?'Ninguna de tus canciones reconocidas tiene un tempo que encaje. Desmarca «Solo mis canciones» para completar con la base.':'Prueba a marcar más estilos o épocas.'}</p>`;return}
  const ext=plan.filter(p=>!p.own).length;
  $('tit').textContent=`Sesión de ${mm(P.end)} con ${plan.length} canciones`;
  const corta=(S.w+S.r+S.c)*60-P.end>90;
  $('sum').textContent=(coop()?`El test empieza en el minuto ${mm(P.r0)} y acaba en el ${mm(P.r0+720)}. La música de carrera dura ${mm(P.rd)} para que no baje el ritmo antes de tiempo`:`${S.cad<ANDA?'La caminata':'La carrera'} empieza en el minuto ${mm(P.r0)} y dura ${mm(P.rd)}`)+`, a unos ${S.prog?`${P.cad-6} → ${P.cad+8}`:P.cad} pasos por minuto.`+(ext?(MIAS?` ${ext} ${ext>1?'canciones no están':'canción no está'} en tu lista: en ella no había tempo que encajara.`:` ${ext} ${ext>1?'canciones':'canción'} de otros estilos, porque en los tuyos no había tempo que encajara.`):corta?` Con tus canciones no llega a los ${S.w+S.r+S.c} minutos que pediste.`:'');
  const anda=S.cad<ANDA;{const q=s=>document.querySelector(s);q('label[for=r]').textContent=anda?'Caminata':'Carrera';const lr=$('leg-run'),lc=$('leg-calm');if(lr){lr.textContent=anda?'Caminata a paso vivo':'Carrera';lc.textContent=anda?'Vuelta a la calma, paso lento':'Vuelta a la calma, caminando'}}
  const names={warm:anda?'Calentamiento, paso tranquilo':'Calentamiento, trote suave',run:anda?'Caminata a paso vivo':'Carrera',calm:anda?'Vuelta a la calma, paso lento':'Vuelta a la calma, caminando'};
  let h='',ph='';
  for(const [k,p] of plan.entries()){
    if(p.ph!==ph){if(ph)h+='</ol>';ph=p.ph;h+=`<h3 class="ph">${names[ph]}</h3><ol>`}
    const s=p.s,two=s[4]&&s[3]!==s[2];
    h+=`<li class="s"><span class="t">${mm(p.at)}</span><span class="n"><b>${esc(s[0])}</b><small>${esc(s[1])}${s[8]?' · '+esc(s[8]):''}${p.own?'':` · <span class="tag">${MIAS?'no está en tu lista':'otro estilo'}</span>`}</small></span><span class="m"><b>${s[3]} ${s[4]?'pasos/min':'pasos/min'}</b>${s[2]} BPM${two?' ×2':''} · ${mm(s[5])}<span class="v">${velTxt(s[3])}</span></span>${/^[A-Za-z0-9]{22}$/.test(s[6])?`<a class="sp" href="https://open.spotify.com/track/${esc(s[6])}" target="_blank" rel="noopener" title="Escuchar en Spotify" aria-label="Escuchar «${esc(s[0])}» en Spotify"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg></a>`:'<span></span>'}<button type="button" class="qt" data-q="${k}" title="Quitar de la lista" aria-label="Quitar «${esc(s[0])}» de la lista"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`;
  }
  if(coop()){const f=P.r0+720,j=plan.findIndex(p=>p.ph==='run'&&p.at+p.play>=f);if(j>=0){const mark=`<li class="fin"><span class="t">${mm(f)}</span><span>Fin del test de Cooper: 12 minutos de carrera. Para el reloj, apunta la distancia y pasa a caminar.</span></li>`;let c=0;h=h.replace(/<\/li>/g,m=>c++===j?m+mark:m)}}
  $('list').innerHTML=h+'</ol>';
  draw();
  const n=$('nom');if(n)n.textContent=`${coop()?'Test de Cooper':S.cad<ANDA?'Caminar':'Correr'} ${Math.round(P.end/60)} min · ${S.prog?`${P.cad-6}-${P.cad+8}`:P.cad} ppm | Experimentando`;
  avisa(P,ext);
}

const svg=$('chart');
function draw(){
  if(!plan.length)return;
  const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;const pl=W<520?30:40,pb=24,pt=22,end=plan.at(-1).at+plan.at(-1).play;
  const lo=80,hi=Math.max(195,S.cad+15);
  const x=v=>pl+(W-pl-8)*v/end,y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
  const col={warm:'var(--warm)',run:'var(--acc)',calm:'var(--calm)'};
  // Tramo de máxima intensidad: el final de una carrera progresiva, o todo el test de Cooper.
  const hot=p=>p.ph==='run'&&S.cad>=ANDA&&(coop()||(S.prog&&p.tg>=S.cad+4));
  {const lh=$('leg-hot'),lr=$('leg-run');if(lh)lh.hidden=!plan.some(hot);if(lr)lr.parentElement.hidden=plan.filter(q=>q.ph==='run').every(hot)&&plan.some(hot)}
  let g='';
  for(const v of [90,120,150,180]){if(v>hi)continue;g+=`<line x1="${pl}" x2="${W-8}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="var(--mute)">${v}</text>`}
  for(const p of plan){const x0=x(p.at),x1=x(p.at+p.play);g+=`<rect x="${x0+.5}" y="${y(p.s[3])}" width="${Math.max(1,x1-x0-1.5)}" height="${H-pb-y(p.s[3])}" rx="3" fill="${hot(p)?'var(--hot)':col[p.ph]}" opacity="${p.ph==='run'?1:.85}"><title>${esc(p.s[0])}: ${p.s[3]} pasos/min</title></rect>`}
  g+=`<polyline fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 4" points="${plan.map(p=>`${x(p.at)},${y(p.tg)} ${x(p.at+p.play)},${y(p.tg)}`).join(' ')}"/>`;
  const step=end>2400?600:300;
  for(let s=0;s<=end;s+=step)g+=`<text x="${x(s)}" y="${H-6}" font-size="12" fill="var(--mute)" text-anchor="${s?'middle':'start'}">${s/60}′</text>`;
  g+=`<text x="${pl}" y="13" font-size="12" fill="var(--mute)">${W<520?'pasos/min':'pasos por minuto'}</text>`;
  if(coop()&&ultima){const fx=x(ultima.r0+720);g+=`<line x1="${fx}" x2="${fx}" y1="${pt-6}" y2="${H-pb}" stroke="var(--ink,#16213e)" stroke-width="2"/><text x="${fx-4}" y="${pt+8}" text-anchor="end" font-size="12" font-weight="700" fill="var(--ink,#16213e)">Fin del test</text>`}
  svg.innerHTML=g;
}
const ro=new ResizeObserver(()=>plan.length&&draw());ro.observe(svg);

document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-s],button[data-e],button[data-k],button[data-p]');if(!b)return;
  if(b.dataset.s){const k=b.dataset.s;S.st=S.st.includes(k)?S.st.filter(x=>x!==k):[...S.st,k]}
  else if(b.dataset.e){const i=+b.dataset.e;S.era=S.era.includes(i)?S.era.filter(x=>x!==i):[...S.era,i]}
  else if(b.dataset.k){const k=b.dataset.k,mn=k==='r'?3:0,mx=k==='r'?120:20;S[k]=Math.min(mx,Math.max(mn,S[k]+ +b.dataset.d))}
  else if(b.dataset.p){const q=PRE[b.dataset.p];Object.assign(S,q);if(!q.cad&&S.cad<ANDA)S.cad=165}
  render();
});
for(const k of ['w','r','c'])$(k).addEventListener('change',e=>{const mn=k==='r'?3:0,mx=k==='r'?120:20;S[k]=Math.min(mx,Math.max(mn,parseInt(e.target.value)||mn));render()});
$('cad').addEventListener('input',e=>{S.cad=+e.target.value;render()});
$('prog').addEventListener('change',e=>{S.prog=e.target.checked;render()});
if($('alt'))$('alt').addEventListener('change',e=>{const v=Math.round(+e.target.value);if(v>=120&&v<=215){S.alt=v;render()}else e.target.value=S.alt||165});
$('f').addEventListener('submit',e=>e.preventDefault());
$('list').addEventListener('click',e=>{
  const bq=e.target.closest('button[data-q]');if(!bq||!ultima)return;
  const k=+bq.dataset.q,p=plan[k],P=ultima,L=P.pool;quitadas.add(p.s[6]);
  const enLista=new Set(plan.map(x=>x.s[6]));let best=-1,bs=Infinity;
  for(let i=0;i<L.length;i++){const s=L[i];if(enLista.has(s[6])||quitadas.has(s[6]))continue;
    const d=Math.abs(s[3]-p.tg);if(d>16)continue;
    const v=d+Math.max(0,d-6)*2+(P.own[i]?0:25)+(vistos.has(s[6])?20:0)+.6*Math.abs(s[5]-p.play);if(v<bs){bs=v;best=i}}
  if(best>=0)plan[k]={...p,s:L[best],own:P.own[best],play:L[best][5]};else plan.splice(k,1);
  // Recalcula los minutos de inicio de cada canción
  let t=0;for(const x of plan){x.at=t;t+=x.play}
  const run=plan.filter(x=>x.ph==='run');
  pinta({...P,out:plan,r0:run.length?run[0].at:t,rd:run.reduce((a,x)=>a+x.play,0),end:t});
  $('msg').textContent=best>=0?`Quitada «${p.s[0]}». En su lugar suena «${L[best][0]}».`:`Quitada «${p.s[0]}». No había otra canción con un tempo parecido.`;
  const f=document.querySelector(`button[data-q="${k}"]`)||$('cpl');f.focus({preventScroll:true});
});

// Buscador: añade una canción concreta en el hueco de ritmo más parecido.
const nb=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let bqT=0;
function busca(){
  const q=nb($('bq').value.trim()),R=$('bqr');
  if(q.length<2||!ultima){R.innerHTML='';return}
  const w=q.split(/\s+/),P=ultima,L=P.pool,enLista=new Set(plan.map(x=>x.s[6])),res=[];
  for(let i=0;i<L.length;i++){const t=nb(L[i][0]+' '+L[i][1]);if(w.every(x=>t.includes(x)))res.push(i)}
  res.sort((a,b)=>(P.own[b]-P.own[a])||(nb(L[b][0]).startsWith(q)-nb(L[a][0]).startsWith(q))||Math.abs(L[a][3]-S.cad)-Math.abs(L[b][3]-S.cad));
  if(!res.length){R.innerHTML=`<li class="vacio">No está en la base de tempos${MIAS?' ni en tu lista':''}.</li>`;return}
  R.innerHTML=res.slice(0,8).map(i=>{const s=L[i],ya=enLista.has(s[6]);
    return `<li><span class="n"><b>${esc(s[0])}</b><small>${esc(s[1])}${s[8]?' · '+esc(s[8]):''}</small></span><span class="m"><b>${s[3]} pasos/min</b>${mm(s[5])}</span>${ya?'<span class="ya">En la lista</span>':`<button type="button" class="btn sec mini" data-add="${i}" aria-label="Añadir «${esc(s[0])}»">Añadir</button>`}</li>`}).join('')+(res.length>8?`<li class="vacio">Y ${res.length-8} más: escribe más letras para afinar.</li>`:'');
}
$('bq').addEventListener('input',()=>{clearTimeout(bqT);bqT=setTimeout(busca,120)});
$('bqr').addEventListener('click',e=>{
  const b=e.target.closest('button[data-add]');if(!b||!ultima||!plan.length)return;
  const P=ultima,i=+b.dataset.add,s=P.pool[i];quitadas.delete(s[6]);
  let k=0,bs=Infinity;plan.forEach((p,j)=>{const v=Math.abs(s[3]-p.tg)+.02*Math.abs(s[5]-p.play);if(v<bs){bs=v;k=j}});
  const p=plan[k];plan[k]={...p,s,own:P.own[i],play:s[5]};
  let t=0;for(const x of plan){x.at=t;t+=x.play}
  const run=plan.filter(x=>x.ph==='run');
  pinta({...P,out:plan,r0:run.length?run[0].at:t,rd:run.reduce((a,x)=>a+x.play,0),end:t});
  const fase={warm:'el calentamiento',run:S.cad<ANDA?'la caminata':'la carrera',calm:'la vuelta a la calma'}[p.ph];
  const lejos=Math.abs(s[3]-p.tg)>16;
  $('msg').textContent=`Añadida «${s[0]}» en ${fase}, en lugar de «${p.s[0]}».`+(lejos?` Ojo: va a ${s[3]} pasos por minuto y en ese momento tocan unos ${Math.round(p.tg)}.`:'')+' Si pulsas «Otra mezcla», la lista se rehace.';
  busca();
  const li=$('list').querySelectorAll('li.s')[k];if(li)li.scrollIntoView({block:'center',behavior:'smooth'});
});
$('mix').addEventListener('click',()=>{
  // Cada mezcla aparta las canciones que ya salieron, para ir rotando por toda la lista.
  plan.forEach(p=>vistos.add(p.s[6]));S.seed=(S.seed||1)+1;render();
  const nuevas=plan.filter(p=>!vistos.has(p.s[6])).length;let txt=`${nuevas} de ${plan.length} canciones nuevas en esta mezcla.`;
  if(MIAS){const mias=new Set([...DB.filter(s=>MIAS.ids.has(s[6])).map(s=>s[6]),...MIAS.extra.map(s=>s[6])]),ya=new Set([...vistos,...plan.map(p=>p.s[6])].filter(id=>mias.has(id)));txt+=` Ya han salido ${ya.size} de tus ${mias.size} canciones.`}
  $('msg').textContent=txt;
});
const copy=async(txt,ok)=>{try{await navigator.clipboard.writeText(txt);$('msg').textContent=ok}catch(e){$('msg').textContent='No se ha podido copiar. Inténtalo de nuevo.'}};
if($('cpn'))$('cpn').addEventListener('click',()=>copy($('nom').textContent,'Nombre copiado. Pégalo como nombre de la playlist.'));
$('cpl').addEventListener('click',()=>copy(plan.map(p=>`${p.s[1]} - ${p.s[0]}`).join('\n'),`Copiadas ${plan.length} canciones. Pégalas en Tune My Music.`));

const cargaMias=txt=>{
  const m=leer(txt);
  if(!m){$('mias-msg').textContent='Pega antes tus canciones.';return}
  if(!m.ids.size&&!m.extra.length){$('mias-msg').textContent=`No he reconocido ${m.total>1?`ninguna de las ${m.total} canciones`:'la canción'}. La base solo tiene tempos de éxitos del Billboard entre 1965 y 2021.`;return}
  MIAS=m;vistos.clear();quitadas.clear();$('mias-msg').textContent='';$('mias-t').value='';guardaMias();usaMias();render();
};
$('mias-ok').addEventListener('click',()=>cargaMias($('mias-t').value));
$('mias-f').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;f.text().then(cargaMias);e.target.value=''});
$('mias-x').addEventListener('click',()=>{MIAS=null;vistos.clear();quitadas.clear();guardaMias();usaMias();render()});
$('solo').addEventListener('change',e=>{S.solo=e.target.checked;render()});
$('news').addEventListener('submit',e=>{e.preventDefault();window.open('https://beatrizlizana.substack.com/subscribe?email='+encodeURIComponent($('email').value.trim()),'_blank','noopener')});

sync();
if(Array.isArray(window.CANCIONES)){DB=window.CANCIONES;index();try{const g=JSON.parse(localStorage.getItem('playlist-carrera-mias')||'null');if(g&&g.ids){MIAS={ids:new Set(g.ids),extra:g.extra||[],total:g.total||0}}}catch(e){}usaMias();render()}else{$('tit').textContent='No se ha podido cargar la base de canciones'}
}
