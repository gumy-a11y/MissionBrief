import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import ms from 'milsymbol';
import './style.css';
import { sb, ID_RE, signUp, signIn, signOut, currentUser, loadProfile, savePrefs, upsertMission, updateNotes } from './db.js';

{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};

/* ---------- Données ---------- */
const ROLES={CDG:'Chef de groupe',CDS:'Chef de section',CDU:"Commandant d'unité"};
const MISSIONS=[
  ['Éclairer',"Progresser en observant pour détecter l'ennemi et renseigner l'échelon supérieur sans s'engager si possible."],
  ['Reconnaître',"Se déplacer vers un point, un axe ou une zone pour vérifier sa praticabilité, la présence ennemie ou l'état des lieux."],
  ['Surveiller',"Observer en permanence un secteur ou un itinéraire depuis une position fixe pour signaler tout mouvement ou menace."],
  ['Appuyer',"Fournir un appui de feu direct à d'autres éléments amis pour faciliter leur manœuvre ou neutraliser une menace."],
  ['Couvrir',"Protéger une unité amie en s'interposant ou en surveillant une direction dangereuse."],
  ['Défendre',"Interdire l'accès d'un point ou d'une position à l'ennemi par le feu et l'organisation du terrain."],
  ["S'emparer de","Conquérir et occuper un objectif précis, souvent après un appui et un assaut."],
  ['Soutenir',"Apporter une aide ponctuelle (ravitaillement, évacuation, sécurisation) selon le cadre de la mission."],
  ['Rompre le contact',"Se désengager de l'ennemi de façon ordonnée pour se soustraire à son action."]];
const STEPS=[
  {k:'S',t:'Situation',fields:[{g:'Ennemi'},['eni_i','ENI – initial'],['eni_s','ENI – secondaire'],['eni_t','ENI – total'],{g:'Amis'},['ami','AMI'],{g:'Environnement'},['meteo','Météo'],['popu','Population civile']]},
  {k:'M',t:'Mission',mission:true,fields:[['mission_txt','Libellé de la mission (qui, quoi, où, quand, pour quoi faire)']]},
  {k:'E',t:'Exécution',fields:[['artic','Articulation'],['mis_eq','Missions aux équipes'],{g:'Conduite à tenir'},['cat_cr','Comptes rendus'],['cat_evasan','EVASAN'],['cat_re',"Règles d'engagement"],{g:'Liaisons'},['liaisons','Liaisons']]},
  {k:'P',t:'Place du groupe',sub:'dans le dispositif de la section',fields:[['place_gr','Place du groupe']]},
  {k:'P',t:'Place du chef',sub:"et de l'adjoint dans le groupe",fields:[['place_chef','Chef de groupe'],['place_adj','Adjoint']]},
  {k:'✓',t:'Relecture',recap:true},
  {k:'Carte',t:'Carte',map:true},
  {k:'Fiche',t:'Mission enregistrée',fiche:true}];
const EXEMPLE={
  eni_i:"Groupe de miliciens (8 à 10 pax), armement léger et 1 ML, signalé ce matin à la Ferme des Aulnes. Mobile en pick-up sur la D12.",
  eni_s:"Renfort possible d'un groupe depuis La Ferté-Basse par la D12, délai estimé 30 min.",
  eni_t:"Une section de miliciens au total dans le secteur, attitude défensive autour des fermes et points d'eau.",
  ami:"La section s'installe en lisière sud du Bois de la Garenne. Le Gr 2 est à l'ouest vers Valmont, le Gr 3 en réserve dans le bois.",
  meteo:"Ciel couvert, visibilité 3 km, pluie faible en fin de journée. Coucher du soleil 17 h 02.",
  popu:"Valmont habité (≈ 200 hab.), population neutre. Circulation agricole sur la D12.",
  mission:'Surveiller',
  mission_txt:"Mon groupe, à partir de H, surveille depuis la Cote 182 la Ferme des Aulnes et la D12 entre le Carrefour de la Croix et La Ferté-Basse, afin de renseigner la section sur toute activité ennemie.",
  artic:"Éq. A : chef d'équipe + 3 (ML).\nÉq. B : chef d'équipe + 3.",
  mis_eq:"Éq. A : s'installe à l'ouest de la Cote 182, surveille la Ferme des Aulnes et le Carrefour de la Croix.\nÉq. B : s'installe au sud-est de la Cote 182, surveille la D12 vers La Ferté-Basse.",
  cat_cr:"CR immédiat de tout contact. CR de mise en place, puis toutes les heures.",
  cat_evasan:"Point de regroupement des blessés en lisière sud du Bois de la Garenne, derrière la Cote 182.",
  cat_re:"Ouverture du feu uniquement en légitime défense ou sur ordre du chef de section.",
  liaisons:"Radio réseau section, indicatif Bravo 1. Secours : coureur vers le PC section.",
  place_gr:"À l'est du dispositif de la section, sur la Cote 182, en avant de la lisière sud du Bois de la Garenne.",
  place_chef:"Avec l'Éq. A, à l'ouest de la Cote 182.",
  place_adj:"Avec l'Éq. B, au sud-est de la Cote 182."};

/* Terrain d'exercice fictif (affiché quand le fond IGN est inaccessible) */
const GAZ=[
  {n:'Valmont',t:'village',c:[48.712,4.236]},
  {n:'La Ferté-Basse',t:'hameau',c:[48.692,4.268]},
  {n:'Ferme des Aulnes',t:'ferme',c:[48.700,4.252]},
  {n:'Carrefour de la Croix',t:'carrefour',c:[48.700,4.243]},
  {n:'Cote 182',t:'sommet',c:[48.705,4.262]},
  {n:'Cote 167',t:'sommet',c:[48.688,4.232]},
  {n:'Bois de la Garenne',t:'bois (lisière sud ≈ 48.709)',c:[48.714,4.268]},
  {n:'Bois Noir',t:'bois',c:[48.689,4.233]},
  {n:'Ruisseau de la Noue',t:'cours d\'eau',c:[48.704,4.240]},
  {n:'D12',t:'route Valmont – Carrefour de la Croix – La Ferté-Basse',c:[48.700,4.243]}];
const T={
  garenne:[[48.712,4.252],[48.7175,4.255],[48.7205,4.264],[48.7195,4.276],[48.716,4.283],[48.7105,4.281],[48.709,4.272],[48.7095,4.260]],
  noir:[[48.6905,4.2215],[48.6945,4.2275],[48.6935,4.2395],[48.6865,4.2435],[48.6825,4.2355],[48.6845,4.2255]],
  noue:[[48.724,4.222],[48.716,4.238],[48.709,4.243],[48.703,4.240],[48.697,4.250],[48.6925,4.259],[48.686,4.263],[48.678,4.272]],
  d12:[[48.727,4.212],[48.712,4.236],[48.700,4.243],[48.696,4.255],[48.692,4.268],[48.684,4.292]],
  chem:[[48.700,4.243],[48.7002,4.2515],[48.7035,4.2585],[48.7092,4.2665]],
  chem2:[[48.712,4.236],[48.716,4.252],[48.7175,4.256]]};
const CENTER=[48.702,4.252];

/* ---------- État ---------- */
let S={user:null,profile:null,mode:'jour',taille:'normal',step:0,data:{},els:[],zone:null,tab:null};
const draftKey=()=>'mb.draft.'+(S.user||'');
const saveDraft=()=>store.set(draftKey(),{step:S.step,data:S.data,els:S.els,zone:S.zone,missionId:S.missionId,savedAt:S.savedAt,notes:S.notes||[]});

/* ---------- Thème ---------- */
function setMode(m){S.mode=m;document.documentElement.dataset.mode=m;$$('[data-seg=mode] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===m));try{drawEls()}catch(e){}try{if(S.user&&STEPS[S.step].fiche&&!$('#vWizard').classList.contains('hide'))renderFiche()}catch(e){}const p=store.get('mb.prefs')||{};p.mode=m;store.set('mb.prefs',p);pushPrefs()}
function setTaille(t){S.taille=t;document.documentElement.classList.toggle('grand',t==='grand');$$('[data-seg=taille] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===t));const p=store.get('mb.prefs')||{};p.taille=t;store.set('mb.prefs',p);pushPrefs()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-seg] button');if(!b)return;const k=b.parentElement.dataset.seg;if(k==='mode')setMode(b.dataset.v);if(k==='taille')setTaille(b.dataset.v);if(k==='role'){upRole=b.dataset.v;$$('[data-seg=role] button').forEach(x=>x.setAttribute('aria-pressed',x===b))}});
let upRole='CDG',prefTimer=null;
function pushPrefs(){if(!S.user)return;clearTimeout(prefTimer);prefTimer=setTimeout(()=>savePrefs(S.user,{mode:S.mode,taille:S.taille}),600)}
{const p=store.get('mb.prefs')||{};setMode(p.mode||'jour');setTaille(p.taille||'normal')}

/* décor du login : courbes de niveau */
{let g='';for(let i=0;i<14;i++){const r=40+i*26;let d='';for(let a=0;a<=64;a++){const t=a/64*Math.PI*2,w=r+9*Math.sin(t*3+i)+6*Math.cos(t*5-i);d+=(a?'L':'M')+(250+w*Math.cos(t)).toFixed(1)+' '+(330+w*.8*Math.sin(t)).toFixed(1)}g+=`<path d="${d}Z"/>`}$('#topoG').innerHTML=g}

/* ---------- Connexion ---------- */
$('#pwT').onclick=()=>{const i=$('#upw');const v=i.type==='password';i.type=v?'text':'password';$('#pwT').textContent=v?'Masquer':'Voir'};
let authMode='in';
$$('[data-auth] button').forEach(b=>b.onclick=()=>{authMode=b.dataset.a;$$('[data-auth] button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const up=authMode==='up';$('#upOnly').classList.toggle('hide',!up);$('#uidHint').classList.toggle('hide',!up);
  $('#authT').textContent=up?'Créer un compte':'Connexion';$('#loginBtn').textContent=up?'Créer le compte':'Se connecter';
  $('#upw').autocomplete=up?'new-password':'current-password';$('#loginMsg').textContent=''});
async function doLogin(){
  const id=$('#uid').value.trim().toLowerCase(),pw=$('#upw').value,msg=$('#loginMsg'),btn=$('#loginBtn');
  msg.textContent='';
  if(!id||!pw){msg.textContent='Saisissez votre identifiant et votre mot de passe.';return}
  if(id.includes('@')){msg.textContent="L'identifiant n'est pas une adresse mail.";return}
  if(!sb){msg.textContent="Configuration du serveur manquante (Supabase) : l'URL ou la clé du projet n'étaient pas présentes lors de la mise en ligne.";return}
  if(authMode==='up'){
    if(!ID_RE.test(id)){msg.textContent="Identifiant invalide : 3 à 30 caractères, lettres minuscules sans accent, chiffres, point ou tiret.";return}
    if(pw.length<8){msg.textContent='Mot de passe trop court (8 caractères minimum).';return}
    if(pw!==$('#upw2').value){msg.textContent='Les deux mots de passe ne correspondent pas.';return}}
  btn.disabled=true;btn.textContent=authMode==='up'?'Création…':'Connexion…';
  try{
    const user=authMode==='up'?await signUp(id,pw,upRole):await signIn(id,pw);
    await enterApp(user,true);$('#upw').value='';$('#upw2').value='';
  }catch(e){msg.textContent=e.message||'Erreur inattendue.'}
  finally{btn.disabled=false;btn.textContent=authMode==='up'?'Créer le compte':'Se connecter'}}
$('#loginBtn').addEventListener('click',doLogin);
['#uid','#upw','#upw2'].forEach(s=>$(s).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();doLogin()}}));
async function enterApp(user,fromLogin){
  S.user=user.id;S.profile=await loadProfile(user);
  if(fromLogin)pushPrefs();else if(S.profile.mode){setMode(S.profile.mode);setTaille(S.profile.taille||'normal')}
  $('#login').classList.add('hide');$('#app').classList.remove('hide');
  const d=store.get(draftKey());S.data=d?.data||{};S.els=d?.els||[];S.zone=d?.zone||null;S.missionId=d?.missionId||null;S.savedAt=d?.savedAt||null;S.notes=d?.notes||[];S.step=Math.min(d?.step||0,STEPS.length-1);
  const role=S.profile.role;
  if(role!=='CDG'){showView('vNotCdg');$('#notCdgT').textContent=`Le cadre d'ordre « OPO ${role} » est prévu dans une version ultérieure. Cette version couvre le SMEPP du chef de groupe.`;return}
  showView('vWizard');renderStep()}
async function logout(){try{await signOut()}catch(e){}S.user=null;S.profile=null;closeSheet();if(map){map.remove();map=null}$('#app').classList.add('hide');$('#login').classList.remove('hide');$('#upw').value=''}

/* ---------- Onglets ---------- */
function showView(id){['vEmpty','vNotCdg','vWizard'].forEach(v=>$('#'+v).classList.toggle('hide',v!==id));if(id!=='vEmpty'){S.tab=null;$$('.tabs [role=tab]').forEach(b=>b.setAttribute('aria-selected','false'))}}
$$('.tabs [role=tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;$$('.tabs [role=tab]').forEach(x=>x.setAttribute('aria-selected',x===b));$('#emptyT').textContent=b.textContent;showView('vEmpty');$('#vEmpty').classList.remove('hide')});
$('#backMission').onclick=()=>{S.profile?.role==='CDG'?(showView('vWizard'),renderStep()):showView('vNotCdg')};
const openSheet=()=>$('#sheet').classList.remove('hide'),closeSheet=()=>$('#sheet').classList.add('hide');
$('#gearBtn').onclick=openSheet;$('#closeSheet').onclick=closeSheet;$('#logout').onclick=logout;
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
$('#resetDraft').onclick=()=>{store.del(draftKey());S.data={};S.els=[];S.zone=null;S.missionId=null;S.savedAt=null;S.sync=null;S.notes=[];S.step=0;closeSheet();if(S.profile?.role==='CDG'){showView('vWizard');renderStep()}};

/* ---------- Questionnaire ---------- */
function progHTML(){return '<div class="prog" aria-label="Progression">'+STEPS.map((s,i)=>`<span class="${i===S.step?'on':i<S.step?'done':''}" title="${esc(s.t)}">${esc(s.k)}</span>`).join('')+'</div>'}
function fieldHTML(f){if(f.g)return `<div class="grp">${esc(f.g)}</div>`;const [k,l]=f;return `<label class="f" for="f_${k}">${esc(l)}</label><textarea class="in" id="f_${k}" data-k="${k}">${esc(S.data[k]||'')}</textarea>`}
function renderStep(){
  const st=STEPS[S.step],w=$('#vWizard');
  if(!st.map&&map){map.remove();map=null}
  if(fmap){fmap.remove();fmap=null}
  if(st.map){renderMapStep();return}
  if(st.fiche){renderFiche();return}
  let body='';
  if(st.mission){const m=MISSIONS.find(x=>x[0]===S.data.mission);
    body+=`<label class="f" for="mq">Mission du groupe</label><div class="cb"><input class="in" id="mq" role="combobox" aria-expanded="true" aria-controls="mlist" aria-autocomplete="list" placeholder="Tapez pour rechercher (ex. surv…)" autocomplete="off"><ul id="mlist" role="listbox"></ul></div>
    <div id="chosen">${m?`<div class="chosen"><b>${esc(m[0])}</b><div class="note">${esc(m[1])}</div></div>`:''}</div>`}
  if(st.recap){body+='<dl class="recap">'+STEPS.filter(s=>s.fields).flatMap(s=>[...(s.mission?[['mission','Mission du groupe']]:[]),...s.fields.filter(f=>!f.g)]).map(([k,l])=>`<dt>${esc(l)}</dt><dd class="${S.data[k]?'':'vide'}">${esc(S.data[k]||'Non renseigné')}</dd>`).join('')+'</dl>'}
  else if(st.fields)body+=st.fields.map(fieldHTML).join('');
  w.innerHTML=progHTML()+`<div class="step"><h2>${esc(st.t)}</h2>${st.sub?`<p class="sub">${esc(st.sub)}</p>`:''}
    ${S.step===0?`<div class="tools"><button class="btn ghost" id="fillEx">Remplir avec l'exemple fictif</button></div>`:''}
    ${body}</div>
    <div class="nav"><button class="btn ghost" id="prev" ${S.step===0?'disabled':''}>Précédent</button><button class="btn" id="next">${st.recap?'Ouvrir la carte':'Suivant'}</button></div>`;
  $$('#vWizard textarea').forEach(t=>{const fit=()=>{t.style.height='auto';t.style.height=Math.max(96,t.scrollHeight+2)+'px'};fit();t.addEventListener('input',()=>{S.data[t.dataset.k]=t.value;fit();saveDraft()})});
  if(st.mission)setupCombo();
  const fx=$('#fillEx');if(fx)fx.onclick=()=>{S.data={...EXEMPLE};S.els=[];saveDraft();renderStep()};
  $('#prev').onclick=()=>{if(S.step>0){S.step--;saveDraft();renderStep();scrollTo(0,0)}};
  $('#next').onclick=()=>{S.step++;saveDraft();renderStep();scrollTo(0,0)};
}
function setupCombo(){
  const q=$('#mq'),ul=$('#mlist');let act=-1,list=[];
  const draw=()=>{const v=norm(q.value);list=MISSIONS.filter(m=>norm(m[0]+' '+m[1]).includes(v));act=Math.min(act,list.length-1);
    ul.innerHTML=list.length?list.map((m,i)=>`<li role="option" id="mo${i}" data-i="${i}" aria-selected="${i===act||m[0]===S.data.mission}"><b>${esc(m[0])}</b><small>${esc(m[1])}</small></li>`).join(''):'<li>Aucune mission ne correspond.</li>';
    q.setAttribute('aria-activedescendant',act>=0?'mo'+act:'')};
  const pick=m=>{S.data.mission=m[0];saveDraft();$('#chosen').innerHTML=`<div class="chosen"><b>${esc(m[0])}</b><div class="note">${esc(m[1])}</div></div>`;q.value='';draw();$('#f_mission_txt').focus()};
  q.addEventListener('input',()=>{act=0;draw()});
  q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){act=Math.min(act+1,list.length-1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){act=Math.max(act-1,0);draw();e.preventDefault()}else if(e.key==='Enter'&&list[act]){pick(list[act]);e.preventDefault()}});
  ul.addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(li)pick(list[+li.dataset.i])});
  draw()}

/* ---------- Carte ---------- */
let map=null,ignOK=null,base=null,terrain=null,elLayer=null,tmpLayer=null,tool=null,tmpPts=[],mapPhase='zone';
const IGN=(l,f)=>`https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=normal&TILEMATRIXSET=PM&FORMAT=${f}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
function probeIGN(){return new Promise(r=>{if(ignOK!==null)return r(ignOK);const i=new Image();const t=setTimeout(()=>{ignOK=false;r(false)},5000);
  i.onload=()=>{clearTimeout(t);ignOK=true;r(true)};i.onerror=()=>{clearTimeout(t);ignOK=false;r(false)};
  i.src=IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2','image/png').replace('{z}','6').replace('{y}','22').replace('{x}','32')})}

/* relief fictif : collines gaussiennes + ondulations */
const HILLS=[[48.705,4.262,44,700],[48.688,4.232,28,620],[48.716,4.226,14,900],[48.692,4.285,18,800]];
function elev(lat,lng){const x=(lng-4.25)*73480,y=(lat-48.70)*111320;let h=138+0.0035*x-0.002*y+3.2*Math.sin(x/430+1.3)*Math.cos(y/560)+1.8*Math.sin((x+y)/260);
  for(const [la,ln,a,s] of HILLS){const dx=(lng-ln)*73480,dy=(lat-la)*111320;h+=a*Math.exp(-(dx*dx+dy*dy)/(2*s*s))}return h}
let TerrainLayer=null;
const terrainProto={createTile(c){
  const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');g.fillStyle='#f6f2e6';g.fillRect(0,0,256,256);
  const st=4,n=256/st+1,H=new Float32Array(n*n),o=c.scaleBy(L.point(256,256));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const ll=this._map.unproject(o.add(L.point(i*st,j*st)),c.z);H[j*n+i]=elev(ll.lat,ll.lng)}
  const eq=c.z>=15?5:c.z>=13?10:20;
  const segs={min:new Path2D(),maj:new Path2D()};
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
    const c4=[[i,j,H[j*n+i]],[i+1,j,H[j*n+i+1]],[i+1,j+1,H[(j+1)*n+i+1]],[i,j+1,H[(j+1)*n+i]]];
    const lo=Math.min(...c4.map(v=>v[2])),hi=Math.max(...c4.map(v=>v[2]));
    for(let lv=Math.ceil(lo/eq)*eq;lv<hi;lv+=eq){const pts=[];
      for(let k=0;k<4;k++){const p=c4[k],q=c4[(k+1)%4];if((p[2]-lv)*(q[2]-lv)<0){const t=(lv-p[2])/(q[2]-p[2]);pts.push([(p[0]+t*(q[0]-p[0]))*st,(p[1]+t*(q[1]-p[1]))*st])}}
      const P=lv%(eq*5)===0?segs.maj:segs.min;for(let k=0;k+1<pts.length;k+=2){P.moveTo(pts[k][0],pts[k][1]);P.lineTo(pts[k+1][0],pts[k+1][1])}}}
  g.lineCap='round';g.strokeStyle='rgba(176,120,58,.6)';g.lineWidth=.9;g.stroke(segs.min);g.strokeStyle='rgba(150,92,36,.9)';g.lineWidth=1.6;g.stroke(segs.maj);
  return cv}};
function buildTerrain(map){
  if(!TerrainLayer)TerrainLayer=L.GridLayer.extend(terrainProto);
  const pane=map.createPane('terrain');pane.style.zIndex=350;pane.classList.add('leaflet-terrain-pane');
  const lp=map.createPane('tlabels');lp.style.zIndex=640;lp.style.pointerEvents='none';
  const grp=L.layerGroup();const o={pane:'terrain',interactive:false};
  grp.addLayer(new TerrainLayer({pane:'terrain',minZoom:11,maxZoom:18,attribution:"Terrain d'exercice fictif"}));
  grp.addLayer(L.polygon(T.garenne,{...o,color:'#6f9a4a',weight:1,fillColor:'#c9dfae',fillOpacity:.85}));
  grp.addLayer(L.polygon(T.noir,{...o,color:'#6f9a4a',weight:1,fillColor:'#c9dfae',fillOpacity:.85}));
  grp.addLayer(L.polyline(T.noue,{...o,color:'#4a86d6',weight:2.5}));
  grp.addLayer(L.polyline(T.d12,{...o,color:'#9a4b18',weight:7}));grp.addLayer(L.polyline(T.d12,{...o,color:'#f3b23c',weight:4.5}));
  grp.addLayer(L.polyline(T.chem,{...o,color:'#555',weight:1.6,dashArray:'6 4'}));grp.addLayer(L.polyline(T.chem2,{...o,color:'#555',weight:1.6,dashArray:'6 4'}));
  const houses=(c,k,r)=>{let s=7;const rnd=()=>(s=(s*9301+49297)%233280)/233280;for(let i=0;i<k;i++){const a=rnd()*6.28,d=rnd()*r,la=c[0]+d*Math.sin(a)/111320,ln=c[1]+d*Math.cos(a)/73480,w=12+rnd()*10;
    grp.addLayer(L.rectangle([[la-w/222640,ln-w/146960],[la+w/222640,ln+w/146960]],{...o,color:'#444',weight:.5,fillColor:'#777',fillOpacity:.9}))}};
  houses([48.712,4.236],26,260);houses([48.692,4.268],12,160);houses([48.7002,4.2522],4,40);
  const lbl=(c,t,cl)=>grp.addLayer(L.marker(c,{pane:'tlabels',interactive:false,icon:L.divIcon({className:'tlbl '+cl,html:esc(t),iconSize:null})}));
  lbl([48.7145,4.2335],'Valmont','vil');lbl([48.6905,4.2705],'La Ferté-Basse','vil');lbl([48.6993,4.2548],'Ferme des Aulnes','');
  lbl([48.7155,4.2685],'Bois de la Garenne','bois');lbl([48.6875,4.2335],'Bois Noir','bois');lbl([48.6945,4.2525],'Ruisseau de la Noue','eau');
  lbl([48.7055,4.2620],'▲ 182','cote');lbl([48.6905,4.2380],'▲ 167','cote');lbl([48.7008,4.2402],'Carrefour de la Croix','');lbl([48.7062,4.2378],'D12','');
  return grp}

function renderMapStep(){
  const w=$('#vWizard');
  w.innerHTML=progHTML()+`<div class="mapwrap">
    <div class="mapbar"><input class="in" id="sq" placeholder="Rechercher un lieu (commune, lieu-dit…)" autocomplete="off"><button class="btn" id="sgo">Chercher</button></div>
    <ul class="results hide" id="sres"></ul>
    <div class="status" id="mstat" role="status"></div>
    <div class="guide hide" id="guide" aria-live="polite">
      <div class="gstep" id="gstep"></div><div class="gq" id="gq"></div>
      <div class="gact"><input class="in hide" id="glbl" placeholder="Désignation"><button class="btn ghost hide" id="gundo">Annuler le point</button><button class="btn ghost hide" id="gskip">Passer</button><button class="btn hide" id="gend">Terminer la ligne</button><button class="btn ghost" id="gstop">Arrêter</button></div>
    </div>
    <div id="map"></div>
    <div class="mrow hide" id="mrow"><button class="btn ghost" id="mguide">Placement guidé</button><button class="btn ghost" id="mtools" aria-pressed="false">Outils libres</button></div>
    <div id="manual" class="hide">
      <div class="pal" id="pal"></div>
      <div class="palrow" id="palrow"><input class="in" id="plbl" placeholder="Désignation"><button class="btn hide" id="pend">Terminer</button></div>
      <p class="note" style="margin:2px max(4vw,14px)" id="phint"></p>
    </div>
    <ul class="els" id="els"></ul>
  </div>
  <div class="nav" id="mnav"></div>`;
  $('#sgo').onclick=search;$('#sq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search()}});
  initMap()}

async function initMap(){
    if(map){map.remove();map=null}
  map=L.map('map',{zoomControl:true,attributionControl:true,maxZoom:18});
  elLayer=L.layerGroup().addTo(map);tmpLayer=L.layerGroup().addTo(map);
  setStatus('<span class="spin"></span>Chargement du fond de carte…');
  const ok=await probeIGN();
  if(ok){base={plan:L.tileLayer(IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2','image/png'),{maxZoom:19,attribution:'© IGN – Géoplateforme'}),ortho:L.tileLayer(IGN('ORTHOIMAGERY.ORTHOPHOTOS','image/jpeg'),{maxZoom:19,attribution:'© IGN – Géoplateforme'})};
    base.plan.addTo(map);L.control.layers({'Plan IGN':base.plan,'Photographies aériennes':base.ortho},null,{position:'topright'}).addTo(map)}
  else{terrain=buildTerrain(map).addTo(map)}
  if(S.zone)map.fitBounds(S.zone);else if(ok)map.setView([46.6,2.4],6);else map.setView(CENTER,14);
  map.on('click',onMapClick);
  setTimeout(()=>map.invalidateSize(),50);
  drawEls();
  if(S.zone&&S.els.length){mapPhase='manoeuvre';setPhase()}else{mapPhase='zone';setPhase()}
  if(!ok)setStatus("Fond IGN Géoplateforme inaccessible depuis cet aperçu. Une carte d'exercice fictive est affichée à la place. "+(S.zone?'':'Cadrez la zone de manœuvre puis validez.'),'');
}
function setStatus(h,cl){const s=$('#mstat');if(!s)return;s.className='status'+(cl?' '+cl:'');s.innerHTML=h}
function setPhase(){
  const nav=$('#mnav');if(!nav)return;
  if(mapPhase==='zone'){$('#manual').classList.add('hide');
    nav.innerHTML=`<button class="btn ghost" id="mprev">Précédent</button><button class="btn" id="mval">Valider la zone</button>`;
    $('#mval').onclick=validateZone;
    if(ignOK)setStatus('Cherchez la zone de manœuvre, cadrez-la (zoom), puis validez.');}
  else{nav.innerHTML=`<button class="btn ghost" id="mzone">Modifier la zone</button><button class="btn" id="msave">Enregistrer la mission</button>`;
    $('#mrow').classList.remove('hide');
    $('#mzone').onclick=()=>{stopGuide();mapPhase='zone';setPhase()};$('#mguide').onclick=()=>startGuide();$('#msave').onclick=saveMission;
    $('#mtools').onclick=()=>{const on=$('#manual').classList.contains('hide');stopGuide();if(on)openManual();else closeManual()};}
  if(mapPhase==='zone'){$('#mrow').classList.add('hide');stopGuide()}
  const p=$('#mprev');if(p)p.onclick=()=>{S.step--;saveDraft();if(map){map.remove();map=null}renderStep();scrollTo(0,0)};
}
function validateZone(){const b=map.getBounds();S.zone=[[b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()]];saveDraft();mapPhase='manoeuvre';setPhase();if(!S.els.length)startGuide();else setStatus('Zone validée. La manœuvre existante est conservée. « Placement guidé » la redessine.','ok')}

/* recherche */
async function search(){
  const q=$('#sq').value.trim(),ul=$('#sres');if(!q)return;let res=[],note='';
  if(ignOK){try{const r=await fetch('https://data.geopf.fr/geocodage/search?limit=6&q='+encodeURIComponent(q));const j=await r.json();res=(j.features||[]).map(f=>({n:f.properties.label,c:[f.geometry.coordinates[1],f.geometry.coordinates[0]],z:f.properties.type==='municipality'?14:16}))}catch(e){note='Recherche IGN indisponible, lieux du terrain fictif proposés.'}}
  if(!ignOK||note){const v=norm(q);res=GAZ.filter(g=>norm(g.n).includes(v)).map(g=>({n:g.n,c:g.c,z:15}))}
  ul.classList.remove('hide');
  ul.innerHTML=(note?`<li class="note">${esc(note)}</li>`:'')+(res.length?res.map((r,i)=>`<li data-i="${i}">${esc(r.n)}</li>`).join(''):'<li class="note">Aucun résultat.</li>');
  ul.onclick=e=>{const li=e.target.closest('li[data-i]');if(!li)return;const r=res[+li.dataset.i];map.setView(r.c,r.z);ul.classList.add('hide')}}

/* ---------- Symbologie APP-6 ---------- */
const ECH={equipe:'A',groupe:'B',section:'D'};
const NUIT=()=>S.mode==='nuit';
function msIcon(sidc,label){const n=NUIT(),o={size:26,uniqueDesignation:label||'',fill:true,outlineWidth:3,outlineColor:n?'rgb(0,0,0)':'rgb(255,255,255)'};if(n){o.monoColor=sidc[1]==='H'?'#ff4a3a':'#e0a030';o.infoColor=o.monoColor}const s=new ms.Symbol(sidc,o);const a=s.getAnchor(),z=s.getSize();
  return L.divIcon({className:'ms',html:s.asSVG(),iconSize:[z.width,z.height],iconAnchor:[a.x,a.y]})}
function dest(lat,lng,brg,d){const b=brg*Math.PI/180;return [lat+d*Math.cos(b)/111320,lng+d*Math.sin(b)/(111320*Math.cos(lat*Math.PI/180))]}
function bearing(a,b){const dy=(b[0]-a[0])*111320,dx=(b[1]-a[1])*111320*Math.cos(a[0]*Math.PI/180);return (Math.atan2(dx,dy)*180/Math.PI+360)%360}
const glbl=(c,t,col)=>L.marker(c,{interactive:false,icon:L.divIcon({className:'glbl',html:`<span style="color:${col}">${esc(t)}</span>`,iconSize:null})});
function layerFor(e){
  const n=NUIT(),BLUE=n?'#e0a030':'#0a58b8',RED=n?'#ff4a3a':'#c4161c',BLK=n?'#bdbdbd':'#111',g=L.layerGroup(),k=e.kind;
  if(k==='unit'){const sid=(e.side==='eni'?'SHGPUCI----':'SFGPUCI----')+(ECH[e.echelon]||'B')+'---';g.addLayer(L.marker([e.lat,e.lng],{icon:msIcon(sid,e.label)}))}
  else if(k==='chef'){if(e.role==='adjoint'){g.addLayer(L.circleMarker([e.lat,e.lng],{radius:6,color:BLUE,weight:2,fillColor:'#fff',fillOpacity:1}));g.addLayer(glbl(dest(e.lat,e.lng,0,45),'ADJ',BLUE))}
    else g.addLayer(L.marker([e.lat,e.lng],{icon:msIcon('SFGPUCI---AB---','CDG')}))}
  else if(k==='secteur'){const r=e.range||600,wd=e.width||60,b0=(e.bearing||0)-wd/2,arc=[];for(let i=0;i<=12;i++)arc.push(dest(e.lat,e.lng,b0+wd*i/12,r));
    g.addLayer(L.polyline([arc[0],[e.lat,e.lng],arc[12]],{color:BLUE,weight:2}));g.addLayer(L.polyline(arc,{color:BLUE,weight:2,dashArray:'7 6'}));
    g.addLayer(glbl(dest(e.lat,e.lng,e.bearing||0,r*0.84),e.label||'Secteur',BLUE))}
  else if(k==='axe'&&e.points?.length>1){const col=e.side==='eni'?RED:BLUE,p=e.points,n=p.length,end=p[n-1],br=bearing(p[n-2],end);
    g.addLayer(L.polyline(p,{color:col,weight:4,dashArray:e.side==='eni'?'10 7':null}));
    g.addLayer(L.polygon([dest(end[0],end[1],br,40),dest(end[0],end[1],br+140,70),dest(end[0],end[1],br-140,70)],{color:col,weight:1,fillColor:col,fillOpacity:1}));
    const mid=p[Math.floor((n-1)/2)];g.addLayer(glbl(mid,e.label||'Axe',col))}
  else if(k==='objectif'){const pts=[];for(let i=0;i<14;i++)pts.push(dest(e.lat,e.lng,i*360/14,(i%2?115:140)));g.addLayer(L.polygon(pts,{color:BLK,weight:2.5,fill:false}));g.addLayer(glbl([e.lat,e.lng],'OBJ '+(e.label||''),BLK))}
  else if(k==='fuseau'&&e.points?.length>2){const c=e.points.reduce((a,p)=>[a[0]+p[0]/e.points.length,a[1]+p[1]/e.points.length],[0,0]);
    g.addLayer(L.polygon(e.points,{color:BLUE,weight:2.5,dashArray:'12 6',fillColor:BLUE,fillOpacity:.07,interactive:false}));g.addLayer(glbl(c,'Fuseau '+(e.label||''),BLUE))}
  else if(k==='limite'&&e.points?.length>1){g.addLayer(L.polyline(e.points,{color:BLK,weight:2.5,dashArray:'14 5 3 5'}));g.addLayer(glbl(e.points[Math.floor(e.points.length/2)],e.label||'Limite',BLK))}
  else if(k==='point'){g.addLayer(L.circleMarker([e.lat,e.lng],{radius:9,color:BLK,weight:2,fillColor:'#fff',fillOpacity:.9}));g.addLayer(glbl(dest(e.lat,e.lng,0,55),e.label||'Point',BLK))}
  return g}
const KIND_FR={unit:'Unité',chef:'Chef',secteur:'Secteur',axe:'Axe',objectif:'Objectif',limite:'Limite',point:'Point',fuseau:'Fuseau'};
const ECH_FR={equipe:'équipe',groupe:'groupe',section:'section'};
function elName(e){if(e.kind==='unit')return `${e.side==='eni'?'ENI':'Ami'} · ${ECH_FR[e.echelon]||'groupe'} · ${e.label||''}`;if(e.kind==='chef')return e.role==='adjoint'?'Adjoint':'Chef de groupe';return `${KIND_FR[e.kind]} · ${e.label||''}`}
function drawEls(){if(!elLayer)return;elLayer.clearLayers();S.els.forEach(e=>{try{elLayer.addLayer(layerFor(e))}catch(x){}});
  const ul=$('#els');if(!ul)return;
  ul.innerHTML=S.els.length?S.els.map((e,i)=>`<li><span>${esc(elName(e))}${e.src==='guide'?' <em>guidé</em>':''}</span><button data-del="${i}" aria-label="Supprimer">✕</button></li>`).join(''):'';
  ul.onclick=ev=>{const b=ev.target.closest('[data-del]');if(!b)return;S.els.splice(+b.dataset.del,1);saveDraft();drawEls()}}

/* ---------- Placement manuel (a) ---------- */
const TOOLS=[['eq','Équipe amie','Éq. A'],['gr','Groupe ami','Gr 1'],['chef','Chef',''],['adj','Adjoint',''],['eni','ENI','ENI'],['obj','Objectif','1'],['sect','Secteur','Secteur'],['axe','Axe','Axe'],['lim','Limite','Limite'],['fus','Fuseau ami','Gr 2'],['pt','Point','EVASAN']];
const HINT={sect:'Touchez la position, puis un point dans la direction surveillée.',axe:'Touchez les points successifs, puis « Terminer ».',lim:'Touchez les points successifs, puis « Terminer ».',fus:"Touchez les sommets du fuseau de l'unité amie (3 points minimum), nommez-la, puis « Terminer »."};
function closeManual(){$('#manual').classList.add('hide');$('#mtools').setAttribute('aria-pressed','false');tool=null;tmpPts=[];tmpLayer&&tmpLayer.clearLayers();$('#map').classList.remove('pick')}
function openManual(){$('#manual').classList.remove('hide');$('#mtools').setAttribute('aria-pressed','true');const pal=$('#pal');
  pal.innerHTML=TOOLS.map(t=>`<button data-t="${t[0]}" aria-pressed="${tool===t[0]}">${esc(t[1])}</button>`).join('');
  pal.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;tool=tool===b.dataset.t?null:b.dataset.t;tmpPts=[];tmpLayer.clearLayers();
    const t=TOOLS.find(x=>x[0]===tool);$('#plbl').value=t?t[2]:'';$$('#pal button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.t===tool));
    $('#pend').classList.toggle('hide',!(tool==='axe'||tool==='lim'||tool==='fus'));$('#phint').textContent=tool?(HINT[tool]||'Touchez la carte pour placer l\'élément.'):'Choisissez un élément à placer.'};
  $('#pend').onclick=finishLine;if(!tool)$('#phint').textContent='Placement manuel : choisissez un élément, puis touchez la carte.'}
function onMapClick(ev){if(mapPhase!=='manoeuvre')return;if(G){guideClick(ev);return}if(!tool)return;const c=[+ev.latlng.lat.toFixed(6),+ev.latlng.lng.toFixed(6)],lb=$('#plbl').value.trim();let e=null;
  if(tool==='eq')e={kind:'unit',side:'ami',echelon:'equipe',label:lb};
  else if(tool==='gr')e={kind:'unit',side:'ami',echelon:'groupe',label:lb};
  else if(tool==='eni')e={kind:'unit',side:'eni',echelon:'groupe',label:lb};
  else if(tool==='chef')e={kind:'chef',role:'chef'};else if(tool==='adj')e={kind:'chef',role:'adjoint'};
  else if(tool==='obj')e={kind:'objectif',label:lb};else if(tool==='pt')e={kind:'point',label:lb};
  else if(tool==='sect'){tmpPts.push(c);tmpLayer.addLayer(L.circleMarker(c,{radius:5,color:'#888'}));if(tmpPts.length<2)return;
    const [a,b]=tmpPts,d=map.distance(a,b);e={kind:'secteur',label:lb,lat:a[0],lng:a[1],bearing:Math.round(bearing(a,b)),range:Math.round(d),width:60};tmpPts=[];tmpLayer.clearLayers();S.els.push({...e,src:'man'});saveDraft();drawEls();return}
  else if(tool==='axe'||tool==='lim'||tool==='fus'){tmpPts.push(c);tmpLayer.clearLayers();tmpLayer.addLayer((tool==='fus'&&tmpPts.length>2?L.polygon:L.polyline)(tmpPts,{color:'#888',dashArray:'4 4'}));tmpPts.forEach(p=>tmpLayer.addLayer(L.circleMarker(p,{radius:4,color:'#888'})));return}
  if(e){e.lat=c[0];e.lng=c[1];e.src='man';S.els.push(e);saveDraft();drawEls()}}
function finishLine(){const need=tool==='fus'?3:2;if(tmpPts.length<need){$('#phint').textContent=`Il faut au moins ${need} points.`;return}
  if(tool==='fus'){S.els.unshift({kind:'fuseau',side:'ami',label:$('#plbl').value.trim(),points:tmpPts.slice(),src:'man'});tmpPts=[];tmpLayer.clearLayers();saveDraft();drawEls();return}
  S.els.push({kind:tool==='axe'?'axe':'limite',side:'ami',label:$('#plbl').value.trim(),points:tmpPts.slice(),src:'man'});tmpPts=[];tmpLayer.clearLayers();saveDraft();drawEls()}

/* ---------- Placement guidé (a) : points posés par le CDG + verbe de mission ---------- */
let G=null;
const P=(id,q,h,o={})=>({id,q,h,type:'pt',...o}), Lg=(id,q,h,o={})=>({id,q,h,type:'line',...o});
const ENI_ST=P('eni',"Position de l'ennemi","Là où l'ennemi est signalé.",{opt:1});
const FIN=[{id:'fus',type:'poly',opt:1,lbl:'Gr 2',q:'Fuseaux des unités amies',h:"Touchez les sommets du fuseau d'une unité amie, nommez-la, puis « Terminer le fuseau ». Recommencez pour chaque unité, puis « Suivant »."},P('chef','Place du chef de groupe',"Votre position dans le dispositif."),P('adj',"Place de l'adjoint",'',{opt:1}),P('evasan','Point de regroupement des blessés (EVASAN)','',{opt:1})];
const PLANS={
 'Éclairer':[ENI_ST,P('gr','Position de départ du groupe',''),Lg('axe',"Itinéraire d'éclairage","Touchez les points successifs de l'itinéraire, puis « Terminer la ligne »."),P('obj','Point à atteindre','',{opt:1,lbl:'Limite'})],
 'Reconnaître':[ENI_ST,P('gr','Position de départ du groupe',''),Lg('axe','Itinéraire de reconnaissance',"Points successifs, puis « Terminer la ligne »."),P('obj','Point, axe ou zone à reconnaître','',{lbl:'RECO'})],
 'Surveiller':[ENI_ST,P('gr','Position de surveillance du groupe',''),P('cible','Zone ou itinéraire à surveiller',"Touchez le centre de la zone surveillée : le secteur est tracé depuis la position du groupe."),P('eqa','Position Éq. A','Facultatif : précise le dispositif.',{opt:1}),P('eqb','Position Éq. B','',{opt:1})],
 'Appuyer':[ENI_ST,P('gr',"Position d'appui du groupe",''),P('cible','Objectif ou zone à battre par le feu','',{lbl:'1'}),P('ami','Élément ami appuyé','',{opt:1})],
 'Couvrir':[ENI_ST,P('gr','Position du groupe',''),P('cible','Direction dangereuse à couvrir',"Touchez un point dans la direction de la menace."),P('ami','Unité amie couverte','',{opt:1})],
 'Défendre':[ENI_ST,P('gr','Position défensive du groupe',''),P('cible',"Direction d'attaque probable de l'ennemi",'Le secteur de tir est tracé vers ce point.'),Lg('axe',"Axe d'effort ennemi (facultatif)",'Points successifs, puis « Terminer la ligne ».',{opt:1,eni:1})],
 "S'emparer de":[P('gr','Base de départ du groupe',''),Lg('axe',"Axe d'assaut","Points successifs jusqu'à l'objectif, puis « Terminer la ligne »."),P('obj','Objectif','',{lbl:'1'}),{...ENI_ST,q:"Ennemi sur l'objectif ou à proximité"},P('app',"Position d'appui (facultatif)",'',{opt:1})],
 'Soutenir':[ENI_ST,P('gr','Position du groupe',''),P('ami','Unité soutenue',''),Lg('axe','Itinéraire de soutien','Points successifs, puis « Terminer la ligne ».',{opt:1})],
 'Rompre le contact':[ENI_ST,P('gr','Position actuelle du groupe',''),Lg('axe','Itinéraire de repli','Points successifs, puis « Terminer la ligne ».'),P('pr','Point de regroupement','',{lbl:'PR'})]};
function startGuide(){
  closeManual();const m=S.data.mission;const plan=(PLANS[m]||PLANS['Surveiller']).concat(FIN);
  S.els=S.els.filter(e=>e.src!=='guide');drawEls();saveDraft();
  G={plan,i:0,pts:{},cur:[],m:m||'Surveiller'};$('#guide').classList.remove('hide');$('#map').classList.add('pick');
  setStatus(m?`Placement guidé pour la mission « ${esc(m)} » : touchez la carte pour chaque point demandé, l'application dessine les symboles.`:'Aucune mission choisie : le placement guidé suit la mission « Surveiller ».');
  $('#gskip').onclick=()=>nextG();$('#gstop').onclick=()=>{stopGuide();setStatus('Placement guidé arrêté.','')};
  $('#gundo').onclick=()=>{G.cur.pop();drawTmp()};$('#gend').onclick=()=>{const st=G.plan[G.i];if(st.type==='poly'){if(G.cur.length<3){$('#gq').querySelector('small').textContent='Il faut au moins trois points.';return}
    (G.fus=G.fus||[]).push({label:$('#glbl').value.trim(),points:G.cur.slice()});G.cur=[];buildFromGuide();const n=G.fus.length;$('#glbl').value='Gr '+(n+2);$('#gq').querySelector('small').textContent=`${n} fuseau${n>1?'x':''} placé${n>1?'s':''}. Tracez le suivant ou touchez « Suivant ».`;drawTmp();return}
    if(G.cur.length<2){$('#gq').querySelector('small').textContent='Il faut au moins deux points.';return}G.pts[G.plan[G.i].id]=G.cur.slice();G.cur=[];nextG(true)};
  showG();$('#guide').scrollIntoView({block:'nearest'})}
function stopGuide(){G=null;const g=$('#guide');if(g)g.classList.add('hide');tmpLayer&&tmpLayer.clearLayers();const m=$('#map');m&&m.classList.remove('pick')}
function showG(){const st=G.plan[G.i];
  $('#gstep').textContent=`Point ${G.i+1} sur ${G.plan.length}${st.opt?' · facultatif':''}`;
  $('#gq').innerHTML=esc(st.q)+`<small>${esc(st.h||(st.type==='line'?'':'Touchez la carte à cet endroit.'))}</small>`;
  const gl=$('#glbl');gl.classList.toggle('hide',!st.lbl);gl.value=st.lbl||'';
  const ml=st.type==='line'||st.type==='poly';$('#gskip').classList.toggle('hide',!st.opt);$('#gskip').textContent=st.type==='poly'?'Suivant':'Passer';
  $('#gundo').classList.toggle('hide',!ml);$('#gend').classList.toggle('hide',!ml);$('#gend').textContent=st.type==='poly'?'Terminer le fuseau':'Terminer la ligne';drawTmp()}
function drawTmp(){tmpLayer.clearLayers();if(!G||!G.cur.length)return;tmpLayer.addLayer((G.plan[G.i]?.type==='poly'&&G.cur.length>2?L.polygon:L.polyline)(G.cur,{color:'#777',weight:3,dashArray:'5 5'}));G.cur.forEach(p=>tmpLayer.addLayer(L.circleMarker(p,{radius:5,color:'#777'})))}
function guideClick(ev){const st=G.plan[G.i],c=[+ev.latlng.lat.toFixed(6),+ev.latlng.lng.toFixed(6)];
  if(st.type==='line'||st.type==='poly'){G.cur.push(c);drawTmp();return}
  G.pts[st.id]=c;if(st.lbl)G.lbls=Object.assign(G.lbls||{},{[st.id]:$('#glbl').value.trim()});nextG(true)}
function nextG(changed){if(changed)buildFromGuide();G.i++;G.cur=[];
  if(G.i>=G.plan.length){const n=S.els.filter(e=>e.src==='guide').length;stopGuide();setStatus(`Manœuvre dessinée à partir de vos points : ${n} éléments. Vous pouvez compléter avec « Outils libres » ou supprimer un élément dans la liste.`,'ok');return}
  showG()}
function buildFromGuide(){
  const p=G.pts,l=G.lbls||{},m=G.m,E=(G.fus||[]).map(f=>({kind:'fuseau',side:'ami',label:f.label,points:f.points})),gr=p.gr;
  const sect=(from,to,label,w)=>{const d=Math.max(map.distance(from,to)*1.15,150);E.push({kind:'secteur',label,lat:from[0],lng:from[1],bearing:Math.round(bearing(from,to)),range:Math.round(d),width:w||60})};
  if(p.eni)E.push({kind:'unit',side:'eni',echelon:'groupe',label:'ENI',lat:p.eni[0],lng:p.eni[1]});
  if(gr)E.push({kind:'unit',side:'ami',echelon:'groupe',label:'Gr',lat:gr[0],lng:gr[1]});
  if(p.axe)E.push({kind:'axe',side:G.plan.find(s=>s.id==='axe')?.eni?'eni':'ami',label:{'Éclairer':'Éclairage','Reconnaître':'Reco','S\'emparer de':'Assaut','Rompre le contact':'Repli','Soutenir':'Soutien','Défendre':'Effort ENI'}[m]||'Axe',points:p.axe});
  if(p.obj)E.push({kind:'objectif',label:l.obj||'1',lat:p.obj[0],lng:p.obj[1]});
  if(p.cible&&gr){const lab={Surveiller:'Surveillance',Appuyer:'Tir',Couvrir:'Couverture','Défendre':'Tir'}[m]||'Secteur';sect(gr,p.cible,lab,m==='Couvrir'?90:60);
    if(m==='Appuyer')E.push({kind:'objectif',label:l.cible||'1',lat:p.cible[0],lng:p.cible[1]})}
  if(p.eqa){E.push({kind:'unit',side:'ami',echelon:'equipe',label:'Éq. A',lat:p.eqa[0],lng:p.eqa[1]});if(p.cible)sect(p.eqa,p.cible,'Éq. A',45)}
  if(p.eqb){E.push({kind:'unit',side:'ami',echelon:'equipe',label:'Éq. B',lat:p.eqb[0],lng:p.eqb[1]});if(p.cible)sect(p.eqb,p.cible,'Éq. B',45)}
  if(p.ami)E.push({kind:'unit',side:'ami',echelon:'section',label:'Ami',lat:p.ami[0],lng:p.ami[1]});
  if(p.app){E.push({kind:'unit',side:'ami',echelon:'equipe',label:'Appui',lat:p.app[0],lng:p.app[1]});if(p.obj)sect(p.app,p.obj,'Appui',40)}
  if(p.pr)E.push({kind:'point',label:l.pr||'PR',lat:p.pr[0],lng:p.pr[1]});
  if(p.chef)E.push({kind:'chef',role:'chef',lat:p.chef[0],lng:p.chef[1]});
  if(p.adj)E.push({kind:'chef',role:'adjoint',lat:p.adj[0],lng:p.adj[1]});
  if(p.evasan)E.push({kind:'point',label:'EVASAN',lat:p.evasan[0],lng:p.evasan[1]});
  S.els=S.els.filter(e=>e.src!=='guide').concat(E.map(e=>({...e,src:'guide'})));saveDraft();drawEls()}

/* ---------- Fiche mission ---------- */
let fmap=null;
const pad=n=>String(n).padStart(2,'0');
const stamp=d=>`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} à ${pad(d.getHours())} h ${pad(d.getMinutes())}`;
function saveMission(){
  stopGuide();closeManual();
  if(!S.zone){const b=map.getBounds();S.zone=[[b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()]]}
  if(!S.missionId)S.missionId=crypto.randomUUID();
  S.savedAt=stamp(new Date());S.sync='pending';
  S.step=STEPS.findIndex(x=>x.fiche);saveDraft();if(map){map.remove();map=null}renderStep();scrollTo(0,0);syncMission()}
async function syncMission(){
  const msg=()=>$('#fmsg');S.sync='pending';if(msg())msg().textContent='Enregistrement en cours…';
  try{await upsertMission({id:S.missionId,verbe:S.data.mission||null,data:S.data,els:S.els,zone:S.zone,notes:S.notes||[]});S.sync='ok';
    if(msg())msg().textContent=`Enregistrée le ${S.savedAt}.`}
  catch(e){S.sync='err';if(msg()){msg().innerHTML='';const t=document.createElement('span');t.textContent=`Échec de l'enregistrement en ligne (${e.message||'erreur'}). `;
    const b=document.createElement('button');b.className='btn ghost';b.style.minHeight='40px';b.textContent='Réessayer';b.onclick=syncMission;msg().append(t,b)}}}
function zoneInfo(z){const c=[(z[0][0]+z[1][0])/2,(z[0][1]+z[1][1])/2];
  const w=(z[1][1]-z[0][1])*111.32*Math.cos(c[0]*Math.PI/180),h=(z[1][0]-z[0][0])*111.32;
  const f=n=>n.toFixed(1).replace('.',',');
  const lieux=ignOK?[]:GAZ.filter(g=>g.c[0]>=z[0][0]&&g.c[0]<=z[1][0]&&g.c[1]>=z[0][1]&&g.c[1]<=z[1][1]&&g.n!=='D12').map(g=>g.n);
  return {txt:`Centre ${c[0].toFixed(4)} N, ${c[1].toFixed(4)} E — environ ${f(w)} × ${f(h)} km`,lieux}}
function renderFiche(){
  const d=S.data,m=MISSIONS.find(x=>x[0]===d.mission),z=S.zone,w=$('#vWizard');
  const v=(k)=>d[k]?`<p>${esc(d[k])}</p>`:'<p class="vide">Non renseigné</p>';
  const lv=(l,k)=>`<p><span class="lb">${esc(l)} :</span> ${d[k]?esc(d[k]):'<i>non renseigné</i>'}</p>`;
  const zi=z?zoneInfo(z):null;
  const cnt={};S.els.forEach(e=>{const n=e.kind==='unit'?(e.side==='eni'?'ENI':'Unités amies'):e.kind==='chef'?'Chefs':e.kind==='fuseau'?'Fuseaux amis':KIND_FR[e.kind]+'s';cnt[n]=(cnt[n]||0)+1});
  w.innerHTML=progHTML()+`<div class="fiche">
    ${d.mission?`<span class="verb" style="margin-top:0">${esc(d.mission)}</span>`:''}
    <p class="mtxt">${esc(d.mission_txt||'Libellé de mission non renseigné.')}</p>
    <div id="fmap" aria-label="Carte de la manœuvre"></div>
    <div class="stabs" role="tablist" aria-label="Contenu de la mission"><button role="tab" id="st-memo" aria-controls="p-memo">Mémo</button><button role="tab" id="st-notes" aria-controls="p-notes">Notes<span id="ncount"></span></button></div>
    <div id="p-memo" role="tabpanel" aria-labelledby="st-memo">
    <div class="kp">
      <section class="hi"><h3>Comptes rendus attendus</h3>${v('cat_cr')}</section>
      <section class="hi"><h3>Liaisons</h3>${v('liaisons')}</section>
      <section class="hi"><h3>Zone de la mission</h3>${zi?`<p>${esc(zi.txt)}</p>${zi.lieux.length?`<p><span class="lb">Lieux :</span> ${esc(zi.lieux.join(', '))}</p>`:''}`:'<p class="vide">Zone non validée</p>'}</section>
      <section><h3>Ennemi</h3>${lv('Initial','eni_i')}${lv('Secondaire','eni_s')}${lv('Total','eni_t')}</section>
      <section><h3>Articulation et missions aux équipes</h3>${lv('Articulation','artic')}${lv('Missions','mis_eq')}</section>
      <section><h3>Conduite à tenir</h3>${lv('EVASAN','cat_evasan')}${lv("Règles d'engagement",'cat_re')}</section>
      <section><h3>Place du groupe et du chef</h3>${lv('Groupe','place_gr')}${lv('Chef','place_chef')}${lv('Adjoint','place_adj')}</section>
      <section><h3>Environnement</h3>${lv('Amis','ami')}${lv('Météo','meteo')}${lv('Population','popu')}</section>
      <section><h3>Éléments sur la carte</h3>${S.els.length?`<div class="chips">${Object.entries(cnt).map(([k,n])=>`<span>${esc(k)} : ${n}</span>`).join('')}</div>`:'<p class="vide">Aucun élément placé</p>'}</section>
    </div></div>
    <div id="p-notes" role="tabpanel" aria-labelledby="st-notes" class="notes">
      <div class="nadd"><textarea class="in" id="ntxt" placeholder="Saisir une note (observation, CR reçu, modification…)"></textarea><button class="btn" id="nadd">Ajouter</button></div>
      <ul class="nlist" id="nlist"></ul>
      <p class="note" style="margin:8px 0 0">Ajout de photos : prévu dans une version ultérieure.</p></div>
    <p class="note" role="status" id="fmsg" style="margin-top:12px">${S.sync==='pending'?'Enregistrement en cours…':S.sync==='err'?'Échec de l\'enregistrement en ligne.':S.savedAt?'Enregistrée le '+esc(S.savedAt)+'.':''}</p>
    <div class="tools"><button class="btn ghost" id="fcopy">Copier le résumé</button><button class="btn ghost" id="fnew">Nouvelle mission</button></div>
  </div>
  <div class="nav"><button class="btn ghost" id="fedit">Modifier la carte</button><button class="btn ghost" id="forder">Revoir l'ordre</button></div>`;
  $('#fedit').onclick=()=>{S.step=STEPS.findIndex(x=>x.map);saveDraft();renderStep();scrollTo(0,0)};
  $('#forder').onclick=()=>{S.step=0;saveDraft();renderStep();scrollTo(0,0)};
  let armed=false;$('#fnew').onclick=()=>{if(!armed){armed=true;$('#fnew').textContent='Confirmer : nouvelle mission';$('#fmsg').textContent='La mission reste enregistrée ; l\'écran sera vidé pour un nouvel ordre.';return}
    store.del(draftKey());S.data={};S.els=[];S.zone=null;S.missionId=null;S.savedAt=null;S.sync=null;S.notes=[];S.step=0;renderStep();scrollTo(0,0)};
  $('#fcopy').onclick=()=>{const t=[`MISSION ${d.mission||''} — ${d.mission_txt||''}`,`Zone : ${zi?zi.txt:'-'}`,`Comptes rendus : ${d.cat_cr||'-'}`,`Liaisons : ${d.liaisons||'-'}`,`EVASAN : ${d.cat_evasan||'-'}`,`Règles d'engagement : ${d.cat_re||'-'}`,`Place du chef : ${d.place_chef||'-'}`,...(S.notes||[]).length?['Notes :',...S.notes.slice().reverse().map(n=>`${n.h} ${n.t}`)]:[]].join('\n');
    navigator.clipboard.writeText(t).then(()=>{$('#fmsg').textContent='Résumé copié.'},()=>{$('#fmsg').textContent='Copie impossible ici.'})};
  const drawNotes=()=>{const n=(S.notes||[]).length;$('#ncount').textContent=n?` (${n})`:'';$('#nlist').innerHTML=(S.notes||[]).map((n,i)=>`<li><time>${esc(n.h)}</time><p>${esc(n.t)}</p><button data-dn="${i}" aria-label="Supprimer la note">✕</button></li>`).join('')};
  const addNote=()=>{const t=$('#ntxt').value.trim();if(!t)return;const d=new Date();(S.notes=S.notes||[]).unshift({h:`${pad(d.getHours())}:${pad(d.getMinutes())}`,j:stamp(d),t});$('#ntxt').value='';persistNotes();drawNotes()};
  $('#nadd').onclick=addNote;$('#ntxt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();addNote()}});
  $('#nlist').onclick=e=>{const b=e.target.closest('[data-dn]');if(!b)return;S.notes.splice(+b.dataset.dn,1);persistNotes();drawNotes()};
  const showTab=t=>{S.ftab=t;['memo','notes'].forEach(k=>{$('#st-'+k).setAttribute('aria-selected',k===t);$('#p-'+k).classList.toggle('hide',k!==t)})};
  $('#st-memo').onclick=()=>showTab('memo');$('#st-notes').onclick=()=>showTab('notes');showTab(S.ftab||'memo');
  drawNotes();
  drawFicheMap()}
function persistNotes(){saveDraft();if(!S.missionId)return;updateNotes(S.missionId,S.notes||[]).then(()=>{const m=$('#fmsg');if(m)m.textContent='Notes enregistrées.'},e=>{const m=$('#fmsg');if(m)m.textContent=`Notes non enregistrées en ligne (${e.message||'erreur'}).`})}
function drawFicheMap(){
  if(fmap){fmap.remove();fmap=null}
  fmap=L.map('fmap',{maxZoom:18,zoomControl:true});
  const IGNlay=()=>L.tileLayer(IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2','image/png'),{maxZoom:19,attribution:'© IGN – Géoplateforme'});
  probeIGN().then(ok=>{if(!fmap)return;if(ok)IGNlay().addTo(fmap);else buildTerrain(fmap).addTo(fmap);
    const g=L.layerGroup().addTo(fmap);S.els.forEach(e=>{try{g.addLayer(layerFor(e))}catch(x){}});
    let fb=null;try{if(S.els.length)fb=L.featureGroup(g.getLayers().flatMap(x=>x.getLayers())).getBounds()}catch(x){}
    if(fb&&fb.isValid())fmap.fitBounds(fb,{padding:[24,24],maxZoom:16});else if(S.zone)fmap.fitBounds(S.zone);else fmap.setView(CENTER,14);
    if(S.zone)L.rectangle(S.zone,{color:'#81613c',weight:2,dashArray:'8 6',fill:false,interactive:false}).addTo(fmap);
    setTimeout(()=>fmap&&fmap.invalidateSize(),50)})}

/* ---------- Démarrage ---------- */
(async()=>{let u=null;try{u=await currentUser()}catch(e){}
  if(u){try{await enterApp(u,false)}catch(e){$('#login').classList.remove('hide')}}else $('#login').classList.remove('hide');
  $('#boot').remove()})();
}
