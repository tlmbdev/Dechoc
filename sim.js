/* Le Petit Déchoc — simulateur d'échographie (module chargé à la demande) */
window.SIM=(function(){
"use strict";
const TAU=Math.PI*2,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ri=n=>Math.floor(Math.random()*n);
const st={x:100,y:200,a:0,v:null,p:0,lab:true,meas:false,trace:false,vti:false,sub:0,pts:[],tpts:[],vtiPts:[],mode:"libre",goal:null,help:false,run:false,t0:performance.now(),q:0,zoom:false};
let root,cv,cx,tv,tx,bodyEl,noise,W=0,H=0,TW=0,TH=0,dpr=1,traceImg=null,traceKey="";
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem("udp_"+k));if(v==null)return d;if(d!=null&&(Array.isArray(d)!==Array.isArray(v)||typeof v!==typeof d))return d;return v}catch(e){return d}},set(k,v){try{localStorage.setItem("udp_"+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- cycles ---------- */
const card=(t,hr)=>{const ph=(t*hr/60)%1;return{ph,s:ph<.35?Math.sin(ph/.35*Math.PI):0,d:ph>.35?Math.sin((ph-.35)/.65*Math.PI):0}};
const resp=(t,rr=14)=>.5-.5*Math.cos(TAU*t*rr/60);

/* ---------- primitives (unités normalisées : x -0.5..0.5, y 0..1) ---------- */
let C;
const E=(x,y,rx,ry,r,col)=>{C.beginPath();C.ellipse(x,y,Math.max(rx,.001),Math.max(ry,.001),r||0,0,TAU);C.fillStyle=col;C.fill()};
const ES=(x,y,rx,ry,r,col,w,a0=0,a1=TAU)=>{C.beginPath();C.ellipse(x,y,rx,ry,r||0,a0,a1);C.strokeStyle=col;C.lineWidth=w;C.stroke()};
const L=(x1,y1,x2,y2,w,col)=>{C.beginPath();C.moveTo(x1,y1);C.lineTo(x2,y2);C.strokeStyle=col;C.lineWidth=w;C.lineCap="round";C.stroke()};
const R=(x,y,w,h,col)=>{C.fillStyle=col;C.fillRect(x,y,w,h)};
const P=(pts,col)=>{C.beginPath();pts.forEach(([x,y],i)=>i?C.lineTo(x,y):C.moveTo(x,y));C.closePath();C.fillStyle=col;C.fill()};
const T1="#3a3a3a",T2="#565656",T3="#6e6e6e",BR="#d8d8d8",F0="#050505";

/* ---------- coupes ---------- */
const V=[
{id:"psga",g:"Cœur",n:"Parasternale grand axe",x:112,y:108,a:315,pr:"p",dep:16,mk:"R",hint:"3e-4e EIC gauche, bord du sternum, marqueur vers l'épaule droite (convention cardio : repère à droite de l'écran)",
 pat:["Normal","Épanchement péricardique","FEVG altérée"],
 draw(t,p){const hr=75,c=card(t,hr),ef=p==2?.05:.3,k=p==2?1.25:1;R(-.6,0,1.2,.07,T2);
  E(.02,.2,.3,.065*(1-.3*c.s),.02,F0);
  E(-.1,.41,.33*k,.105*k*(1-ef*c.s),.05,F0);
  E(.31,.33,.15,.058*(1+.12*c.s),.08,F0);
  E(.3,.53,.12,.085*(1+.1*c.s),0,F0);
  if(p==1){ES(-.02,.43,.47,.27,0,F0,.055,.12*Math.PI,.95*Math.PI)}
  ES(-.02,.43,.5,.29,0,BR,.012,.1*Math.PI,.95*Math.PI);
  E(.17,.74,.045,.045,0,F0);ES(.17,.74,.045,.045,0,"#999",.006);
  const o=1-c.s;L(.19,.44,.19-.11*o,.48-.02*o,.008,BR);L(.21,.47,.12+.04*c.s,.53,.007,BR);
  if(c.s<.1){L(.17,.3,.17,.36,.006,BR)}},
 lab:p=>[[.02,.17,"VD"],[-.02,.31,"Septum"],[-.2,.41,"VG"],[.31,.31,"Ao"],[.12,.5,"Valve mitrale"],[.33,.6,"OG"],[.17,.8,"Ao desc."],[-.36,.7,"Péricarde"],...(p==1?[[-.1,.6,"Épanchement"]]:[])],
 mes:"CCVG : juste sous la valve aortique, bord interne à bord interne, en systole (≈ 2 cm) → débit cardiaque"},
{id:"pspa",g:"Cœur",n:"Parasternale petit axe",x:112,y:108,a:45,pr:"p",dep:16,mk:"R",hint:"Même fenêtre, tourner de 90° : marqueur vers l'épaule gauche (convention cardio : repère à droite de l'écran)",
 pat:["Normal","VD dilaté (septum aplati, VG en D)","Hypovolémie"],
 draw(t,p){const hr=p==2?122:75,c=card(t,hr),ef=p==2?.65:.3;R(-.6,0,1.2,.07,T2);
  if(p==1){E(-.06,.25,.32,.13,-.15,F0)}else E(-.08,.26,.22,.07*(1-.3*c.s),-.35,F0);
  const yy=p==1?.5:.46;E(.02,yy,.21,p==1?.17:.21,0,T3);
  if(p==1){const r=.13*(1-.25*c.s),a=250*Math.PI/180,h=58*Math.PI/180;C.beginPath();C.arc(.03,yy+.02,r,a+h,a-h+TAU);C.closePath();C.fillStyle=F0;C.fill()}else E(.02,yy,.14*(1-ef*c.s),.14*(1-ef*c.s),0,F0);
  E(-.05,yy+.07,.025,.018,0,T3);E(.08,yy+.08,.025,.018,0,T3);
  ES(.02,yy,.27,.26,0,BR,.01,.05*Math.PI,.95*Math.PI)},
 lab:p=>[[-.12,p==1?.22:.24,"VD"],[.04,p==1?.55:.46,p==1?"VG en D":"VG"],[.1,p==1?.66:.56,"Piliers"],...(p==1?[[-.2,.42,"Septum aplati"]]:[])],mes:"Forme du VG : rond (normal) ou en D (septum aplati = surcharge VD)"},
{id:"a4c",g:"Cœur",n:"Apicale 4 cavités",x:138,y:140,a:90,pr:"p",dep:16,mk:"R",hint:"Choc de pointe (5e EIC, ligne axillaire antérieure), marqueur vers la gauche du patient (convention cardio : repère à droite, VG à droite de l'écran)",
 pat:["Normal","VD dilaté (cœur pulmonaire aigu)","Épanchement péricardique","FEVG effondrée (VG dilaté)"],
 draw(t,p){const hr=p==1?108:75,c=card(t,hr),ef=p==3?.05:.28;const vd=p==1,lv=p==3,b=.02*c.s;
  if(p==2){E(0,.48,.37,.42,0,F0);E(0,.48,.31,.36,0,T1)}
  E(.11,.36,lv?.14:vd?.08:.1,(lv?.28:.25)*(1-ef*c.s*.6),-.22,F0);
  E(-.12,.4,vd?.16:.075,(vd?.27:.2)*(1-.25*c.s),.3,F0);
  E(.14,.73-b,.1,.085*(1+.15*c.s),0,F0);E(-.14,.73-b,vd?.13:.09,vd?.11:.085,0,F0);
  const o=1-c.s;L(.04,.6-b,.1+.02*c.s,.52+.08*c.s,.007,BR);L(.24,.6-b,.18-.02*c.s,.52+.08*c.s,.007,BR);
  L(-.04,.6-b,-.08,.52+.08*c.s,.007,BR);L(-.23,.62-b,-.17,.53+.08*c.s,.007,BR);
  if(st.sub==1){E(.03,.6,.035,.12,.15,F0);L(-.01,.56,.05,.56,.006,"#3cc3b6");L(-.01,.6,.05,.6,.006,"#3cc3b6")}
  if(st.sub==0&&st.trace)L(-.23,.12,-.23,.95,.004,"#3cc3b6");
  ES(0,.48,p==2?.37:.32,p==2?.42:.37,0,BR,.01,.05*Math.PI,1*Math.PI)},
 lab:p=>[[-.13,.4,"VD"],[.12,.36,"VG"],[-.14,.73,"OD"],[.14,.73,"OG"],[-.27,.6,"Anneau tric."],...(p==2?[[.3,.6,"Épanchement"]]:[])],
 tr:p=>st.sub==1?{k:"pw",nm:"Doppler pulsé CCVG (ITV)",vmax:160,base:.12,hr:[75,108,75,75][p],f:x=>{x=x%(60/[75,108,75,75][p]);const et=[.3,.28,.3,.26][p],vp=[105,70,100,58][p];return x<et?-vp*Math.sin(Math.PI*x/et)**1.2:0}}:
  {k:"tm",nm:"TM anneau tricuspide (TAPSE)",dep:16,z:[5,12.5],snap:"c",hr:[75,108,75,75][p],walls:x=>{const c=card(x,[75,108,75,75][p]),amp=[2.2,1.2,2.1,1.9][p];return[[5.5,.4,"#555"],[9.4-amp*c.s,.25,"#ddd"],[11.2-amp*c.s*.9,.5,"#666"]]}},
 sub:["4 cavités + TM (TAPSE)","5 cavités + Doppler (ITV)"],mes:"TAPSE : du point bas au point haut de la courbe TM · ITV : tracer l'enveloppe"},
{id:"sc4c",g:"Cœur",n:"Sous-costale 4 cavités",x:104,y:158,a:90,pr:"p",dep:18,mk:"R",hint:"Sous la xiphoïde, sonde à plat, marqueur vers la gauche du patient (convention cardio : repère à droite de l'écran)",
 pat:["Normal","Tamponnade","Hypovolémie","ACR : activité cardiaque organisée","ACR : pas d'activité cardiaque","ACR : VD dilaté"],
 draw(t,p){const hr=[75,122,122,36,60,34][p],c=card(t,hr),ph=c.ph,mv=p==4?0:1,ef=[.3,.3,.6,.1,0,.04][p];E(-.05,.12,.7,.24,.05,T2);
  if(p==1){E(.02,.48,.5,.22,-.08,F0);E(.02,.48,.42,.15,-.08,T1)}
  /* tamponnade : VD collabé en protodiastole, OD en télédiastole / début de systole */
  const rvE=ph>.35&&ph<.65?Math.sin((ph-.35)/.3*Math.PI):0,raL=ph>.85?Math.sin((ph-.85)/.3*Math.PI):ph<.15?Math.sin((ph+.15)/.3*Math.PI):0;
  const rvc=p==1?(1-.75*rvE):1-.3*c.s*mv*(p==5?.2:1),rac=p==1?(1-.8*raL):1+.12*c.s*mv;
  E(.05,.38,p==5?.34:.3,(p==5?.12:.055)*rvc*(p==2?.6:1),-.08,F0);E(.1,p==5?.53:.51,p==5?.22:.28,(p==5?.05:.075)*(1-ef*c.s),-.08,F0);
  E(-.28,.45,p==5?.13:.1,(p==5?.09:.07)*rac,0,F0);E(-.12,.6,.1,.055,0,F0);
  ES(.02,.48,p==1?.5:.43,p==1?.22:.16,-.08,BR,.01)},
 lab:p=>[[-.1,.12,"Foie"],[.05,.37,"VD"],[.12,.52,"VG"],[-.28,.45,"OD"],[-.12,.61,"OG"],...(p==1?[[.3,.66,"Épanchement"]]:[])],mes:"Tamponnade : collapsus de l'OD en télédiastole / début de systole, du VD en protodiastole · ACR : pause < 10 s"},
{id:"vci",g:"Cœur",n:"Veine cave inférieure",x:96,y:160,a:0,pr:"p",dep:16,hint:"Sous-xiphoïde un peu à droite, coupe longitudinale, marqueur vers la tête (convention radio : repère à gauche, tête à gauche de l'écran)",
 pat:["Normale","Pléthorique","Plate / collabée"],
 draw(t,p){const[D,k]=[[1.9,.55],[2.6,.07],[.95,.8]][p],r=resp(t),d=D*(1-k*r)/16;R(-.6,.05,1.2,.8,T2);
  E(-.28,.36,.1,.09,0,F0);R(-.22,.38-d/2,.75,d,F0);L(-.22,.38-d/2,.55,.38-d/2,.006,"#999");L(-.22,.38+d/2,.55,.38+d/2,.006,"#999");
  C.save();C.translate(.05,.37);C.rotate(-.7);R(0,-.018,.3,.036,F0);C.restore();
  if(st.trace)L(.15,.1,.15,.8,.004,"#3cc3b6")},
 lab:()=>[[-.28,.36,"OD"],[.3,.31,"VCI"],[.25,.18,"VSH"],[-.12,.15,"Foie"]],
 tr:p=>({k:"tm",nm:"TM de la VCI",dep:16,z:[3.5,8.5],snap:"e",hr:14,walls:x=>{const[D,k]=[[1.9,.55],[2.6,.07],[.95,.8]][p],d=D*(1-k*resp(x));return[[6.08-d/2,.08,"#bbb"],[6.08+d/2,.08,"#bbb"],[6.08,d,"#000"]]}}),
 mes:"Mesurer le diamètre max (expiration) puis min (inspiration) sur le TM"},
...[["psd","Poumon antérieur supérieur D",78,92],["psg","Poumon antérieur supérieur G",122,90],["pid","Poumon antérieur inférieur D",70,132],["pig","Poumon antérieur inférieur G",126,120]].map(([id,n,x,y])=>({id,g:"Poumon",n,x,y,a:0,pr:"l",dep:6,hint:"Coupe longitudinale entre 2 côtes, marqueur vers la tête (signe de la chauve-souris)",
 pat:["Normal (glissement + lignes A)","Lignes B (syndrome interstitiel)","Pneumothorax","Point poumon"],
 draw(t,p){lungAnt(t,p)},lab:p=>[[-.25,.14,"Côte"],[.25,.14,"Côte"],[0,.24,"Plèvre"],...(p!=1?[[.12,.56,"Ligne A"]]:[[.1,.6,"Lignes B"]]),...(p==2?[[0,.35,"Pas de glissement"]]:[]),...(p==3?[[-.12,.35,"Glisse"],[.12,.43,"Ne glisse pas"]]:[])],
 tr:p=>({k:"lung",nm:"TM pleural",dep:6,p}),mes:"TM : bord de mer (glissement) ou code-barres (absence)"})),
...[["plapsd","PLAPS droit",46,168],["plapsg","PLAPS gauche",155,160]].map(([id,n,x,y])=>({id,g:"Poumon",n,x,y,a:0,pr:"c",dep:14,hint:"Ligne axillaire postérieure, au-dessus du diaphragme, marqueur vers la tête",
 pat:["Normal (rideau)","Épanchement pleural","Consolidation (pneumonie)"],
 draw(t,p){plaps(t,p)},lab:p=>[[.3,.5,id=="plapsd"?"Foie":"Rate"],[.03,.3,"Diaphragme"],...(p==1?[[-.25,.42,"Épanchement"],[-.33,.6,"Poumon"],[-.25,.8,"Colonne"]]:p==2?[[-.25,.45,"Consolidation"]]:[[-.25,.4,"Air (rideau)"]])],
 tr:p=>({k:"plaps",nm:"TM pleural",dep:14,p}),mes:"Épanchement : signe de la sinusoïde en TM"})),
{id:"morison",g:"Abdo",n:"Hépato-rénal (Morison) / rein D",x:50,y:186,a:0,pr:"c",dep:16,hint:"Ligne axillaire moyenne droite, 9e-11e EIC, marqueur vers la tête",
 pat:["Normal","Épanchement (hémopéritoine)","Hydronéphrose"],
 draw(t,p){const r=resp(t)*.02;C.save();C.translate(0,r);E(-.15,.36,.52,.38,.35,T2);ES(-.03,.58,.34,.42,0,BR,.014,Math.PI*1.02,Math.PI*1.32);
  if(p==1){ES(.17,.6,.28,.14,-.35,F0,.04,3.4,6.1);P([[.3,.36],[.42,.44],[.33,.47]],F0)}
  E(.17,.6,.25,.11,-.35,"#474747");ES(.17,.6,.25,.11,-.35,BR,.009);E(.17,.6,.14,.045,-.35,"#9a9a9a");
  if(p==2){E(.17,.6,.1,.035,-.35,F0);[[.05,.62],[.25,.53],[.28,.6],[.08,.68]].forEach(([x,y])=>E(x,y,.03,.022,0,F0))}
  C.restore()},
 lab:p=>[[-.02,.3,"Foie"],[.17,.6,"Rein D"],[-.3,.46,"Diaphragme"],...(p==1?[[.36,.38,"Épanchement"]]:p==2?[[.2,.48,"Cavités dilatées"]]:[])],mes:"Regarder la pointe du foie et l'espace hépato-rénal"},
{id:"spleno",g:"Abdo",n:"Spléno-rénal",x:150,y:176,a:0,pr:"c",dep:16,hint:"Ligne axillaire postérieure gauche, plus haut et plus en arrière que Morison",
 pat:["Normal","Épanchement"],
 draw(t,p){E(-.18,.35,.3,.22,.4,T2);ES(-.03,.56,.33,.4,0,BR,.014,Math.PI*1.02,Math.PI*1.32);if(p==1){P([[-.05,.45],[.1,.42],[.02,.52]],F0);ES(-.2,.34,.31,.23,.4,F0,.03,1.9,2.5)}
  E(.12,.6,.23,.1,-.3,"#474747");ES(.12,.6,.23,.1,-.3,BR,.009);E(.12,.6,.13,.04,-.3,"#9a9a9a")},
 lab:p=>[[-.12,.3,"Rate"],[.12,.66,"Rein G"],[-.3,.46,"Diaphragme"],...(p==1?[[.12,.42,"Épanchement"]]:[])],mes:"Le liquide s'accumule d'abord sous le diaphragme"},
{id:"pelvis",g:"Abdo",n:"Pelvis transverse",x:100,y:282,a:270,pr:"c",dep:16,hint:"Sus-pubien, coupe transversale, marqueur vers la droite du patient",
 pat:["Normal","Épanchement rétro-vésical / Douglas"],
 draw(t,p){P([[-.28,.22],[.28,.22],[.32,.45],[0,.55],[-.32,.45]],F0);ES(0,.38,.31,.17,0,BR,.008);E(0,.66,.18,.1,0,T3);if(p==1){P([[-.2,.6],[0,.76],[.2,.6],[.12,.68],[0,.72],[-.12,.68]],F0)}},
 lab:p=>[[0,.36,"Vessie"],[0,.66,"Utérus / prostate"],...(p==1?[[.26,.8,"Épanchement"]]:[])],mes:"Vessie pleine indispensable"},
{id:"aorte",g:"Abdo",n:"Aorte abdominale (transverse)",x:100,y:182,a:270,pr:"c",dep:16,hint:"Épigastre, coupe transversale, marqueur vers la droite du patient, appuyer pour chasser les gaz",
 pat:["Normale","Anévrisme (AAA)"],
 draw(t,p){E(-.25,.18,.3,.15,.2,T2);E(0,.84,.15,.08,0,BR);R(-.15,.85,.3,.2,F0);
  const D=p?5.6:1.9,r=D/32,c=card(t,70);E(-.18,.6,.07,.035*(1-.2*c.s),0,F0);
  E(.06,.62-r,.02,.02,0,F0);ES(.06,.62-r,.03,.03,0,BR,.01);
  E(.06,.64,r*(1+.03*c.s),r*(1+.03*c.s),0,p?"#4a4a4a":F0);if(p)E(.08,.62,r*.62,r*.6,0,F0);ES(.06,.64,r,r,0,BR,.008)},
 lab:p=>[[.06,.64,"Aorte"],[-.18,.6,"VCI"],[0,.85,"Vertèbre"],[.06,p?.42:.5,"AMS"],[-.25,.18,"Foie"]],mes:"Diamètre externe-externe (normal < 3 cm)"},
{id:"vb",g:"Abdo",n:"Vésicule biliaire",x:78,y:172,a:0,pr:"c",dep:16,hint:"Sous le rebord costal droit, ligne médio-claviculaire, sonde oblique",
 pat:["Normale","Lithiase","Cholécystite aiguë"],
 draw(t,p){R(-.6,.05,1.2,.8,T2);if(p==2)ES(0,.42,.2,.095,.3,F0,.02);if(p==2){E(0,.42,.2,.095,.3,"#7a7a7a");E(0,.42,.16,.06,.3,F0)}else{E(0,.42,.18,.075,.3,F0);ES(0,.42,.18,.075,.3,"#aaa",.006)}
  if(p){E(.1,.47,.035,.022,.3,BR);R(.075,.48,.05,.6,"rgba(0,0,0,.85)");E(.03,.47,.02,.015,.3,BR);R(.015,.475,.03,.6,"rgba(0,0,0,.8)")}},
 lab:p=>[[-.05,.4,"Vésicule"],[-.3,.2,"Foie"],...(p?[[.18,.55,"Calcul + cône d'ombre"]]:[]),...(p==2?[[-.24,.3,"Paroi épaissie"]]:[])],mes:"Paroi > 3 mm = anormale (mesurer la paroi antérieure)"},
{id:"foie",g:"Abdo",n:"Foie : Doppler VSH / porte (VExUS)",x:56,y:150,a:0,pr:"c",dep:16,hint:"Intercostal droit, ligne axillaire antérieure, porte et veines sus-hépatiques",
 pat:["Normal (VExUS 0-1)","Congestion modérée (VExUS 2 : 1 flux sévère)","Congestion sévère (VExUS 3 : ≥ 2 flux sévères)"],
 draw(t,p){R(-.6,.05,1.2,.85,T2);C.save();C.translate(-.05,.5);C.rotate(-.3);R(-.3,-.03,.6,.06,F0);L(-.3,-.032,.3,-.032,.008,BR);L(-.3,.032,.3,.032,.008,BR);C.restore();
  C.save();C.translate(.2,.25);C.rotate(.9);R(0,-.022,.35,.044,F0);C.restore();E(.2,.25,.06,.05,0,F0);
  if(st.trace){const g=st.sub?[-.05,.5]:[.32,.4];L(g[0]-.03,g[1],g[0]+.03,g[1],.006,"#3cc3b6")}},
 lab:()=>[[-.05,.42,"Tronc porte"],[.3,.3,"VSH"],[.2,.2,"VCI"]],sub:["Veine sus-hépatique","Veine porte"],
 tr:p=>st.sub==0?{k:"pw",nm:"Doppler VSH",vmax:80,base:.45,hr:85,f:x=>{const c=(x*85/60)%1;const S=[-40,-18,30][p],D=[-22,-30,-35][p];return c<.08?12*Math.sin(c/.08*Math.PI):c<.4?S*Math.sin((c-.08)/.32*Math.PI):c<.45?4:c<.75?D*Math.sin((c-.45)/.3*Math.PI):0}}:
  {k:"pw",nm:"Doppler porte",vmax:60,base:.8,hr:85,f:x=>{const c=(x*85/60)%1,m=[22,18,12][p],a=[2,7,16][p];return m+a*Math.cos(TAU*c)}},
 mes:"Porte : pulsatilité = (Vmax − Vmin) / Vmax · VSH : comparer S et D (ECG simultané en vrai)"},
{id:"onsd",g:"Neuro",n:"Nerf optique (DGNO)",x:96,y:29,a:null,pr:"l",dep:4,hint:"Sonde linéaire posée sans appuyer sur la paupière fermée, avec beaucoup de gel, coupe transversale puis sagittale",
 pat:["Normal","HTIC (gaine dilatée)"],
 draw(t,p){R(-.6,0,1.2,1,T2);R(-.6,0,1.2,.06,"#4a4a4a");E(0,.42,.3,.3,0,F0);ES(0,.42,.3,.3,0,"#8a8a8a",.012);
  ES(0,.2,.12,.05,0,BR,.01,Math.PI,TAU);ES(0,.2,.12,.03,0,"#9a9a9a",.006,0,Math.PI);
  const w=p==1?.06:.038;R(-w-.022,.72,.022,.3,"#9c9c9c");R(w,.72,.022,.3,"#9c9c9c");R(-w,.72,2*w,.3,"#1c1c1c");R(-.018,.72,.036,.3,"#5a5a5a");
  if(st.meas){L(-.25,.795,.25,.795,.003,"#3cc3b6")}},
 lab:p=>[[0,.42,"Globe (anéchogène)"],[0,.17,"Cristallin"],[.2,.86,"Gaine du nerf optique"],[0,1,"Nerf optique"]],
 mes:"DGNO : mesurer le diamètre de la gaine 3 mm en arrière du globe (repère turquoise), perpendiculaire au nerf ; faire la moyenne de 2 coupes par œil. Au-delà d'environ 5,8 mm chez l'adulte : HTIC probable (seuil 5,7-6 mm selon les études)"},
{id:"dtc",g:"Neuro",n:"Doppler transcrânien (ACM)",x:77,y:36,a:null,pr:"p",dep:15,hint:"Fenêtre temporale, au-dessus de l'arcade zygomatique, devant l'oreille",
 pat:["Normal","HTIC","Vasospasme","Arrêt circulatoire cérébral"],
 draw(t,p){E(0,.5,.6,.5,0,"#1d1d1d");ES(0,1.02,.5,.08,0,BR,.02,Math.PI,TAU);P([[-.08,.48],[0,.44],[.08,.48],[.06,.58],[0,.55],[-.06,.58]],"#2a2a2a");
  const c=card(t,p==3?60:75),a=.5+.5*c.s;C.globalAlpha=p==3?.35:.85;E(-.02,.33,.13,.025,-.15,`rgba(220,40,40,${a})`);E(-.12,.38,.05,.02,-.6,`rgba(60,90,230,${.6*a})`);C.globalAlpha=1;
  if(st.trace)L(-.02,.31,-.02,.36,.006,"#3cc3b6")},
 lab:()=>[[-.02,.29,"ACM (rouge = vers la sonde)"],[0,.52,"Mésencéphale"],[0,.9,"Os temporal opposé"]],
 tr:p=>({k:"pw",nm:"Doppler ACM",vmax:250,base:.88,hr:p==3?60:75,f:x=>{const c=(x*(p==3?60:75)/60)%1,vs=[100,115,210,60][p],vd=[45,14,115,-25][p];if(p==3)return c<.15?vs*Math.sin(c/.15*Math.PI):c<.4?vd*Math.sin((c-.15)/.25*Math.PI):0;return c<.12?vd+(vs-vd)*Math.sin(c/.12*Math.PI/2):c<.25?vs-(vs-vd)*.55*((c-.12)/.13):vd+(vs-vd)*.45*Math.max(0,1-(c-.25)/.75)}}),
 mes:"Placer Vs (pic) et Vd (fin de diastole) → Vm et IP de Gosling"},
{id:"tvp",g:"Vasculaire",n:"TVP : compression veineuse",x:74,y:292,a:270,pr:"l",dep:4,hint:"Pli inguinal droit, coupe transversale, marqueur vers la droite du patient ; la sonde comprime puis relâche",
 pat:["Veine compressible (pas de TVP)","Veine incompressible (TVP)"],sub:["Fémorale commune","Poplitée"],
 draw(t,p){R(-.6,0,1.2,1,T2);R(-.6,0,1.2,.1,"#4a4a4a");const cy=(t%4)/4,cp=cy<.25?0:cy<.4?(cy-.25)/.15:cy<.7?1:cy<.85?1-(cy-.7)/.15:0,c=card(t,70),pop=st.sub==1;
  const ax=pop?0:-.12,ay=pop?.6:.48,vx=pop?0:.12,vy=pop?.36:.5,vr=pop?.09:.11,ar=.065*(1+.06*c.s);
  E(ax,ay,ar,ar*(1-.12*cp),0,F0);ES(ax,ay,ar,ar*(1-.12*cp),0,BR,.012);
  const k=p==0?1-.96*cp:1-.08*cp;E(vx,vy,vr,vr*.8*k,0,p==1?"#4d4d4d":F0);ES(vx,vy,vr,vr*.8*k,0,"#9a9a9a",.008);
  if(p==1)for(let i=0;i<9;i++)E(vx-.06+(i%3)*.06,vy-.03+((i/3|0))*.03*k,.012,.007,0,"#7a7a7a");
  if(cp>.05){C.globalAlpha=.85;P([[-.05,.015],[.05,.015],[0,.075]],"#ffd400");C.globalAlpha=1}},
 lab:p=>st.sub==1?[[0,.36,"Veine poplitée"],[0,.6+.0,"Artère poplitée"],...(p==1?[[.25,.28,"Thrombus"]]:[])]:[[-.12,.4-.0,"Artère fém."],[.17,.64,"Veine fém. commune"],...(p==1?[[.25,.38,"Thrombus"]]:[])],
 mes:"Compression : la veine normale s'écrase complètement (parois jointives) ; l'artère reste ronde. Poplitée : creux poplité, genou fléchi"}
];
function lungAnt(t,p){R(-.6,0,1.2,.25,"#4a4a4a");[.06,.11,.16].forEach(y=>L(-.6,y,.6,y,.005,"#888"));
 R(-.6,.25,1.2,.8,"#2b2b2b");[-.25,.25].forEach(x=>{ES(x,.24,.07,.045,0,BR,.014,Math.PI,TAU);R(x-.06,.24,.12,.8,"#000")});
 const sl=p==0||p==1||p==3,off=sl?.012*Math.sin(t*TAU*14/60):0,bx=p==3?.02+.05*Math.sin(t*TAU*14/60):1;
 L(-.19,.28,.19,.28,.012,BR);if(sl)for(let i=0;i<8;i++){const x=-.18+i*.047;if(x+.02<bx)L(x+off,.282,x+.02+off,.282,.006,"#fff")}
 if(p==3&&labOn()){C.globalAlpha=.6;L(bx,.27,bx,.3,.004,"#ffd400");C.globalAlpha=1}
 if(p!=1){C.globalAlpha=.55;L(-.19,.56,.19,.56,.01,"#bbb");C.globalAlpha=.3;L(-.19,.84,.19,.84,.01,"#bbb");C.globalAlpha=1}
 else[-.13,-.04,.05,.14].forEach(x=>{const xx=x+off*2;const g=C.createLinearGradient(0,.28,0,1);g.addColorStop(0,"rgba(240,240,240,.95)");g.addColorStop(1,"rgba(200,200,200,.5)");P([[xx-.012,.28],[xx+.012,.28],[xx+.02,1],[xx-.02,1]],g)})}
function plaps(t,p){const r=resp(t),dx=.04*r;R(.02+dx,0,.7,1,T2);ES(.25+dx,.5,.25,.48,0,BR,.014,Math.PI*.55,Math.PI*1.45);
 if(p==0){R(-.6,0,.6+dx,1,"#3b3b3b");C.globalAlpha=.3;E(-.25,.5,.25,.3,0,"#666");C.globalAlpha=1}
 if(p==1){R(-.6,0,.6+dx,1,F0);E(-.33+.03*Math.sin(t*2),.6,.17,.07,.3+.1*Math.sin(t*2),T2);for(let i=0;i<4;i++)E(-.1-i*.1,.9,.035,.02,0,BR)}
 if(p==2){R(-.6,0,.6+dx,1,"#4c4c4c");for(let i=0;i<14;i++){const a=i*2.3,x=-.45+((i*.071+.02*Math.sin(t*1.8+a))%.42),y=.15+((i*.13)%.7);E(x,y,.012,.006,0,BR)}}}

/* ---------- bruit / speckle ---------- */
function mkNoise(){const n=document.createElement("canvas");n.width=n.height=256;const g=n.getContext("2d"),im=g.createImageData(256,256);let prev=128;
 for(let i=0;i<256*256;i++){const v=Math.random()<.5?prev:90+Math.random()*165;prev=(prev*.4+v*.6);im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=prev;im.data[i*4+3]=255}g.putImageData(im,0,0);return n}

/* ---------- géométrie ---------- */
function geo(pr){const s=H*.94;return{s,ox:W/2,oy:pr=="l"?4:6,pr}}
function clip(g){const{s,ox,oy,pr}=g;C.beginPath();if(pr=="l"){C.rect(ox-.32*s,oy,.64*s,s)}else{const a=pr=="p"?.7:.62,ry=pr=="c"?-.12*s:0;C.moveTo(ox,oy+ry);C.arc(ox,oy+ry,s*(pr=="c"?1.08:1),Math.PI/2-a,Math.PI/2+a);C.closePath();}C.clip()}
function best(){const ez=st.easy&&!st.fixed,RD=ez?20:14,K=ez?8:4,RA=ez?95:70;let b=null,bq=0;for(const v of V){const d=Math.hypot(st.x-v.x,st.y-v.y);if(d>RD)continue;const qp=d<=K?1:1-(d-K)/(RD-K);let qa=1;if(v.a!=null){let da=Math.abs(((st.a-v.a)%360+540)%360-180);qa=cl(1-da/RA,0,1)}const q=qp*qa;if(q>bq){bq=q;b=v}}return{v:b,q:bq}}

/* ---------- rendu image ---------- */
/* boucle suspendue quand une fiche recouvre le simulateur ou que l'onglet est caché (batterie) */
const covered=()=>document.hidden||!!document.querySelector("#sheet.open");
function wake(){if(st.sleep&&cv&&document.body.contains(cv)&&!covered()){st.sleep=false;st.run=true;requestAnimationFrame(frame)}}
document.addEventListener("visibilitychange",wake);{const sh=document.getElementById("sheet");if(sh&&window.MutationObserver)new MutationObserver(wake).observe(sh,{attributes:true,attributeFilter:["class"]})}
function frame(now){if(!st.run)return;if(!document.body.contains(cv)){st.run=false;return}if(covered()){st.run=false;st.sleep=true;return}
 const t=(now-st.t0)/1000,{v,q}=best();if(v!==st.v){st.v=v;st.pts=[];st.tpts=[];st.vtiPts=[];st.sub=0;if(st.fixed)st.p=st.fixed.p;else if(st.mode=="libre")st.p=0;else if(st.goal&&v&&v.id==st.goal.v)st.p=st.goal.p;else st.p=v?ri(v.pat.length):0;ui()}
 st.q=q;C=cx;C.setTransform(dpr,0,0,dpr,0,0);C.fillStyle="#000";C.fillRect(0,0,W,H);
 const pr=v?v.pr:"p",g=geo(pr);C.save();clip(g);C.fillStyle="#2a2a2a";C.fillRect(0,0,W,H);
 if(v&&q>.12){C.save();const sh=(1-q)*.25;C.translate(g.ox+sh*g.s*Math.sin(st.a/40),g.oy);C.scale(g.s,g.s);C.fillStyle=T1;C.fillRect(-.7,0,1.4,1.1);v.draw(t,st.p);C.restore()}
 C.globalCompositeOperation="multiply";C.save();C.translate((now/90|0)%7*3,(now/130|0)%5*2);C.fillStyle=C.createPattern(noise,"repeat");C.fillRect(-30,-30,W+60,H+60);C.restore();C.globalCompositeOperation="source-over";
 const gr=C.createLinearGradient(0,g.oy,0,g.oy+g.s);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(0,0,0,.45)");C.fillStyle=gr;C.fillRect(0,0,W,H);
 if(q<.9){C.fillStyle=`rgba(0,0,0,${cl((1-q)*1.1,0,.92)})`;for(let i=0;i<3;i++){const x=g.ox+(i-1)*g.s*.38+((st.x*3+st.y)%40-20);C.fillRect(x-g.s*.07,g.oy,g.s*.12,g.s)}C.fillStyle=`rgba(40,40,40,${cl((1-q)*.6,0,.6)})`;C.fillRect(0,0,W,H)}
 C.restore();
 C.fillStyle="#8fa3a8";C.font="11px system-ui";const dep=v?v.dep:16;for(let i=0;i<=dep;i+=2){const y=g.oy+i/dep*g.s;C.fillRect(W-14,y,6,1);if(i%4==0)C.fillText(i,W-30,y+4)}
 const mR=v&&v.mk=="R";C.fillStyle="#e4002b";C.beginPath();C.arc(pr=="l"?g.ox+(mR?.3:-.3)*g.s:g.ox+(mR?.42:-.42)*g.s,g.oy+10,4,0,TAU);C.fill();
 if(v&&q>.55&&labOn()){C.font="600 12px system-ui";C.textAlign="center";for(const[x,y,tx]of v.lab(st.p)){const px=g.ox+x*g.s,py=g.oy+y*g.s;C.fillStyle="rgba(0,0,0,.55)";const w=C.measureText(tx).width+8;C.fillRect(px-w/2,py-9,w,16);C.fillStyle="#7ff0e4";C.fillText(tx,px,py+3)}C.textAlign="start"}
 if(!v||q<=.12){C.fillStyle="#8fa3a8";C.font="13px system-ui";C.textAlign="center";C.fillText("Pas de fenêtre acoustique : déplace la sonde",W/2,H/2);C.textAlign="start"}
 for(const[i,pt]of st.pts.entries()){C.strokeStyle="#ffd400";C.lineWidth=1.5;C.beginPath();C.moveTo(pt.x-6,pt.y);C.lineTo(pt.x+6,pt.y);C.moveTo(pt.x,pt.y-6);C.lineTo(pt.x,pt.y+6);C.stroke();if(i==1){C.setLineDash([4,3]);C.beginPath();C.moveTo(st.pts[0].x,st.pts[0].y);C.lineTo(pt.x,pt.y);C.stroke();C.setLineDash([])}}
 drawTrace(t,v);qualUI(q,v);requestAnimationFrame(frame)}

/* ---------- traces TM / Doppler ---------- */
const rg=tr=>st.zoom&&tr.z?tr.z:[0,tr.dep];
function drawTrace(t,v){const box=root.querySelector("#trbox");const tr=v&&v.tr&&st.trace&&st.q>.55?v.tr(st.p):null;const was=box.hidden;box.hidden=!tr;if(!tr)return;if(was)requestAnimationFrame(()=>box.scrollIntoView({block:"nearest",behavior:"smooth"}));
 const th=Math.round(tv.clientWidth*(st.zoom&&tr.z?.62:.42));if(!tv.clientWidth)return;if(TW!==tv.clientWidth||TH!==th){TW=tv.clientWidth;TH=th;tv.width=TW*dpr;tv.height=TH*dpr;tv.style.height=TH+"px";traceKey=""}
 const key=v.id+st.p+st.sub+st.zoom;if(key!==traceKey){traceKey=key;traceImg=renderTrace(tr);root.querySelector("#trnm").textContent=tr.nm+(st.zoom&&tr.z?` · loupe ${String(tr.z[0]).replace(".",",")}-${String(tr.z[1]).replace(".",",")} cm`:"")}
 const g=tx;g.setTransform(dpr,0,0,dpr,0,0);g.drawImage(traceImg,0,0,TW,TH);const dur=4,sw=(t%dur)/dur*TW;g.fillStyle="#000";g.fillRect(sw,0,10,TH);g.fillStyle="#3cc3b6";g.fillRect(sw,0,2,TH);
 g.font="11px system-ui";g.fillStyle="#8fa3a8";
 if(tr.k=="pw"){const y0=tr.base*TH;g.fillRect(0,y0,TW,1);for(let vv=-Math.floor(tr.vmax/50)*50;vv<=tr.vmax;vv+=50){const y=y0-vv/tr.vmax*TH*.85;if(y>8&&y<TH-4){g.fillRect(TW-10,y,6,1);g.fillText(vv,TW-36,y+4)}}}
 else{const[r0,r1]=rg(tr),stp=r1-r0>10?2:1;for(let d=Math.ceil(r0);d<=r1;d+=stp){const y=(d-r0)/(r1-r0)*TH;g.fillRect(TW-10,y,6,1);if((stp==1||d%4==0)&&y>6&&y<TH-2)g.fillText(d,TW-26,y+4)}}
 g.strokeStyle="#ffd400";g.lineWidth=1.5;for(const pt of st.tpts){g.beginPath();g.moveTo(pt.x-6,pt.y);g.lineTo(pt.x+6,pt.y);g.moveTo(pt.x,pt.y-6);g.lineTo(pt.x,pt.y+6);g.stroke()}
 if(st.vtiPts.length>1){g.strokeStyle="#ffd400";g.beginPath();st.vtiPts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke()}}
function renderTrace(tr){const c=document.createElement("canvas");c.width=TW*dpr;c.height=TH*dpr;const g=c.getContext("2d");g.scale(dpr,dpr);g.fillStyle="#000";g.fillRect(0,0,TW,TH);const dur=4;
 if(tr.k=="pw"){const y0=tr.base*TH,sc=TH*.85/tr.vmax;for(let x=0;x<TW;x++){const tt=x/TW*dur,vv=tr.f(tt);const y=y0-vv*sc;const n=Math.abs(y-y0);for(let k=0;k<n;k+=2){const fr=k/n;g.fillStyle=`rgba(255,255,255,${(.25+.75*Math.random()*fr)*.9})`;g.fillRect(x,vv>0?y0-k:y0+k,1,2)}}}
 else if(tr.k=="tm"){const[r0,r1]=rg(tr),sp=r1-r0;for(let x=0;x<TW;x++){const tt=x/TW*dur;g.fillStyle="#262626";g.fillRect(x,0,1,TH);for(const[d,w,col]of tr.walls(tt)){g.fillStyle=col;const y=(d-r0)/sp*TH,hh=Math.max(1.5,w/sp*TH);g.fillRect(x,y-hh/2,1,hh)}for(let k=0;k<20;k++){g.fillStyle=`rgba(255,255,255,${Math.random()*.25})`;g.fillRect(x,Math.random()*TH,1,2)}}}
 else{const pl=tr.k=="lung"?.28:.45;for(let x=0;x<TW;x++){const tt=x/TW*dur;for(let y=0;y<TH;y+=2){const yy=y/TH;let b;
   if(tr.k=="lung"){const sl=tr.p==0||tr.p==1||(tr.p==3&&Math.sin(tt*1.6)>0);b=yy<pl-.02?(Math.sin(yy*90)>.6?.5:.18):Math.abs(yy-pl)<.015?.95:sl?Math.random()*.45:(Math.sin(yy*70)>.7?.45:.12);if(tr.p==1&&yy>pl&&x%37<3)b=.85}
   else{const r=resp(tt),lung=.55-.12*r;b=tr.p==1?(Math.abs(yy-.2)<.015?.9:yy<lung-.02?.05:Math.abs(yy-lung)<.02?.8:Math.random()*.4):(Math.abs(yy-.2)<.015?.9:Math.random()*.35)}
   g.fillStyle=`rgba(255,255,255,${b})`;g.fillRect(x,y,1,2)}}}
 return c}

/* ---------- mesures ---------- */
function measText(){const v=st.v;if(!v)return"";const g=geo(v.pr);let out=[];
 if(st.pts.length==2){const[a,b]=st.pts,d=Math.hypot(a.x-b.x,a.y-b.y)/g.s*v.dep;out.push(`Distance : <b>${d.toFixed(2).replace(".",",")} cm</b>`+(v.id=="aorte"?(d>=3?" → anévrisme (≥ 3 cm)":" → normale (< 3 cm)"):v.id=="vb"?(d<=1?(d>.3?" → si c'est la paroi : épaissie (> 3 mm)":" → si c'est la paroi : normale (≤ 3 mm)"):""):v.id=="psga"?` → surface CCVG ${(Math.PI*(d/2)**2).toFixed(2).replace(".",",")} cm²`:""));if(v.id=="psga")st.lvot=d}
 if(st.pts.length==2&&v.id=="onsd"){const[a,b]=st.pts,mm=Math.hypot(a.x-b.x,a.y-b.y)/g.s*v.dep*10;out.push(`DGNO <b>${mm.toFixed(1).replace(".",",")} mm</b> → ${mm>5.8?"> 5,8 mm : HTIC probable (à confronter à la clinique et au scanner)":"≤ 5,8 mm : pas d'argument pour une HTIC"}`)}
 const tr=v.tr&&v.tr(st.p);
 if(tr&&st.tpts.length==2){const[a,b]=st.tpts,dt=Math.abs(a.x-b.x)/TW*4000;
  if(tr.k=="pw"){const y0=tr.base*TH,sc=TH*.85/tr.vmax,v1=(y0-a.y)/sc,v2=(y0-b.y)/sc;out.push(`V1 ${v1.toFixed(0)} cm/s · V2 ${v2.toFixed(0)} cm/s · Δt ${dt.toFixed(0)} ms`);
   if(v.id=="dtc"){const vs=Math.max(v1,v2),vd=Math.min(v1,v2),vm=(vs+2*vd)/3,ip=(vs-vd)/vm;out.push(`Vm <b>${vm.toFixed(0)} cm/s</b> · IP <b>${ip.toFixed(2).replace(".",",")}</b> → ${vd<0?"flux diastolique inversé : arrêt circulatoire":ip>1.4||vd<20?"IP > 1,4 / Vd < 20 : HTIC probable":vm>120?"Vm > 120 : vasospasme ou hyperdébit (indice de Lindegaard > 3 = vasospasme)":"normal (IP 0,6-1,1)"}`)}
   if(v.id=="foie"&&st.sub==1){const mx=Math.max(v1,v2),mn=Math.min(v1,v2),pi=(mx-mn)/mx*100;out.push(`Pulsatilité porte <b>${pi.toFixed(0)} %</b> → ${pi>=50?"anomalie sévère (≥ 50 %)":pi>=30?"anomalie légère (30-49 %)":"normale (< 30 %)"}`)}}
  else{const[r0,r1]=rg(tr),d=Math.abs(a.y-b.y)/TH*(r1-r0);out.push(`Δ <b>${(d*10).toFixed(1).replace(".",",")} mm</b> · Δt ${dt.toFixed(0)} ms`);
   if(v.id=="a4c")out.push(`TAPSE ${(d*10).toFixed(0)} mm → ${d*10<17?"< 17 mm : dysfonction VD":"normal (≥ 17 mm)"}`);
   if(v.id=="vci"&&st.tpts.length<4)out.push("Place maintenant 2 points sur le diamètre minimal (inspiration)")}}
 else if(tr&&tr.k=="tm"&&st.meas&&st.tpts.length<2)out.push(v.id=="vci"?"Touche le TM : 2 points sur le diamètre max (expiration), puis 2 sur le min. Les points s'aimantent aux parois.":"Touche le TM : point bas puis point haut de la courbe de l'anneau. Les points s'aimantent à la courbe.")
 if(st.vtiPts.length>5&&tr&&tr.k=="pw"){const y0=tr.base*TH,sc=TH*.85/tr.vmax;const pts=[...st.vtiPts].sort((a,b)=>a.x-b.x);let s=0;for(let i=1;i<pts.length;i++){const dt=(pts[i].x-pts[i-1].x)/TW*4,va=Math.abs((y0-pts[i].y)/sc),vb=Math.abs((y0-pts[i-1].y)/sc);s+=(va+vb)/2*dt}
  const D=st.lvot||2,hr=tr.hr,vs=s*Math.PI*(D/2)**2,dc=vs*hr/1000;out.push(`ITV <b>${s.toFixed(1).replace(".",",")} cm</b> (normal 18-22) · VES ${vs.toFixed(0)} mL · DC <b>${dc.toFixed(1).replace(".",",")} L/min</b> (CCVG ${D.toFixed(1).replace(".",",")} cm, FC ${hr})`+(st.lvot?"":`<br><b style="color:#f0a040">⚠ CCVG non mesurée : 2,0 cm par défaut.</b> Mesure-la en parasternale grand axe pour un VES et un débit fiables.`))}
 return out.join("<br>")}
function vciCalc(){const tr=st.v&&st.v.tr&&st.v.tr(st.p);if(!tr||st.v.id!="vci"||st.tpts.length<4)return"";const[r0,r1]=rg(tr),sp=r1-r0,d1=Math.abs(st.tpts[0].y-st.tpts[1].y)/TH*sp,d2=Math.abs(st.tpts[2].y-st.tpts[3].y)/TH*sp,mx=Math.max(d1,d2),mn=Math.min(d1,d2),ci=(mx-mn)/mx*100;
 return `<br>VCI max ${mx.toFixed(1).replace(".",",")} cm · min ${mn.toFixed(1).replace(".",",")} cm · collapsus <b>${ci.toFixed(0)} %</b> → ${mx<2.1&&ci>50?"POD basse (~3 mmHg)":mx>2.1&&ci<50?"POD élevée (~15 mmHg)":"POD intermédiaire (~8 mmHg)"}`}

/* ---------- UI ---------- */
const BODY=`<svg viewBox="0 0 200 320" id="body" aria-label="Patient, déplacer la sonde"><circle cx="100" cy="34" r="24" class="sk"/><path d="M90 57h20v12H90z" class="sk"/><path d="M42 74q58-14 116 0l6 40q-4 70-16 110l-6 72H58l-6-72Q40 184 36 114z" class="sk"/><path d="M100 76v74M100 150q-26 10-46 4M100 150q26 10 46 4" class="ln"/><path d="M60 92q40-8 80 0M58 108q42-8 84 0M60 124q40-8 80 0" class="ln" opacity=".5"/><circle cx="100" cy="214" r="2.5" class="ln"/><text x="22" y="72" class="lr">D</text><text x="171" y="72" class="lr">G</text><text x="100" y="314" class="lr2" text-anchor="middle">D = droite du patient (à gauche de l'écran)</text><g id="wins"></g><g id="probe"><rect x="-9" y="-4" width="18" height="8" rx="3" fill="#e4002b"/><circle cx="0" cy="-7" r="2.6" fill="#3cc3b6"/></g></svg>`;
/* direction du marqueur en clair (0° = vers la tête, sens horaire sur la silhouette) */
const DIRN=["la tête","l'épaule gauche du patient","la gauche du patient","la hanche gauche du patient","les pieds","la hanche droite du patient","la droite du patient","l'épaule droite du patient"];
const dirName=a=>DIRN[Math.round(((a%360)+360)%360/45)%8];
const BASE=["morison","spleno","pelvis","sc4c","psga","pspa","a4c","vci","psd","psg","pid","pig","plapsd","plapsg"];
const labOn=()=>st.lab&&(st.mode=="libre"||!!(st.goal&&st.goal.ok));
function mount(el,opt={}){root=el;if(st.fixed&&!opt.fixed)st.lab=true;st.fixed=opt.fixed||null;dpr=Math.min(2,devicePixelRatio||1);if(!noise)noise=mkNoise();
 st.easy=!!store.get("simeasy",false);if(!st.fixed&&!store.get("simguide",false))st.guide=true;
 el.innerHTML=`<style>
 .sim{display:grid;gap:10px;align-items:start;grid-template-columns:minmax(0,1fr);grid-template-areas:"scr" "goal" "side" "leg" "lft"}.scrw{grid-area:scr}.sim>#goal{grid-area:goal}.sim>.row2{grid-area:side}.sim>#wleg{grid-area:leg}.sim>.lft{grid-area:lft}
 .scr{position:relative;background:#000;border-radius:14px;overflow:hidden}.scr canvas{display:block;width:100%;touch-action:none}
 .scrh{position:absolute;left:10px;bottom:12px;right:40px;display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#cfd8da;pointer-events:none}.scrh b{color:#fff}.scrh #vn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.scrh #qv{white-space:nowrap;flex:none}
 .qb{height:5px;background:#22363b}.qb i{display:block;height:100%;background:#e4002b;transition:width .2s}
 .dirh{margin-top:6px;font-size:13px;line-height:1.35;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,#f0a040 18%,var(--card));border:1px solid color-mix(in srgb,#f0a040 45%,var(--line))}
 .row2{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr);gap:10px;align-items:start}
 #body{width:100%;height:auto;touch-action:none;background:var(--card);border:1px solid var(--line);border-radius:14px}#body .sk{fill:color-mix(in srgb,var(--mut) 18%,transparent);stroke:var(--mut);stroke-width:1.2}#body .ln{fill:none;stroke:var(--mut);stroke-width:.8}
 #body .lr{font:700 13px system-ui;fill:var(--mut)}#body .lr2{font:600 8px system-ui;fill:var(--mut)}
 #body .w circle{fill:color-mix(in srgb,var(--teal) 30%,var(--card));stroke:var(--teal)}#body .w text{font:700 9px system-ui;fill:var(--ink);paint-order:stroke;stroke:var(--card);stroke-width:2px}#body .w line{stroke:var(--teal);stroke-width:1.6}
 #wleg{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px;font-size:14px}#wleg ol{margin:4px 0 0;padding-left:22px}#wleg li{margin:4px 0}#wleg button{border:0;background:none;padding:0;color:var(--ink);text-align:left;font:inherit;cursor:pointer;text-decoration:underline dotted}
 .ctl{display:grid;gap:8px}.ctl .r{display:flex;gap:6px;flex-wrap:wrap}.ctl button,.ctl select{height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:0 10px;font-size:14px;cursor:pointer}.ctl button.on{background:var(--ink);color:var(--bg)}.ctl .rot{gap:4px}.ctl .rot button{padding:0 4px;font-size:13px;flex:1 1 40px;min-width:40px}
 .ctl select{width:100%}.hint{font-size:13px;color:var(--mut)}.res2{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;min-height:20px}
 #trbox{background:#000;border-radius:14px;overflow:hidden}#trbox canvas{display:block;width:100%;touch-action:none}#trnm{font-size:12px;color:#cfd8da;padding:6px 10px}
 .goal{background:light-dark(#0d1b1e,#1f3439);color:#f2f6f7;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px}.goal .opts{display:grid;gap:6px;margin-top:8px}.goal .opts button{min-height:40px;border-radius:10px;border:1px solid #ffffff40;background:#ffffff14;color:#f2f6f7;text-align:left;padding:8px 10px;cursor:pointer}
 .goal .gexp{margin-top:8px;padding:8px 10px;border-radius:10px;background:#ffffff12;line-height:1.45}.goal .tip{margin-top:6px;color:#9fe8de}.goal .lv{display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap}.goal .lv button{height:32px;border-radius:9px;border:1px solid #ffffff40;background:#ffffff14;color:#f2f6f7;padding:0 10px;cursor:pointer}.goal .lv button.on{background:#f2f6f7;color:#0d1b1e}
 .tools{display:flex;gap:6px;flex-wrap:wrap}.tools button{height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:0 10px;font-size:14px;cursor:pointer}.tools button.on{background:var(--ink);color:var(--bg)}
 #trbox,#res{scroll-margin-top:150px;scroll-margin-bottom:90px}.ctl select:disabled,.ctl button:disabled{opacity:.45}
 .annp ol{margin:6px 0 0;padding-left:20px}.annp li{margin:3px 0}.gcr{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}.gcr button{margin-top:6px;height:38px;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:0 10px;cursor:pointer}
 .lft{display:grid;gap:8px}@media(min-width:700px){.sim{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);grid-template-areas:"scr side" "goal side" "lft side" "lft leg"}.row2{grid-template-columns:minmax(0,1fr)}}
 </style>
 <div class="sim">
  <div class="scrw"><div class="scr"><canvas id="us"></canvas><div class="scrh"><span id="vn">—</span><span id="qv"></span></div><div class="qb"><i id="qi" style="width:0"></i></div></div><div class="dirh" id="dir" hidden></div></div>
  <div id="goal"></div>
  <div class="row2">${BODY}
   <div class="ctl">
    <div class="r"><button data-s="mode" data-v="libre">Libre</button><button data-s="mode" data-v="defi">Défi</button><button data-s="easy" title="Zone de validation plus large">Débutant</button></div>
    <div class="r rot"><button data-s="rot" data-v="-90" aria-label="Tourner de 90° à gauche">↺ 90</button><button data-s="rot" data-v="-15" aria-label="Tourner de 15° à gauche">↺ 15</button><button data-s="rot" data-v="15" aria-label="Tourner de 15° à droite">↻ 15</button><button data-s="rot" data-v="90" aria-label="Tourner de 90° à droite">↻ 90</button></div>
    <span class="hint" id="ang"></span>
    <select id="jump" aria-label="Aller à une fenêtre"><option value="">Aller à une fenêtre…</option>${[...new Set(V.map(v=>v.g))].map(g=>`<optgroup label="${g}">${V.filter(v=>v.g==g).map(v=>`<option value="${v.id}">${esc(v.n)}</option>`).join("")}</optgroup>`).join("")}</select>
    <select id="pat" aria-label="Situation"></select>
    <div class="r"><button data-s="lab">Structures</button><button data-s="help">Fenêtres</button><button data-s="trace">TM / Doppler</button></div>
    <div class="r" id="subr"></div>
    <div class="hint" id="hint"></div>
   </div></div>
  <div id="wleg" hidden></div>
  <div class="lft">
  <div class="tools"><button data-s="meas">📏 Mesurer</button><button data-s="zoom" id="zb">🔍 Loupe TM ×2</button><button data-s="vti" id="vtib">✏️ Tracer ITV</button><button data-s="clr">Effacer</button><button data-s="guide">🧭 Guide</button></div>
  <div class="res2 annp" id="ann" hidden></div><div class="res2 annp" id="guide" hidden></div>
  <div id="trbox" hidden><div id="trnm"></div><canvas id="tr"></canvas></div>
  <div class="res2" id="res"></div></div>
 </div>`;
 cv=el.querySelector("#us");tv=el.querySelector("#tr");cx=cv.getContext("2d");tx=tv.getContext("2d");bodyEl=el.querySelector("#body");
 const rs=()=>{W=cv.clientWidth;H=Math.round(W*.75);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+"px";TW=0};new ResizeObserver(rs).observe(cv);rs();
 let drag=false;const pos=e=>{const p=bodyEl.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const r=p.matrixTransform(bodyEl.getScreenCTM().inverse());st.x=cl(r.x,30,170);st.y=cl(r.y,8,305);probe()};
 bodyEl.addEventListener("pointerdown",e=>{drag=true;bodyEl.setPointerCapture(e.pointerId);pos(e)});bodyEl.addEventListener("pointermove",e=>{if(drag)pos(e)});bodyEl.addEventListener("pointerup",()=>drag=false);
 cv.addEventListener("pointerdown",e=>{if(!st.meas){if(labOn()){const r=cv.getBoundingClientRect();showAnn(annHit(e.clientX-r.left,e.clientY-r.top))}return}const r=cv.getBoundingClientRect();if(st.pts.length>=2)st.pts=[];st.pts.push({x:e.clientX-r.left,y:e.clientY-r.top});res()});
 let tdr=false;tv.addEventListener("pointerdown",e=>{const r=tv.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};if(st.vti){tdr=true;st.vtiPts=[p];tv.setPointerCapture(e.pointerId)}else if(st.meas){const mx=st.v&&st.v.id=="vci"?4:2;if(st.tpts.length>=mx)st.tpts=[];st.tpts.push(snap(p));res()}});
 tv.addEventListener("pointermove",e=>{if(!tdr)return;const r=tv.getBoundingClientRect();st.vtiPts.push({x:e.clientX-r.left,y:e.clientY-r.top})});tv.addEventListener("pointerup",()=>{if(tdr){tdr=false;res()}});
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const s=b.dataset.s;
  if(s=="rot"){st.a=(st.a+ +b.dataset.v+360)%360;probe()}
  else if(s=="mode"){st.mode=b.dataset.v;st.goal=null;if(st.mode=="defi")newGoal();ui()}
  else if(s=="easy"){st.easy=!st.easy;store.set("simeasy",st.easy);ui()}
  else if(s=="lvl"){store.set("simlvl",b.dataset.v);newGoal();ui()}
  else if(s=="win"){const v=V.find(x=>x.id==b.dataset.v);if(v&&st.mode=="libre"){st.x=v.x;st.y=v.y;st.a=v.a??0;probe();root.querySelector(".scr").scrollIntoView({block:"nearest",behavior:"smooth"})}}
  else if(s=="lab"||s=="help"||s=="trace"){st[s]=!st[s];if(s=="trace")traceKey="";ui()}
  else if(s=="meas"){st.meas=!st.meas;st.vti=false;if(st.meas&&st.v&&st.v.tr)st.trace=true;ui()}
  else if(s=="zoom"){st.zoom=!st.zoom;st.tpts=[];traceKey="";if(st.zoom)st.trace=true;ui()}else if(s=="vti"){st.vti=!st.vti;st.meas=false;if(st.vti)st.trace=true;ui()}
  else if(s=="clr"){st.pts=[];st.tpts=[];st.vtiPts=[];res()}
  else if(s=="sub"){st.sub=+b.dataset.v;st.tpts=[];st.vtiPts=[];traceKey="";ui()}
  else if(s=="guide"){st.guide=!st.guide;guideUI();ui()}else if(s=="addcr"){addCR()}else if(s=="ans"){answer(+b.dataset.v)}else if(s=="next"){newGoal();ui()}});
 el.querySelector("#jump").onchange=e=>{if(st.mode=="defi"){e.target.value="";return}const v=V.find(x=>x.id==e.target.value);if(v){st.x=v.x;st.y=v.y;st.a=v.a??0;probe()}e.target.value=""};
 el.querySelector("#pat").onchange=e=>{st.p=+e.target.value;st.pts=[];st.tpts=[];st.vtiPts=[];traceKey="";showAnn(null);guideUI();res()};
 if(st.fixed){const fv=V.find(x=>x.id==st.fixed.v)||V[0];st.mode="libre";st.lab=!!st.fixed.lab;st.goal=null;st.x=fv.x;st.y=fv.y;st.a=fv.a??0;st.v=null;st.trace=!!st.fixed.trace;st.meas=false;st.vti=false;st.zoom=false;st.help=false;
  ["#res","#guide","#goal",".row2","#wleg","#dir"].concat(st.fixed.lab?[]:["#ann"]).forEach(q=>{const x=el.querySelector(q);if(x)x.style.display="none"});if(!st.fixed.trace)el.querySelector(".tools").style.display="none";el.querySelector("[data-s=guide]").style.display="none";st.guide=false;el.querySelector(".sim").style.gridTemplateColumns="minmax(0,1fr)";el.querySelector(".sim").style.gridTemplateAreas='"scr" "lft"'}
 probe();ui();st.sleep=false;if(!st.run){st.run=true;requestAnimationFrame(frame)}}
/* aimantation des points de mesure TM aux parois (VCI) ou à la courbe de l'anneau (TAPSE) */
function snap(p){const tr=st.v&&st.v.tr&&st.v.tr(st.p);if(!tr||tr.k!="tm")return p;const[r0,r1]=rg(tr),tt=p.x/TW*4;let c=[];
 for(const[d,w]of tr.walls(tt)){if(tr.snap=="c")c.push(d);else c.push(d-w/2,d+w/2)}
 if(tr.snap=="c")c=c.filter((d,i)=>i==1);let best=null,bd=18;for(const d of c){const y=(d-r0)/(r1-r0)*TH,dd=Math.abs(y-p.y);if(dd<bd){bd=dd;best=y}}
 return best==null?p:{x:p.x,y:best,sn:1}}
function probe(){const p=bodyEl.querySelector("#probe");p.setAttribute("transform",`translate(${st.x} ${st.y}) rotate(${st.a})`);root.querySelector("#ang").textContent=`Marqueur (point vert) vers ${dirName(st.a)} · ${st.a}°`}
function winsSVG(){const grp=new Map();V.forEach((v,i)=>{const k=v.x+","+v.y;if(!grp.has(k))grp.set(k,[]);grp.get(k).push([v,i+1])});let o="";
 for(const[,a]of grp){const[v0]=a[0],x=v0.x,y=v0.y,rt=x>=100;
  a.forEach(([v])=>{if(v.a!=null){const r=v.a*Math.PI/180;o+=`<line x1="${x}" y1="${y}" x2="${(x+11*Math.sin(r)).toFixed(1)}" y2="${(y-11*Math.cos(r)).toFixed(1)}"/>`}});
  o+=`<circle cx="${x}" cy="${y}" r="4.5"/><text x="${rt?x+7:x-7}" y="${y+3}" text-anchor="${rt?"start":"end"}">${a.map(z=>z[1]).join("/")}</text>`}
 return `<g class="w">${o}</g>`}
function legUI(){const el=root.querySelector("#wleg");if(!el)return;if(!st.help||st.mode!="libre"||st.fixed){el.hidden=true;return}el.hidden=false;
 el.innerHTML=`<b>Fenêtres</b> <span class="hint">(numéro sur la silhouette, trait = direction du marqueur ; touche un nom pour y aller)</span><ol>${V.map(v=>`<li><button data-s="win" data-v="${v.id}">${esc(v.n)}</button> <span class="hint">· ${v.a==null?"pas d'orientation":"marqueur vers "+esc(dirName(v.a))}</span></li>`).join("")}</ol>`}
function ui(){const v=st.v;if(st.mode=="defi"&&!(st.goal&&st.goal.ok))st.guide=false;root.querySelectorAll("[data-s=mode]").forEach(b=>b.classList.toggle("on",b.dataset.v==st.mode));
 root.querySelector("#jump").disabled=st.mode=="defi";const hb=root.querySelector("[data-s=help]");hb.disabled=st.mode=="defi";if(st.mode=="defi")st.help=false;
 const tr0=v&&v.tr&&v.tr(st.p);root.querySelector("#zb").hidden=!(tr0&&tr0.z);
 ["lab","help","trace","meas","vti","zoom","guide","easy"].forEach(k=>{const b=root.querySelector(`[data-s=${k}]`);if(b)b.classList.toggle("on",!!st[k])});
 root.querySelector("#wins").innerHTML=st.help?winsSVG():"";legUI();
 const ps=root.querySelector("#pat");ps.hidden=st.mode!="libre"||!v;if(v)ps.innerHTML=v.pat.map((n,i)=>`<option value="${i}" ${i==st.p?"selected":""}>${esc(n)}</option>`).join("");
 root.querySelector("#subr").innerHTML=v&&v.sub?v.sub.map((n,i)=>`<button data-s="sub" data-v="${i}" class="${i==st.sub?"on":""}">${esc(n)}</button>`).join(""):"";
 root.querySelector("#vtib").hidden=!(v&&v.id=="a4c"&&st.sub==1);
 root.querySelector("#hint").textContent=v?(v.mes||""):"";const gb=root.querySelector("[data-s=guide]");if(gb)gb.disabled=st.mode=="defi"&&!(st.goal&&st.goal.ok);showAnn(null);guideUI();goalUI();res()}
/* retour directionnel quand la coupe n'est pas encore acquise */
function dirText(v,q){if(st.fixed||!v||q>.8||q<=.12)return"";if(st.mode=="defi"&&!st.easy&&q<.5)return"";
 const t=v,dx=t.x-st.x,dy=t.y-st.y,out=[];
 if(Math.abs(dy)>2.5)out.push(dy<0?"monte (vers la tête)":"descends (vers les pieds)");
 if(Math.abs(dx)>2.5){const mid=Math.abs(t.x-100)<16&&Math.abs(t.x-100)<Math.abs(st.x-100);out.push(mid?"rapproche-toi du sternum (ligne médiane)":dx<0?"va vers la droite du patient (gauche de l'écran)":"va vers la gauche du patient (droite de l'écran)")}
 if(t.a!=null){const da=((t.a-st.a)%360+540)%360-180;if(Math.abs(da)>8)out.push(`tourne ${da>0?"↻":"↺"} d'environ ${Math.max(15,Math.round(Math.abs(da)/15)*15)}° : marqueur vers ${dirName(t.a)}`)}
 return out.length?"Pour améliorer : "+out.join(" · "):""}
function qualUI(q,v){const qi=root.querySelector("#qi");qi.style.width=Math.round(q*100)+"%";root.querySelector("#vn").innerHTML=v&&q>.12?(st.mode=="libre"||q>.8||(st.goal&&st.goal.ok)?`<b>${esc(v.n)}</b>`:"Coupe en cours…"):"—";root.querySelector("#qv").textContent=v&&q>.12?(q>.8?"Coupe acquise ✓":q>.5?"Presque":"Image dégradée"):"";
 const de=root.querySelector("#dir");if(de){const d=dirText(v,q);if(de.textContent!==d)de.textContent=d;de.hidden=!d}
 if(st.mode=="defi"&&st.goal&&!st.goal.ok&&v&&v.id==st.goal.v&&q>.8&&!st.goal.ask){st.goal.ask=true;goalUI()}}
const INTRO="Fais glisser la sonde rouge sur le patient, puis tourne-la avec ↺ ↻ : le point vert de la sonde est le marqueur. Sur la silhouette, la droite du patient est à gauche de ton écran (D). Touche une structure sur l'image pour son explication.";
function res(){root.querySelector("#res").innerHTML=[measText(),vciCalc().replace(/^<br>/,"")].filter(Boolean).join("<br>")||(st.v?esc(st.v.hint):INTRO)}
function newGoal(){const lvl=store.get("simlvl","base"),pool=V.filter(v=>lvl=="all"||BASE.includes(v.id)),h=st.hist||(st.hist=[]);
 const last=h.length?V.find(x=>x.id==h[h.length-1]):null;let c=pool.filter(v=>!h.includes(v.id)&&!(last&&last.g=="Poumon"&&v.g=="Poumon"));if(!c.length)c=pool.filter(v=>!last||v.id!=last.id);
 let v=c[ri(c.length)];if(v.g=="Poumon"&&Math.random()<.5)v=c[ri(c.length)];h.push(v.id);while(h.length>Math.min(4,pool.length-2))h.shift();
 st.goal={v:v.id,p:ri(v.pat.length),ok:false,ask:false};st.lab=false;st.v=null;st.x=100;st.y=235;st.a=0;st.pts=[];st.tpts=[];st.vtiPts=[];st.trace=false;st.meas=false;st.vti=false;st.zoom=false;traceKey="";if(bodyEl)probe()}
/* explication propre à la situation tirée (défi) */
const SIT={onsd:["Normal : gaine du nerf optique fine, DGNO < 5 mm environ, 3 mm derrière le globe.","HTIC : gaine dilatée, DGNO > 5,8 mm environ ; parfois aspect en « croissant » liquidien autour du nerf."],psga:["Normal : VG qui se vide bien en systole, VD de petite taille en avant, pas de liseré noir autour du cœur.","Épanchement : liseré noir (anéchogène) entre le péricarde brillant et le cœur, en avant de l'aorte descendante (un épanchement pleural passe, lui, en arrière).","FEVG altérée : VG dilaté qui change peu de taille entre diastole et systole, valve mitrale peu mobile."],
pspa:["Normal : VG rond avec ses piliers, VD en croissant plus petit.","VD dilaté : VD aussi grand que le VG, septum aplati, VG en forme de D (surcharge droite : EP, HTAP).","Hypovolémie : VG petit dont les parois se touchent presque en systole, fréquence rapide."],
a4c:["Normal : VD plus petit que le VG (VD/VG < 0,6), pas de liseré, bonne contraction.","VD dilaté : VD au moins aussi grand que le VG (VD/VG > 1), cœur rapide : évoquer une EP grave ; TAPSE bas en TM.","Épanchement : liseré noir tout autour du cœur.","FEVG effondrée : VG dilaté qui ne se vide presque plus ; ITV basse en Doppler."],
sc4c:["Normal : pas de liseré entre le foie et le cœur, cavités qui se contractent bien.","Tamponnade : épanchement + OD qui se collabe en télédiastole / début de systole et VD qui se collabe en protodiastole ; VCI pléthorique attendue.","Hypovolémie : cavités petites, hyperkinétiques, fréquence rapide.","ACR, activité organisée : le myocarde se contracte alors que le pouls est absent (pseudo-AESP) : chercher et traiter la cause.","ACR, pas d'activité : aucun mouvement des parois ni des valves sur une bonne coupe : absence d'activité cardiaque, pronostic très sombre.","ACR, VD dilaté : VD très grand qui écrase le VG : évoquer une EP massive."],
vci:["Normale : VCI < 2,1 cm qui diminue de plus de 50 % à l'inspiration : POD basse.","Pléthorique : VCI large (> 2,1 cm) qui ne varie presque pas : POD élevée (tamponnade, défaillance droite, surcharge).","Plate : petite VCI qui se collabe : POD basse, précharge basse."],
lung:["Normal : la plèvre scintille (glissement) et des lignes A se répètent dessous ; bord de mer en TM.","Lignes B : faisceaux verticaux partant de la plèvre jusqu'en bas de l'écran, qui bougent avec le glissement.","Pneumothorax : plus de glissement, lignes A seules ; code-barres en TM.","Point poumon : à un endroit fixe, la zone qui glisse rencontre celle qui ne glisse pas : pneumothorax certain."],
plaps:["Normal : l'air masque tout au-dessus du diaphragme (signe du rideau), on ne voit pas la colonne.","Épanchement : zone noire au-dessus du diaphragme, poumon qui flotte, colonne vertébrale visible au-dessus du diaphragme (signe de la colonne) ; sinusoïde en TM.","Consolidation : poumon d'aspect tissulaire (comme le foie) avec des points brillants (bronchogramme)."],
morison:["Normal : foie et rein accolés, pas de liseré noir, y compris à la pointe du foie.","Épanchement : liseré noir entre foie et rein : en traumatisme, hémopéritoine jusqu'à preuve du contraire.","Hydronéphrose : cavités noires au centre du rein, sans liquide autour."],
spleno:["Normal : pas de liquide entre rate, diaphragme et rein.","Épanchement : liquide noir autour de la rate, d'abord sous le diaphragme."],
pelvis:["Normal : vessie pleine, rien de noir en arrière.","Épanchement : liquide noir en arrière de la vessie (Douglas)."],
aorte:["Normale : aorte ronde < 3 cm en avant de la vertèbre, VCI ovale à côté.","Anévrisme : aorte ≥ 3 cm avec thrombus mural gris ; mesurer externe-externe."],
vb:["Normale : vésicule noire, paroi fine, pas de calcul.","Lithiase : calcul brillant avec cône d'ombre, paroi fine.","Cholécystite : calcul + paroi épaissie (> 3 mm) ± Murphy échographique."],
foie:["Normal : VSH avec une onde S plus grande que D, porte peu pulsatile (< 30 %).","VExUS 2 : VSH S < D (anomalie légère) et porte pulsatile ≥ 50 % (anomalie sévère) : un seul flux sévère.","VExUS 3 : onde S inversée et porte ≥ 50 % : deux flux sévèrement anormaux."],
dtc:["Normal : IP entre 0,6 et 1,1, diastole bien conservée.","HTIC : diastole basse (Vd < 20 cm/s), flux « pointu », IP > 1,4.","Vasospasme : vitesses très élevées (Vm > 120 cm/s) ; un indice de Lindegaard > 3 le distingue d'un hyperdébit.","Arrêt circulatoire cérébral : pics systoliques brefs et flux diastolique inversé (oscillant)."],
tvp:["Compressible : la veine s'écrase complètement sous la sonde (parois jointives) : pas de TVP à ce point.","Incompressible : la veine reste ronde sous la pression, contenu gris (thrombus) : TVP proximale."]};
const sitOf=v=>SIT[v.id]||(v.g=="Poumon"?(v.id.startsWith("plaps")?SIT.plaps:SIT.lung):[]);
/* valeurs de référence affichées pendant le défi */
const REF={onsd:"Repères : DGNO mesuré 3 mm derrière le globe · normal < 5 mm · > 5,8 mm environ = HTIC probable · moyenne de 2 mesures par œil, sans appuyer sur le globe.",dtc:"Repères : IP normal 0,6-1,1 · IP > 1,4 ou Vd < 20 cm/s = HTIC · Vm > 120 cm/s = vasospasme ou hyperdébit · Vd inversée = arrêt circulatoire.",
vci:"Repères (ventilation spontanée) : ≤ 2,1 cm et collapsus > 50 % = POD basse (~3 mmHg) · > 2,1 cm et collapsus < 50 % = POD élevée (~15 mmHg).",
foie:"Repères : VSH S < D = léger, S inversée = sévère · porte 30-49 % = léger, ≥ 50 % = sévère · VExUS 2 = 1 flux sévère, 3 = au moins 2.",
a4c:"Repères : VD/VG < 0,6 normal, > 1 = VD dilaté · TAPSE ≥ 17 mm."};
function goalUI(){const el=root.querySelector("#goal");if(st.mode!="defi"||!st.goal){el.innerHTML="";return}const v=V.find(x=>x.id==st.goal.v),sc=store.get("simst",{ok:0,n:0}),g=st.goal,lvl=store.get("simlvl","base");
 el.innerHTML=`<div class="goal">Défi : obtiens <b>${esc(v.n)}</b> puis pose le diagnostic. <span style="opacity:.7">${sc.ok}/${sc.n}</span>
 ${g.ask?"":`<div class="lv"><button data-s="lvl" data-v="base" class="${lvl!="all"?"on":""}" title="FAST, cœur, poumon, VCI">Bases</button><button data-s="lvl" data-v="all" class="${lvl=="all"?"on":""}" title="Toutes les fenêtres">Avancé</button><details style="flex:1;min-width:0"><summary style="cursor:pointer;opacity:.8">Indice</summary><div style="opacity:.8;margin-top:4px">${esc(v.hint)}</div></details></div>`}
 ${REF[v.id]?`<div class="tip">${esc(REF[v.id])}</div>`:""}
 ${g.ask?`${v.g=="Poumon"&&!g.ok?`<div class="tip">Astuce : active TM / Doppler avant de répondre (bord de mer = glissement, code-barres = pas de glissement).</div>`:""}<div class="opts">${v.pat.map((n,i)=>`<button data-s="ans" data-v="${i}" ${g.ok?"disabled":""} style="${g.ok?(i==g.p?"background:#3cc3b6;color:#04201d;border-color:#3cc3b6":i==g.pick?"background:#e4002b;color:#fff;border-color:#e4002b":""):""}">${esc(n)}</button>`).join("")}</div>`:""}
 ${g.ok?`<div class="gexp"><b>${g.pick==g.p?"Juste.":"Non : c'était « "+esc(v.pat[g.p])+" »."}</b> ${esc(sitOf(v)[g.p]||"")}<br><span style="opacity:.8">Les structures sont maintenant étiquetées sur l'image : touche-les pour les détails.</span></div><div class="opts"><button data-s="next" style="background:#f2f6f7;color:#0d1b1e;border-color:#f2f6f7;font-weight:700">Défi suivant ›</button></div>`:""}</div>`}
function answer(i){const g=st.goal;if(g.ok)return;g.ok=true;g.pick=i;const sc=store.get("simst",{ok:0,n:0});sc.n++;if(i==g.p)sc.ok++;store.set("simst",sc);st.lab=true;ui()}
/* ---------- annotations, guide, compte rendu ---------- */
const ANN={"VD":"Ventricule droit : en avant (PSGA) ou à gauche de l'écran (4 cavités). Normalement plus petit que le VG (rapport VD/VG < 0,6). Dilaté = surcharge droite (EP, HTAP).",
"VG":"Ventricule gauche : paroi épaisse, cavité qui se vide nettement en systole. Juger la contractilité à l'œil (normale, altérée, effondrée).",
"OG":"Oreillette gauche : derrière l'aorte en PSGA, en bas à droite en 4 cavités. Dilatée si surcharge chronique (valvulopathie, FA).",
"OD":"Oreillette droite : en bas à gauche en 4 cavités. Un collapsus en systole évoque une tamponnade.",
"Ao":"Racine aortique. La CCVG (chambre de chasse du VG) se mesure juste sous la valve aortique, bord interne à bord interne, en systole (≈ 2 cm) : c'est elle qui sert au calcul du débit avec l'ITV.",
"Septum":"Septum interventriculaire, entre VD (en avant) et VG. Il bombe vers le VG quand le VD est en surcharge.",
"Valve mitrale":"Valve mitrale, entre OG et VG : grand feuillet antérieur très mobile. Peu mobile si la FEVG est très basse.",
"VG en D":"VG en D : le septum, repoussé par la surcharge du VD, aplatit le VG. Aplati en diastole = surcharge de volume ; en systole = surcharge de pression (EP, HTAP).",
"Septum aplati":"Septum aplati (paradoxal) : signe de surcharge du VD, à rapprocher d'un VD dilaté en 4 cavités.",
"Ao desc.":"Aorte thoracique descendante, en coupe, derrière l'OG : repère qui sépare un épanchement péricardique (en avant) d'un épanchement pleural (en arrière).",
"Péricarde":"Ligne très brillante derrière le cœur. Un liseré noir (anéchogène) entre péricarde et myocarde = épanchement.",
"Épanchement":"Liquide anéchogène (noir) dans un espace déclive : en traumatisme = hémopéritoine ou hémothorax jusqu'à preuve du contraire.",
"cœur:Épanchement":"Épanchement péricardique : liseré noir entre péricarde et myocarde. Chercher le retentissement : collapsus de l'OD (télédiastole) et du VD (protodiastole), VCI pléthorique.",
"plaps:Épanchement":"Épanchement pleural : zone noire au-dessus du diaphragme, poumon qui flotte dedans, sinusoïde en TM.",
"Colonne":"Signe de la colonne : vertèbres visibles au-dessus du diaphragme. Le liquide transmet les ultrasons alors que l'air les bloque : épanchement pleural.",
"Pas de glissement":"Plèvre immobile : plus de scintillement. Avec des lignes A seules (code-barres en TM) = pneumothorax suspecté ; chercher le point poumon.",
"Glisse":"Côté qui glisse : la plèvre viscérale est au contact de la paroi.",
"Ne glisse pas":"Côté qui ne glisse pas : l'air du pneumothorax s'interpose. La limite fixe entre les deux = point poumon : pneumothorax certain.",
"Artère fém.":"Artère fémorale commune : ronde, pulsatile, ne s'écrase pas sous la sonde. Pour le membre droit, elle est en dehors de la veine.",
"Veine fém. commune":"Veine fémorale commune, en dedans de l'artère. Normale = s'écrase complètement sous une pression douce (parois jointives).",
"Veine poplitée":"Veine poplitée, au-dessus de l'artère dans le creux poplité. Elle doit s'écraser complètement.",
"Artère poplitée":"Artère poplitée, sous la veine : reste ronde sous la compression.",
"Thrombus":"Thrombus : contenu gris dans la veine, qui ne s'écrase pas sous la sonde = TVP.",
"Piliers":"Muscles papillaires dans la cavité du VG en petit axe : repère du niveau de coupe médio-ventriculaire.",
"Anneau tric.":"Anneau tricuspide latéral : c'est lui qu'on suit en TM pour mesurer le TAPSE (normal ≥ 17 mm).",
"Foie":"Fenêtre acoustique : le foie, homogène, laisse passer les ultrasons. Il est entre la sonde et les structures profondes (VCI, rein).",
"VCI":"Veine cave inférieure, mesurée à 1-2 cm de l'oreillette droite, perpendiculaire à son axe. Diamètre et variation respiratoire estiment la pression de l'OD.",
"VSH":"Veine sus-hépatique qui se jette dans la VCI. Son Doppler (ondes S et D) sert au score VExUS.",
"Côte":"Côte : arc brillant suivi d'une ombre noire. Les deux côtes encadrent la ligne pleurale (signe de la chauve-souris).",
"Plèvre":"Ligne pleurale : ligne brillante entre les côtes, qui scintille quand les feuillets glissent. Pas de glissement = suspicion de pneumothorax.",
"Ligne A":"Ligne A : répétition horizontale de la plèvre en profondeur. Normale si le glissement est présent ; avec abolition du glissement, évoque un PNO.",
"Lignes B":"Lignes B : faisceaux verticaux brillants partant de la plèvre jusqu'en bas de l'écran. ≥ 3 par espace = syndrome interstitiel (OAP si bilatéral diffus).",
"Diaphragme":"Diaphragme : ligne courbe brillante. Marqueur vers la tête : le thorax est à gauche de l'écran, l'abdomen (foie ou rate) à droite.",
"Rate":"Rate : organe homogène sous le diaphragme gauche. Le liquide se collecte d'abord entre la rate et le diaphragme.",
"Rein D":"Rein droit : cortex gris, sinus central brillant. L'espace entre foie et rein (Morison) est le point déclive à regarder en FAST.",
"Rein G":"Rein gauche : même aspect que le droit, sous la rate.",
"Vessie":"Vessie pleine : grand espace noir. Elle sert de fenêtre pour voir le Douglas ou l'espace rétro-vésical.",
"Utérus / prostate":"Organe pelvien derrière la vessie. Un liquide noir en arrière = épanchement pelvien.",
"Aorte":"Aorte abdominale en coupe transversale, en avant de la vertèbre, à gauche du patient (à droite de l'écran) par rapport à la VCI. Mesure externe-externe : ≥ 3 cm = anévrisme.",
"aorte:VCI":"VCI en coupe transversale : ovale, compressible, à droite du patient (à gauche de l'écran) par rapport à l'aorte.",
"Vertèbre":"Corps vertébral : arc brillant avec ombre. L'aorte est juste en avant.",
"AMS":"Artère mésentérique supérieure, en avant de l'aorte : repère pour être sûr qu'on regarde bien l'aorte.",
"Vésicule":"Vésicule biliaire : poche noire sous le foie. Paroi normale fine (< 3 mm).",
"Calcul + cône d'ombre":"Calcul : image très brillante avec une ombre noire en arrière, qui bouge quand le patient change de position.",
"Paroi épaissie":"Paroi vésiculaire > 3 mm, feuilletée : avec un calcul et une douleur au passage de la sonde (Murphy écho) = cholécystite.",
"Tronc porte":"Veine porte : paroi brillante. Son Doppler est normalement continu ; pulsatilité 30-49 % = anomalie légère, ≥ 50 % = sévère (possible aussi chez le sujet sain).",
"ACM (rouge = vers la sonde)":"Artère cérébrale moyenne en Doppler couleur : rouge = flux vers la sonde. On mesure Vs, Vd, Vm et l'index de pulsatilité.",
"Mésencéphale":"Mésencéphale (aspect en papillon) : repère de profondeur pour trouver l'ACM juste au-dessus.",
"Os temporal opposé":"Os temporal controlatéral : limite de profondeur de l'examen.",
"Consolidation":"Consolidation : le poumon prend l'aspect d'un organe plein. Des points brillants qui bougent (bronchogramme dynamique) = pneumonie.",
"Poumon":"Poumon flottant dans l'épanchement, qui bouge avec la respiration.",
"Air (rideau)":"Air : le poumon normal masque les structures au-dessus du diaphragme (signe du rideau).",
"Cavités dilatées":"Cavités rénales dilatées (noires) = hydronéphrose : chercher un obstacle ; avec de la fièvre, drainage urgent.",
"Espace de Morison":"Espace hépato-rénal : point déclive à regarder en premier en FAST."};
const GUIDE={onsd:["Sonde linéaire haute fréquence, paupière fermée, film protecteur et beaucoup de gel, sans appuyer sur le globe. Réduire la puissance acoustique (mode ophtalmo ou index mécanique bas).","Voir : globe noir, nerf optique hypoéchogène derrière, gaine hyperéchogène de chaque côté.","Mesurer : 3 mm derrière la papille, perpendiculaire à l'axe du nerf ; 2 coupes (transversale et sagittale) par œil, puis moyenne.","Piège : mesurer trop près ou trop loin du globe, ou une ombre acoustique à la place de la gaine ; c'est un signe d'orientation, qui ne remplace pas le scanner."],psga:["Sonde phased array, 3e-4e espace intercostal gauche contre le sternum, marqueur vers l'épaule droite du patient.","Voir : VD en avant, septum, VG, valve mitrale, aorte, OG, aorte descendante derrière.","Juger : contractilité du VG, épanchement, taille du VD. CCVG : juste sous la valve aortique, bord interne à bord interne, en systole (≈ 2 cm), pour le débit.","Piège : épanchement pleural gauche (derrière l'aorte descendante) pris pour un péricardique."],
pspa:["Même fenêtre, tourner la sonde de 90° (marqueur vers l'épaule gauche du patient).","Voir : VG rond avec les piliers, VD en croissant.","Juger : forme du VG (rond = normal, en D = surcharge VD), cinétique globale.","Piège : coupe oblique qui déforme le VG ; viser les piliers."],
a4c:["Choc de pointe (5e EIC, ligne axillaire antérieure), patient en décubitus latéral gauche si possible, marqueur vers la gauche du patient.","Voir : les 4 cavités, VG à droite de l'écran (convention cardio), valves mitrale et tricuspide.","Mesurer : rapport VD/VG, TAPSE en TM sur l'anneau tricuspide, ITV en 5 cavités.","Piège : coupe raccourcie (apex trop haut) qui fait paraître le VD gros."],
sc4c:["Sous la xiphoïde, sonde presque à plat, marqueur vers la gauche du patient. Fenêtre de choix si patient ventilé ou en ACR.","Voir : foie en haut, puis VD, VG, oreillettes.","Juger : épanchement et tamponnade (collapsus de l'OD en télédiastole / début de systole, du VD en protodiastole), contractilité globale.","En ACR : sonde en place avant la pause, pause < 10 s (le plus entraîné scanne, enregistrer un clip) ; chercher une activité organisée, une tamponnade, un VD dilaté.","Piège : graisse péricardique antérieure prise pour un épanchement ; en ACR, ne pas allonger la pause des compressions."],
vci:["Sous la xiphoïde un peu à droite, coupe longitudinale, marqueur vers la tête.","Voir : la VCI qui entre dans l'OD, une veine sus-hépatique qui s'y jette.","Mesurer à 1-2 cm de l'OD : diamètre max et min (TM), collapsus.","Piège : confusion avec l'aorte (pulsatile, paroi épaisse) ; inutile chez le patient ventilé pour estimer la POD."],
lung:["Sonde linéaire, entre deux côtes, coupe longitudinale, marqueur vers la tête.","Voir : 2 côtes avec leur ombre, la ligne pleurale entre elles.","Juger : glissement (TM bord de mer / code-barres), lignes A ou B, point poumon.","Piège : pas de glissement sans PNO : apnée, intubation sélective, adhérences pleurales, SDRA, emphysème sous-cutané. Chercher le pouls pulmonaire (battements cardiaques transmis à la plèvre) : présent, il élimine un PNO sous la sonde."],
plaps:["Ligne axillaire postérieure, au-dessus du diaphragme, sonde convexe, marqueur vers la tête.","Voir : diaphragme, foie ou rate, et ce qu'il y a au-dessus.","Juger : rideau (normal), épanchement (noir + poumon flottant, signe de la colonne, sinusoïde en TM), consolidation.","Piège : confondre la rate ou le foie avec une consolidation : toujours repérer le diaphragme."],
morison:["Ligne axillaire moyenne droite, 9e-11e espace, marqueur vers la tête.","Voir : foie, rein droit, l'espace entre eux et la pointe du foie.","Juger : liseré noir = liquide ; cavités rénales dilatées = hydronéphrose.","Piège : regarder trop haut ; le liquide apparaît d'abord à la pointe du foie."],
spleno:["Ligne axillaire postérieure gauche, plus haut et plus en arrière que Morison.","Voir : rate, rein gauche, diaphragme.","Juger : liquide sous-phrénique ou spléno-rénal.","Piège : fenêtre difficile, côtes : se mettre plus en arrière, en inspiration."],
pelvis:["Sus-pubien, coupe transversale puis longitudinale, vessie pleine.","Voir : vessie, utérus ou prostate.","Juger : liquide en arrière de la vessie ou dans le Douglas.","Piège : vessie vide (refaire après remplissage) ; vésicules séminales prises pour du liquide. Le simulateur ne montre que la coupe transversale : en vrai, faire aussi la longitudinale."],
aorte:["Épigastre, coupe transversale, marqueur vers la droite du patient, appuyer pour chasser les gaz.","Voir : vertèbre, aorte en avant à gauche du patient, VCI à droite, AMS en avant.","Mesurer : diamètre externe-externe perpendiculaire à l'axe, à 3 niveaux (haut, milieu, juste avant la bifurcation) puis les iliaques ; compléter par une coupe longitudinale.","Piège : mesurer la lumière seule (sous-estime un anévrisme thrombosé) ; une FAST négative n'élimine pas une rupture, souvent rétropéritonéale."],
vb:["Sous le rebord costal droit, ligne médio-claviculaire, patient en inspiration ; décubitus latéral gauche si la vésicule est haute.","Voir : vésicule noire sous le foie.","Juger : calcul (brillant + ombre), paroi (> 3 mm), Murphy écho, liquide péri-vésiculaire.","Piège : paroi épaissie non spécifique (ascite, insuffisance cardiaque, hypoalbuminémie, hépatite, vésicule vide après un repas) ; mesurer la paroi antérieure, pas la postérieure."],
foie:["Intercostal droit, ligne axillaire antérieure, Doppler pulsé, ECG simultané pour repérer les ondes S et D.","Voir : veine porte (paroi brillante), veines sus-hépatiques vers la VCI.","Mesurer : VSH (S < D = léger, S inversée = sévère), pulsatilité porte = (Vmax − Vmin) / Vmax (30-49 % = léger, ≥ 50 % = sévère), Doppler intrarénal.","Grade : n'interpréter que si la VCI est ≥ 2 cm. 1 = anomalies légères seulement ; 2 = un flux sévère ; 3 = au moins deux flux sévères.","Piège : porte pulsatile possible chez le sujet sain (sportif) ; sans ECG, S et D se confondent."],
dtc:["Fenêtre temporale, au-dessus de l'arcade zygomatique, devant l'oreille, sonde phased array, mode Doppler transcrânien.","Voir : mésencéphale en papillon, ACM en rouge (vers la sonde).","Mesurer : Vs et Vd → Vm et IP de Gosling.","Piège : fenêtre absente chez certains patients (os épais) : ne pas conclure. Vm > 120 cm/s : calculer l'indice de Lindegaard (Vm ACM / Vm carotide interne extracrânienne) : > 3 = vasospasme, ≤ 3 = plutôt hyperdébit."],
tvp:["Sonde linéaire, coupe transversale, pression douce : pli inguinal (fémorale commune et jonction saphène), cuisse (fémorale), creux poplité genou fléchi (poplitée).","Voir : artère ronde pulsatile, veine à côté (en dedans à l'aine, au-dessus de l'artère dans le creux poplité).","Juger : veine qui s'écrase complètement (parois jointives) = pas de TVP à ce point ; incompressible ou contenu visible = TVP.","Piège : l'examen limité n'explore pas les veines du mollet : il n'élimine pas une TVP distale (écho-doppler complet ou contrôle selon la probabilité clinique)."]};
const guideOf=v=>GUIDE[v.id]||(v.g=="Poumon"?(v.id.startsWith("plaps")?GUIDE.plaps:GUIDE.lung):[]);
const CRF={onsd:["Échographie des nerfs optiques : DGNO dans les limites de la normale, sans argument échographique pour une HTIC.","Échographie des nerfs optiques : DGNO augmenté (> 5,8 mm), aspect compatible avec une hypertension intracrânienne, à confronter à la clinique et à l'imagerie."],psga:["Coupe parasternale grand axe : VG non dilaté, contractilité visuelle normale, pas d'épanchement péricardique.","Coupe parasternale grand axe : épanchement péricardique (liseré anéchogène en avant de l'aorte descendante).","Coupe parasternale grand axe : VG dilaté, hypokinésie globale, FEVG visuellement altérée."],
pspa:["Petit axe : VG circulaire, cinétique normale.","Petit axe : VD dilaté, septum paradoxal (VG en D).","Petit axe : VG de petite taille, hyperkinétique (aspect d'hypovolémie)."],
a4c:["Apicale 4 cavités : VD/VG < 0,6, cinétique globale normale, pas d'épanchement.","Apicale 4 cavités : VD dilaté (VD/VG > 1), aspect de cœur pulmonaire aigu.","Apicale 4 cavités : épanchement péricardique circonférentiel.","Apicale 4 cavités : VG dilaté, FEVG visuellement effondrée."],
sc4c:["Sous-costale : pas d'épanchement, contractilité globale conservée.","Sous-costale : épanchement péricardique avec collapsus de l'OD (télédiastole / début de systole) et du VD (protodiastole) : aspect de tamponnade.","Sous-costale : cavités de petite taille, hyperkinétiques (hypovolémie).","Sous-costale pendant l'ACR : activité cardiaque organisée visible (pseudo-AESP).","Sous-costale pendant l'ACR : absence d'activité cardiaque visible.","Sous-costale pendant l'ACR : VD très dilaté comprimant le VG (EP massive à évoquer)."],
vci:["VCI de taille normale avec collapsus inspiratoire > 50 %.","VCI dilatée (> 2,1 cm) sans variation respiratoire : pression de l'OD élevée.","VCI de petite taille, collabée : précharge basse."],
lung:["Glissement pleural présent, profil A.","Lignes B multiples (≥ 3 par espace) : syndrome interstitiel.","Abolition du glissement pleural, lignes A, code-barres en TM : pneumothorax suspecté.","Point poumon visualisé : pneumothorax."],
plaps:["Pas d'épanchement ni de consolidation (signe du rideau).","Épanchement pleural liquidien avec poumon flottant.","Consolidation alvéolaire avec bronchogramme aérien dynamique."],
morison:["Espace hépato-rénal libre.","Épanchement liquidien de l'espace hépato-rénal (hémopéritoine jusqu'à preuve du contraire en contexte traumatique).","Dilatation des cavités pyélocalicielles droites."],
spleno:["Espace spléno-rénal libre.","Épanchement de l'espace spléno-rénal / sous-phrénique gauche."],
pelvis:["Pas d'épanchement pelvien.","Épanchement rétro-vésical / du Douglas."],
aorte:["Aorte abdominale de calibre normal (< 3 cm).","Anévrisme de l'aorte abdominale avec thrombus mural."],
vb:["Vésicule alithiasique, paroi fine.","Lithiase vésiculaire, paroi fine.","Vésicule lithiasique à paroi épaissie (> 3 mm) : aspect de cholécystite aiguë."],
foie:["Doppler veineux sans signe de congestion (VExUS 0-1).","VCI ≥ 2 cm ; VSH S < D (anomalie légère) ; pulsatilité porte ≥ 50 % (anomalie sévère) : congestion veineuse VExUS 2.","VCI ≥ 2 cm ; onde S inversée et pulsatilité porte ≥ 50 % (2 flux sévèrement anormaux) : congestion veineuse sévère, VExUS 3."],
dtc:["Doppler transcrânien ACM : vitesses et IP normaux.","Doppler transcrânien ACM : IP élevé, Vd basse : aspect d'hypertension intracrânienne.","Doppler transcrânien ACM : vitesses moyennes élevées (> 120 cm/s) : vasospasme ou hyperdébit.","Doppler transcrânien ACM : flux oscillant (diastolique inversé) : arrêt circulatoire cérébral."],
tvp:["Veine compressible au point exploré : pas de TVP à ce niveau.","Veine incompressible avec thrombus visible : TVP à ce niveau."]};
const crOf=v=>CRF[v.id]||(v.g=="Poumon"?(v.id.startsWith("plaps")?CRF.plaps:CRF.lung):[]);
function annHit(px,py){const v=st.v;if(!v||st.q<.55)return null;const g=geo(v.pr);let b=null,bd=30;for(const[x,y,t]of v.lab(st.p)){const d=Math.hypot(g.ox+x*g.s-px,g.oy+y*g.s-py);if(d<bd){bd=d;b=t}}return b}
function annTxt(t){const v=st.v;if(!v)return ANN[t]||"";const fam=v.g=="Cœur"?"cœur":v.id.startsWith("plaps")?"plaps":v.g=="Poumon"?"lung":v.g.toLowerCase();return ANN[v.id+":"+t]||ANN[fam+":"+t]||ANN[t]||""}
function showAnn(t){const el=root.querySelector("#ann");if(!el)return;if(!t){const tip=labOn()&&st.v&&!st.fixed&&!st.meas;el.hidden=!tip;if(tip)el.innerHTML=`<span class="hint">👆 Touche une étiquette sur l'image pour son explication.</span>`;return}el.hidden=false;el.innerHTML=`<b>${esc(t)}</b> · ${esc(annTxt(t))}`}
function guideUI(){const el=root.querySelector("#guide");if(!el)return;const v=st.v;if(!st.guide||!v){el.hidden=true;return}el.hidden=false;store.set("simguide",true);const g=guideOf(v);
 el.innerHTML=`<b>Guide · ${esc(v.n)}</b><ol>${g.map(x=>`<li>${esc(x)}</li>`).join("")}</ol><div class="gcr"><b>Phrase de compte rendu</b> (situation affichée) : ${esc(crOf(v)[st.p]||"")}<br><button data-s="addcr">📝 Ajouter au brouillon d'entraînement</button> <span id="crok" class="hint"></span></div>`}
function addCR(){const v=st.v;if(!v)return;const d=store.get("crdraft",[]);const s=crOf(v)[st.p];if(!s)return;d.push({id:v.id,v:v.n+(v.sub?" ("+v.sub[st.sub]+")":""),s,p:st.p});store.set("crdraft",d.slice(-20));const ok=root.querySelector("#crok");if(ok)ok.textContent=`Ajouté au brouillon d'entraînement (${d.length}) : rien n'entre dans un compte rendu sans le cocher dans l'onglet Compte rendu.`}
/* ---------- générateur de compte rendu ---------- */
/* options : "texte" = normal, "!texte" = anomalie, "~texte" = limite de l'examen (ligne « Limites », pas une anomalie) */
const I=(n,o,x={})=>({n,o:o.map(z=>z[0]=="!"?[z.slice(1),"a"]:z[0]=="~"?[z.slice(1),"l"]:[z,"n"]),...x});
const num=s=>{const v=parseFloat(String(s||"").replace(",","."));return isFinite(v)?v:null};
const FASTo=["libre","!épanchement","~non évaluable"];
const PROTO=[
{id:"fast",n:"eFAST (traumatisme)",sim:["morison","spleno","pelvis","sc4c","psd","psg","pid","pig","plapsd","plapsg"],it:[
 I("Espace hépato-rénal (Morison)",FASTo),I("Espace spléno-rénal",FASTo),I("Pelvis / Douglas",FASTo),I("Péricarde (sous-xiphoïde)",["pas d'épanchement","!épanchement","~non évaluable"]),
 I("Glissement pleural droit",["présent","!absent (PNO suspecté)","~non évaluable"]),I("Glissement pleural gauche",["présent","!absent (PNO suspecté)","~non évaluable"]),
 I("Point poumon",["non vu","!vu à droite","!vu à gauche"],{multi:1,ex:[0]}),
 I("Base pleurale droite",["pas d'épanchement","!épanchement (hémothorax ?)","~non évaluable"]),I("Base pleurale gauche",["pas d'épanchement","!épanchement (hémothorax ?)","~non évaluable"])],
 syn(g){const nb=g.ab.length,lim=g.lim.length;const out=[];
  if(nb)out.push(`eFAST positive : ${g.ab.join(" ; ")}.`);else if(lim)out.push(`eFAST indéterminée (zone${lim>1?"s":""} non évaluable${lim>1?"s":""} : ${g.limN.join(", ")}).`);else out.push(g.all?"eFAST négative.":"eFAST négative sur les zones explorées.");
  if(!nb)out.push("N'élimine pas une lésion rétropéritonéale ou d'organe plein : examen à répéter selon l'évolution.");return out},cov:1},
{id:"rush",n:"RUSH / débrouillage (état de choc)",sim:["psga","pspa","a4c","sc4c","vci","psd","psg","pid","pig","plapsd","plapsg","morison","spleno","pelvis","aorte","tvp"],it:[
 I("Cœur, fonction VG (visuelle)",["normale","!altérée","!effondrée","!hyperkinétique"]),I("Cœur, VD",["non dilaté","!dilaté (VD/VG > 1)","!septum paradoxal"],{multi:1,ex:[0]}),
 I("Cœur, péricarde",["pas d'épanchement","!épanchement sans retentissement","!épanchement avec signes de tamponnade"]),
 I("VCI",["!plate / collabée","intermédiaire","!dilatée (> 2,1 cm), peu variable"],{u:"cm",auto:v=>v>2.1?2:null}),
 I("Poumon, glissement pleural",["présent des deux côtés","!absent à droite","!absent à gauche"],{multi:1,ex:[0]}),
 I("Poumon, profil antérieur",["profil A","!profil B (lignes B bilatérales)","!profil A/B asymétrique","!consolidation"]),
 I("Bases pleurales",["pas d'épanchement","!épanchement droit","!épanchement gauche"],{multi:1,ex:[0]}),
 I("eFAST, Morison",FASTo),I("eFAST, spléno-rénal",FASTo),I("eFAST, pelvis",FASTo),
 I("Aorte abdominale",["< 3 cm","!≥ 3 cm (anévrisme)","~non visualisée"],{u:"cm",auto:v=>v>=3?1:0}),
 I("TVP proximale (compression)",["pas de TVP aux points explorés","!veine incompressible","~non recherchée"])],
 syn(g){const k=g.k,o=[];
  if(k(2,2))o.push("épanchement avec signes de tamponnade : choc obstructif");
  if(k(1,1)||k(1,2))o.push("VD dilaté"+(k(11,1)?" + TVP":"")+" : EP grave à évoquer (choc obstructif)");
  if(k(4,1)||k(4,2))o.push("absence de glissement pleural : pneumothorax suspecté (obstructif s'il est compressif)");
  if(k(7,1)||k(8,1)||k(9,1)||k(6,1)||k(6,2))o.push("épanchement intra-abdominal ou pleural : hémorragie à évoquer en contexte (choc hypovolémique)");
  if(k(10,1))o.push("anévrisme de l'aorte abdominale : rupture à évoquer (souvent rétropéritonéale, non vue en FAST)");
  if((k(0,1)||k(0,2))&&(k(3,2)||k(5,1)))o.push("VG altéré avec "+(k(3,2)?"VCI dilatée":"lignes B")+" : choc cardiogénique à évoquer");
  if(k(0,3)&&k(3,0))o.push("VG hyperkinétique, VCI plate : hypovolémie ou vasoplégie (choc distributif) à évoquer");
  return o.length?["Orientation : "+o.join(" ; ")+"."]:[]}},
{id:"coeur",n:"Cœur",sim:["psga","pspa","a4c","sc4c","vci"],it:[
 I("Fenêtres obtenues",["parasternale grand axe","parasternale petit axe","apicale 4 cavités","sous-costale","~échogénicité insuffisante"],{multi:1}),
 I("Fonction VG (visuelle)",["normale","!altérée","!effondrée","!hyperkinétique"]),I("VD",["non dilaté","!dilaté (VD/VG > 1)","!septum paradoxal"],{multi:1,ex:[0]}),
 I("Péricarde",["pas d'épanchement","!épanchement sans retentissement","!épanchement avec signes de tamponnade"]),
 I("TAPSE",["≥ 17 mm","!< 17 mm"],{u:"mm",auto:v=>v<17?1:0}),I("ITV sous-aortique",["normale (18-22 cm)","!basse (< 15 cm)"],{u:"cm",auto:v=>v>=18?0:v<15?1:null}),
 I("VCI",["non dilatée","!dilatée (> 2,1 cm)"],{u:"cm",auto:v=>v>2.1?1:0}),I("Épanchement pleural",["non","!droit","!gauche"],{multi:1,ex:[0]})]},
{id:"poumon",n:"Poumon (BLUE)",sim:["psd","psg","pid","pig","plapsd","plapsg","tvp"],it:[
 I("Glissement pleural droit",["présent","!absent"]),I("Glissement pleural gauche",["présent","!absent"]),
 I("Lignes antérieures droites",["lignes A","!lignes B (≥ 3 par espace)"]),I("Lignes antérieures gauches",["lignes A","!lignes B (≥ 3 par espace)"]),
 I("Consolidation antérieure",["non","!oui"]),I("Point poumon",["non vu","!vu à droite","!vu à gauche"],{multi:1,ex:[0]}),
 I("Pouls pulmonaire (si glissement absent)",["présent","!absent"]),
 I("PLAPS droit",["normal","!épanchement","!consolidation"]),I("PLAPS gauche",["normal","!épanchement","!consolidation"]),
 I("TVP (compression)",["pas de TVP proximale","!TVP","~non recherchée"])],
 syn(g){const k=g.k,a=g.a,o=[],slD=a(0),slG=a(1),lD=a(2),lG=a(3);
  const noSl=k(0,1)||k(1,1),B2=k(2,1)&&k(3,1),A2=k(2,0)&&k(3,0),AB=(k(2,0)&&k(3,1))||(k(2,1)&&k(3,0));
  if(k(5,1)||k(5,2))o.push("point poumon : pneumothorax"+(k(5,1)&&k(5,2)?" bilatéral":k(5,1)?" droit":" gauche"));
  else if(noSl&&k(6,0))o.push("glissement absent mais pouls pulmonaire présent : pas de pneumothorax sous la sonde (apnée, intubation sélective, adhérences ?)");
  else if(noSl&&!B2&&(lD==null||lG==null||k(2,0)||k(3,0)))o.push("profil A' (glissement aboli + lignes A) : pneumothorax suspecté, rechercher le point poumon");
  if(k(4,1))o.push("profil C (consolidation antérieure) : pneumonie probable");
  else if(B2&&noSl)o.push("profil B' (lignes B sans glissement) : pneumonie probable");
  else if(B2)o.push("profil B : œdème pulmonaire hémodynamique probable");
  else if(AB)o.push("profil A/B (asymétrique) : pneumonie probable");
  else if(A2&&!noSl){const pl=k(7,1)||k(7,2)||k(8,1)||k(8,2);
   if(k(9,1))o.push("profil A + TVP : embolie pulmonaire probable");
   else if(k(9,0)&&pl)o.push("profil A sans TVP avec PLAPS : pneumonie probable");
   else if(k(9,0)&&a(7)!=null&&a(8)!=null)o.push("profil A sans TVP ni PLAPS (profil nu) : asthme ou BPCO probable");
   else o.push("profil A : rechercher une TVP puis un PLAPS");}
  return o.length?["Profil BLUE : "+o.join(" ; ")+"."]:[]}},
{id:"vci",n:"VCI",sim:["vci"],it:[I("Diamètre max",["≤ 2,1 cm","!> 2,1 cm"],{u:"cm",auto:v=>v>2.1?1:0}),I("Collapsus inspiratoire",["> 50 %","!< 50 %"],{u:"%",auto:v=>v>50?0:1})],
 syn(g){const k=g.k;if(g.t.vent==1)return["Patient en ventilation mécanique : la VCI n'estime pas la POD (seuils valables en ventilation spontanée)."];if(g.a(0)==null||g.a(1)==null)return[];
  const r=k(0,0)&&k(1,0)?"POD estimée basse (~3 mmHg)":k(0,1)&&k(1,1)?"POD estimée élevée (~15 mmHg)":"POD intermédiaire (~8 mmHg)";return[r+(g.t.vent==0?".":" (si ventilation spontanée).")]},cov:1},
{id:"aorte",n:"Aorte abdominale",sim:["aorte"],it:[I("Visualisation",["complète jusqu'à la bifurcation","~partielle (gaz)"]),I("Diamètre maximal externe-externe",["< 3 cm","!≥ 3 cm (anévrisme)"],{u:"cm",auto:v=>v>=3?1:0}),I("Thrombus mural",["absent","!présent"]),I("Épanchement péritonéal associé",["non","!oui"])],
 syn(g){const k=g.k;if(k(1,1))return[`Anévrisme de l'aorte abdominale${g.m(1)?" de "+g.m(1)+" cm":""}${k(3,1)?" avec épanchement péritonéal":""}. Une FAST négative n'élimine pas une rupture rétropéritonéale.`];if(k(1,0))return[`Aorte abdominale de calibre normal${k(0,1)?" sur les segments visualisés":""}.`];return[]},cov:1},
{id:"vb",n:"Vésicule / voies biliaires",sim:["vb"],it:[I("Lithiase",["non","!oui"]),I("Paroi",["fine","!épaissie > 3 mm"],{u:"mm",auto:v=>v>3?1:0}),I("Murphy échographique",["négatif","!positif"]),I("Liquide péri-vésiculaire",["non","!oui"]),I("Voie biliaire principale",["non dilatée","!dilatée"],{u:"mm"})],
 syn(g){const k=g.k,inf=k(1,1)||k(2,1)||k(3,1);if(k(0,1)&&inf)return["Aspect compatible avec une cholécystite aiguë lithiasique."];if(k(0,0)&&k(1,1))return["Paroi vésiculaire épaissie sans lithiase : signe non spécifique (ascite, insuffisance cardiaque, hypoalbuminémie, hépatite, vésicule vide après un repas)."];return[]}},
{id:"rein",n:"Reins / vessie",sim:["morison","pelvis"],it:[I("Rein droit",["pas de dilatation","!dilatation légère","!dilatation modérée","!dilatation sévère"]),I("Rein gauche",["pas de dilatation","!dilatation légère","!dilatation modérée","!dilatation sévère"]),
 I("Lithiase visible",["non","!rein droit","!rein gauche","!vésicale / jonction urétéro-vésicale"],{multi:1,ex:[0]}),I("Vessie",["vide","volume normal","!globe vésical"],{u:"mL",ph:"volume mL (L × l × H × 0,52)"})]},
{id:"vexus",n:"VExUS",sim:["foie","vci"],it:[I("VCI",["< 2 cm","!≥ 2 cm"],{u:"cm",auto:v=>v>=2?1:0}),I("Veine sus-hépatique",["S > D (normal)","!S < D (anomalie légère)","!S inversée (anomalie sévère)"]),
 I("Veine porte (pulsatilité)",["< 30 % (normal)","!30-49 % (anomalie légère)","!≥ 50 % (anomalie sévère)"],{u:"%",auto:v=>v>=50?2:v>=30?1:0}),I("Doppler intrarénal",["continu (normal)","!discontinu biphasique (anomalie légère)","!discontinu monophasique (anomalie sévère)"])],
 syn(g){const a=g.a;if(a(0)==null)return(a(1)!=null||a(2)!=null||a(3)!=null)?["VCI à mesurer pour grader le VExUS."]:[];if(a(0)==0)return["Grade VExUS 0 (VCI < 2 cm) : pas de congestion veineuse."];
  const d=[a(1),a(2),a(3)],n=d.filter(x=>x!=null).length,sev=d.filter(x=>x==2).length,gr=sev>=2?3:sev==1?2:1,lib=["","anomalies au plus légères","un flux sévèrement anormal : congestion modérée","au moins deux flux sévèrement anormaux : congestion sévère"][gr];
  return[n<3&&gr<3?`Grade VExUS au moins ${gr} (${n} Doppler sur 3 renseigné${n>1?"s":""}).`:`Grade VExUS ${gr} : ${lib}.`]},cov:1},
{id:"dtc",n:"Doppler transcrânien",sim:["dtc"],it:[I("Fenêtre",["droite et gauche","~unilatérale","~absente"]),I("Vm ACM",["normale","!> 120 cm/s"],{u:"cm/s",auto:v=>v>120?1:0}),I("IP",["0,6-1,1","!> 1,4"]),I("Vd",["> 20 cm/s","!< 20 cm/s","!inversée"],{u:"cm/s",auto:v=>v<0?2:v<20?1:0}),
 I("Indice de Lindegaard (Vm ACM / Vm carotide interne)",["≤ 3","!> 3"])],
 syn(g){const k=g.k,o=[];if(k(0,2))return["Fenêtre temporale absente : examen non contributif."];if(k(3,2))o.push("Flux diastolique inversé : aspect d'arrêt circulatoire cérébral, à confirmer par un examen de référence.");else if(k(2,1)||k(3,1))o.push("Aspect d'hypertension intracrânienne probable.");
  if(k(1,1))o.push(k(4,1)?"Vitesses élevées avec indice de Lindegaard > 3 : vasospasme probable.":k(4,0)?"Vitesses élevées avec indice de Lindegaard ≤ 3 : hyperdébit plutôt que vasospasme.":"Vitesses élevées : vasospasme ou hyperdébit (calculer l'indice de Lindegaard).");return o},cov:1},
{id:"tvp",n:"TVP (compression 3 points)",sim:["tvp"],it:["droite","gauche"].flatMap(c=>[`Fémorale commune ${c}`,`Fémorale (cuisse) ${c}`,`Poplitée ${c}`].map(n=>I(n,["compressible","!incompressible","!thrombus visible","~non explorée"],{multi:1,ex:[0,3]}))),
 syn(g){if(g.ab.length)return[`TVP proximale : ${g.ab.join(" ; ")}.`];if(g.nn)return["Pas de TVP proximale aux points explorés ; n'élimine pas une TVP distale."];return[]},cov:1}];
const TRF={sonde:["phased array","convexe","linéaire"],pos:["décubitus dorsal","demi-assis","décubitus latéral gauche"],vent:["ventilation spontanée","ventilation mécanique"],arch:["images non archivées","images archivées"],contrib:["examen contributif","examen non contributif"]};
const crNew=(p,keep)=>({p,v:{},m:{},inc:false,ind:keep?keep.ind:"",ech:keep?keep.ech:"",t:keep?keep.t:{sonde:[],pos:null,vent:null,pep:"",arch:null,ref:"",contrib:null,dt:""}});
let CRS=crNew("fast");
const pad=n=>String(n).padStart(2,"0"),dtLocal=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dtFr=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(s||"");return m?`${m[3]}/${m[2]}/${m[1]} à ${m[4]}:${m[5]}`:""};
const simName=x=>{if(x.id)return x.id;const v=V.find(y=>x.v&&x.v.startsWith(y.n));return v?v.id:null};
function crDraft(P){return store.get("crdraft",[]).map((x,i)=>({...x,i,id:simName(x)})).filter(x=>x.id&&P.sim&&P.sim.includes(x.id))}
function crSel(i){const x=CRS.v[i];return Array.isArray(x)?x:x==null?[]:[x]}
/* lecture de l'état pour un protocole */
function crGet(P){const ab=[],lim=[],limN=[];let nn=0,ans=0;
 P.it.forEach((it,i)=>{const s=crSel(i);if(s.length||(CRS.m[i]||"").trim())ans++;const A=s.filter(k=>it.o[k][1]=="a").map(k=>it.o[k][0]),Li=s.filter(k=>it.o[k][1]=="l").map(k=>it.o[k][0]);
  if(s.some(k=>it.o[k][1]=="n"))nn++;if(A.length)ab.push(`${it.n} : ${A.join(" + ")}`);if(Li.length){lim.push(`${it.n} : ${Li.join(" + ")}`);limN.push(it.n)}});
 return{ab,lim,limN,nn,ans,all:ans==P.it.length,t:CRS.t,k:(i,k)=>crSel(i).includes(k),a:i=>{const s=crSel(i);return s.length?s[0]:null},m:i=>(CRS.m[i]||"").trim()}}
function crText(){const P=PROTO.find(x=>x.id==CRS.p),g=crGet(P),dr=CRS.inc?crDraft(P):[];
 if(!g.ans&&!dr.length)return"";
 const L=[],t=CRS.t;L.push(`Échographie clinique en médecine d'urgence (ECMU) : ${P.n}.`);
 const tr=[`Réalisée le ${dtFr(t.dt)||dtFr(dtLocal(new Date()))}`+(CRS.op&&CRS.op.trim()?` par ${CRS.op.trim()}`:"")+"."];
 if(t.sonde.length)tr.push(`Sonde ${t.sonde.map(k=>TRF.sonde[k]).join(" + ")}.`);if(t.pos!=null)tr.push(`Patient en ${TRF.pos[t.pos]}.`);
 if(t.vent!=null)tr.push(t.vent==1?`Ventilation mécanique${num(t.pep)!=null?` (PEP ${String(t.pep).trim()} cmH2O)`:""}.`:"Ventilation spontanée.");L.push(tr.join(" "));
 if(CRS.ind.trim())L.push(`Indication : ${CRS.ind.trim()}.`);if(CRS.ech)L.push(`Conditions : ${CRS.ech}.`);
 P.it.forEach((it,i)=>{const s=crSel(i),mv=(CRS.m[i]||"").trim();if(!s.length&&!mv)return;const lab=s.map(k=>it.o[k][0]).join(" + ");
  L.push("- "+it.n+" : "+(mv?`${mv} ${it.u}${lab?`, ${lab}`:""}`:lab)+".")});
 if(dr.length){L.push("Coupes d'entraînement du simulateur (SIMULATION, ne concernent pas ce patient) :");dr.forEach(x=>L.push(`- [SIMULATION] ${x.v} : ${x.s}`))}
 const lims=[...g.lim];if(CRS.ech=="échogénicité médiocre")lims.unshift("échogénicité médiocre");if(lims.length)L.push(`Limites : ${lims.join(" ; ")}.`);
 const syn=P.syn&&g.ans?P.syn(g):[],c=[];if(g.ab.length&&(!P.cov||!syn.length))c.push(g.ab.join(" ; ")+".");c.push(...syn);
 const da=dr.filter(x=>x.p>0);if(da.length)c.push(`SIMULATION, anomalie${da.length>1?"s":""} sur coupe${da.length>1?"s":""} d'entraînement : ${da.map(x=>x.v).join(", ")}.`);
 if(!c.length)c.push(g.ans?"pas d'anomalie sur les coupes réalisées.":"");const cc=c.filter(Boolean).join(" ");if(cc)L.push(`Conclusion : ${/^e[A-Z]/.test(cc)?cc:cc[0].toUpperCase()+cc.slice(1)}`);
 if(t.contrib!=null)L.push(TRF.contrib[t.contrib][0].toUpperCase()+TRF.contrib[t.contrib].slice(1)+".");
 if(t.arch!=null)L.push(t.arch==1?`Images archivées${t.ref.trim()?` (réf. ${t.ref.trim()})`:""}.`:"Images non archivées.");
 L.push("Examen ciblé réalisé au lit, ne remplace pas une échographie de référence.");return L.join("\n")}
function mountCR(el){CRS.op=store.get("crop","");if(!CRS.t.dt||!crGet(PROTO.find(x=>x.id==CRS.p)).ans)CRS.t.dt=dtLocal(new Date());CRS.inc=false;
 const chips=(grp,arr,sel)=>`<div class="ch">${arr.map((x,k)=>`<button data-tg="${grp}" data-tk="${k}" class="${(Array.isArray(sel)?sel.includes(k):sel===k)?"on":""}">${esc(x)}</button>`).join("")}</div>`;
 const refresh=()=>{const P=PROTO.find(x=>x.id==CRS.p),t=crText();el.querySelector("#crt").textContent=t||"Coche au moins une rubrique : le compte rendu s'écrit ici. Les rubriques non remplies ne sont pas écrites.";el.querySelector("#crt").style.opacity=t?1:.6;
  const cb=el.querySelector("[data-cc]");cb.disabled=!t;cb.style.opacity=t?1:.45;
  el.querySelectorAll("[data-ci]").forEach(b=>b.classList.toggle("on",crSel(+b.dataset.ci).includes(+b.dataset.ck)));
  P.it.forEach((it,i)=>{const w=el.querySelector(`[data-cw="${i}"]`);if(!w)return;const mv=num(CRS.m[i]),ak=it.auto&&mv!=null?it.auto(mv):null;w.textContent=ak!=null?`→ ${it.o[ak][0]}`:""})};
 const draw=()=>{const P=PROTO.find(x=>x.id==CRS.p),dr=crDraft(P),t=CRS.t;
 el.innerHTML=`<style>.crb{display:grid;gap:10px}.crb .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px}.crb select,.crb input{height:40px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:16px;padding:0 8px;max-width:100%}.crb .row{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:8px 0;border-top:1px solid var(--line)}.crb .ch{display:flex;flex-wrap:wrap;gap:6px}.crb .ch button{min-height:36px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:4px 10px;font-size:14px;cursor:pointer}.crb .ch button.on{background:var(--ink);color:var(--bg)}.crb .ch button.ab.on{background:var(--red);border-color:var(--red);color:#fff}.crb .ch button.lm.on{background:#b07a1e;border-color:#b07a1e;color:#fff}.crb pre{white-space:pre-wrap;font:15px/1.55 system-ui;margin:0}.crb .bt{display:flex;gap:8px;flex-wrap:wrap}.crb .bt button{height:44px;border-radius:12px;border:0;padding:0 14px;font-weight:700;cursor:pointer;background:var(--red);color:#fff}.crb .bt button.alt{background:var(--card);color:var(--ink);border:1px solid var(--line)}.crb details summary{cursor:pointer;font-weight:600;padding:6px 0}.crb .mrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.crb .sim{border:1px dashed #b07a1e;border-radius:12px;padding:10px}.crb .sim li{margin:4px 0}.crb .sim li button{border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:8px;height:30px;padding:0 8px;cursor:pointer;margin-left:6px}.crb label.ck{display:flex;gap:8px;align-items:center;font-weight:600}.crb label.ck input{height:22px;width:22px}</style>
 <div class="crb"><div class="card"><b>Compte rendu d'échographie clinique (ECMU)</b><p class="hint" style="margin:4px 0 8px">Un examen = un compte rendu. Coche ce que tu as vu ; une mesure saisie coche la case correspondante ; les rubriques non remplies ne sont pas écrites.</p>
 <select id="crp" aria-label="Examen">${PROTO.map(x=>`<option value="${x.id}" ${x.id==CRS.p?"selected":""}>${esc(x.n)}</option>`).join("")}</select>
 <div class="row"><label for="cri">Indication</label><input id="cri" value="${esc(CRS.ind)}" placeholder="ex. hypotension, traumatisme, dyspnée"></div>
 <div class="row"><span>Échogénicité</span><div class="ch">${["bonne échogénicité","échogénicité moyenne","échogénicité médiocre"].map(x=>`<button data-ce="${x}" class="${CRS.ech==x?"on":""}">${x}</button>`).join("")}</div></div>
 <details class="row"${t.sonde.length||t.pos!=null||t.vent!=null||(CRS.op||"").trim()?" open":""}><summary>Traçabilité (date, opérateur, sonde, position, ventilation)</summary>
  <div class="row"><label for="crdt">Date et heure</label><input id="crdt" type="datetime-local" value="${esc(t.dt)}"></div>
  <div class="row"><label for="crop">Opérateur</label><input id="crop" value="${esc(CRS.op||"")}" placeholder="ex. Dr Nom (mémorisé)"></div>
  <div class="row"><span>Sonde</span>${chips("sonde",TRF.sonde,t.sonde)}</div>
  <div class="row"><span>Position</span>${chips("pos",TRF.pos,t.pos)}</div>
  <div class="row"><span>Ventilation</span>${chips("vent",TRF.vent,t.vent)}${t.vent==1?`<input id="crpep" inputmode="decimal" placeholder="PEP (cmH2O)" value="${esc(t.pep)}" style="max-width:180px">`:""}</div></details>
 ${P.it.map((it,i)=>`<div class="row"><span>${esc(it.n)}${it.multi?' <span class="hint">(plusieurs choix possibles)</span>':""}</span><div class="ch">${it.o.map(([x,ty],k)=>`<button data-ci="${i}" data-ck="${k}" class="${ty=="a"?"ab":ty=="l"?"lm":""}">${esc(x)}</button>`).join("")}</div>${it.u?`<div class="mrow"><input data-cm="${i}" inputmode="decimal" placeholder="${esc(it.ph||"mesure ("+it.u+")")}" value="${esc(CRS.m[i]||"")}" style="max-width:220px"><span class="hint" data-cw="${i}"></span></div>`:""}</div>`).join("")}
 <div class="row"><span>Bilan</span>${chips("contrib",TRF.contrib,t.contrib)}${chips("arch",TRF.arch,t.arch)}${t.arch==1?`<input id="crref" placeholder="référence des images" value="${esc(t.ref)}" style="max-width:220px">`:""}</div></div>
 ${dr.length?`<div class="card sim"><label class="ck"><input type="checkbox" id="crinc" ${CRS.inc?"checked":""}> Inclure les coupes d'entraînement (SIMULATION)</label><p class="hint" style="margin:4px 0">Coupes ajoutées depuis le simulateur : elles ne concernent pas un patient. Décoché par défaut ; vidées au changement d'examen.</p><ul style="margin:0;padding-left:18px">${dr.map(x=>`<li>${esc(x.v)} : ${esc(x.s)}<button data-cdel="${x.i}" aria-label="Supprimer">✕</button></li>`).join("")}</ul></div>`:""}
 <div class="card"><pre id="crt"></pre><div class="bt" style="margin-top:10px"><button data-cc>Copier le compte rendu</button><button class="alt" data-cr>Effacer</button></div></div></div>`;
 el.querySelector("#crp").onchange=e=>{CRS={...crNew(e.target.value,CRS),op:CRS.op};store.set("crdraft",[]);draw()};
 el.querySelector("#cri").oninput=e=>{CRS.ind=e.target.value;refresh()};
 el.querySelector("#crdt").oninput=e=>{CRS.t.dt=e.target.value;refresh()};
 el.querySelector("#crop").oninput=e=>{CRS.op=e.target.value;store.set("crop",CRS.op);refresh()};
 const pe=el.querySelector("#crpep");if(pe)pe.oninput=e=>{CRS.t.pep=e.target.value;refresh()};const rf=el.querySelector("#crref");if(rf)rf.oninput=e=>{CRS.t.ref=e.target.value;refresh()};
 const ic=el.querySelector("#crinc");if(ic)ic.onchange=e=>{CRS.inc=e.target.checked;refresh()};
 el.querySelectorAll("[data-cm]").forEach(x=>x.oninput=e=>{const i=+x.dataset.cm,it=P.it[i];CRS.m[i]=e.target.value;const mv=num(e.target.value);if(it.auto&&mv!=null){const k=it.auto(mv);if(k!=null)CRS.v[i]=[k]}refresh()});
 refresh()};
 draw();el.onclick=e=>{const b=e.target.closest("button");if(!b)return;const P=PROTO.find(x=>x.id==CRS.p);
 if(b.dataset.ci!=null){const i=+b.dataset.ci,k=+b.dataset.ck,it=P.it[i];let s=crSel(i);
  if(it.multi){if(s.includes(k))s=s.filter(x=>x!=k);else{const ex=it.ex||[];s=ex.includes(k)?[k]:[...s.filter(x=>!ex.includes(x)),k]}}else s=s.includes(k)?[]:[k];
  CRS.v[i]=s;const mv=num(CRS.m[i]);if(it.auto&&mv!=null){const ak=it.auto(mv);if(ak!=null&&!s.includes(ak)){CRS.m[i]="";const inp=el.querySelector(`[data-cm="${i}"]`);if(inp)inp.value=""}}refresh()}
 else if(b.dataset.tg){const g=b.dataset.tg,k=+b.dataset.tk,t=CRS.t;if(g=="sonde")t.sonde=t.sonde.includes(k)?t.sonde.filter(x=>x!=k):[...t.sonde,k];else t[g]=t[g]===k?null:k;
  if(g=="vent"||g=="arch")draw();else{el.querySelectorAll(`[data-tg="${g}"]`).forEach(x=>x.classList.toggle("on",g=="sonde"?t.sonde.includes(+x.dataset.tk):t[g]===+x.dataset.tk));refresh()}}
 else if(b.dataset.ce){CRS.ech=CRS.ech==b.dataset.ce?"":b.dataset.ce;el.querySelectorAll("[data-ce]").forEach(x=>x.classList.toggle("on",x.dataset.ce==CRS.ech));refresh()}
 else if(b.dataset.cdel!=null){const d=store.get("crdraft",[]);d.splice(+b.dataset.cdel,1);store.set("crdraft",d);draw()}
 else if(b.hasAttribute("data-cr")){CRS={...crNew(CRS.p),op:CRS.op};CRS.t.dt=dtLocal(new Date());store.set("crdraft",[]);draw()}
 else if(b.hasAttribute("data-cc")){const t=crText();if(!t)return;try{navigator.clipboard.writeText(t).then(()=>b.textContent="Copié ✓",()=>b.textContent="Sélectionne le texte")}catch(e){b.textContent="Sélectionne le texte"}}}}

return{mount,mountCR}})();
