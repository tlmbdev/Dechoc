/* Le Petit Déchoc — Simulation SMUR : intervention complète en solo, hors ligne.
   Appel → départ (sac en 20 s) → arrivée (ambiance, sécurité) → prise en charge (moniteur vivant, actions libres)
   → bilan à la régulation → orientation/transport → débriefing (score, chronologie, renvois "f:id").
   Doses : reprises des fiches de l'appli (window.__T.F) et de la table des doses (D, index.html) ; chaque repère cite sa fiche.
   Seuils « dangereux » (en général ≥ 2 × la dose haute) et délais-objectifs non chiffrés par les fiches : seuils pédagogiques, À FAIRE VALIDER. */
window.SMUR=(function(){
"use strict";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem("udp_"+k));if(v==null)return d;if(d!=null&&(Array.isArray(d)!==Array.isArray(v)||typeof v!==typeof d))return d;return v}catch(e){return d}},set(k,v){try{localStorage.setItem("udp_"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("udp_"+k)}catch(e){}}};
const fr=(n,d=1)=>(+n).toLocaleString("fr-FR",{maximumFractionDigits:d});
const mmss=s=>{const n=s<0;s=Math.abs(Math.floor(s));return (n?"-":"")+Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const parseN=v=>{const s=String(v??"").trim().replace(/\s+/g,"").replace(",",".");return /^\d{1,6}(\.\d{1,4})?$/.test(s)?+s:NaN};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const first=(...a)=>{const l=a.filter(x=>x!=null);return l.length?Math.min(...l):null};
const shuffle=a=>{const o=a.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o};
const ftitle=id=>{try{const f=window.__T&&__T.F.find(x=>x.id==id);return f?f.t:id}catch(e){return id}};

/* ---------- MATÉRIEL (1 = toujours dans l'UMH) ---------- */
const BAG=[["defib","Scope-défibrillateur, électrodes",1],["o2","Oxygène, BAVU, aspiration",1],["drog","Ampoulier, solutés, perfusion",1],["iot","Sac intubation : vidéolaryngoscope, i-gel"],["io","Perforateur intra-osseux"],["hemo","Kit hémorragie : garrots, ceinture pelvienne"],["immo","Matelas coquille, collier cervical"],["echo","Échographe portable"],["acc","Kit accouchement + réa néonatale"],["ped","Sac pédiatrique (masques, réglette)"],["chaud","Couvertures, réchauffeur de solutés"],["lucas","Massage cardiaque mécanique"],["cyan","Cyanokit (hydroxocobalamine)"],["vni","Valve CPAP / VNI de transport"]];
const BAGN=Object.fromEntries(BAG.map(b=>[b[0],b[1]]));

/* ---------- MÉDICAMENTS : voies → unité saisie ; h = repère général (fiches de l'appli) ---------- */
const DR={
 adre:{n:"Adrénaline",r:{"IV/IO":"mg","IM":"mg","IVSE":"µg/kg/min"},f:"acr",h:"ACR : 1 mg IV/IO / 3-5 min (fiche acr). Anaphylaxie : 0,01 mg/kg IM (max 0,5 mg), IV 50 µg si réfractaire, PSE 0,05-0,1 µg/kg/min (fiche ana). Nouveau-né : 20 µg/kg IV/IO (fiche pd_nouveau_ne)."},
 amio:{n:"Amiodarone",r:{"IV/IO":"mg"},f:"acr",h:"ACR choquable : 300 mg après le 3e choc, 150 mg après le 5e (fiche acr)."},
 lido:{n:"Lidocaïne",r:{"IV/IO":"mg"},f:"acr",h:"Si pas d'amiodarone : 100 mg après le 3e choc, 50 mg après le 5e (fiche acr)."},
 nad:{n:"Noradrénaline (PSE)",r:{"IVSE":"mL/h"},f:"re_amines",pse:1,h:"Départ 0,1-0,3 µg/kg/min (tartrate), titrer sur la PAM (fiche re_amines). Seringue 1 mg/mL « 1 dans 1 » : 1 mL/h = 1 mg/h ; 0,5 mg/mL « 1 dans 2 » : 1 mL/h = 0,5 mg/h."},
 atro:{n:"Atropine",r:{"IV/IO":"mg"},f:"cardio_brady",h:"Bradycardie : 0,5 mg IV, à répéter (max 3 mg) (table des doses)."},
 asp:{n:"Aspirine",r:{"IV/IO":"mg"},f:"scast",h:"SCA : 75-250 mg IV (fiche scast)."},
 hnf:{n:"Héparine (HNF)",r:{"IV/IO":"UI"},f:"scast",h:"SCA ST+ angioplastie : 70-100 UI/kg IV (fiche scast)."},
 tnk:{n:"Ténectéplase",r:{"IV/IO":"mg"},f:"scast",h:"SCA ST+ seulement si angioplastie impossible < 120 min (fiche scast) ; AVC : après imagerie (fiche avc)."},
 isdn:{n:"Isosorbide dinitrate (bolus)",r:{"IV/IO":"mg"},f:"oap",h:"OAP si PAS > 110 : 1-2 mg IV / 5 min (fiche oap). CI : hypotension, infarctus du VD."},
 furo:{n:"Furosémide",r:{"IV/IO":"mg"},f:"oap",h:"OAP : 20-40 mg IV sans diurétique au long cours (fiche oap)."},
 urap:{n:"Urapidil",r:{"IV/IO":"mg"},f:"cardio_hta",h:"Urgence hypertensive : 25 mg IV en 20 s (table des doses). AVC : ne traiter que si PA > 220/120 sans thrombolyse (fiche avc)."},
 morph:{n:"Morphine (titration)",r:{"IV/IO":"mg"},f:"tr_avp",h:"Titration 3 mg IV / 5 min (2 mg si ≤ 60 kg) (fiches tr_avp, tr_brulure_grave)."},
 keta:{n:"Kétamine (analgésie)",r:{"IV/IO":"mg"},f:"tr_avp",h:"Analgésie : 0,15-0,3 mg/kg IV lente (fiche tr_avp). Induction : passer par le geste IOT / ISR."},
 para:{n:"Paracétamol",r:{"IV/IO":"mg"},f:"pd_poids_doses",h:"IV : 10-50 kg 15 mg/kg ; ≥ 50 kg 1 g (table des doses)."},
 clona:{n:"Clonazépam",r:{"IV/IO":"mg"},f:"eme",h:"EME adulte : 0,015 mg/kg IV lent, 1 mg (max 1 mg ; obèse 1,5 mg), 1 fois à 5 min (fiche eme). Pas de dose enfant dans l'appli."},
 mida:{n:"Midazolam",r:{"IM":"mg","Buccale":"mg","IV/IO":"mg"},f:"eme",h:"EME adulte : 10 mg IM (5 mg si < 40 kg) (fiche eme). Enfant : buccal 5 mg de 1 à 5 ans, IV 0,15-0,2 mg/kg, IM 0,2 mg/kg max 10 mg (fiche pd_convulsion)."},
 diaz:{n:"Diazépam",r:{"Intrarectale":"mg"},f:"pd_convulsion",h:"Enfant : 0,5 mg/kg intrarectal (max 10 mg) (fiche pd_convulsion)."},
 leve:{n:"Lévétiracétam",r:{"IV/IO":"mg"},f:"eme",h:"Adulte : 60 mg/kg IV, max 4 500 mg (fiche eme). Enfant : 40-60 mg/kg en 5 min (fiche pd_convulsion)."},
 valp:{n:"Valproate",r:{"IV/IO":"mg"},f:"eme",h:"Adulte : 40 mg/kg IV, max 3 000 mg ; éviter chez la femme en âge de procréer (fiche eme)."},
 fosph:{n:"Fosphénytoïne",r:{"IV/IO":"mg EP"},f:"eme",h:"Adulte : 20 mg EP/kg, max 1 500 mg EP, ≤ 150 mg EP/min sous scope (fiche eme)."},
 phb:{n:"Phénobarbital",r:{"IV/IO":"mg"},f:"eme",h:"Adulte : 15 mg/kg IV lent (fiche eme). Enfant : 20 mg/kg, max 1 g (fiche pd_convulsion)."},
 g30:{n:"Glucose 30 %",r:{"IV/IO":"mL"},f:"hypog",h:"Hypoglycémie adulte : 30-50 mL IVD (table des doses)."},
 g10:{n:"Glucose 10 %",r:{"IV/IO":"mL"},f:"pd_nouveau_ne",h:"Enfant / nouveau-né : 2 mL/kg si glycémie basse (fiches pd_poids_doses, pd_nouveau_ne)."},
 nacl:{n:"NaCl 0,9 % (bolus)",r:{"IV/IO":"mL"},f:"re_choc_approche",h:"Selon la situation : anaphylaxie 20 mL/kg, enfant 10 mL/kg, traumatisé limité aux objectifs de PAS."},
 rl:{n:"Ringer lactate (bolus)",r:{"IV/IO":"mL"},f:"tr_brulure_grave",h:"Brûlé > 20 % : 20 mL/kg la 1re heure (fiche tr_brulure_grave)."},
 txa:{n:"Acide tranexamique",r:{"IV/IO":"g"},f:"choch",h:"Traumatisé < 3 h : 1 g IV en 10 min puis 1 g sur 8 h (fiche choch)."},
 hydro:{n:"Hydroxocobalamine (Cyanokit)",r:{"IV/IO":"g"},f:"nm_tox_cyanure",h:"Fumées + coma/choc : 5 g IV en 15 min (enfant 70 mg/kg), 2e dose possible, max 10 g (fiche nm_tox_cyanure)."},
 manni:{n:"Mannitol 20 %",r:{"IV/IO":"mL"},f:"tcg",h:"Engagement : 0,25-1 g/kg en 20 min = 1,25-5 mL/kg (fiche tcg)."},
 salbu:{n:"Salbutamol",r:{"Nébulisation":"mg"},f:"ana",h:"Bronchospasme : 5 mg nébulisé sous O2 6-8 L/min (table des doses)."},
 mpred:{n:"Méthylprednisolone",r:{"IV/IO":"mg"},f:"ana",h:"1 mg/kg IV (table des doses) ; seconde ligne dans l'anaphylaxie (fiche ana)."},
 ocyto:{n:"Ocytocine",r:{"IV/IO":"UI","IM":"UI"},f:"ch_accouchement",h:"5-10 UI IV ou IM au dégagement des épaules ou juste après la naissance (fiche ch_accouchement)."}};
const NONIV=["IM","Buccale","Intrarectale","Nébulisation"];

/* ---------- ACTIONS : c catégorie, g groupe, d durée simulée (s), bag matériel requis, f fiche d'aide ---------- */
const G1n="Monitorage · arrêt cardiaque",G2n="Voies aériennes · ventilation",G3n="Circulation · hémorragie",G4n="Position · thermique · protection",G5n="Accouchement · nouveau-né";
const ACT={
 exA:{c:"ex",n:"A · Voies aériennes",d:20},exB:{c:"ex",n:"B · Respiration",d:20},exC:{c:"ex",n:"C · Circulation, saignement",d:20},
 exD:{c:"ex",n:"D · Neuro : Glasgow, pupilles",d:25},exE:{c:"ex",n:"E · Exposition : lésions, peau",d:30},exH:{c:"ex",n:"Interrogatoire : témoins, ATCD, traitements",d:40},
 scope:{c:"ge",g:G1n,n:"Scope : ECG, SpO2, PNI",d:30,f:"iade_sac_smur"},pads:{c:"ge",g:G1n,n:"Électrodes de défibrillation + analyse",d:20,f:"acr"},
 analyse:{c:"ge",g:G1n,n:"Analyse du rythme (pause < 10 s)",d:10,f:"acr"},choc:{c:"ge",g:G1n,n:"Défibrillation…",d:10,f:"acr",form:"choc"},
 mce:{c:"ge",g:G1n,n:"MCE : démarrer / arrêter",d:5,f:"acr"},lucas:{c:"ge",g:G1n,n:"Massage cardiaque mécanique",d:60,bag:"lucas",f:"acr"},
 stop:{c:"ge",g:G1n,n:"Arrêter la réanimation (décès)",d:0,f:"acr"},
 o2lun:{c:"ge",g:G2n,n:"O2 lunettes 3 L/min",d:10,f:"re_ohd"},o2mhc:{c:"ge",g:G2n,n:"O2 masque haute concentration 15 L/min",d:10,f:"re_ohd"},
 bavu:{c:"ge",g:G2n,n:"Ventilation au BAVU",d:15,f:"iade_preox"},vni:{c:"ge",g:G2n,n:"CPAP / VNI…",d:60,bag:"vni",f:"re_vni",form:"vni"},
 sga:{c:"ge",g:G2n,n:"Dispositif supraglottique (i-gel)",d:30,bag:"iot",f:"acr"},iot:{c:"ge",g:G2n,n:"IOT / ISR…",d:180,bag:"iot",f:"isr",form:"iot"},
 resp:{c:"ge",g:G2n,n:"Respirateur : réglages…",d:20,f:"re_vm_modes",form:"resp"},sedat:{c:"ge",g:G2n,n:"Sédation-analgésie continue (PSE)",d:30,f:"re_sedation"},
 exsuf:{c:"ge",g:G2n,n:"Exsufflation / thoracostomie",d:40,f:"tr_g_exsuff"},expulseau:{c:"ge",g:G2n,n:"Manœuvre d'expulsion de l'eau (Heimlich)",d:60,f:"nm_noyade"},
 vvp:{c:"ge",g:G3n,n:"Voie veineuse périphérique",d:60,f:"vvp"},io:{c:"ge",g:G3n,n:"Voie intra-osseuse",d:40,bag:"io",f:"io"},
 garrot:{c:"ge",g:G3n,n:"Garrot tactique",d:30,bag:"hemo",f:"tr_g_garrot"},ceint:{c:"ge",g:G3n,n:"Ceinture pelvienne",d:60,bag:"hemo",f:"tr_g_ceinture"},
 pans:{c:"ge",g:G3n,n:"Pansement compressif / hémostatique",d:45,bag:"hemo",f:"tr_g_garrot"},
 collier:{c:"ge",g:G4n,n:"Restriction du rachis : collier + matelas",d:90,bag:"immo",f:"tr_g_immobilisation"},pls:{c:"ge",g:G4n,n:"PLS, aspiration, protection",d:15,f:"eme"},
 assis:{c:"ge",g:G4n,n:"Position demi-assise",d:15,f:"oap"},jambes:{c:"ge",g:G4n,n:"Allongé, jambes surélevées",d:15,f:"ana"},tete30:{c:"ge",g:G4n,n:"Tête à 30°, axe tête-cou-tronc",d:15,f:"tcg"},
 couv:{c:"ge",g:G4n,n:"Déshabiller, sécher, couvrir (isotherme)",d:45,bag:"chaud",f:"iade_hypothermie"},rechauf:{c:"ge",g:G4n,n:"Réchauffement : solutés chauds, cellule chauffée",d:30,bag:"chaud",f:"iade_hypothermie"},
 refroid:{c:"ge",g:G4n,n:"Refroidir la brûlure (eau tempérée)",d:60,f:"tr_brulure_grave"},bijoux:{c:"ge",g:G4n,n:"Retirer vêtements et bijoux",d:30,f:"tr_brulure_grave"},
 expuls:{c:"ge",g:G5n,n:"Accompagner l'expulsion",d:60,bag:"acc",f:"ch_accouchement",obs:1},clamp:{c:"ge",g:G5n,n:"Clamper et couper le cordon",d:15,bag:"acc",f:"pd_nouveau_ne",obs:1},
 nnsec:{c:"ge",g:G5n,n:"NN : sécher, stimuler, bonnet, couvrir",d:20,f:"pd_nouveau_ne",obs:1},nninsuf:{c:"ge",g:G5n,n:"NN : 5 insufflations prolongées…",d:15,bag:"acc",f:"pd_nouveau_ne",form:"nninsuf",obs:1},
 nnvent:{c:"ge",g:G5n,n:"NN : ventilation 30/min",d:30,bag:"acc",f:"pd_nouveau_ne",obs:1},nnspo2:{c:"ge",g:G5n,n:"NN : saturomètre main droite",d:15,f:"pd_nouveau_ne",obs:1},
 nnmce:{c:"ge",g:G5n,n:"NN : MCE 3:1",d:30,f:"pd_nouveau_ne",obs:1},peau:{c:"ge",g:G5n,n:"Peau à peau avec la mère",d:15,f:"ch_accouchement",obs:1},
 ecg12:{c:"xm",n:"ECG 12 dérivations",d:60,f:"ecg"},ecgdr:{c:"xm",n:"ECG V3R-V4R et V7-V9",d:45,f:"scast"},gly:{c:"xm",n:"Glycémie capillaire",d:20,f:"hypog"},
 temp:{c:"xm",n:"Température centrale (sonde)",d:30,f:"nm_hypothermie"},hb:{c:"xm",n:"HémoCue",d:30,f:"choch"},spco:{c:"xm",n:"SpCO (CO-oxymètre de pouls)",d:15,f:"nm_tox_co"},
 capno:{c:"xm",n:"Capnographie",d:15,f:"iade_capno"},prelev:{c:"xm",n:"Prélèvements sanguins (tubes)",d:30},
 efast:{c:"xm",n:"Écho eFAST",d:120,bag:"echo",f:"fast"},epoum:{c:"xm",n:"Écho pulmonaire",d:60,bag:"echo",f:"poumon"},ecoeur:{c:"xm",n:"Écho cœur",d:60,bag:"echo",f:"rush"},evci:{c:"xm",n:"Écho VCI",d:40,bag:"echo",f:"vci"},
 r_smur:{c:"rf",n:"2e équipe SMUR",d:10},r_pomp:{c:"rf",n:"Pompiers (VSAV, brancardage)",d:10},r_heli:{c:"rf",n:"Hélicoptère sanitaire",d:10},r_ped:{c:"rf",n:"SMUR pédiatrique",d:10},r_pol:{c:"rf",n:"Forces de l'ordre",d:10},
 g_senior:{c:"rg",n:"Avis du médecin régulateur (senior)",d:30},g_cath:{c:"rg",n:"Alerte salle de cathé (cardiologue interventionnel)",d:30,f:"scast"},g_avc:{c:"rg",n:"Alerte filière AVC (neurologue)",d:30,f:"avc"},
 g_trauma:{c:"rg",n:"Pré-alerte trauma center",d:30,f:"tr_avp"},g_rea:{c:"rg",n:"Demande de place en réanimation",d:30},g_ohb:{c:"rg",n:"Avis centre hyperbare",d:30,f:"nm_tox_co"},
 g_ecls:{c:"rg",n:"Alerte équipe ECMO / ECLS",d:30,f:"nm_hypothermie"},g_ctb:{c:"rg",n:"Alerte centre de brûlés",d:30,f:"tr_brulure_grave"},g_mat:{c:"rg",n:"Alerte maternité / pédiatre",d:30,f:"ch_accouchement"}};
const CATS=[["ex","Examen"],["ge","Gestes"],["mx","Médicaments"],["xm","Examens"],["rf","Renforts"],["rg","Régulation"]];
const REGDEF={g_senior:"« Reçu, je suis la prise en charge avec toi ; rappelle-moi pour le bilan. »",g_cath:"« Le cardiologue ne retient pas d'indication de salle de cathé sur ces éléments. »",g_avc:"« Le neurologue ne retient pas d'alerte AVC sur ces éléments. »",
 g_trauma:"« Trauma center prévenu, en attente du bilan. »",g_rea:"« Je cherche une place de réanimation. »",g_ohb:"« Le centre hyperbare ne retient pas d'indication. »",g_ecls:"« L'équipe ECLS ne retient pas d'indication. »",
 g_ctb:"« Le CTB attend ton bilan complet. »",g_mat:"« Maternité prévenue. »",r_smur:"« Pas de 2e SMUR disponible avant 25 min. »",r_pomp:"« VSAV engagé, arrivée dans 8 min. »",r_heli:"« Hélicoptère engagé, posé dans 15 min. »",r_ped:"« SMUR pédiatrique engagé, 25 min. »",r_pol:"« Police engagée. »"};
const DEST=[["tc1","Trauma center niveau 1 (déchoc, neurochirurgie)"],["cath","Salle de cathétérisme (admission directe)"],["unv_nri","UNV avec thrombectomie (neuroradiologie interventionnelle)"],["unv","UNV de proximité (thrombolyse, puis transfert)"],["usic","USIC (soins intensifs cardiologiques)"],["mat3","Maternité niveau 2-3 (néonatologie), mère et enfant ensemble"],["mat1","Maternité de niveau 1 la plus proche"],["ctb","Centre de traitement des brûlés"],["ohb","Caisson hyperbare (centre d'OHB avec réa)"],["ecls","Centre avec ECMO / ECLS"],["rea","Réanimation polyvalente"],["reaped","Réanimation pédiatrique"],["urgped","Urgences pédiatriques"],["sau","SAU (déchoc) de l'hôpital le plus proche"],["lsp","Laisser sur place"]];
const DESTN=Object.fromEntries(DEST);
const RHS={sinus:"Sinusal",brady:"Bradycardie",fa:"FA",fv:"FV",tv:"TV sans pouls",asys:"Asystolie",aesp:"AESP"};
const RHN={sinus:"Sinusal",brady:"Bradycardie",fa:"FA",fv:"Fibrillation ventriculaire",tv:"TV sans pouls",asys:"Asystolie",aesp:"AESP (pas de pouls)"};
const ARR=["fv","tv","asys","aesp"];

/* ---------- ÉTAT et outils du moteur ---------- */
let S=null,root=null,tmr=0,raf=0,ecgS={x:0,tt:0,last:0,prevR:-1,nextR:0,py:null};
const isArr=()=>ARR.includes(S.rh);
const rel=()=>S.c==null?0:S.T-S.c;
function log(k,x){S.log.push({t:rel(),k,x})}
function err(lvl,x,f){S.err.push({t:rel(),lvl,x,f:f||null});log(lvl=="danger"?"dng":"err",(lvl=="danger"?"DANGER : ":"Erreur : ")+x)}
function once(id,lvl,x,f){if(S.once[id])return;S.once[id]=1;if(lvl=="evt")log("evt",x);else err(lvl,x,f)}
const A=id=>S.done[id]?S.done[id][0]:null,An=id=>(S.done[id]||[]).length;
const after=(id,T)=>T==null?null:((S.done[id]||[]).find(x=>x>=T-S.c)??null);
const G=(k,ok)=>(S.giv[k]||[]).filter(e=>ok?e.lvl=="ok":e.lvl!="refus");
const G1=(k,ok)=>{const g=G(k,ok);return g.length?g[0].t:null};
const vol=ks=>ks.reduce((s,k)=>s+G(k).reduce((a,e)=>a+e.d,0),0);
const volT=(ks,v)=>{const l=ks.flatMap(k=>G(k)).sort((a,b)=>a.t-b.t);let s=0;for(const e of l){s+=e.d;if(s>=v)return e.t}return null};
const benzos=ok=>["clona","mida","diaz"].flatMap(k=>G(k,ok)).sort((a,b)=>a.t-b.t);
const line2=ok=>["leve","valp","fosph","phb"].flatMap(k=>G(k,ok)).sort((a,b)=>a.t-b.t);
function to(o,k,tg,rate,dt){const s=rate*dt/60;o[k]+=clamp(tg-o[k],-s,s)}
const hasIV=()=>An("vvp")>0||An("io")>0;
function oxy(){const f=S.f;if(f.iot||f.sga)return f.fio2=="titr"?"t":"100";if(f.vniOn)return"vni";if(f.bavu)return"bavu";if(f.mhc)return"mhc";if(f.lun)return"lun";return"aa"}
const O2=(m)=>m[oxy()];
function arrest(rh,why){if(isArr())return;S.rh=rh;S.f.arrT=S.T;S.f.sec=1;S.f.mce=0;S.f.rosc=null;S.res={t:"Alarme",x:"Arrêt cardiaque : "+why};log("evt","ACR : "+why)}
function rosc(why){S.rh="sinus";S.f.rosc=S.T;if(S.f.roscT==null)S.f.roscT=rel();S.f.sec=0;S.f.mce=0;S.f.lucas=0;log("ok","RACS : "+why);S.res={t:"RACS",x:why}}
const dep=n=>n?(S.v2Dep||S.v2):(S.vDep||S.v);
const pam=v=>Math.round((v.pas+2*v.pad)/3);
const SENIOR={lvl:"Interne",l:"Appel du senior (régulateur) dès que la réanimation débute",p:5,lim:600,t:()=>A("g_senior"),f:"acr"};
const noFlowKey=(p)=>({l:"MCE continu : pauses < 10 % du temps d'arrêt",p,t:()=>S.arrDur>30&&S.noflow<=0.1*S.arrDur?0:null,f:"acr"});

/* ---------- SCÉNARIOS ---------- */
const SC=[
/* 1 */{id:"acr",n:"ACR adulte en FV",cat:"Cardio",ag:"58 ans",sx:"Homme",kg:85,ter:"HTA, tabac 40 PA, angor d'effort",
 call:{m:"Homme inconscient qui ne respire pas",c:"Effondrement devant son épouse à 07h12 après 30 min de douleur thoracique. MCE par l'épouse guidé par l'assistant de régulation. VSAV engagé, non arrivé.",l:"Pavillon, Dammarie-lès-Lys",d:8},
 need:["iot"],
 scene:{x:"Salon encombré, patient au sol entre la table et le canapé. L'épouse masse, épuisée. Aucun danger particulier.",
  secu:[["Dégager l'espace autour du patient",1],["Relais immédiat du massage par l'ambulancier",1],["Attendre les pompiers avant de toucher le patient",0],["Faire d'abord un ECG 12 dérivations",0]],
  amb:["ACR devant témoin à 07h12, MCE par témoin depuis 8 min, RCP médicalisée en cours","Patient inconscient, je vous rappelle","ACR ancien, réanimation probablement vaine"]},
 v0:{fc:0,pas:0,pad:0,spo2:0,fr:0,etco2:4,temp:36.4,gly:1.42,gcs:3},rh:"fv",f0:{mce:1},noRosc:1,
 ex:{A:"Bouche libre, pas de corps étranger.",B:S=>S.f.rosc?"Ventilation assistée, murmure vésiculaire symétrique.":"Aucune ventilation spontanée.",C:S=>S.f.rosc?"Pouls carotidien et radial présents, extrémités froides.":"Pas de pouls carotidien. MCE efficace par l'équipe.",
  D:S=>S.f.rosc?"GCS 3, pupilles intermédiaires réactives.":"GCS 3, pupilles intermédiaires.",E:"Pas de lésion traumatique. Pas de patch ni de pacemaker.",H:"Épouse : douleur thoracique constrictive 30 min avant l'effondrement à 07h12, devant elle ; MCE commencé à 07h14. ATCD : HTA, tabac 40 PA, angor d'effort. Traitements : ramipril, aspirine. Poids 85 kg."},
 ecg:S=>S.f.rosc?"Sinusal 110/min. Sus-décalage ST 3 mm en DII, DIII, aVF, miroir en DI-aVL : SCA ST+ inférieur.":"Pendant la RCP : pas d'ECG 12 dérivations, analyse du rythme sur le scope.",
 echo:{ecoeur:S=>S.f.rosc?"VG hypokinétique inférieur, FEVG ≈ 40 %, pas d'épanchement, VD non dilaté.":"Pas de contraction organisée (FV) ; pas d'épanchement ; VD non dilaté. Écho seulement pendant les pauses, sans les allonger (fiche ec_acr).",efast:"Pas d'épanchement.",epoum:"Glissement pleural bilatéral.",evci:"VCI 1,8 cm."},
 reg:{g_cath:S=>S.f.rosc?"« Cardiologue interventionnel prévenu : admission directe en salle, coronaire probable. »":"« Rappelle-moi après le RACS avec l'ECG. »",g_rea:"« Réa de l'hôpital avec coronarographie 24 h/24 prévenue. »",g_ecls:"« ECLS discutée si ACR réfractaire : rappelle à 20 min de low-flow. »"},
 rx:{adre:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche acr : 1 mg IV/IO toutes les 3-5 min",
   when(S){const f=S.f;if(!isArr())return{lvl:"danger",x:"Bolus d'adrénaline 1 mg chez un patient qui a un pouls"};const g=G("adre").filter(e=>e.route=="IV/IO");if(g.length&&S.T-g[g.length-1].T<180)return{lvl:"err",x:"Moins de 3 min depuis la dernière adrénaline"};if(S.rh=="fv"&&(f.nsh||0)<3)return{lvl:"err",x:"FV : adrénaline après le 3e choc (fiche acr)"}}},
  amio:{route:["IV/IO"],r:()=>G("amio").length?[150,150]:[300,300],dang:600,src:"fiche acr : 300 mg après le 3e choc, 150 mg après le 5e",
   when(S){if(!isArr())return{lvl:"err",x:"Amiodarone hors ACR : pas dans ce protocole"};if((S.f.nsh||0)<3)return{lvl:"err",x:"Amiodarone avant le 3e choc"}}},
  lido:{route:["IV/IO"],r:[100,100],dang:300,src:"fiche acr : 100 mg après le 3e choc si pas d'amiodarone",when(){if(G("amio").length)return{lvl:"err",x:"Lidocaïne seulement si l'amiodarone n'est pas disponible"}}},
  nad:{r:[0.1,0.3],dang:1.5,src:"fiche re_amines : départ 0,1-0,3 µg/kg/min (tartrate)",when(){if(isArr())return{lvl:"err",x:"Pas de noradrénaline pendant la RCP"}},fx(S,e){if(e.lvl!="danger"&&!isArr())S.f.nadOk=1}},
  asp:{r:[75,250],dang:1000,src:"fiche scast : 75-250 mg IV",when(){if(isArr())return{lvl:"err",x:"Aspirine pendant la RCP : après le RACS"}}},
  hnf:{r:[70*85,100*85],dang:200*85,src:"fiche scast : 70-100 UI/kg IV (85 kg : 5 950-8 500 UI)",when(){if(isArr())return{lvl:"err",x:"Héparine pendant la RCP : après le RACS"}}},
  g30:{no:"Glycémie normale : pas de glucose (hyperglycémie délétère après ACR)",lvl:"err"},nacl:{r:[100,500],dang:3000,src:"remplissage selon l'écho après le RACS (fiche re_post_acr)"}},
 isr:{comaOk:1},
 ev(S,h){const V=S.v,f=S.f;to(V,"fc",f.nadOk?98:112,10,h);to(V,"pas",f.nadOk?114:76,6,h);V.pad=Math.round(V.pas*.6);const vent=f.iot||f.sga;
  V.fr=vent?(f.fr||14):(f.bavu?12:8);to(V,"spo2",O2({aa:86,lun:90,mhc:93,bavu:98,vni:97,"100":100,t:96}),8,h);V.etco2=vent?Math.round(40*14/(f.fr||14)):(f.bavu?44:52);V.gcs=3;
  if(f.rosc!=null){if(oxy()=="100"&&S.T-f.rosc>600)once("hyperox","err","Hyperoxie : FiO2 100 % plus de 10 min après le RACS (cible SpO2 94-98 %)","re_post_acr");
   if(pam(V)<65&&S.T-f.rosc>900)once("pam","err","PAM < 65 mmHg plus de 15 min après le RACS : noradrénaline","re_post_acr");
   if(vent&&V.etco2<33)once("hypoc","err","Hyperventilation après RACS (EtCO2 < 35 mmHg) : vasoconstriction cérébrale","re_post_acr")}},
 evA(S){const f=S.f;if(S.rh=="fv"&&S.T-(f.lastShock??S.c)>720){S.rh="asys";log("evt","La FV a dégénéré en asystolie (pas de choc depuis 12 min).")}},
 onShock(S){const f=S.f;if(f.nsh>=4&&G("adre").some(e=>e.lvl!="danger")&&(G("amio").length||G("lido").length)&&S.noflow<=0.2*S.arrDur+30){rosc("pouls carotidien franc, EtCO2 qui monte à 38 mmHg");Object.assign(S.v,{fc:118,pas:78,pad:46,spo2:88,etco2:40,gcs:3})}},
 keys:[{l:"Électrodes posées, rythme analysé < 1 min du contact",p:10,lim:60,t:()=>A("pads"),f:"acr"},{l:"1er choc < 2 min du contact",p:15,lim:120,t:()=>A("choc"),f:"acr"},
  {l:"Énergie ≥ 150 J à chaque choc",p:5,t:()=>S.f.lowJ?null:A("choc"),f:"acr"},noFlowKey(10),
  {l:"Adrénaline 1 mg après le 3e choc",p:10,t:()=>G1("adre",1),f:"acr"},{l:"Amiodarone 300 mg après le 3e choc",p:10,t:()=>G1("amio",1),f:"acr"},
  {l:"Voies aériennes (i-gel ou IOT) + capnographie",p:8,t:()=>first(A("iot"),A("sga")),f:"iade_capno"},{l:"Abord vasculaire < 5 min",p:5,lim:300,t:()=>first(A("vvp"),A("io")),f:"io"},
  {l:"RACS obtenu",p:10,t:()=>S.f.roscT!=null?S.f.roscT:null,f:"acr"},
  {l:"ECG 12 dérivations < 10 min après le RACS",p:10,t:()=>{const r=S.f.roscT;if(r==null)return null;const e=(S.done.ecg12||[]).find(x=>x>=r);return e!=null&&e-r<=600?e:null},f:"re_post_acr"},
  {l:"Alerte salle de cathé (ST+)",p:8,t:()=>S.f.roscT==null?null:((S.done.g_cath||[]).find(x=>x>=S.f.roscT)??null),f:"scast"},
  {l:"FiO2 titrée (SpO2 94-98 %)",p:5,t:()=>S.f.fio2=="titr"&&S.f.roscT!=null?0:null,f:"re_post_acr"},{l:"PAM ≥ 65 mmHg (noradrénaline)",p:7,t:()=>S.f.nadOk?0:null,f:"re_amines"},SENIOR],
 bilan:{circ:["Homme 58 ans, ACR devant témoin à 07h12 après douleur thoracique, MCE par témoin à 2 min","Homme 58 ans retrouvé inconscient, heure de l'arrêt inconnue","Malaise vagal chez un homme de 58 ans"],
  amb:["Domicile, accès facile, équipe au complet, épouse prise en charge","Lieu dangereux, demande de forces de l'ordre","Afflux de victimes"],
  les:["FV : chocs, adrénaline + amiodarone, RACS ; ECG post-RACS : ST+ inférieur ; coma","Asystolie d'emblée, réanimation vaine","Syncope, patient conscient à notre arrivée"]},
 dest:{best:["cath"],ok:["rea"]},tr:20,
 out:S=>S.f.rosc!=null?{ok:1,x:"Admis vivant en salle de cathé : coronaire droite occluse, angioplastie."}:{ok:0,x:"Pas de RACS."},
 ideal:[["MCE de qualité (100-120/min, 5-6 cm), électrodes, analyse : FV → choc ≥ 150 J sans délai","acr"],["Reprise immédiate du MCE 2 min après chaque choc, sans vérifier le pouls ; analyse toutes les 2 min","acr"],["Après le 3e choc : adrénaline 1 mg IV/IO (puis toutes les 3-5 min) + amiodarone 300 mg ; 150 mg après le 5e","acr"],["Voies aériennes par étapes (BAVU, i-gel ou IOT si entraîné), capnographie continue","iade_capno"],["RACS : ECG 12 dérivations, SpO2 94-98 %, normocapnie (EtCO2 35-45), PAM > 65 avec noradrénaline","re_post_acr"],["ST+ : alerte salle de cathé, admission directe","scast"]]},

/* 2 */{id:"avp",n:"Polytraumatisé AVP en choc hémorragique",cat:"Trauma",ag:"24 ans",sx:"Homme",kg:75,ter:"Aucun ATCD, pas de traitement",
 call:{m:"Motard percuté par une voiture, blessé grave",c:"Moto contre véhicule léger à 70 km/h, motard éjecté à 10 m, casqué. Pompiers sur place : « saigne beaucoup de la cuisse, il pâlit ».",l:"RD 606, sortie de Melun, de nuit",d:14},
 need:["hemo","immo","echo","chaud"],
 scene:{x:"Route départementale de nuit, pluie fine. Moto couchée sur la chaussée, VL sur le bas-côté. Pompiers et gendarmes présents. Le motard est au sol, casqué, flaque de sang sous la cuisse gauche.",
  secu:[["Zone balisée et protégée (pompiers, gendarmerie) avant d'intervenir",1],["Gilet haute visibilité, approche côté protégé",1],["Retirer le casque seul et immédiatement",0],["Traverser la chaussée en courant pour gagner du temps",0]],
  amb:["1 victime, motard éjecté, hémorragie de cuisse et choc, cinétique violente : trauma center à prévoir","Accident de moto, victime consciente, rien de grave","Plusieurs victimes graves, demande de plan blanc"]},
 v0:{fc:132,pas:66,pad:40,spo2:94,fr:28,etco2:0,temp:35.8,gly:1.3,gcs:14},rh:"sinus",f0:{D:1300},
 ex:{A:"Parle, voies aériennes libres. Casque intégral en place.",B:"FR 28, ampliation symétrique, pas d'emphysème, murmure vésiculaire présent des deux côtés.",
  C:S=>(S.f.garrot?"Saignement de cuisse arrêté par le garrot (heure notée). ":"Plaie de la face interne de cuisse gauche, saignement artériel pulsatile, flaque d'un litre. ")+(S.f.ceint?"Ceinture pelvienne en place. ":"Bassin douloureux, instable à la palpation douce (ne pas répéter). ")+"Pouls radial filant, TRC 4 s, marbrures.",
  D:"GCS 14 (Y4 V4 M6), pupilles égales et réactives, bouge les 4 membres.",E:"Déformation de la cuisse gauche, dermabrasions du flanc. Peau froide, 35,8 °C.",H:"Pompiers : choc à 22h40, éjecté, casqué, pas de perte de connaissance rapportée. Pas d'ATCD, pas de traitement, pas d'allergie. Poids 75 kg."},
 ecg:"Tachycardie sinusale 132/min, pas de trouble de repolarisation.",hb:S=>"Hb "+fr(clamp(14.5-S.f.D/400-(S.f.cryst||0)/900,4,15),1)+" g/dL",
 echo:{efast:"Morison : fine lame anéchogène. Spléno-rénal libre. Douglas : épanchement modéré. Glissement pleural bilatéral, péricarde sec.",epoum:"Glissement pleural bilatéral, pas d'épanchement.",ecoeur:"VG hyperkinétique, petites cavités, pas d'épanchement.",evci:"VCI < 1 cm, collabée."},
 reg:{g_trauma:"« Trauma center niveau 1 prévenu (Henri-Mondor) : déchoc, banque du sang, radiologie interventionnelle en alerte. »",r_heli:"« Hélicoptère engagé, posé dans 15 min sur le terrain voisin. »"},
 rx:{txa:{r:[1,1],dang:3,src:"fiche choch : 1 g IV en 10 min puis 1 g sur 8 h, jamais après 3 h"},
  nacl:{r:[100,1000],dang:3000,src:"fiche tr_avp : remplissage limité aux objectifs (PAS 80-90 mmHg)",when(S){if(S.v.pas>=90&&!(S.f.garrot&&S.f.ceint))return{lvl:"err",x:"PAS ≥ 90 sans hémostase : hypotension permissive (PAS 80-90)"};if(vol(["nacl","rl"])>1500)return{lvl:"err",x:"Plus de 1,5 L de cristalloïdes : dilution, hypothermie, coagulopathie"}},fx(S,e){S.f.D-=0.6*e.d;S.f.cryst=(S.f.cryst||0)+e.d}},
  nad:{r:[0.1,0.3],dang:1.5,src:"fiche tr_avp : 0,1-0,3 µg/kg/min si PAS < 80 malgré le remplissage",when(){if(vol(["nacl","rl"])<500)return{lvl:"err",x:"Noradrénaline si PAS < 80 MALGRÉ le remplissage (fiche tr_avp)"}},fx(S,e){if(e.lvl!="danger"){S.f.nadOk=1;S.f.nadT=S.T}}},
  morph:{r:[3,3],dang:10,src:"fiche tr_avp : 3 mg IV / 5 min",fx(S){S.f.analg=1}},keta:{r:[0.15*75,0.3*75],dang:75,src:"fiche tr_avp : 0,15-0,3 mg/kg IV lente (75 kg : 11-22 mg)",fx(S){S.f.analg=1}}},
 isr:{no:"GCS 14 sans détresse respiratoire : pas d'indication d'IOT, collapsus à l'induction sur choc",onDo(S){S.f.D+=300}},
 ev(S,h){const V=S.v,f=S.f;let r=(f.garrot?0:80)+(f.ceint?12:30)+5;if(V.temp<35)r*=1.25;if(G("txa",1).length)r*=.85;if(V.pas>100)r*=1.4;if((f.cryst||0)>2000)r*=1.2;f.D+=r*h/60;
  const nad=f.nadOk&&S.T-f.nadT>60?15:0;V.pas=clamp(125-f.D/22+nad,0,140);V.pad=Math.round(V.pas*.6);V.fc=clamp(75+f.D/22-(f.analg?5:0),60,168);
  to(V,"spo2",O2({aa:94,lun:96,mhc:99,bavu:99,vni:99,"100":100,t:97})-(V.pas<60?6:0),6,h);V.fr=V.pas<60?32:26;if(!f.couv)V.temp-=.03*h/60;if(f.rech)V.temp+=.02*h/60;V.gcs=V.pas<60?12:14;
  if(V.pas<40)arrest("aesp","désamorçage hémorragique")},
 fix:S=>S.f.garrot&&S.f.ceint&&(S.f.cryst||0)>=1000,post:S=>{S.f.D=1700},
 keys:[{l:"Garrot < 2 min du contact",p:15,lim:120,t:()=>A("garrot"),f:"tr_g_garrot"},{l:"Ceinture pelvienne < 10 min",p:10,lim:600,t:()=>A("ceint"),f:"tr_g_ceinture"},
  {l:"Abord vasculaire < 10 min (VVP ou IO)",p:5,lim:600,t:()=>first(A("vvp"),A("io")),f:"io"},{l:"Acide tranexamique 1 g < 3 h (et < 20 min du contact)",p:10,lim:1200,t:()=>G1("txa",1),f:"choch"},
  {l:"Cristalloïdes limités (≤ 1,5 L)",p:5,t:()=>vol(["nacl","rl"])<=1500?0:null,f:"tr_avp"},{l:"PAS ≥ 80 mmHg au départ (hypotension permissive)",p:10,t:()=>dep().pas>=78&&!isArr()?0:null,f:"choch"},
  {l:"Lutte contre l'hypothermie",p:5,t:()=>A("couv"),f:"tr_avp"},{l:"eFAST",p:5,t:()=>A("efast"),f:"fast"},{l:"Restriction des mouvements du rachis",p:5,t:()=>A("collier"),f:"tr_g_immobilisation"},
  {l:"Pré-alerte trauma center",p:8,t:()=>A("g_trauma"),f:"tr_avp"},{l:"Analgésie titrée",p:5,t:()=>first(G1("morph",1),G1("keta",1)),f:"tr_avp"},{l:"HémoCue",p:3,t:()=>A("hb"),f:"choch"},SENIOR],
 bilan:{circ:["Homme 24 ans, motard éjecté à 70 km/h contre VL, casqué, 22h40","Chute de sa hauteur d'un homme de 24 ans","Motard tombé seul à l'arrêt"],
  amb:["1 victime, zone sécurisée par pompiers et gendarmes, de nuit, sous la pluie","Zone non sécurisée, équipe en danger","Nombreuses victimes"],
  les:["Plaie artérielle de cuisse garrottée, bassin instable ceinturé, épanchement péritonéal à l'eFAST : choc hémorragique","Fracture de cuisse fermée isolée, stable","Traumatisme crânien grave isolé"]},
 dest:{best:["tc1"],ok:[]},tr:22,out:S=>S.v.pas>=70?{ok:1,x:"Arrivé au déchoc en vie : embolisation pelvienne et chirurgie vasculaire."}:{ok:0,x:"Arrivé en choc profond (PAS "+Math.round(S.v.pas)+")."},
 ideal:[["MARCHE : hémorragie massive d'abord, garrot haut et serré sur la cuisse","tr_g_garrot"],["Ceinture pelvienne au niveau des grands trochanters dès la suspicion","tr_g_ceinture"],["2 VVP ou IO, acide tranexamique 1 g en 10 min (< 3 h)","choch"],["Hypotension permissive PAS 80-90 : cristalloïdes limités, noradrénaline si PAS < 80 malgré le remplissage","tr_avp"],["Lutte contre l'hypothermie, analgésie titrée, eFAST, restriction du rachis","tr_avp"],["Grade A : pré-alerte et transport direct vers le trauma center niveau 1","tr_avp"]]},

/* 3 */{id:"scavd",n:"SCA ST+ inférieur avec extension VD",cat:"Cardio",ag:"62 ans",sx:"Homme",kg:88,ter:"Diabète de type 2, tabac actif",
 call:{m:"Douleur thoracique depuis 50 min",c:"Douleur constrictive, sueurs, malaise. Le patient a appelé lui-même. Pas d'ATCD coronarien connu.",l:"Appartement 3e étage avec ascenseur, Melun",d:11},need:[],
 scene:{x:"Patient assis dans son fauteuil, pâle, en sueur. Son fils ouvre la porte. Pas de danger.",
  secu:[["Allonger le patient, ne pas le faire marcher",1],["Faire venir le brancard à l'étage",1],["Faire descendre le patient à pied jusqu'à l'UMH",0],["Donner de la trinitrine avant l'ECG",0]],
  amb:["Homme 62 ans, douleur thoracique typique depuis 50 min, sueurs ; ECG en cours","Patient conscient, douleur atypique, probablement anxieux","Patient en arrêt cardiaque"]},
 v0:{fc:46,pas:92,pad:58,spo2:95,fr:20,etco2:0,temp:36.6,gly:2.1,gcs:15},rh:"brady",f0:{st:1},
 ex:{A:"Libres.",B:"FR 20, auscultation pulmonaire normale, pas de crépitant.",C:"Pouls lent régulier, PA symétrique aux deux bras, turgescence jugulaire, pas de souffle.",D:"GCS 15, pas de déficit.",E:"Sueurs, marbrures absentes, pas d'œdème.",
  H:"Douleur constrictive rétrosternale depuis 50 min, irradiant à la mâchoire. Diabète (metformine), tabac. Pas d'anticoagulant, pas d'inhibiteur de PDE5, pas d'allergie. Poids 88 kg."},
 ecg:"Rythme sinusal 46/min, PR 240 ms. Sus-décalage ST 3 mm en DII, DIII, aVF (DIII > DII), miroir en DI et aVL, sus-décalage 1 mm en V1.",ecgdr:"V3R-V4R : sus-décalage 1,5 mm (extension au VD). V7-V9 : pas de sus-décalage.",
 echo:{ecoeur:"Akinésie inférieure, VD dilaté et hypokinétique, pas d'épanchement, aorte ascendante non dilatée.",epoum:"Profil A bilatéral (pas d'OAP).",evci:"VCI 1,6 cm, variations respiratoires > 50 %.",efast:"Pas d'épanchement."},
 reg:{g_cath:"« Cardiologue interventionnel prévenu : salle de cathé de Mondor dans 40 min, admission directe. »"},
 rx:{asp:{r:[75,250],dang:1000,src:"fiche scast : 75-250 mg IV"},hnf:{r:[70*88,100*88],dang:200*88,src:"fiche scast : 70-100 UI/kg IV (88 kg : 6 160-8 800 UI)"},
  isdn:{no:"Infarctus du VD avec PA basse : dérivés nitrés contre-indiqués (fiche scast)",lvl:"danger",fx(S){S.f.nitT=S.T}},furo:{no:"Diurétique sur infarctus du VD : effondrement de la précharge",lvl:"danger",fx(S){S.f.nitT=S.T}},
  tnk:{no:"Angioplastie primaire faisable < 120 min : pas de fibrinolyse (fiche scast)",lvl:"err"},atro:{r:[0.5,0.5],dang:3.5,src:"table des doses / fiche cardio_brady : 0,5 mg IV, max 3 mg",fx(S){S.f.atro=1}},
  nacl:{r:[100,500],dang:2000,src:"fiche scast : remplissage prudent si hypotension (volume non chiffré par la fiche)",when(){if(vol(["nacl","rl"])>1000)return{lvl:"err",x:"Remplissage non prudent (> 1 L)"}},fx(S,e){S.f.cryst=(S.f.cryst||0)+e.d}},
  morph:{r:[2,Math.max(3,0.05*88)],dang:10,src:"table des doses : titration 0,05 mg/kg puis 2-3 mg / 5 min",fx(S){S.f.analg=1}}},
 isr:{no:"Patient conscient sans détresse : pas d'indication d'IOT"},
 on(S,id){if((id=="o2mhc"||id=="o2lun")&&S.v.spo2>=90)once("o2sca","err","O2 seulement si SpO2 < 90 % (fiche scast)","scast")},
 ev(S,h){const V=S.v,f=S.f;const nit=f.nitT!=null&&S.T-f.nitT<900?32:0,rem=Math.min(20,(f.cryst||0)/25);to(V,"fc",f.atro?68:46,20,h);S.rh=V.fc<55?"brady":"sinus";
  to(V,"pas",92+rem+(f.atro?6:0)-nit,12,h);V.pad=Math.round(V.pas*.63);to(V,"spo2",O2({aa:95,lun:97,mhc:99,bavu:99,vni:99,"100":100,t:97}),5,h);V.fr=20;V.gcs=V.pas<70?13:15;
  if(!f.fvDone&&S.T-S.c>=540){f.fvDone=1;arrest("fv","FV sur infarctus en phase aiguë")}if(V.pas<45)arrest("aesp","collapsus")},
 evA(S){if(S.rh=="fv"&&S.T-S.f.arrT>300){S.rh="asys";log("evt","FV non choquée : asystolie.")}},
 onShock(S){if(["fv","tv"].includes(S.rh)){rosc("rythme sinusal avec pouls après 1 choc");Object.assign(S.v,{fc:70,pas:88,pad:55,spo2:94})}},
 keys:[{l:"ECG 12 dérivations < 10 min du contact",p:15,lim:600,t:()=>A("ecg12"),f:"scast"},{l:"V3R-V4R et V7-V9",p:10,t:()=>A("ecgdr"),f:"scast"},
  {l:"Électrodes de défibrillation posées avant la FV",p:10,t:()=>{const a=A("pads");return a!=null&&a<540?a:null},f:"acr"},
  {l:"Alerte salle de cathé < 10 min après l'ECG",p:15,t:()=>{const e=A("ecg12"),g=(S.done.g_cath||[]).find(x=>x>=(A("ecg12")??1e9));return e!=null&&g!=null&&g-e<=600?g:null},f:"scast"},
  {l:"Aspirine 75-250 mg IV",p:8,t:()=>G1("asp",1),f:"scast"},{l:"HNF 70-100 UI/kg IV",p:8,t:()=>G1("hnf",1),f:"scast"},
  {l:"Aucun dérivé nitré ni diurétique",p:7,t:()=>!G("isdn").length&&!G("furo").length?0:null,f:"scast"},
  {l:"FV : choc < 1 min",p:10,t:()=>{const s=(S.done.choc||[]).find(x=>x>=540);return s!=null&&s-540<=60?s:null},f:"acr"},{l:"Voie veineuse",p:4,t:()=>A("vvp"),f:"vvp"}],
 bilan:{circ:["Homme 62 ans, diabétique, tabagique, douleur thoracique typique depuis 50 min","Homme 62 ans, douleur thoracique positionnelle depuis 3 jours","Homme 62 ans, malaise sans douleur"],
  amb:["Domicile, 3e étage avec ascenseur, fils présent, pas de difficulté","Domicile insalubre, demande de renfort","Voie publique, foule"],
  les:["ST+ inférieur avec extension au VD, bradycardie sinusale, PA limite ; FV choquée","Péricardite aiguë","SCA sans sus-décalage"]},
 dest:{best:["cath"],ok:[]},tr:25,out:S=>!isArr()?{ok:1,x:"Admis vivant en salle de cathé : occlusion de la coronaire droite, angioplastie."}:{ok:0,x:"Arrivé en arrêt cardiaque."},
 ideal:[["ECG 12 dérivations < 10 min du contact, électrodes de défibrillation posées","scast"],["Inférieur : V3R-V4R et V7-V9 (extension VD : pas de nitrés ni de diurétique, remplissage prudent)","scast"],["Alerte immédiate : salle de cathé en admission directe (angioplastie < 120 min, pas de fibrinolyse)","scast"],["Aspirine 75-250 mg IV + HNF 70-100 UI/kg","scast"],["Bradycardie mal tolérée : atropine 0,5 mg","cardio_brady"],["FV : choc immédiat","acr"]]},

/* 4 */{id:"avc",n:"AVC : alerte thrombolyse / thrombectomie",cat:"Neuro",ag:"71 ans",sx:"Femme",kg:68,ter:"HTA, FA paroxystique sans anticoagulant (refus)",
 call:{m:"Femme qui ne parle plus et ne bouge plus le bras droit",c:"Découverte par sa fille à 08h45. Vue normale au petit-déjeuner.",l:"Maison, Le Mée-sur-Seine",d:12},need:[],
 scene:{x:"Patiente assise sur une chaise de cuisine, bouche déviée, bras droit ballant. La fille est présente.",
  secu:[["Garder la fille sur place (heure, traitements)",1],["Installer la patiente allongée, tête 0-30°",1],["Lui donner à boire et ses comprimés",0],["Attendre la fin des symptômes pour décider",0]],
  amb:["Femme 71 ans, déficit brutal hémicorps droit + aphasie, dernier moment vu normal 08h10 : alerte AVC","Femme âgée confuse, probable infection","Chute sans gravité"]},
 v0:{fc:98,pas:176,pad:95,spo2:96,fr:18,etco2:0,temp:36.7,gly:1.32,gcs:12},rh:"fa",f0:{},
 ex:{A:"Libres, déglutition non testée.",B:"FR 18, auscultation normale.",C:"Pouls irrégulier, PA symétrique, pas de souffle.",D:"Aphasie globale, hémiplégie droite proportionnelle, déviation du regard vers la gauche, héminégligence. GCS 12 (Y4 V2 M6). NIHSS estimé à 17. Pupilles égales.",
  E:"Pas de trace de chute ni de morsure de langue.",H:"Fille : dernière fois vue normale à 08h10 (petit-déjeuner), découverte à 08h45. Pas de chute, pas de convulsion. ATCD : HTA, FA paroxystique sans anticoagulant (refus). Traitements : amlodipine, bisoprolol. Poids 68 kg."},
 ecg:"Fibrillation atriale à 98/min, pas de trouble de repolarisation aigu.",echo:{ecoeur:"Oreillette gauche dilatée, FEVG conservée.",epoum:"Profil A.",evci:"VCI 1,5 cm."},
 reg:{g_avc:"« Neurologue de l'UNV d'accord : IRM à l'arrivée, salle de neuroradiologie interventionnelle prévenue. Destination : UNV avec thrombectomie. »"},
 rx:{urap:{no:"PA < 220/120 sans thrombolyse décidée : ne pas baisser la PA (fiche avc)",lvl:"danger",fx(S){S.f.urap=1}},asp:{no:"Pas d'aspirine avant l'imagerie (fiche avc)",lvl:"danger"},hnf:{no:"Pas d'héparine avant l'imagerie (fiche avc)",lvl:"danger"},
  tnk:{no:"Pas de thrombolyse sans imagerie cérébrale",lvl:"danger"},g30:{no:"Glycémie normale : pas de glucosé (fiche avc)",lvl:"err"},nacl:{r:[50,500],dang:2000,src:"fiche avc : sérum physiologique seul"}},
 isr:{no:"GCS 12 sans détresse : pas d'indication d'IOT"},
 on(S,id){if((id=="o2mhc"||id=="o2lun")&&S.v.spo2>=95)once("o2avc","err","O2 seulement si désaturation (fiche avc)","avc")},
 ev(S,h){const V=S.v,f=S.f;to(V,"pas",f.urap?136:176,15,h);V.pad=Math.round(V.pas*.54);to(V,"fc",98,5,h);to(V,"spo2",O2({aa:96,lun:98,mhc:99,bavu:99,vni:99,"100":100,t:97}),4,h);V.fr=18;V.gcs=f.urap&&V.pas<150?10:12;
  if(f.urap&&V.pas<150)once("aggr","evt","Aggravation neurologique après la baisse tensionnelle.")},
 keys:[{l:"Glycémie capillaire < 5 min du contact",p:10,lim:300,t:()=>A("gly"),f:"avc"},{l:"Heure du dernier moment vu normal (interrogatoire)",p:10,lim:600,t:()=>A("exH"),f:"avc"},
  {l:"Examen neurologique (NIHSS)",p:8,t:()=>A("exD"),f:"avc"},{l:"Alerte filière AVC < 15 min du contact",p:15,lim:900,t:()=>A("g_avc"),f:"avc"},{l:"Voie veineuse (sérum physiologique)",p:5,t:()=>A("vvp"),f:"avc"},
  {l:"ECG (FA)",p:5,t:()=>A("ecg12"),f:"avc"},{l:"PA respectée (pas d'antihypertenseur)",p:7,t:()=>!G("urap").length?0:null,f:"avc"},{l:"Ni aspirine ni héparine",p:5,t:()=>!G("asp").length&&!G("hnf").length?0:null,f:"avc"},
  {l:"Bilan transmis < 20 min du contact",p:10,lim:1200,t:()=>S.bilT??null,f:"avc"}],
 bilan:{circ:["Femme 71 ans, déficit brutal, dernier moment vu normal 08h10, découverte 08h45","Femme 71 ans, déficit progressif depuis 3 jours","Femme 71 ans, chute avec traumatisme crânien"],
  amb:["Domicile, fille présente, accès facile","Patiente seule, porte fermée, pompiers pour ouverture","Lieu public"],
  les:["Aphasie globale + hémiplégie droite, déviation du regard, NIHSS ≈ 17, FA, glycémie 1,32 g/L, PA 176/95","Hypoglycémie corrigée","Crise convulsive avec déficit post-critique"]},
 dest:{best:["unv_nri"],ok:["unv"]},tr:25,out:S=>S.v.gcs>=12?{ok:1,x:"IRM : occlusion de M1 gauche ; thrombolyse puis thrombectomie."}:{ok:0,x:"Aggravation neurologique (baisse tensionnelle)."},
 ideal:[["Glycémie capillaire d'abord ; heure du dernier moment vu normal ; poids","avc"],["NIHSS (ou conscience, langage, regard, motricité)","avc"],["Alerte immédiate de la filière AVC : orientation vers une UNV avec thrombectomie si occlusion probable","avc"],["VVP au sérum physiologique, ECG ; ni aspirine ni héparine, pas de baisse de PA < 220/120 hors thrombolyse","avc"],["O2 seulement si désaturation ; tête 0-30°","avc"]]},

/* 5 */{id:"oap",n:"OAP hypertensif",cat:"Cardio",ag:"78 ans",sx:"Femme",kg:72,ter:"HTA, insuffisance cardiaque à FEVG préservée, pas de diurétique",
 call:{m:"Femme qui étouffe, réveillée en pleine nuit",c:"Dyspnée brutale à 03h, ne peut pas s'allonger, « gargouillements ».",l:"Pavillon, Vaux-le-Pénil",d:10},need:["vni"],
 scene:{x:"Patiente assise au bord du lit, penchée en avant, grésillements audibles, cyanose des lèvres. Mari âgé présent.",
  secu:[["Laisser la patiente assise, jambes pendantes",1],["Préparer la CPAP pendant l'examen",1],["L'allonger à plat pour l'examiner",0],["La faire marcher jusqu'à l'UMH",0]],
  amb:["Femme 78 ans en détresse respiratoire, tableau d'OAP hypertensif, VNI en cours","Femme âgée angoissée, crise de panique","Pneumopathie fébrile"]},
 v0:{fc:116,pas:212,pad:112,spo2:83,fr:34,etco2:0,temp:36.9,gly:1.6,gcs:15},rh:"sinus",f0:{P:.8},
 ex:{A:"Libres, parle par mots.",B:"Polypnée 34/min, tirage, crépitants jusqu'aux sommets, quelques sibilants.",C:"Tachycardie régulière, extrémités moites, pas d'œdème des membres inférieurs.",D:"GCS 15, anxieuse, pas de déficit.",E:"Pas de fièvre.",H:"Mari : dyspnée brutale à 03h, pas de douleur thoracique, pas de fièvre. ATCD : HTA, insuffisance cardiaque à FEVG préservée. Traitements : amlodipine, irbésartan ; pas de diurétique. Pas d'inhibiteur de PDE5. Poids 72 kg."},
 ecg:"Tachycardie sinusale 116/min, HVG électrique, sous-décalage ST diffus modéré (surcharge), sans sus-décalage.",
 echo:{epoum:"Lignes B bilatérales diffuses (profil B), petit épanchement pleural droit.",ecoeur:"VG non dilaté, HVG concentrique, FEVG visuellement conservée ≈ 55 %, pas d'épanchement.",evci:"VCI 2,3 cm, non compliante.",efast:"Petit épanchement pleural droit."},
 reg:{g_rea:"« USIC de Melun : place disponible pour la VNI. »"},
 rx:{isdn:{r:[1,2],dang:5,src:"fiche oap : 1-2 mg IV / 5 min si PAS > 110",when(S){if(S.v.pas<=110)return{lvl:"danger",x:"PAS ≤ 110 : dérivés nitrés contre-indiqués"};const g=G("isdn");if(g.length&&S.T-g[g.length-1].T<240)return{lvl:"err",x:"Bolus toutes les 5 min"}},fx(S,e){if(e.lvl!="refus")S.f.nit=(S.f.nit||0)+(e.lvl=="low"?.5:1)}},
  furo:{r:[20,40],dang:250,src:"fiche oap : 20-40 mg IV sans diurétique au long cours (table des doses : 40 mg)",fx(S){S.f.furoT=S.T}},
  morph:{no:"Morphine pas en routine dans l'OAP (absente de la fiche oap)",lvl:"err"},nacl:{no:"Remplissage dans un OAP",lvl:"danger",fx(S,e){S.f.P+=e.d/5000}},rl:{no:"Remplissage dans un OAP",lvl:"danger",fx(S,e){S.f.P+=e.d/5000}}},
 isr:{onDo(S){S.f.P-=.1}},
 vni:{lo:5,hi:10,src:"fiche oap : CPAP 5-10 cmH2O"},
 ev(S,h){const V=S.v,f=S.f;let d=.01;if(f.vniOn)d-=.035;if(f.assis)d-=.004;if(f.furoT!=null&&S.T-f.furoT>300)d-=.006;d-=.012*Math.min(f.nit||0,3);if(f.iot)d-=.02;f.P=clamp(f.P+d*h/60,.05,1.3);f.nit=Math.max(0,(f.nit||0)-.1*h/60);
  to(V,"pas",clamp(160+60*f.P-18*(f.nit||0),70,240),20,h);V.pad=Math.round(V.pas*.53);V.fc=Math.round(80+45*f.P);
  to(V,"spo2",clamp(99-20*f.P+O2({aa:0,lun:3,mhc:6,bavu:8,vni:10,"100":12,t:12}),50,100),6,h);if(oxy()=="t")V.spo2=Math.min(V.spo2,96);V.fr=f.iot?(f.fr||14):Math.round(16+22*f.P);
  if(V.spo2<80)f.hyT=(f.hyT||0)+h;else f.hyT=0;if(f.hyT>300)V.gcs=11;else if(!f.iot)V.gcs=15;else V.gcs=3;if(V.pas<100)once("hypo","err","Hypotension sous dérivés nitrés","oap")},
 keys:[{l:"Position demi-assise",p:5,lim:300,t:()=>A("assis"),f:"oap"},{l:"CPAP/VNI < 10 min du contact",p:15,lim:600,t:()=>A("vni"),f:"re_vni"},{l:"Dérivé nitré en bolus < 10 min du contact",p:15,lim:600,t:()=>G1("isdn",1),f:"oap"},
  {l:"Bolus de nitrés répétés (≥ 2)",p:5,t:()=>{const g=G("isdn",1);return g.length>=2?g[1].t:null},f:"oap"},{l:"ECG 12 dérivations (SCA déclencheur ?)",p:10,lim:900,t:()=>A("ecg12"),f:"oap"},
  {l:"Furosémide 20-40 mg IV",p:5,t:()=>G1("furo",1),f:"oap"},{l:"Écho pulmonaire (lignes B)",p:5,t:()=>A("epoum"),f:"poumon"},{l:"Aucun remplissage",p:5,t:()=>!G("nacl").length&&!G("rl").length?0:null,f:"oap"},
  {l:"SpO2 ≥ 92 % au départ",p:5,t:()=>dep().spo2>=92?0:null,f:"re_vni"}],
 bilan:{circ:["Femme 78 ans, dyspnée brutale nocturne, HTA, insuffisance cardiaque à FEVG préservée","Femme 78 ans, toux fébrile depuis 5 jours","Femme 78 ans, douleur thoracique typique"],
  amb:["Domicile, mari âgé présent, accès facile","Domicile inaccessible, demande pompiers","Lieu public"],
  les:["OAP hypertensif : PA 212/112, SpO2 83 % en air, crépitants bilatéraux, lignes B ; ECG sans ST+","Pneumopathie droite","Embolie pulmonaire probable"]},
 dest:{best:["usic"],ok:["rea"]},tr:15,out:S=>S.v.spo2>=90?{ok:1,x:"Amélioration sous CPAP et nitrés, admise en USIC."}:{ok:0,x:"Détresse respiratoire persistante."},
 ideal:[["Demi-assise, O2 puis CPAP 5-10 cmH2O sans attendre","re_vni"],["Isosorbide dinitrate 1-2 mg IV toutes les 5 min tant que PAS > 110","oap"],["Furosémide 20-40 mg IV (sans diurétique au long cours)","oap"],["ECG : chercher le déclencheur (SCA, FA) ; écho : lignes B","oap"],["Jamais de remplissage ; USIC","oap"]]},

/* 6 */{id:"eme",n:"État de mal épileptique",cat:"Neuro",ag:"44 ans",sx:"Homme",kg:80,ter:"Épilepsie connue (lévétiracétam PO), oubli de traitement 2 jours",
 call:{m:"Homme qui convulse depuis 10 min",c:"Crise généralisée sans reprise de conscience, début à 14h20 selon sa compagne.",l:"Appartement, Melun",d:8},need:[],
 scene:{x:"Patient au sol dans le salon, crise tonico-clonique en cours, table basse renversée. Compagne paniquée.",
  secu:[["Écarter les meubles, protéger la tête",1],["Chronométrer depuis le début de la crise (14h20)",1],["Mettre un objet entre les dents",0],["Maintenir fermement les membres",0]],
  amb:["Homme 44 ans épileptique connu, crise généralisée depuis 10 min : état de mal","Crise terminée, patient réveillé","Agitation, demande de forces de l'ordre"]},
 v0:{fc:132,pas:168,pad:92,spo2:86,fr:28,etco2:0,temp:37.8,gly:1.05,gcs:3},rh:"sinus",f0:{seiz:1},
 ex:{A:S=>S.f.seiz?"Hypersialorrhée, mâchoires serrées, morsure de langue.":"Libres en PLS, ronflement.",B:"FR irrégulière, encombrement.",C:"Tachycardie, PA élevée, pas de saignement.",
  D:S=>S.f.seiz?"Crise tonico-clonique généralisée en cours, regard dévié, pupilles intermédiaires.":"Post-critique, GCS "+Math.round(S.v.gcs)+", pas de déficit focal évident, pupilles symétriques.",E:"Pas de plaie du crâne, pas de purpura, 37,8 °C.",
  H:"Compagne : épilepsie connue, lévétiracétam 1 g × 2, oubli depuis 2 jours. Début de la crise à 14h20, aucune reprise de conscience. Pas d'alcool, pas de traumatisme. Poids 80 kg."},
 ecg:"Tachycardie sinusale, pas d'anomalie.",echo:{epoum:"Profil A.",ecoeur:"Hyperkinétique.",evci:"VCI 1,6 cm."},
 reg:{g_rea:"« Réa de Melun prévenue, place disponible. »"},
 rx:{clona:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche eme : 0,015 mg/kg IV lent, adulte 1 mg (max 1 mg ; obèse 1,5 mg), renouvelable 1 fois à 5 min"},
  mida:{by:{"IM":{r:[10,10],dang:30,src:"fiche eme : midazolam 10 mg IM sans voie veineuse"},"IV/IO":{no:"Adulte : 1re ligne IV = clonazépam ; midazolam IM si pas de voie (fiche eme)",lvl:"err"},"Buccale":{no:"Voie buccale : protocole enfant (fiche pd_convulsion)",lvl:"err"}}},
  leve:{r:[4500,4500],mx:4500,dang:9000,src:"fiche eme : 60 mg/kg IV, max 4 500 mg (80 kg : 4 500 mg)"},valp:{r:[3000,3000],mx:3000,dang:6000,src:"fiche eme : 40 mg/kg IV, max 3 000 mg"},
  fosph:{r:[1500,1500],mx:1500,dang:3000,src:"fiche eme : 20 mg EP/kg, max 1 500 mg EP"},phb:{r:[1200,1200],dang:2400,src:"fiche eme : 15 mg/kg IV lent (80 kg : 1 200 mg)"},
  g30:{no:"Glycémie normale : pas de glucose",lvl:"err"}},
 isr:{onDo(S){if(!line2().length)err("err","IOT avant la 2e ligne : réservée à l'état de mal réfractaire (fiche eme)","eme");S.f.stopAt=S.T+60}},
 ev(S,h){const V=S.v,f=S.f;if(f.resp&&(f.bavu||f.iot||f.sga))f.resp=0;
  if(f.seiz){to(V,"spo2",O2({aa:84,lun:88,mhc:93,bavu:95,vni:93,"100":99,t:96})-(f.resp?12:0),6,h);to(V,"fc",132,10,h);to(V,"pas",166,10,h);V.pad=92;V.fr=f.resp?8:28;V.gcs=3;
   if(f.stopAt!=null&&S.T>=f.stopAt){f.seiz=0;f.seizEnd=S.T;log("ok","La crise s'arrête.");V.gcs=7}}
  else{to(V,"spo2",O2({aa:93,lun:96,mhc:98,bavu:99,vni:98,"100":100,t:96})-(f.resp?10:0),6,h);to(V,"fc",100,6,h);to(V,"pas",138,6,h);V.pad=80;V.fr=f.iot?(f.fr||14):(f.resp?8:16);V.gcs=f.iot?3:Math.min(11,7+Math.floor((S.T-f.seizEnd)/240))}},
 keys:[{l:"Glycémie capillaire < 5 min",p:8,lim:300,t:()=>A("gly"),f:"eme"},{l:"O2 haute concentration",p:8,lim:180,t:()=>first(A("o2mhc"),A("bavu")),f:"eme"},{l:"PLS, protection, aspiration",p:5,t:()=>A("pls"),f:"eme"},
  {l:"1re benzodiazépine < 5 min du contact",p:15,lim:300,t:()=>{const b=benzos(1);return b.length?b[0].t:null},f:"eme"},
  {l:"2e benzodiazépine 5 à 10 min après la 1re",p:10,t:()=>{const b=benzos();return b.length>=2&&b[1].t-b[0].t>=240&&b[1].t-b[0].t<=600?b[1].t:null},f:"eme"},
  {l:"2e ligne (lévétiracétam…) < 10 min après la 2e benzo",p:15,t:()=>{const b=benzos(),l=line2(1);return b.length>=2&&l.length&&l[0].t-b[1].t<=600?l[0].t:null},f:"eme"},
  {l:"Pas de 3e benzodiazépine",p:5,t:()=>benzos().length<=2?0:null,f:"eme"},{l:"Abord veineux < 10 min",p:5,lim:600,t:()=>first(A("vvp"),A("io")),f:"vvp"},SENIOR],
 bilan:{circ:["Homme 44 ans épileptique, oubli de traitement, crise généralisée depuis 14h20 sans reprise de conscience","Homme 44 ans, première crise, réveillé","Homme 44 ans, syncope convulsivante"],
  amb:["Domicile, compagne présente, accès facile","Lieu public bruyant","Patient violent, sécurité non assurée"],
  les:["État de mal tonico-clonique : 2 benzodiazépines puis lévétiracétam, crise arrêtée, post-critique ; glycémie normale","Crise unique brève","Hypoglycémie convulsivante"]},
 dest:{best:["rea"],ok:[]},tr:15,out:S=>!S.f.seiz&&S.v.spo2>=90?{ok:1,x:"Crise contrôlée, admis en réanimation."}:{ok:0,x:S.f.seiz?"Toujours en crise à l'arrivée.":"Hypoxie à l'arrivée."},
 ideal:[["Chronomètre, PLS, O2, aspiration, glycémie capillaire, voie veineuse","eme"],["Benzodiazépine n° 1 : clonazépam 1 mg IV lent (ou midazolam 10 mg IM sans voie)","eme"],["Toujours en crise 5 min plus tard : 2e dose, pas de 3e","eme"],["Puis UNE 2e ligne : lévétiracétam 60 mg/kg (max 4,5 g) + appel senior/réa","eme"],["Réanimation si 2e ligne nécessaire","eme"]]},

/* 7 */{id:"ana",n:"Choc anaphylactique",cat:"Réa",ag:"34 ans",sx:"Femme",kg:60,ter:"Asthme léger, allergie connue aux hyménoptères",
 call:{m:"Femme piquée par une guêpe, malaise",c:"Piqûre au cou il y a 10 min dans son jardin, gonflement, gêne respiratoire, « elle tombe dans les pommes ».",l:"Jardin, Saint-Fargeau-Ponthierry",d:10},need:[],
 scene:{x:"Patiente allongée dans l'herbe, rouge, urticaire diffuse, sifflements. Guêpier dans l'abri de jardin.",
  secu:[["S'éloigner du guêpier (risque pour l'équipe)",1],["Garder la patiente allongée, ne pas la relever",1],["La faire asseoir pour mieux respirer alors qu'elle est en choc",0],["Chercher le dard avant tout",0]],
  amb:["Femme 34 ans, choc anaphylactique après piqûre de guêpe, adrénaline en cours","Réaction locale à une piqûre","Malaise vagal"]},
 v0:{fc:134,pas:73,pad:40,spo2:89,fr:30,etco2:0,temp:37,gly:1.1,gcs:14},rh:"sinus",f0:{Sv:1,Br:1,pend:0,pendB:0},
 ex:{A:"Œdème des lèvres, voix normale, pas de stridor.",B:S=>S.f.Br>.4?"Sibilants diffus, tirage.":"Quelques sibilants résiduels.",C:"Pouls filant, TRC 4 s, extrémités chaudes et rouges.",D:"GCS 14, obnubilée.",E:"Urticaire généralisée, point de piqûre au cou.",H:"Mari : piqûre de guêpe il y a 10 min. Allergie connue aux hyménoptères, stylo d'adrénaline périmé. Asthme léger (salbutamol à la demande). Pas de bêtabloquant. Poids 60 kg."},
 ecg:"Tachycardie sinusale 134/min, pas de trouble de repolarisation.",echo:{evci:"VCI < 1 cm, collabée.",ecoeur:"VG hyperkinétique, petites cavités.",epoum:"Profil A."},
 reg:{g_rea:"« Réa prévenue si réfractaire. »"},
 rx:{adre:{by:{"IM":{r:[0.5,0.5],mx:0.5,dang:1,src:"fiche ana : 0,01 mg/kg IM, max 0,5 mg (60 kg : 0,5 mg), à répéter à 5 min",when(S){const g=G("adre").filter(e=>e.route=="IM");if(g.length&&S.T-g[g.length-1].T<240)return{lvl:"err",x:"Intervalle < 5 min entre 2 IM"}},fx(S,e){S.f.pend+=e.lvl=="ok"?.3:e.lvl=="low"?.15:.3;S.f.pendB+=.2}},
   "IV/IO":{r:[0.05,0.05],dang:0.2,src:"fiche ana : 50 µg IV (1 mg dans 20 mL) toutes les 1-2 min si réfractaire après 2 IM, sous scope",when(S){if(G("adre").filter(e=>e.route=="IM").length<2)return{lvl:"err",x:"Adrénaline IV seulement si réfractaire après 2 IM (fiche ana)"};if(!S.f.scope)return{lvl:"err",x:"Adrénaline IV sous scope"}},fx(S,e){if(e.lvl=="danger"){S.f.tox=S.T;log("evt","Tachycardie à 175/min, PA 230/120, douleur thoracique : surdosage d'adrénaline IV.")}else S.f.pend+=.12}},
   "IVSE":{r:[0.05,0.1],dang:0.5,src:"fiche ana : 0,05-0,1 µg/kg/min",when(){if(G("adre").filter(e=>e.route=="IM").length<2)return{lvl:"err",x:"PSE si réfractaire après 2 IM"}},fx(S){S.f.ivse=1}}}},
  nacl:{r:[300,1200],dang:3000,src:"fiche ana : 20 mL/kg (60 kg : 1 200 mL), dont 5-10 mL/kg dans les 5 premières minutes",fx(S,e){S.f.pend+=.2*Math.min(e.d,1200)/1200}},rl:{r:[300,1200],dang:3000,src:"fiche ana : 20 mL/kg cristalloïdes",fx(S,e){S.f.pend+=.2*Math.min(e.d,1200)/1200}},
  salbu:{r:[5,5],dang:15,src:"table des doses : 5 mg nébulisé sous O2",fx(S){S.f.pendB+=.5}},mpred:{r:[60,60],dang:240,src:"fiche ana : corticoïdes en seconde ligne ; table : 1 mg/kg"}},
 isr:{no:"Pas d'obstruction des voies aériennes : pas d'indication d'IOT ; collapsus à l'induction"},
 on(S,id){if(id=="jambes")S.f.pend+=.05},
 ev(S,h){const V=S.v,f=S.f;const k=Math.min(f.pend,.15*h/60);f.pend-=k;const kb=Math.min(f.pendB,.3*h/60);f.pendB-=kb;f.Sv=clamp(f.Sv+(G("adre").length>=2&&vol(["nacl","rl"])>=1000?0:.02)*h/60-k-(f.ivse?.03*h/60:0),0,1.6);f.Br=clamp(f.Br-kb,0,1);
  const tox=f.tox!=null&&S.T-f.tox<300;V.pas=tox?230:clamp(115-42*f.Sv,0,140);V.pad=tox?120:Math.round(V.pas*.55);V.fc=tox?175:Math.round(85+50*f.Sv);
  to(V,"spo2",clamp(98-6*f.Br-4*f.Sv+O2({aa:0,lun:2,mhc:5,bavu:5,vni:5,"100":6,t:5})-5,60,100),6,h);V.fr=Math.round(18+12*f.Br);V.gcs=V.pas<70?13:15;if(V.pas<40)arrest("aesp","choc anaphylactique")},
 fix:S=>G("adre").length>=2,post:S=>{S.f.Sv=.9},
 keys:[{l:"Adrénaline IM < 5 min du contact",p:20,lim:300,t:()=>{const g=G("adre",1).filter(e=>e.route=="IM");return g.length?g[0].t:null},f:"ana"},
  {l:"2e adrénaline IM à 5-10 min",p:10,t:()=>{const g=G("adre").filter(e=>e.route=="IM");return g.length>=2&&g[1].t-g[0].t>=240&&g[1].t-g[0].t<=660?g[1].t:null},f:"ana"},
  {l:"Remplissage 20 mL/kg (≥ 1 L)",p:10,t:()=>volT(["nacl","rl"],1000),f:"ana"},{l:"Allongée, jambes surélevées",p:5,t:()=>A("jambes"),f:"ana"},{l:"O2",p:5,t:()=>first(A("o2mhc"),A("o2lun")),f:"ana"},
  {l:"Salbutamol (bronchospasme)",p:5,t:()=>G1("salbu",1),f:"ana"},{l:"Scope < 3 min",p:5,lim:180,t:()=>A("scope"),f:"ana"},
  {l:"Pas d'adrénaline IV à dose d'arrêt",p:5,t:()=>!(S.giv.adre||[]).some(e=>e.route=="IV/IO"&&e.lvl=="danger")?0:null,f:"ana"},{l:"PAS ≥ 90 au départ",p:10,t:()=>dep().pas>=90&&!isArr()?0:null,f:"ana"}],
 bilan:{circ:["Femme 34 ans, allergique aux hyménoptères, piqûre de guêpe au cou il y a 10 min","Femme 34 ans, malaise à l'effort","Femme 34 ans, crise d'asthme isolée"],
  amb:["Jardin, guêpier à proximité, équipe éloignée de l'essaim","Lieu dangereux, pas d'accès","Domicile sans particularité"],
  les:["Anaphylaxie grade III : choc (PAS 73), bronchospasme, urticaire ; amélioration après 2 IM d'adrénaline et remplissage","Urticaire isolée","Œdème de Quincke bradykinique"]},
 dest:{best:["sau","rea"],ok:[]},tr:15,out:S=>S.v.pas>=90&&!isArr()?{ok:1,x:"Stabilisée, surveillance prolongée (12-24 h : atteinte cardiovasculaire)."}:{ok:0,x:"Choc persistant à l'arrivée."},
 ideal:[["Adrénaline IM 0,01 mg/kg (max 0,5 mg) dans la cuisse, sans attendre","ana"],["Répéter à 5 min si pas d'amélioration","ana"],["Allongée jambes surélevées, O2, remplissage 20 mL/kg","ana"],["Bronchospasme : salbutamol ; corticoïdes et anti-H1 en 2e ligne","ana"],["Réfractaire après 2 IM : adrénaline IV 50 µg sous scope, puis PSE","ana"]]},

/* 8 */{id:"feu",n:"Incendie : fumées, CO et cyanures",cat:"Tox",ag:"52 ans",sx:"Homme",kg:80,ter:"Fumeur, pas d'autre ATCD",
 call:{m:"Victime d'incendie inconsciente",c:"Feu de chambre, homme sorti par les pompiers après environ 15 min dans les fumées. Inconscient, respire.",l:"Immeuble, Melun nord",d:12},need:["cyan","iot"],
 scene:{x:"Patient sorti sur le trottoir par les pompiers, visage noirci, suies aux narines. Fumée au 2e étage, pompiers en action.",
  secu:[["Rester hors de la zone de fumées (pompiers ARI)",1],["Compter les victimes avec le chef d'agrès",1],["Monter dans l'appartement chercher les médicaments",0],["Se fier à la SpO2 normale",0]],
  amb:["1 victime d'incendie en espace clos, coma, choc : intoxication fumées, CO et cyanures probables ; autres victimes à rechercher","Brûlure légère de la main","Victime décédée"]},
 v0:{fc:122,pas:84,pad:50,spo2:98,fr:26,etco2:0,temp:36.5,gly:1.5,gcs:9},rh:"sinus",f0:{Cn:1,CO:1,E:.25},
 ex:{A:S=>S.f.E>.8&&!S.f.iot?"Stridor, voix rauque, suies dans la bouche.":"Suies dans la bouche et les narines, voix rauque, vibrisses intactes.",B:"FR 26, ronchi diffus.",C:"Pouls rapide, TRC 3 s.",D:S=>"GCS "+Math.round(S.v.gcs)+", pupilles intermédiaires réactives, pas de signe de localisation.",E:"Pas de brûlure cutanée significative. Peau rosée.",H:"Pompiers : incendie de chambre, porte fermée, victime trouvée au sol, environ 15 min d'exposition. Pas d'ATCD connu. Poids estimé 80 kg."},
 ecg:"Tachycardie sinusale 122/min, sous-décalage ST 1 mm en V4-V6.",spco:S=>"SpCO "+Math.round(32*S.f.CO)+" % (la SpO2 affichée est faussement normale).",
 echo:{ecoeur:"VG hyperkinétique, pas d'épanchement.",evci:"VCI 1,2 cm.",epoum:"Profil A."},
 reg:{g_ohb:"« Centre hyperbare : indication d'OHB (coma) ; admission en réa avec caisson une fois stabilisé, on vous attend. »",g_rea:"« Réa prévenue. »"},
 rx:{hydro:{r:[5,5],dang:15,src:"fiche nm_tox_cyanure : 5 g IV en 15 min, 2e dose possible, max 10 g",fx(S,e){if(e.lvl!="danger"&&S.f.hydT==null)S.f.hydT=S.T}},
  nacl:{r:[250,1000],dang:3000,src:"volume non chiffré dans les fiches : remplissage selon la PA"},nad:{r:[0.1,0.3],dang:1.5,src:"fiche re_amines : départ 0,1-0,3 µg/kg/min",fx(S,e){if(e.lvl!="danger")S.f.nadOk=1}}},
 isr:{diff:S=>S.f.E>.6},
 ev(S,h){const V=S.v,f=S.f,o=oxy();if(f.hydT!=null)f.Cn=Math.max(0,f.Cn-1.2*h/900);else f.Cn=Math.min(3,f.Cn+(o=="aa"?.05:.03)*h/60);
  f.CO*=Math.pow(.5,h/60/({aa:300,lun:200,mhc:74,bavu:60,vni:60,"100":60,t:70}[o]));if(!f.iot)f.E=clamp(f.E+.02*h/60,0,1.2);
  V.pas=clamp(120-36*f.Cn+(f.nadOk?12:0),0,140);V.pad=Math.round(V.pas*.6);V.fc=Math.round(clamp(90+30*f.Cn,60,170));
  if(f.E>.8&&!f.iot){to(V,"spo2",55,3,h);once("stridor","err","Stridor : œdème laryngé, l'intubation devient difficile","isr")}else V.spo2=f.iot&&oxy()=="t"?97:f.iot?99:98;
  V.fr=f.iot?(f.fr||14):26;V.gcs=f.iot?3:clamp(Math.round(9+2*(1-Math.min(1,f.Cn))+2*(1-f.CO)),3,14);if(V.pas<45)arrest("aesp","choc cyanhydrique");if(V.spo2<52)arrest("aesp","asphyxie")},
 fix:S=>S.f.hydT!=null,post:S=>{S.f.Cn=.6},
 keys:[{l:"O2 FiO2 maximale < 2 min du contact",p:15,lim:120,t:()=>first(A("o2mhc"),A("bavu"),A("iot")),f:"nm_tox_co"},{l:"Hydroxocobalamine 5 g < 15 min du contact",p:20,lim:900,t:()=>G1("hydro",1),f:"nm_tox_cyanure"},
  {l:"Prélèvements avant le Cyanokit",p:5,t:()=>{const p=A("prelev"),c=G1("hydro");return p!=null&&(c==null||p<=c)?p:null},f:"nm_tox_cyanure"},{l:"IOT précoce (inhalation, GCS 9) < 20 min",p:15,lim:1200,t:()=>A("iot"),f:"isr"},
  {l:"SpCO / HbCO mesurée",p:5,t:()=>A("spco"),f:"nm_tox_co"},{l:"Scope < 3 min",p:5,lim:180,t:()=>A("scope")},{l:"Abord vasculaire",p:5,t:()=>first(A("vvp"),A("io")),f:"vvp"},
  {l:"Avis centre hyperbare",p:8,t:()=>A("g_ohb"),f:"nm_tox_co"},{l:"ECG",p:5,t:()=>A("ecg12"),f:"nm_tox_co"},SENIOR],
 bilan:{circ:["Homme 52 ans, incendie de chambre en espace clos, environ 15 min dans les fumées","Homme 52 ans, brûlure par flamme en extérieur","Homme 52 ans, intoxication médicamenteuse"],
  amb:["Feu en cours d'extinction, pompiers sur place, autres victimes recherchées","Zone sûre, aucun risque","Explosion, nombreuses victimes"],
  les:["Coma GCS 9, choc, suies et voix rauque : inhalation, CO (SpCO élevée) et cyanures ; hydroxocobalamine, IOT","Brûlures cutanées étendues","Traumatisme crânien isolé"]},
 dest:{best:["ohb"],ok:["rea"]},tr:25,out:S=>S.f.hydT!=null&&!isArr()&&S.v.pas>=80?{ok:1,x:"Stabilisé, OHB puis réanimation."}:{ok:0,x:"Choc ou arrêt à l'arrivée."},
 ideal:[["Soustraction, O2 à FiO2 maximale sans se fier à la SpO2","nm_tox_co"],["Coma ou choc chez une victime de fumées : hydroxocobalamine 5 g en 15 min sans attendre (prélever avant si possible)","nm_tox_cyanure"],["Suies, voix rauque : intubation précoce avant l'œdème","isr"],["SpCO/HbCO, ECG ; coma = indication d'OHB : appeler le centre hyperbare","nm_tox_co"]]},

/* 9 */{id:"acc",n:"Accouchement inopiné + nouveau-né à réanimer",cat:"Obstétrique",ag:"31 ans",sx:"Femme",kg:74,ter:"G3P2, 39 SA, grossesse suivie, strepto B négatif",obs:1,kg2:3.2,
 call:{m:"Accouchement imminent à domicile",c:"Contractions toutes les 2 min, poche rompue, envie de pousser. 3e enfant, les 2 premiers nés vite.",l:"Pavillon, Savigny-le-Temple",d:9},need:["acc","chaud"],
 scene:{x:"Parturiente allongée sur le lit, poussées spontanées, tête visible à la vulve. Conjoint présent, pièce froide.",
  secu:[["Chauffer la pièce, préparer serviettes chaudes et bonnet",1],["Installer sur un plan ferme, matériel de réa néonatale prêt",1],["Partir tout de suite en UMH vers la maternité",0],["Retenir la tête pour attendre la maternité",0]],
  amb:["Accouchement imminent, 3e geste, 39 SA, tête à la vulve : accouchement sur place, préparer la réa néonatale","Fausses contractions, transport simple","Hémorragie de la délivrance"]},
 v0:{fc:104,pas:128,pad:76,spo2:98,fr:22,etco2:0,temp:37,gly:1,gcs:15},rh:"sinus",f0:{},
 ex:{A:"Libres.",B:"FR 22.",C:S=>S.f.hpp?"Saignement vulvaire abondant, utérus mou.":"Pas de saignement anormal.",D:"Consciente, coopérante.",E:S=>S.f.born==null?"Tête fœtale à la vulve, liquide clair.":"Nouveau-né : "+(S.f.breath?"rose, tonique, crie.":"hypotonique, cyanosé, pas de respiration efficace."),
  H:"G3P2, 39 SA, grossesse suivie, sérologies normales, strepto B négatif, groupe O+. Pas d'ATCD d'hémorragie. Poids 74 kg."},
 ecg:"Tachycardie sinusale.",echo:{ecoeur:"Normal.",efast:"Pas d'épanchement."},
 reg:{g_mat:"« Maternité de niveau 3 de Melun prévenue, pédiatre informé ; SMUR pédiatrique engagé. »",r_ped:"« SMUR pédiatrique engagé, 25 min. »"},
 rx:{ocyto:{route:["IV/IO","IM"],r:[5,10],dang:20,src:"fiche ch_accouchement : 5-10 UI IV ou IM au dégagement des épaules ou juste après la naissance",when(S){if(S.f.born==null)return{lvl:"danger",x:"Ocytocine avant la naissance : hypertonie utérine"}}},
  "adre@nn":{route:["IV/IO"],r:[0.064,0.064],dang:0.32,src:"fiche pd_nouveau_ne : 20 µg/kg IV/IO (3,2 kg : 64 µg) si FC < 60 malgré ventilation et MCE efficaces",when(S){if(!(S.v2&&S.v2.fc<60&&S.f.nnmce))return{lvl:"err",x:"Indication : FC < 60 malgré ventilation ET massage efficaces"}}},
  "nacl@nn":{r:[32,32],dang:96,src:"fiche pd_nouveau_ne : 10 mL/kg (3,2 kg : 32 mL)"},"g10@nn":{r:[6.4,6.4],dang:20,src:"fiche pd_nouveau_ne : 2 mL/kg de G10 % si glycémie basse"}},
 isr:{no:"Pas d'indication d'IOT chez la mère"},
 ev(S,h){const V=S.v,f=S.f;if(f.born==null&&!f.expuls&&S.T-S.c>=180){birth(0)}
  if(f.born!=null){if(!f.hpp&&S.T-f.born>600&&!G("ocyto").some(e=>e.lvl=="ok"&&e.T-f.born<=600)){f.hpp=1;log("evt","Mère : saignement de 700 mL dans le sac de recueil (HPP).")}
   if(f.hpp&&!G("ocyto",1).some(e=>e.T>f.born)){to(V,"pas",88,4,h);to(V,"fc",128,6,h)}else{to(V,"pas",122,3,h);to(V,"fc",96,3,h)}V.pad=Math.round(V.pas*.6)}
  to(V,"spo2",98,3,h)},
 ev2(S,h){const N=S.v2,f=S.f,tb=S.T-f.born;N.temp-=(f.nnsec!=null?(f.peau?0:.01):.25)*h/60;
  if(f.breath){to(N,"fc",145,30,h);N.fr=45}
  else if(f.nninsuf!=null){if(f.nnvent!=null){to(N,"fc",128,40,h);if(S.T-f.nnvent>=90){f.breath=S.T;log("ok","Le nouveau-né respire et crie.")}}else{if(S.T-f.nninsuf<60)to(N,"fc",112,30,h);else to(N,"fc",70,10,h)}N.fr=f.nnvent!=null?30:0}
  else{if(tb>60)to(N,"fc",50,15,h);N.fr=0}
  S.rh2=N.fc<100?"brady":"sinus";
  if(f.nnspo2){const air=tb<=180?60+tb/180*12:tb<=300?72+(tb-180)/120*10:tb<=600?82+(tb-300)/300*8:92;const tg=f.breath||f.nnvent!=null?(f.nnO2?99:air):55;to(N,"spo2",tg,10,h)}},
 keys:[{l:"Kit accouchement et réa néonatale pris au départ",p:5,t:()=>S.bag.acc?0:null,f:"iade_sac_smur"},{l:"Expulsion accompagnée",p:10,t:()=>A("expuls"),f:"ch_accouchement"},
  {l:"NN séché, couvert, bonnet < 30 s",p:10,t:()=>{const b=S.f.bornT,s=A("nnsec");return b!=null&&s!=null&&s-b<=30?s:null},f:"pd_nouveau_ne"},
  {l:"5 insufflations prolongées < 60 s de la naissance",p:20,t:()=>{const b=S.f.bornT,s=A("nninsuf");return b!=null&&s!=null&&s-b<=60?s:null},f:"pd_nouveau_ne"},
  {l:"Ventilation à l'air (21 %)",p:5,t:()=>A("nninsuf")!=null&&!S.f.nnO2?0:null,f:"pd_nouveau_ne"},{l:"Saturomètre main droite",p:5,t:()=>A("nnspo2"),f:"pd_nouveau_ne"},
  {l:"Ventilation 30/min jusqu'à respiration spontanée",p:5,t:()=>A("nnvent"),f:"pd_nouveau_ne"},{l:"Clampage du cordon < 30 s (réanimation)",p:5,t:()=>{const b=S.f.bornT,s=A("clamp");return b!=null&&s!=null&&s-b<=30?s:null},f:"pd_nouveau_ne"},
  {l:"Ocytocine 5-10 UI à la naissance (< 5 min)",p:10,t:()=>{const b=S.f.bornT,g=G("ocyto",1).find(e=>b!=null&&e.t>=b);return g&&g.t-b<=300?g.t:null},f:"ch_accouchement"},
  {l:"Alerte maternité / SMUR pédiatrique",p:8,t:()=>first(A("g_mat"),A("r_ped")),f:"ch_accouchement"},
  {l:"Ni MCE ni adrénaline avant ventilation efficace",p:5,t:()=>!S.once.mcebefore&&!(S.giv["adre@nn"]||[]).length?0:null,f:"pd_nouveau_ne"},{l:"NN ≥ 36,5 °C au départ",p:5,t:()=>S.v2&&dep(1).temp>=36.5?0:null,f:"pd_nouveau_ne"}],
 bilan:{circ:["Femme 31 ans, G3P2, 39 SA, grossesse suivie, accouchement rapide à domicile","Femme 31 ans, menace d'accouchement prématuré à 30 SA","Femme 31 ans, douleur abdominale hors grossesse"],
  amb:["Domicile, conjoint présent, pièce réchauffée","Voie publique","Domicile insalubre, demande de renfort"],
  les:["Naissance à domicile, nouveau-né en apnée réanimé par ventilation au masque à l'air, respire ; mère : ocytocine, saignement normal","Nouveau-né vigoureux d'emblée","Hémorragie de la délivrance grave"]},
 dest:{best:["mat3"],ok:["mat1"]},tr:20,
 out:S=>S.v2&&S.f.breath&&S.v2.fc>=100&&S.v.pas>=90?{ok:1,x:"Mère et enfant admis ensemble, nouveau-né rose et tonique."}:{ok:0,x:S.v2&&!S.f.breath?"Nouveau-né toujours en apnée.":"Mère en hémorragie du post-partum."},
 ideal:[["Préparer : pièce chaude, linges chauds, bonnet, matériel de réa néonatale","ch_accouchement"],["Accompagner la tête sans tirer, vérifier le cordon","ch_accouchement"],["Nouveau-né : sécher, couvrir, bonnet ; s'il ne respire pas : clamper < 30 s","pd_nouveau_ne"],["5 insufflations de 2-3 s à 30 cmH2O, à l'AIR, puis ventilation 30/min ; saturomètre main droite","pd_nouveau_ne"],["MCE 3:1 seulement si FC < 60 après 30 s de ventilation efficace","pd_nouveau_ne"],["Ocytocine 5-10 UI juste après la naissance, surveiller le saignement","ch_accouchement"]]},

/* 10 */{id:"eped",n:"Enfant 2 ans : état de mal convulsif fébrile",cat:"Pédiatrie",ag:"2 ans",sx:"Garçon",kg:12,ter:"Aucun ATCD, rhinopharyngite depuis la veille",ped:1,
 call:{m:"Enfant de 2 ans qui convulse",c:"Fièvre à 39,6 °C depuis hier, convulsion généralisée depuis 7 min, ne répond pas. Parents affolés.",l:"Appartement, Dammarie-lès-Lys",d:8},need:["ped"],
 scene:{x:"Enfant sur le canapé, crise généralisée en cours, cyanose péribuccale. Les parents le secouent.",
  secu:[["Rassurer et éloigner doucement les parents, demander l'heure de début",1],["PLS sur une surface sûre",1],["Mettre l'enfant dans un bain froid",0],["Mettre un doigt dans sa bouche pour la langue",0]],
  amb:["Garçon 2 ans, 12 kg, fièvre, crise généralisée depuis 7 min : état de mal convulsif","Convulsion fébrile simple terminée","Enfant en arrêt cardiaque"]},
 v0:{fc:168,pas:98,pad:58,spo2:88,fr:40,etco2:0,temp:39.6,gly:.92,gcs:3},rh:"sinus",f0:{seiz:1},
 ex:{A:"Hypersialorrhée, mâchoires serrées.",B:"FR 40 irrégulière.",C:"Pouls rapide, TRC 2 s.",D:S=>S.f.seiz?"Crise tonico-clonique généralisée, regard dévié.":"Post-critique, réagit à la douleur, pupilles symétriques.",
  E:"Pas de purpura (peau entièrement examinée), fontanelle fermée, nuque non évaluable en crise, 39,6 °C.",H:"Parents : fièvre depuis hier, rhinopharyngite, crise à 16h05 (il y a 7 min). Pas d'ATCD, vaccins à jour, pas de traitement. Poids 12 kg (carnet)."},
 ecg:"Tachycardie sinusale.",echo:{epoum:"Profil A."},reg:{g_senior:"« Reçu ; SMUR pédiatrique prévenu, réa pédiatrique de Necker à discuter. »",r_ped:"« SMUR pédiatrique engagé, 20 min. »",g_rea:"« Réa pédiatrique prévenue. »"},
 rx:{mida:{by:{"Buccale":{r:[5,5],dang:10,src:"fiche pd_convulsion : midazolam buccal 5 mg de 1 à 5 ans"},"IV/IO":{r:[0.15*12,0.2*12],dang:0.5*12,src:"fiche pd_convulsion : 0,15-0,2 mg/kg IV (12 kg : 1,8-2,4 mg)"},"IM":{r:[2.4,2.4],mx:10,dang:6,src:"fiche pd_convulsion : 0,2 mg/kg IM (max 10 mg)"}}},
  diaz:{route:["Intrarectale"],r:[6,6],mx:10,dang:12,src:"fiche pd_convulsion : 0,5 mg/kg intrarectal (max 10 mg) : 12 kg = 6 mg"},
  clona:{no:"Pas de dose enfant de clonazépam dans l'appli (fiche pd_convulsion : midazolam)",lvl:"err",dangIf:.5},
  leve:{r:[480,720],mx:4500,dang:1440,src:"fiche pd_convulsion : 40-60 mg/kg IV en 5 min (12 kg : 480-720 mg)"},phb:{r:[240,240],mx:1000,dang:480,src:"fiche pd_convulsion : 20 mg/kg (max 1 g) : 240 mg"},
  para:{r:[180,180],dang:360,src:"table des doses : 15 mg/kg IV (10-50 kg)",fx(S){S.f.para=S.T}},g10:{no:"Glycémie normale : pas de glucose",lvl:"err"},
  valp:{no:"Pas de dose enfant de valproate dans l'appli (fiche pd_convulsion : lévétiracétam, phénobarbital)",lvl:"err"},fosph:{no:"Pas de dose enfant de fosphénytoïne dans l'appli",lvl:"err"},
  nacl:{r:[120,120],dang:480,src:"table enfant : 10 mL/kg"}},
 isr:{no:"Pas d'indication d'IOT avant l'échec de la 2e ligne",onDo(S){S.f.stopAt=S.T+60}},
 ev(S,h){const V=S.v,f=S.f;if(f.resp&&(f.bavu||f.iot||f.sga))f.resp=0;if(f.para!=null)to(V,"temp",38.6,.1,h);
  if(f.seiz){to(V,"spo2",O2({aa:86,lun:89,mhc:94,bavu:96,vni:94,"100":99,t:96})-(f.resp?12:0),6,h);to(V,"fc",170,10,h);V.pas=98;V.pad=58;V.fr=f.resp?10:40;V.gcs=3;if(f.stopAt!=null&&S.T>=f.stopAt){f.seiz=0;f.seizEnd=S.T;log("ok","La crise s'arrête.")}}
  else{to(V,"spo2",O2({aa:95,lun:97,mhc:99,bavu:99,vni:98,"100":100,t:96})-(f.resp?12:0),6,h);to(V,"fc",140,6,h);V.pas=95;V.pad=56;V.fr=f.resp?10:28;V.gcs=f.iot?3:Math.min(12,8+Math.floor((S.T-f.seizEnd)/240))}},
 keys:[{l:"Glycémie capillaire < 5 min",p:10,lim:300,t:()=>A("gly"),f:"pd_convulsion"},{l:"O2",p:8,lim:180,t:()=>first(A("o2mhc"),A("bavu")),f:"pd_convulsion"},{l:"PLS, voies aériennes",p:5,t:()=>A("pls"),f:"pd_convulsion"},
  {l:"1re benzodiazépine au poids < 5 min du contact",p:15,lim:300,t:()=>{const b=benzos(1);return b.length?b[0].t:null},f:"pd_convulsion"},
  {l:"2e benzodiazépine 5 à 10 min après la 1re",p:10,t:()=>{const b=benzos();return b.length>=2&&b[1].t-b[0].t>=240&&b[1].t-b[0].t<=600?b[1].t:null},f:"pd_convulsion"},
  {l:"2e ligne au poids (lévétiracétam 40-60 mg/kg)",p:15,t:()=>first(G1("leve",1),G1("phb",1)),f:"pd_convulsion"},{l:"Pas de 3e benzodiazépine",p:5,t:()=>benzos().length<=2?0:null,f:"pd_convulsion"},
  {l:"Recherche d'un purpura (peau entièrement examinée)",p:8,t:()=>A("exE"),f:"pd_purpura_enfant"},{l:"Abord veineux ou IO",p:5,t:()=>first(A("vvp"),A("io")),f:"io"},
  {l:"Paracétamol 15 mg/kg (confort)",p:3,t:()=>G1("para",1),f:"pd_poids_doses"},{l:"Avis / SMUR pédiatrique",p:5,t:()=>first(A("r_ped"),A("g_senior")),f:"pd_convulsion"}],
 bilan:{circ:["Garçon 2 ans, 12 kg, fièvre depuis la veille, crise généralisée depuis 16h05","Garçon 2 ans, chute du lit","Garçon 2 ans, malaise sans fièvre"],
  amb:["Domicile, parents présents, très anxieux","Domicile, enfant seul","École, nombreux enfants"],
  les:["État de mal convulsif fébrile : 2 doses de midazolam puis lévétiracétam, crise arrêtée, pas de purpura","Convulsion fébrile simple < 5 min","Méningite avec purpura"]},
 dest:{best:["reaped"],ok:["urgped"]},tr:25,out:S=>!S.f.seiz&&S.v.spo2>=92?{ok:1,x:"Crise contrôlée, réveil progressif, admis en réanimation pédiatrique."}:{ok:0,x:S.f.seiz?"Toujours en crise à l'arrivée.":"Hypoxie à l'arrivée."},
 ideal:[["PLS, O2, chronomètre, glycémie capillaire","pd_convulsion"],["Crise ≥ 5 min sans voie : midazolam buccal 5 mg (1-5 ans) ou diazépam IR 0,5 mg/kg ; avec voie : midazolam 0,15-0,2 mg/kg IV","pd_convulsion"],["2e dose 5-10 min après si crise, jamais plus de 2","pd_convulsion"],["2e ligne : lévétiracétam 40-60 mg/kg en 5 min (ou phénobarbital 20 mg/kg)","pd_convulsion"],["Chercher un purpura, traiter la fièvre pour le confort ; réa pédiatrique si 2e ligne","pd_convulsion"]]},

/* 11 */{id:"brul",n:"Brûlé grave 40 % SCT",cat:"Trauma",ag:"38 ans",sx:"Homme",kg:80,ter:"Aucun ATCD",
 call:{m:"Homme brûlé par un retour de flamme",c:"Alcool à brûler sur un barbecue il y a 20 min, vêtements enflammés, éteint par un voisin avec un tuyau d'arrosage.",l:"Jardin, Avon",d:12},need:["chaud","iot"],
 scene:{x:"Patient debout, hagard, vêtements brûlés collés, visage brûlé. Barbecue renversé, flammes éteintes.",
  secu:[["Vérifier que le feu est éteint et écarter la bouteille d'alcool",1],["Noter l'heure de la brûlure",1],["Arroser le patient à l'eau froide pendant 30 min",0],["Percer les phlyctènes",0]],
  amb:["Homme 38 ans brûlé par flamme à 40 % dont visage, voix rauque : brûlé grave, centre de brûlés à prévoir","Brûlure de la main","Explosion avec victimes multiples"]},
 v0:{fc:118,pas:124,pad:72,spo2:95,fr:24,etco2:0,temp:36.6,gly:1.4,gcs:15},rh:"sinus",f0:{E:.35,Df:250,pain:9},
 ex:{A:S=>S.f.E>.8&&!S.f.iot?"Stridor, voix éteinte.":"Brûlure du visage, vibrisses brûlées, voix rauque, suies dans la bouche.",B:"FR 24, quelques ronchi.",C:"Tachycardie, TRC 3 s.",D:"GCS 15, très algique (EN 9).",
  E:"Brûlures du 2e degré profond et 3e degré : visage, cou, thorax antérieur, deux membres supérieurs ≈ 40 % (Wallace). Brûlure circulaire de l'avant-bras droit.",H:"Voisin : retour de flamme à 18h40 (il y a 20 min), arrosé au tuyau quelques minutes. Pas d'ATCD, pas de traitement. Poids 80 kg."},
 ecg:"Tachycardie sinusale.",echo:{evci:"VCI 1,4 cm.",epoum:"Profil A.",ecoeur:"Normal."},reg:{g_ctb:"« CTB de Percy : place disponible, intubation conseillée avant le transport. »"},
 rx:{rl:{r:[400,1600],dang:4000,src:"fiche tr_brulure_grave : Ringer lactate 20 mL/kg la 1re heure (80 kg : 1 600 mL)",when(){if(vol(["rl","nacl"])>3200)return{lvl:"err",x:"Sur-remplissage (> 40 mL/kg sur place)"}},fx(S,e){S.f.Df-=e.d}},
  nacl:{r:[400,1600],dang:4000,src:"fiche tr_brulure_grave : Ringer lactate de préférence, 20 mL/kg la 1re heure",fx(S,e){S.f.Df-=e.d}},
  morph:{r:[3,3],dang:10,src:"fiche tr_brulure_grave : titration 3 mg IV / 5 min",fx(S){S.f.pain=Math.max(2,S.f.pain-1.5)}},keta:{r:[12,24],dang:80,src:"fiche tr_brulure_grave : 0,15-0,3 mg/kg IV lente (80 kg : 12-24 mg)",fx(S){S.f.pain=Math.max(2,S.f.pain-2)}},
  hydro:{no:"Feu en extérieur, patient conscient, sans signe de toxicité : pas d'indication (fiche nm_tox_cyanure)",lvl:"err"}},
 isr:{diff:S=>S.f.E>.6},
 on(S,id){if(id=="refroid"){if(An("refroid")>1){S.v.temp-=.8;once("froid","err","Refroidissement prolongé : hypothermie (fiche tr_brulure_grave)","tr_brulure_grave")}}},
 ev(S,h){const V=S.v,f=S.f;f.Df+=13.3*h/60;if(!f.iot)f.E=clamp(f.E+.022*h/60,0,1.3);V.pas=clamp(125-Math.max(0,f.Df-400)/22,0,140);V.pad=Math.round(V.pas*.6);V.fc=Math.round(clamp(95+Math.max(0,f.Df)/40+f.pain*2,60,170));
  const obs=!f.iot&&f.E>.85;to(V,"spo2",obs?50:O2({aa:95,lun:97,mhc:99,bavu:99,vni:99,"100":100,t:97}),obs?3:5,h);V.fr=f.iot?(f.fr||14):(obs?34:24);if(!f.couv)V.temp-=.04*h/60;V.gcs=f.iot?3:(V.spo2<75?11:15);
  if(obs)once("stridor","err","Stridor : œdème des voies aériennes, intubation désormais difficile","tr_brulure_grave");if(V.spo2<52)arrest("aesp","asphyxie (obstruction des voies aériennes)")},
 keys:[{l:"Refroidissement initial (une fois)",p:5,t:()=>A("refroid"),f:"tr_brulure_grave"},{l:"Retirer vêtements et bijoux",p:5,t:()=>A("bijoux"),f:"tr_brulure_grave"},{l:"Prévention de l'hypothermie",p:8,t:()=>A("couv"),f:"tr_brulure_grave"},
  {l:"Surface brûlée estimée (Wallace)",p:5,t:()=>A("exE"),f:"tr_brulure_grave"},{l:"2 abords vasculaires (peau saine)",p:5,t:()=>An("vvp")+An("io")>=2?[...(S.done.vvp||[]),...(S.done.io||[])].sort((a,b)=>a-b)[1]:null,f:"tr_brulure_grave"},
  {l:"Ringer lactate 20 mL/kg la 1re heure (≥ 1 200 mL sur place)",p:15,t:()=>volT(["rl","nacl"],1200),f:"tr_brulure_grave"},{l:"Analgésie titrée",p:10,t:()=>first(G1("morph",1),G1("keta",1)),f:"tr_brulure_grave"},
  {l:"IOT précoce (visage, voix rauque) < 20 min",p:15,lim:1200,t:()=>A("iot"),f:"isr"},{l:"Alerte centre de brûlés",p:8,t:()=>A("g_ctb"),f:"tr_brulure_grave"},{l:"Heure de la brûlure (interrogatoire)",p:4,t:()=>A("exH"),f:"tr_brulure_grave"},SENIOR],
 bilan:{circ:["Homme 38 ans, retour de flamme (alcool, barbecue) à 18h40, en extérieur","Homme 38 ans, incendie en espace clos","Homme 38 ans, brûlure électrique"],
  amb:["Jardin, feu éteint, voisin présent","Feu en cours, zone dangereuse","Explosion avec plusieurs victimes"],
  les:["Brûlure 2e profond/3e degré ≈ 40 % : visage, cou, thorax, membres supérieurs ; voix rauque : inhalation ; brûlure circulaire avant-bras","Brûlure superficielle 5 %","Brûlure isolée des mains"]},
 dest:{best:["ctb"],ok:[]},tr:30,out:S=>S.f.iot&&!isArr()?{ok:1,x:"Admis intubé au CTB, remplissage poursuivi."}:{ok:0,x:isArr()?"Arrêt par obstruction des voies aériennes.":"Arrivée non intubée avec œdème laryngé."},
 ideal:[["Arrêter le processus : retirer vêtements et bijoux, refroidir une fois à l'eau tempérée sans refroidir le patient","tr_brulure_grave"],["Évaluer la surface (Wallace, 2e-3e degrés)","tr_brulure_grave"],["Signes d'inhalation, brûlure du visage : intubation précoce avant l'œdème","isr"],["2 VVP en peau saine, Ringer lactate 20 mL/kg la 1re heure","tr_brulure_grave"],["Analgésie titrée (morphine 3 mg, kétamine 0,15-0,3 mg/kg), couverture","tr_brulure_grave"],["Centre de traitement des brûlés","tr_brulure_grave"]]},

/* 12 */{id:"hypo",n:"Hypothermie accidentelle avec ACR",cat:"Environnement",ag:"46 ans",sx:"Homme",kg:70,ter:"Sans domicile, alcoolisation chronique",noRosc:1,
 call:{m:"Homme retrouvé inconscient dans le froid",c:"Trouvé dans un fossé en bord de Seine, −2 °C dehors. Les pompiers constatent un arrêt devant eux et massent.",l:"Berge de Seine, Melun",d:15},need:["lucas","chaud","iot"],
 scene:{x:"Patient sur la berge, vêtements mouillés et gelés, pompiers en RCP. Sol glissant, nuit.",
  secu:[["Éclairage et sol stable (pompiers), éviter de glisser dans l'eau",1],["Mobiliser doucement, horizontal",1],["Arrêter la RCP : il est froid et raide, donc décédé",0],["Frictionner vigoureusement les membres",0]],
  amb:["Homme 46 ans, hypothermie profonde probable, ACR devant les pompiers, RCP en cours : alerte ECLS","Patient décédé, pas de réanimation","Ivresse sur la voie publique"]},
 v0:{fc:0,pas:0,pad:0,spo2:0,fr:0,etco2:4,temp:24.2,gly:.9,gcs:3},rh:"fv",f0:{mce:1},
 ex:{A:"Bouche libre.",B:"Pas de ventilation spontanée.",C:"Pas de pouls. MCE en cours par les pompiers.",D:"GCS 3, pupilles en mydriase peu réactive.",E:"Vêtements mouillés, peau glacée, rigidité musculaire. Thermomètre tympanique : « LO » (illisible).",H:"Pompiers : trouvé à 23h15, respiration agonique, arrêt devant eux à 23h20, MCE immédiat. Alcoolisme connu. Poids estimé 70 kg."},
 ecg:"Pendant la RCP : analyse sur le scope uniquement.",echo:{ecoeur:"Pas de contraction organisée.",efast:"Pas d'épanchement."},
 reg:{g_ecls:"« Équipe ECLS de la Pitié prévenue : départ dès que possible sous massage mécanique, on vous attend au déchoc. »",g_rea:"« Pour un ACR hypotherme : ECLS, pas une réa simple. »"},
 rx:{adre:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche nm_hypothermie : T < 30 °C, différer l'adrénaline",when(S){if(S.v.temp<30)return{lvl:"err",x:"T < 30 °C : différer l'adrénaline (fiche nm_hypothermie)"}}},
  amio:{route:["IV/IO"],r:[300,300],dang:600,src:"fiche nm_hypothermie : amiodarone différée si T < 30 °C",when(S){if(S.v.temp<30)return{lvl:"err",x:"T < 30 °C : différer l'amiodarone (fiche nm_hypothermie)"}}},
  g30:{no:"Glycémie normale",lvl:"err"},nacl:{r:[250,500],dang:2000,src:"solutés réchauffés (fiche nm_hypothermie)"}},
 isr:{comaOk:1},
 ev(){},evA(){},onShock(S){if(S.f.nsh>3)once("sh3","err","T < 30 °C : pas plus de 3 chocs, puis différer (fiche nm_hypothermie)","nm_hypothermie")},
 noAuto:1,stopBad:"Hypotherme non réchauffé : on ne déclare pas le décès (fiche nm_hypothermie)",
 keys:[noFlowKey(15),{l:"Température centrale mesurée < 10 min",p:10,lim:600,t:()=>A("temp"),f:"nm_hypothermie"},{l:"Électrodes, analyse < 1 min",p:5,lim:60,t:()=>A("pads"),f:"acr"},
  {l:"Pas plus de 3 chocs",p:10,t:()=>(S.f.nsh||0)>=1&&(S.f.nsh||0)<=3?0:null,f:"nm_hypothermie"},{l:"Ni adrénaline ni amiodarone tant que T < 30 °C",p:10,t:()=>!G("adre").length&&!G("amio").length?0:null,f:"nm_hypothermie"},
  {l:"Voies aériennes + capnographie",p:8,t:()=>first(A("iot"),A("sga")),f:"iade_capno"},{l:"Alerte ECLS < 15 min du contact",p:15,lim:900,t:()=>A("g_ecls"),f:"nm_hypothermie"},
  {l:"Massage mécanique pour le transport",p:10,t:()=>A("lucas"),f:"nm_hypothermie"},{l:"Déshabiller, isoler",p:5,t:()=>A("couv"),f:"iade_hypothermie"},{l:"Glycémie",p:2,t:()=>A("gly"),f:"nm_hypothermie"},SENIOR],
 bilan:{circ:["Homme 46 ans, sans domicile, trouvé dans le froid humide, ACR devant les pompiers à 23h20, MCE immédiat","Homme 46 ans, ACR non vu, heure inconnue, sans RCP","Homme 46 ans, chute dans l'escalier"],
  amb:["Berge de Seine, nuit, sol glissant, pompiers sur place","Rixe en cours","Domicile chauffé"],
  les:["ACR hypothermique, T centrale 24 °C, FV : 3 chocs inefficaces, RCP continue, intubé","FV sur infarctus, RACS","Asystolie après traumatisme"]},
 dest:{best:["ecls"],ok:[]},tr:25,out:S=>!S.stopped&&S.dest=="ecls"&&(S.f.lucas||S.f.mce)?{ok:1,x:"Arrivé sous massage mécanique : ECMO veino-artérielle, réchauffement, RACS à 30 °C."}:{ok:0,x:S.stopped?"Réanimation arrêtée chez un hypotherme : perte de chance majeure.":"Pas d'accès à l'ECLS."},
 ideal:[["Ne jamais déclarer décédé un hypotherme non réchauffé ; mobilisation douce, horizontale","nm_hypothermie"],["T° centrale (œsophagienne) ; isoler, retirer les vêtements mouillés","nm_hypothermie"],["T < 30 °C : jusqu'à 3 chocs, puis différer chocs, adrénaline et amiodarone","nm_hypothermie"],["RCP continue, massage mécanique pour le transport","nm_hypothermie"],["Alerte précoce et transport direct vers un centre ECLS","nm_hypothermie"]]},

/* 13 */{id:"tc",n:"Traumatisme crânien grave isolé",cat:"Trauma",ag:"33 ans",sx:"Homme",kg:80,ter:"Aucun ATCD, pas d'anticoagulant",
 call:{m:"Ouvrier tombé d'un échafaudage",c:"Chute d'environ 5 m sur la tête il y a 20 min, ne répond plus, respire bruyamment.",l:"Chantier, Fontainebleau",d:13},need:["iot","immo"],
 scene:{x:"Patient au sol sur le chantier, ronflement, plaie du cuir chevelu. Collègues autour, engins arrêtés.",
  secu:[["Faire arrêter les engins et sécuriser la zone (chef de chantier)",1],["Maintien de la tête en rectitude pendant l'approche",1],["Asseoir le patient pour mieux l'examiner",0],["Retirer le casque de chantier en tournant la tête",0]],
  amb:["Homme 33 ans, chute de 5 m, coma GCS 7 avec mydriase gauche : TC grave","Chute sans gravité, patient conscient","Plusieurs blessés sur le chantier"]},
 v0:{fc:62,pas:104,pad:60,spo2:87,fr:10,etco2:0,temp:36.3,gly:1.25,gcs:7},rh:"sinus",f0:{I:1},
 ex:{A:S=>S.f.iot?"Intubé.":"Ronflement, encombrement, pas de corps étranger.",B:"FR 10 irrégulière, murmure symétrique.",C:"Pouls lent, pas de saignement extériorisé hormis le scalp, abdomen souple, bassin stable.",
  D:S=>"GCS "+(S.f.iot?"3 (sédaté)":Math.round(S.v.gcs)+" (Y1 V2 M4)")+", "+(S.f.I>1.6?"mydriase bilatérale aréactive":"mydriase gauche aréactive, pupille droite réactive")+".",E:"Plaie du cuir chevelu pariétale gauche, otorragie gauche. Pas d'autre lésion.",H:"Chef de chantier : chute à 09h50 d'environ 5 m, réception sur la tête, perte de connaissance immédiate. Pas d'ATCD, pas d'anticoagulant. Poids 80 kg."},
 ecg:"Rythme sinusal 62/min.",echo:{efast:"Pas d'épanchement péritonéal, pleural ni péricardique.",epoum:"Glissement pleural bilatéral.",evci:"VCI 1,5 cm."},
 reg:{g_trauma:"« Neurochirurgie de la Pitié prévenue : scanner à l'arrivée, bloc en alerte. »"},
 rx:{manni:{r:[100,400],dang:800,src:"fiche tcg : 0,25-1 g/kg en 20 min = 1,25-5 mL/kg (80 kg : 100-400 mL)",fx(S,e){if(e.lvl!="danger")S.f.manT=S.T}},
  nad:{r:[0.1,0.3],dang:1.5,src:"fiche tr_avp : départ 0,1-0,3 µg/kg/min ; TC grave : PAS > 110 (fiche tcg)",fx(S,e){if(e.lvl!="danger")S.f.nadOk=1}},nacl:{r:[250,500],dang:2000,src:"volume non chiffré : remplissage selon la PA",fx(S,e){S.f.cryst=(S.f.cryst||0)+e.d}},
  txa:{no:"GCS ≤ 8 : l'acide tranexamique de la fiche tcg vise les TC légers à modérés (GCS 9-15, CRASH-3)",lvl:"err"},keta:{r:[12,24],dang:80,src:"fiche tr_avp : 0,15-0,3 mg/kg"}},
 isr:{noProp:1},
 ev(S,h){const V=S.v,f=S.f;const bad=V.spo2<90||V.pas<110;f.I=clamp(f.I+(bad?.04:.004)*h/60-(f.manT!=null&&S.T-f.manT<1200?.03*h/60:0),.3,2.5);
  to(V,"spo2",O2({aa:87,lun:91,mhc:95,bavu:97,vni:94,"100":100,t:97}),6,h);V.fr=f.iot?(f.fr||14):10;V.etco2=f.iot?Math.round(34*14/(f.fr||14)):0;
  to(V,"pas",clamp(104+(f.nadOk?22:0)+Math.min(10,(f.cryst||0)/50)+(f.I>1.8?25:0)-(f.collapse!=null&&S.T-f.collapse<300?30:0),50,190),10,h);V.pad=Math.round(V.pas*.58);to(V,"fc",f.I>1.8?48:62,5,h);
  V.gcs=f.iot?3:clamp(Math.round(10-3*f.I),3,15);if(f.I>1.6)once("myd","evt","Mydriase bilatérale aréactive : engagement.");if(f.iot&&V.etco2<30)once("hypoc","err","EtCO2 < 30 mmHg : hyperventilation (cible 30-35, fiche tcg)","tcg")},
 keys:[{l:"Restriction des mouvements du rachis",p:8,t:()=>A("collier"),f:"tr_g_immobilisation"},{l:"Oxygénation : SpO2 ≥ 90 % < 3 min",p:10,lim:180,t:()=>first(A("o2mhc"),A("bavu")),f:"tcg"},
  {l:"IOT en séquence rapide (GCS ≤ 8) < 15 min",p:15,lim:900,t:()=>A("iot"),f:"isr"},{l:"EtCO2 30-35 mmHg (normocapnie) au départ",p:10,t:()=>S.f.iot&&dep().etco2>=30&&dep().etco2<=36?0:null,f:"tcg"},
  {l:"PAS ≥ 110 mmHg au départ (noradrénaline)",p:10,t:()=>dep().pas>=110?0:null,f:"tcg"},{l:"Osmothérapie (mannitol) pour la mydriase",p:10,t:()=>G1("manni",1),f:"tcg"},{l:"Tête à 30°",p:5,t:()=>A("tete30"),f:"tcg"},
  {l:"Glycémie",p:5,t:()=>A("gly"),f:"tcg"},{l:"Pupilles et Glasgow évalués",p:4,lim:300,t:()=>A("exD"),f:"tcg"},{l:"Pré-alerte trauma center (neurochirurgie)",p:8,t:()=>A("g_trauma"),f:"tr_avp"},SENIOR],
 bilan:{circ:["Homme 33 ans, chute de 5 m d'un échafaudage sur la tête à 09h50","Homme 33 ans, chute de sa hauteur","Homme 33 ans, malaise au travail"],
  amb:["Chantier sécurisé, engins arrêtés, collègues présents","Zone instable, effondrement en cours","Nombreuses victimes"],
  les:["TC grave isolé : GCS 7 avec mydriase gauche, otorragie ; intubé, PAS > 110, mannitol","TC léger, GCS 15","Polytraumatisme en choc hémorragique"]},
 dest:{best:["tc1"],ok:[]},tr:25,out:S=>S.f.I<1.6&&S.v.pas>=110&&S.v.spo2>=90?{ok:1,x:"Hématome extradural gauche évacué en urgence."}:{ok:0,x:"Engagement à l'arrivée : lésions secondaires (hypoxie, hypotension)."},
 ideal:[["Restriction du rachis, oxygénation immédiate (SpO2 ≥ 90 % sans exception)","tcg"],["GCS ≤ 8 : ISR (kétamine ou étomidate + curare), capnographie, EtCO2 30-35","isr"],["PAS > 110 : noradrénaline prête","tcg"],["Mydriase : mannitol 20 % 1,25-5 mL/kg en 20 min","tcg"],["Tête à 30°, glycémie, normothermie ; trauma center avec neurochirurgie","tcg"]]},

/* 14 */{id:"noy",n:"Noyade : détresse respiratoire",cat:"Environnement",ag:"19 ans",sx:"Homme",kg:70,ter:"Aucun ATCD connu",
 call:{m:"Noyade en piscine",c:"Jeune homme sorti de l'eau par le maître-nageur après environ 2 min sous l'eau. A toussé, vomi, respire mal.",l:"Piscine municipale, Melun",d:10},need:["vni","chaud"],
 scene:{x:"Patient allongé sur le carrelage mouillé, cyanosé, tousse, mousse rosée. Maître-nageur et pompiers présents.",
  secu:[["Sol glissant : déplacer le patient au sec",1],["Faire évacuer le bassin et le public",1],["Le mettre tête en bas pour vider l'eau",0],["Le faire marcher jusqu'à l'UMH",0]],
  amb:["Homme 19 ans, noyade avec détresse respiratoire (grade 4), O2 puis CPAP","Noyade sans symptôme","ACR"]},
 v0:{fc:124,pas:102,pad:62,spo2:80,fr:34,etco2:0,temp:34.6,gly:1.1,gcs:13},rh:"sinus",f0:{L:1},
 ex:{A:"Mousse rosée, vomissements.",B:"Polypnée 34, crépitants bilatéraux.",C:"Pouls rapide, TRC 3 s.",D:S=>"GCS "+Math.round(S.v.gcs)+", pupilles réactives.",E:"Peau froide, mouillée. Pas de traumatisme (pas de plongeon).",H:"Maître-nageur : vu immobile au fond, sorti après environ 2 min, a toussé et vomi. Pas de plongeon. Amis : pas d'alcool, ATCD de malaise à l'effort il y a 1 an. Poids 70 kg."},
 ecg:"Tachycardie sinusale, QTc 520 ms (QT long).",echo:{epoum:"Lignes B bilatérales prédominant aux bases.",ecoeur:"FEVG conservée.",evci:"VCI 1,5 cm."},
 reg:{g_rea:"« Réa de Melun prévenue. »"},
 rx:{nacl:{r:[250,500],dang:2000,src:"volume non chiffré dans la fiche nm_noyade"}},
 vni:{lo:5,hi:12,src:"fiche nm_noyade : CPAP PEP 5 cmH2O puis paliers de 2-3 cmH2O"},
 isr:{},
 on(S,id){if(id=="expulseau")err("err","Manœuvre d'expulsion de l'eau : inutile, retarde la ventilation (fiche nm_noyade)","nm_noyade")},
 ev(S,h){const V=S.v,f=S.f,o=oxy();f.L=clamp(f.L+(o=="aa"?.01:-.004)*h/60,.4,1.4);const pep=f.iot?Math.max(5,f.pep||5):(f.vniOn?f.pep:0);
  let sp=99-21*f.L+{aa:0,lun:3,mhc:8,bavu:10,vni:0,"100":0,t:0}[o];if(f.vniOn&&!f.iot)sp=99-21*f.L+3+1.2*pep;if(f.iot)sp=99-21*f.L+6+1.2*pep;if(o=="t")sp=Math.min(sp,96);
  to(V,"spo2",clamp(sp,40,100),6,h);V.fr=f.iot?(f.fr||14):Math.round(clamp(18+16*f.L,14,40));V.fc=Math.round(clamp(80+44*f.L+(V.spo2<75?10:0),50,160));V.pas=V.spo2<70?84:102;V.pad=Math.round(V.pas*.6);
  if(!f.couv)V.temp-=.02*h/60;if(f.rech)V.temp+=.02*h/60;if(V.spo2<75)f.hyT=(f.hyT||0)+h;else f.hyT=0;V.gcs=f.iot?3:(f.hyT>180?9:13);if(V.spo2<55)arrest("aesp","ACR hypoxique")},
 fix:S=>S.f.iot||S.f.bavu,post:S=>{S.f.L=1},
 keys:[{l:"O2 FiO2 maximale < 2 min",p:15,lim:120,t:()=>first(A("o2mhc"),A("bavu")),f:"nm_noyade"},{l:"CPAP/VNI PEP 5 cmH2O < 10 min",p:15,lim:600,t:()=>A("vni"),f:"nm_noyade"},
  {l:"PEP augmentée par paliers de 2-3 cmH2O",p:8,t:()=>{const v=S.vniH;return v.length>=2&&v[1].p>v[0].p?v[1].t:null},f:"nm_noyade"},{l:"Déshabiller, sécher, couvrir",p:8,t:()=>A("couv"),f:"nm_noyade"},
  {l:"Température centrale",p:5,t:()=>A("temp"),f:"nm_hypothermie"},{l:"Glycémie",p:5,t:()=>A("gly"),f:"nm_noyade"},{l:"ECG 12 dérivations (cause : QT long, Brugada)",p:8,t:()=>A("ecg12"),f:"nm_noyade"},
  {l:"Écho pulmonaire",p:5,t:()=>A("epoum"),f:"poumon"},{l:"Pas de manœuvre d'expulsion de l'eau",p:5,t:()=>A("expulseau")==null?0:null,f:"nm_noyade"},{l:"Demande de place en réanimation",p:5,t:()=>A("g_rea"),f:"nm_noyade"}],
 bilan:{circ:["Homme 19 ans, noyade en piscine, environ 2 min sous l'eau, sans plongeon ; ATCD de malaise à l'effort","Homme 19 ans, plongeon en eau peu profonde","Homme 19 ans, coup de chaleur"],
  amb:["Piscine municipale, bassin évacué, maître-nageur et pompiers présents","Étang, victime non sortie de l'eau","Nombreuses victimes"],
  les:["Noyade grade 4 : SpO2 80 % en air, crépitants, lignes B, hypothermie 34,6 °C ; QT long à l'ECG","Noyade grade 1 asymptomatique","ACR"]},
 dest:{best:["rea"],ok:[]},tr:15,out:S=>S.v.spo2>=92&&!isArr()?{ok:1,x:"Admis en réanimation, CPAP poursuivie ; bilan cardiologique (QT long)."}:{ok:0,x:"Hypoxémie persistante à l'arrivée."},
 ideal:[["O2 à FiO2 maximale, puis CPAP PEP 5 cmH2O augmentée par paliers de 2-3","nm_noyade"],["IOT si échec ou troubles de conscience, ventilation protectrice","nm_noyade"],["Déshabiller, sécher, couvrir, T° centrale (hypothermie)","nm_hypothermie"],["Chercher la cause : ECG (QT long, Brugada), glycémie","nm_noyade"],["Pas de manœuvre d'expulsion de l'eau","nm_noyade"]]}
];

/* Arrêt secondaire (hors scénario ACR) : repères de la fiche acr */
const GENACR={adre:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche acr : 1 mg IV/IO toutes les 3-5 min",when(S){const g=G("adre").filter(e=>e.route=="IV/IO"&&e.T>=S.f.arrT);if(g.length&&S.T-g[g.length-1].T<180)return{lvl:"err",x:"Moins de 3 min depuis la dernière adrénaline"}}},
 amio:{route:["IV/IO"],r:()=>G("amio").length?[150,150]:[300,300],dang:600,src:"fiche acr : 300 mg après le 3e choc",when(S){if(!["fv","tv"].includes(S.rh))return{lvl:"err",x:"Amiodarone : rythme choquable seulement"}}}};
SC.forEach(sc=>{if(sc.rx.nacl&&!sc.rx.rl)sc.rx.rl=sc.rx.nacl});
/* ---------- MOTEUR ---------- */
const SPEED={"Temps réel":1,"Accéléré ×4":4,"Pas à pas":0};
function pref(){const p=store.get("smurpref",{});return{lvl:p.lvl=="Senior"?"Senior":"Interne",mode:SPEED[p.mode]!=null?p.mode:"Temps réel"}}
function newS(sc){const p=pref();return{sc,lvl:p.lvl,mode:p.mode,speed:SPEED[p.mode],ph:"call",T:0,c:null,v:Object.assign({},sc.v0),v2:null,mon:"v",rh:sc.rh||"sinus",rh2:"sinus",
 f:Object.assign({fio2:"100"},JSON.parse(JSON.stringify(sc.f0||{}))),done:{},giv:{},log:[],err:[],once:{},mes:{v:{},v2:{}},bag:Object.fromEntries(BAG.filter(b=>b[2]).map(b=>[b[0],1])),fetched:{},
 res:null,cat:"ex",form:null,pa:null,pna:-1e9,noflow:0,arrDur:0,vniH:[],secu:{},amb:null,ambOrd:shuffle([0,1,2]),bil:null,bilOrd:{},dest:null,vec:"umh",stopped:0,cq:0}}
function adv(dt){if(!S||S.c==null||S.ph=="debrief")return;while(dt>1e-6){const h=Math.min(2,dt);dt-=h;S.T+=h;tick(h)}}
function tick(h){const sc=S.sc,f=S.f,V=S.v;
 if(isArr()){S.arrDur+=h;if(!(f.mce||f.lucas))S.noflow+=h;V.pas=0;V.pad=0;V.spo2=0;V.fc=0;V.fr=(f.iot||f.sga||f.bavu)?10:0;V.etco2=(f.mce||f.lucas)?((f.iot||f.sga)?17:13):3;
  if(sc.evA)sc.evA(S,h);
  if(f.sec&&!sc.noRosc&&!["fv","tv"].includes(S.rh)&&(f.mce||f.lucas)&&S.T-f.arrT>=240&&(S.giv.adre||[]).some(e=>e.T>=f.arrT&&e.route=="IV/IO"&&e.lvl!="danger")&&(!sc.fix||sc.fix(S))){
   rosc("pouls retrouvé après adrénaline et traitement de la cause");Object.assign(V,{fc:118,pas:82,pad:50,spo2:90,fr:16,etco2:36});if(sc.post)sc.post(S)}
  if(S.ph=="transport"&&!sc.noAuto&&["fv","tv"].includes(S.rh)&&f.pads&&S.T-(f.lastShock||-1e9)>120)doShock(200,1)}
 else sc.ev(S,h);
 if(S.v2&&sc.ev2)sc.ev2(S,h);
 for(const o of [S.v,S.v2])if(o)for(const k in o)if(!isFinite(o[k]))o[k]=0;
 if(f.scope&&S.T-S.pna>=120){S.pna=S.T;S.pa=[V.pas,V.pad]}
 if(f.iot&&!f.sedat&&!sc.isr?.comaOk&&S.T-f.iotT>600)once("sed","err","Sédation-analgésie non débutée 10 min après l'intubation (fiche isr)","re_sedation");
 if(S.ph=="transport"&&isArr()&&!f.lucas)once("mcetr","err","MCE manuel pendant le transport : inefficace et dangereux pour l'équipe (massage mécanique)","acr")}
function birth(acc){const f=S.f;f.born=S.T;f.bornT=rel();S.v2={fc:80,pas:0,pad:0,spo2:0,fr:0,etco2:0,temp:37,gly:0,gcs:0};S.rh2="brady";S.mon="v2";
 log("evt",acc?"Naissance : garçon, ne crie pas, hypotonique, pas de respiration.":"Naissance brutale non accompagnée : garçon, ne crie pas, hypotonique.");if(!acc)err("err","Expulsion non accompagnée","ch_accouchement");
 S.res={t:"Naissance",x:"Nouveau-né en apnée, hypotonique, FC ≈ 80/min. Moniteur basculé sur le nouveau-né."}}
function doShock(j,auto){const f=S.f;mark("choc");f.lastShock=S.T;
 if(!["fv","tv"].includes(S.rh)){err("danger",isArr()?"Choc sur rythme non choquable ("+RHN[S.rh]+")":"Choc électrique sur un patient qui a un pouls","acr");return "Rythme non choquable."}
 f.nsh=(f.nsh||0)+1;if(!auto&&S.sc.kg>=40){if(j<150){f.lowJ=1;err("err","Énergie < 150 J (biphasique : 1er choc ≥ 150 J)","acr")}else if(j>360)err("danger","Énergie > 360 J","acr")}
 if(auto)log("act","Choc 200 J délivré par l'équipe pendant le transport");
 const r0=S.rh;if(S.sc.onShock)S.sc.onShock(S,j);else if(f.sec){rosc("rythme sinusal avec pouls après le choc");Object.assign(S.v,{fc:100,pas:90,pad:55,spo2:92})}
 return `Choc ${j} J délivré (n° ${f.nsh}). `+(isArr()?"Reprise immédiate du MCE.":r0!=S.rh?"":"")}
function mark(id){(S.done[id]=S.done[id]||[]).push(rel())}
const sevS=(v,rh,x)=>(ARR.includes(rh)?100:0)+Math.max(0,94-v.spo2)+Math.max(0,90-v.pas)*.8+Math.max(0,v.fc-110)*.3+(15-v.gcs)*2+(x||0);
function snap(){const V=S.v;return isArr()?`ACR (${RHN[S.rh]}), MCE ${S.f.mce||S.f.lucas?"en cours":"interrompu"}${S.f.capno?", EtCO2 "+Math.round(V.etco2):""}`:`FC ${Math.round(V.fc)}, PA ${Math.round(V.pas)}/${Math.round(V.pad)}, SpO2 ${Math.round(V.spo2)} %, FR ${Math.round(V.fr)}${S.f.capno?", EtCO2 "+Math.round(V.etco2):""}, T ${fr(V.temp)} °C, GCS ${Math.round(V.gcs)}${S.v2?` ; nouveau-né : FC ${Math.round(S.v2.fc)}, SpO2 ${S.f.nnspo2?Math.round(S.v2.spo2)+" %":"non mesurée"}`:""}`}

/* Action libre */
function act(id,p){p=p||{};const a=ACT[id],sc=S.sc,f=S.f;if(!a||S.ph!="pec")return;
 let cost=a.d||20,bagId=a.bag||(sc.ped&&["o2mhc","bavu","vvp","io","iot","sga","pls"].includes(id)?"ped":null);
 if(bagId&&!S.bag[bagId]&&!S.fetched[bagId]){S.fetched[bagId]=1;cost+=120;err("err",`Matériel non pris au départ (${BAGN[bagId]}) : retour à l'UMH, +2 min`,"iade_sac_smur")}
 if(a.obs&&!sc.obs){S.res={t:a.n,x:"Sans objet ici."};draw();return}
 let x="";const nb=["nnsec","nninsuf","nnvent","nnspo2","nnmce","clamp","peau"].includes(id);
 if(nb&&f.born==null){S.res={t:a.n,x:"Le bébé n'est pas encore né."};draw();return}
 if(id=="resp"&&!(f.iot||f.sga)){S.res={t:a.n,x:"Pas de patient intubé ou sous dispositif supraglottique."};draw();return}
 if(id=="choc"&&!f.pads){S.res={t:a.n,x:"Poser d'abord les électrodes de défibrillation."};draw();return}
 if(id=="iot"&&!hasIV()&&!isArr()){S.res={t:a.n,x:"ISR sans abord vasculaire impossible : VVP ou IO d'abord."};draw();return}
 mark(id);
 switch(id){
  case"exA":case"exB":case"exC":case"exD":case"exE":case"exH":{const k=id.slice(2),e=sc.ex&&sc.ex[k];x=typeof e=="function"?e(S):e||"Rien de particulier.";if(k=="D"){S.mes[S.mon].gcs={v:Math.round((S.mon=="v2"?S.v2:S.v).gcs),t:rel()}}break}
  case"scope":f.scope=1;S.pna=-1e9;x="Scope branché : ECG 3 dérivations, SpO2, PNI toutes les 2 min.";break;
  case"pads":f.pads=1;x=`Électrodes posées. Rythme : ${RHN[S.rh]}.`;break;
  case"analyse":x=f.pads||f.scope?`Rythme : ${RHN[S.rh]}${isArr()?"":" ; pouls "+(isArr()?"absent":"présent")}.`:"Pas d'électrode : rien à analyser.";break;
  case"choc":{const j=parseN(p.j);if(!(j>0)){S.done.choc.pop();S.res={t:a.n,x:"Énergie invalide."};draw();return}x=doShock(j);break}
  case"mce":if(!isArr()){if(f.mce){f.mce=0;x="MCE arrêté."}else{err("danger","MCE chez un patient qui a un pouls","acr");x="MCE sur un cœur qui bat."}}else{f.mce=f.mce?0:1;x=f.mce?"MCE en cours (relais toutes les 2 min).":"MCE interrompu : le no-flow s'accumule."}break;
  case"lucas":f.lucas=isArr()?1:0;x=f.lucas?"Massage mécanique en place.":"Pas d'arrêt cardiaque : planche retirée.";break;
  case"stop":S.stopped=1;if(sc.stopBad)err("danger",sc.stopBad,"nm_hypothermie");else if(!isArr())err("danger","Arrêt de la prise en charge d'un patient vivant","acr");log("evt","Fin de la réanimation, décès constaté.");finish();return;
  case"o2lun":f.lun=1;f.mhc=0;x="O2 3 L/min (FiO2 ≈ 30 %).";break;
  case"o2mhc":f.mhc=1;f.lun=0;x="O2 15 L/min au masque haute concentration.";break;
  case"bavu":f.bavu=1;x=isArr()?"Ventilation au BAVU 30:2.":"Ventilation assistée au BAVU, O2 15 L/min.";break;
  case"vni":{const pep=parseN(p.pep);if(!(pep>=0&&pep<=20)){S.done.vni.pop();S.res={t:a.n,x:"PEP invalide (0-20 cmH2O)."};draw();return}
   if((S.v.gcs<10&&!isArr())||isArr())err("err","VNI chez un patient comateux ou en arrêt : contre-indiquée","re_vni");f.vniOn=1;f.pep=pep;S.vniH.push({t:rel(),p:pep});const vs=sc.vni;
   if(vs&&(pep<vs.lo||pep>vs.hi))err("err",`PEP ${pep} cmH2O hors repère (${vs.src})`,"re_vni");x=`CPAP / VNI en place, PEP ${pep} cmH2O, FiO2 100 %.`;break}
  case"sga":f.sga=1;f.capno=1;f.fr=10;x="i-gel en place, capnographie branchée"+(isArr()?", 10 insufflations/min sans arrêter le MCE.":".");break;
  case"iot":x=doIOT(p);if(x==null)return;cost*=f.iotDiff?2:1;break;
  case"resp":{const fr0=+p.fr,fi=p.fio=="titr"?"titr":"100";if(![10,14,18,24].includes(fr0)){S.done.resp.pop();return}f.fr=fr0;f.fio2=fi;x=`Respirateur : Vt 6-8 mL/kg de poids idéal, FR ${fr0}/min, ${fi=="titr"?"FiO2 titrée (SpO2 94-98 %)":"FiO2 100 %"}.`;break}
  case"sedat":f.sedat=1;x=f.iot?"Sédation-analgésie continue débutée (protocole du service).":"Pas de patient intubé : sédation continue sans contrôle des voies aériennes.";if(!f.iot)err("danger","Sédation continue sans contrôle des voies aériennes","re_sedation");break;
  case"exsuf":if(!f.pno)err("danger","Exsufflation sans pneumothorax compressif","tr_g_exsuff");x="Pas d'air à l'exsufflation : il n'y avait pas de pneumothorax compressif.";break;
  case"expulseau":x="Manœuvre réalisée, rien n'est sorti.";break;
  case"vvp":x=An("vvp")>1?"2e VVP posée (18 G).":"VVP 18 G posée.";break;
  case"io":x="Voie intra-osseuse tibiale proximale posée.";break;
  case"garrot":f.garrot=1;x="Garrot posé haut et serré à la racine de la cuisse, heure notée.";if(sc.id!="avp")err("err","Garrot sans hémorragie de membre","tr_g_garrot");break;
  case"ceint":f.ceint=1;x="Ceinture pelvienne posée au niveau des grands trochanters.";break;
  case"pans":x=sc.id=="avp"&&!f.garrot?"Pansement compressif : saignement artériel non contrôlé, il faut un garrot.":"Pansement en place.";break;
  case"collier":f.collier=1;x="Collier cervical et matelas à dépression.";break;
  case"pls":f.pls=1;x="PLS, aspiration buccale.";break;case"assis":f.assis=1;x="Demi-assise, jambes pendantes.";break;
  case"jambes":f.jambes=1;x="Allongé, jambes surélevées.";if(sc.id=="oap")err("danger","Jambes surélevées dans un OAP : aggravation","oap");break;
  case"tete30":f.tete30=1;x="Tête à 30°, axe tête-cou-tronc.";break;
  case"couv":f.couv=1;x="Vêtements mouillés retirés, séché, couverture isotherme.";break;
  case"rechauf":f.rech=1;x="Solutés réchauffés, cellule chauffée.";break;
  case"refroid":x=An("refroid")==1?"Brûlure refroidie à l'eau tempérée, sans refroidir le patient.":"Nouveau refroidissement.";if(sc.id!="brul")err("err","Refroidissement sans brûlure","tr_brulure_grave");break;
  case"bijoux":x="Vêtements non adhérents et bijoux retirés.";break;
  case"expuls":if(f.born!=null){x="Déjà né.";break}f.expuls=1;x="Tête accompagnée sans tirer, pas de circulaire, épaules dégagées sous la poussée.";break;
  case"clamp":f.clamp=S.T;x="Cordon clampé entre 2 clamps et coupé.";break;
  case"nnsec":f.nnsec=S.T;x="Séché, linges mouillés retirés, bonnet, couvert. Pas de réaction : toujours en apnée.";break;
  case"nninsuf":f.nninsuf=S.T;f.nnO2=p.gas=="o2";if(f.nnO2)err("err","O2 pur d'emblée chez un nouveau-né à terme (débuter à l'air, fiche pd_nouveau_ne)","pd_nouveau_ne");x=`5 insufflations de 2-3 s à 30 cmH2O, ${f.nnO2?"O2 100 %":"air"} : le thorax se soulève.`;break;
  case"nnvent":if(f.nninsuf==null){f.nninsuf=S.T;err("err","Commencer par 5 insufflations prolongées (fiche pd_nouveau_ne)","pd_nouveau_ne")}f.nnvent=S.T;x="Ventilation au masque 30/min.";break;
  case"nnspo2":f.nnspo2=1;x="Saturomètre à la main droite.";break;
  case"nnmce":if(f.nninsuf==null)once("mcebefore","err","MCE avant ventilation efficace (fiche pd_nouveau_ne)","pd_nouveau_ne");else if(S.v2.fc>=60)err("err","MCE avec FC ≥ 60/min (indication : FC < 60 après 30 s de ventilation efficace)","pd_nouveau_ne");f.nnmce=S.T;x="MCE 3:1, 2 pouces.";break;
  case"peau":f.peau=1;x="Peau à peau.";if(!f.breath)err("err","Peau à peau d'un nouveau-né qui ne respire pas : réanimer d'abord","pd_nouveau_ne");break;
  case"ecg12":x=typeof sc.ecg=="function"?sc.ecg(S):sc.ecg||"Sinusal, pas d'anomalie.";if(isArr()&&sc.id!="acr"&&sc.id!="hypo")x="Pendant la RCP : analyse sur le scope uniquement.";break;
  case"ecgdr":x=sc.ecgdr||"Pas de sus-décalage en V3R-V4R ni en V7-V9.";break;
  case"gly":{const o=S.mon=="v2"?S.v2:S.v;x=`Glycémie ${S.mon=="v2"?"du nouveau-né ":""}: ${fr(o.gly||sc.v0.gly,2)} g/L.`;S.mes[S.mon].gly={v:o.gly||sc.v0.gly,t:rel()};break}
  case"temp":{const o=S.mon=="v2"?S.v2:S.v;x=`T° centrale : ${fr(o.temp,1)} °C.`;S.mes[S.mon].temp={v:o.temp,t:rel()};break}
  case"hb":x=typeof sc.hb=="function"?sc.hb(S):"Hb 13,6 g/dL.";break;
  case"spco":x=typeof sc.spco=="function"?sc.spco(S):"SpCO 2 %.";break;
  case"capno":f.capno=1;x="Capnographie branchée.";break;
  case"prelev":x="Tubes prélevés (gaz, lactate, HbCO, NFS, ionogramme, hémostase, groupe-RAI).";break;
  case"efast":case"epoum":case"ecoeur":case"evci":{const e=sc.echo&&sc.echo[id];x=typeof e=="function"?e(S):e||"Pas d'anomalie.";if(isArr()&&id!="ecoeur")once("echoacr","err","Écho hors cœur pendant la RCP : pause inutile","ec_acr");break}
  default:{const r=(sc.reg&&sc.reg[id])||REGDEF[id]||"Reçu.";x=typeof r=="function"?r(S):r;if(id=="r_heli")f.heliT=S.T}}
 if(sc.on){const r=sc.on(S,id,p);if(r)x+=" "+r}
 log("act",a.n.replace("…","")+" → "+x);S.res={t:a.n.replace("…",""),x};S.form=null;adv(cost);if(id=="expuls"&&f.born==null)birth(1);
 if(["fv","tv"].includes(S.rh)&&id=="analyse")S.res.x+=" Choquable.";draw()}

function doIOT(p){const sc=S.sc,f=S.f,V=S.v,kg=sc.kg,sp=sc.isr||{},shock=V.pas<90&&!isArr();
 if(f.iot){S.done.iot.pop();S.res={t:"IOT",x:"Déjà intubé."};draw();return null}
 if(sp.no&&!isArr())err("err",sp.no,"isr");
 const H={eto:["Étomidate",0.3,0.3],keta:["Kétamine",1,2],propo:["Propofol",1,2.5]},C={succi:["Succinylcholine",1,1],roc:["Rocuronium",1.2,1.2]};
 const ped=kg<40;let msg=[];
 if(isArr()){if(p.h!="none"||p.c!="none")err("err","Pas de drogue d'induction pendant un ACR","acr");}
 else if(p.h=="none"||p.c=="none"){if(!(sp.comaOk&&V.gcs<=3))err("danger","Intubation sans induction ou sans curare chez un patient non en arrêt","isr")}
 else{const h=H[p.h],c=C[p.c],hd=parseN(p.hd),cd=parseN(p.cd);
  if(!h||!c||!(hd>0)||!(cd>0)){S.done.iot.pop();S.res={t:"IOT",x:"Doses invalides."};draw();return null}
  if(ped){msg.push(`${h[0]} : pas de dose d'induction enfant sourcée dans l'appli, dose non évaluée (protocole local / avis réa pédiatrique)`)}
  else{let lo=h[1]*kg,hi=h[2]*kg;if(p.h=="eto"){lo*=.8;hi*=1.2}if(shock&&p.h=="keta")lo=.5*kg;
   if(hd>=2*hi*1.1)err("danger",`${h[0]} ${fr(hd)} mg : dose dangereuse (fiche isr : ${fr(h[1])}${h[2]!=h[1]?"-"+fr(h[2]):""} mg/kg)`,"isr");else if(hd>hi*1.1)err("err",`${h[0]} ${fr(hd)} mg : surdosage (fiche isr)`,"isr");else if(hd<lo*.9)err("err",`${h[0]} ${fr(hd)} mg : sous-dosage (fiche isr)`,"isr");
   if(p.h=="propo"&&(shock||sp.noProp)){err("danger","Propofol chez un patient instable : collapsus (fiche isr)","isr");f.collapse=S.T;V.pas=Math.max(40,V.pas-30)}
   if(shock&&p.h!="propo")msg.push("Choc : injection lente, noradrénaline prête.")}
  if(ped){msg.push(`${c[0]} : pas de dose enfant sourcée dans l'appli, dose non évaluée`)}
  else{const lo=(p.c=="roc"?.9:.9)*kg,hi=(p.c=="roc"?1.5:1.2)*kg;if(cd>=2*hi)err("danger",`${c[0]} ${fr(cd)} mg : dose dangereuse`,"isr");else if(cd>hi*1.05)err("err",`${c[0]} ${fr(cd)} mg : surdosage (fiche isr : ${p.c=="roc"?"1,2":"1"} mg/kg)`,"isr");else if(cd<lo)err("err",`${c[0]} ${fr(cd)} mg : sous-dosage (fiche isr : ${p.c=="roc"?"1,2":"1"} mg/kg)`,"isr")}
  if(p.c=="succi"&&sp.noSucci)err("danger",sp.noSucci,"isr")}
 f.iotDiff=sp.diff?sp.diff(S):0;if(f.iotDiff)err("err","Intubation tardive sur œdème des voies aériennes : laryngoscopie difficile, désaturation","isr");
 f.iot=1;f.iotT=S.T;f.capno=1;f.fr=f.fr||14;f.vniOn=0;if(sp.onDo)sp.onDo(S);
 return `Intubé${f.iotDiff?" (difficile, 2 tentatives)":""}, capnographie : courbe stable. Respirateur FR ${f.fr}/min, FiO2 100 %. ${msg.join(" ")}`}

/* Médicament : choix + dose saisie */
function give(k,route,dose,who,conc){const sc=S.sc,dr=DR[k],nn=who=="nn",key=k+(nn?"@nn":"");if(!dr||S.ph!="pec")return;
 if(nn&&S.f.born==null){S.res={t:dr.n,x:"Le bébé n'est pas encore né."};draw();return}
 const d0=parseN(dose);if(!(d0>0)){S.res={t:dr.n,x:"Dose invalide : chiffres seulement (virgule acceptée)."};draw();return}
 if(!NONIV.includes(route)&&!(nn?(S.done.io||[]).some(t=>t>=S.f.bornT):hasIV())){S.res={t:dr.n,x:"Pas d'abord vasculaire : VVP ou IO d'abord."+(nn?" (nouveau-né : cathéter ombilical ou IO)":"")};draw();return}
 const kg=nn?sc.kg2:sc.kg;let d=d0,shown=`${fr(d0,3)} ${dr.r[route]}`;
 if(dr.pse){const c=conc=="0.5"?.5:1;const mgh=d0*c;d=mgh*1000/60/kg;shown=`${fr(d0,2)} mL/h de la seringue à ${c==1?"1 mg/mL « 1 dans 1 »":"0,5 mg/mL « 1 dans 2 »"} = ${fr(mgh,2)} mg/h = ${fr(d,3)} µg/kg/min`}
 let sp=sc.rx[key];if(!sp&&!nn&&isArr()&&GENACR[k])sp=GENACR[k];if(sp&&sp.by)sp=sp.by[route]||{no:`Voie ${route} non adaptée ici`,lvl:"err"};
 let lvl="ok",msg="";const W=(l,m)=>{const o={ok:0,low:1,err:2,danger:3};if(o[l]>o[lvl])lvl=l;msg+=(msg?" ; ":"")+m};
 if(!sp)W("err","Non indiqué dans cette situation");
 else if(sp.no){W(sp.lvl||"err",sp.no);if(sp.dangIf&&d>=sp.dangIf)W("danger","dose adulte chez l'enfant")}
 else{if(sp.route&&!sp.route.includes(route))W("err","Voie inadaptée (attendu : "+sp.route.join(" ou ")+")");
  const r=typeof sp.r=="function"?sp.r(S):sp.r;if(r){const[lo,hi]=r;if(sp.dang!=null&&d>=sp.dang)W("danger",`Dose dangereuse (repère : ${sp.src})`);else if(sp.mx!=null&&d>sp.mx*1.02)W("err",`Au-dessus du maximum (repère : ${sp.src})`);else if(d>hi*1.1+1e-9)W("err",`Surdosage (repère : ${sp.src})`);else if(d<lo*.9-1e-9)W("low",`Sous-dosage (repère : ${sp.src})`)}
  if(sp.when){const w=sp.when(S,d,route);if(w)W(w.lvl,w.x)}}
 const e={t:rel(),T:S.T,d,route,lvl,who:who||""};(S.giv[key]=S.giv[key]||[]).push(e);
 if(lvl=="low"||lvl=="err")err("err",`${dr.n} ${shown} : ${msg}`,dr.f);else if(lvl=="danger")err("danger",`${dr.n} ${shown} : ${msg}`,dr.f);
 if(sp&&sp.fx)sp.fx(S,e);
 if(["clona","mida","diaz"].includes(k)&&!nn){const b=benzos();if(b.length>=3){err("err","3e dose de benzodiazépine : dépression respiratoire sans efficacité (pas plus de 2)",sc.ped?"pd_convulsion":"eme");S.f.resp=1}else if(b.length==2&&b[1].t-b[0].t<240)err("err","2e benzodiazépine moins de 5 min après la 1re",sc.ped?"pd_convulsion":"eme")}
 if(["leve","valp","fosph","phb"].includes(k)&&lvl=="ok"&&S.f.seiz&&S.f.stopAt==null)S.f.stopAt=S.T+150;
 if(k=="ocyto")S.f.ocy=S.T;
 const lab={ok:"Administré.",low:"Administré (sous-dosé).",err:"Administré (erreur).",danger:"Administré : DANGER."}[lvl];
 log("act",`${dr.n}${nn?" (nouveau-né)":""} ${shown} ${route} → ${lab}`);S.res={t:dr.n+(nn?" · nouveau-né":""),x:`${shown}, ${route}. ${lab}${msg&&S.lvl=="Interne"?" "+msg+".":""}`};S.form=null;adv(20);draw()}

/* Bilan et fin */
function sendBilan(){const b=S.bil;b.t=rel();S.bilT=rel();log("act","Bilan transmis à la régulation.");S.ph="orient";draw();scrollTo(0,0)}
function evoTruth(){const s0=S.sev0,s1=sevS(S.v,S.rh,(S.f.seiz?20:0));return s1<s0*.8-3?0:s1>s0*1.15+3?2:1}
function depart(){if(!S.dest)return;const sc=S.sc;log("act",`Départ vers : ${DESTN[S.dest]}${S.vec=="heli"?" (hélicoptère)":""}.`);S.depT=rel();S.vDep=Object.assign({},S.v);S.v2Dep=S.v2&&Object.assign({},S.v2);S.ph="transport";
 let tr=(sc.tr||20)*60;if(S.vec=="heli")tr=Math.round(tr*.5);adv(tr);S.arrT=rel();finish()}
function outcome(){const sc=S.sc;if(S.stopped&&sc.id!="hypo")return{ok:0,x:"Décès constaté sur place."};if(isArr()&&sc.id!="hypo")return{ok:0,x:"Arrivée en arrêt cardiaque."};return sc.out?sc.out(S):{ok:1,x:"Arrivé stable."}}
function score(){const sc=S.sc,ks=sc.keys.filter(k=>!k.lvl||k.lvl==S.lvl);let tot=0,got=0;
 const rows=ks.map(k=>{let t=null;try{t=k.t()}catch(e){t=null}const ok=t!=null,late=ok&&k.lim!=null&&t>k.lim,pts=ok?(late?k.p/2:k.p):0;tot+=k.p;got+=pts;return{k,t,ok,late,pts}});
 const kp=tot?got/tot*55:0,need=sc.need||[],bagp=need.length?need.filter(x=>S.bag[x]).length/need.length*5:5;
 const sec=sc.scene.secu;let so=0;sec.forEach((s,i)=>{if(!!S.secu[i]==!!s[1])so++});const scp=so/sec.length*3+(S.amb===0?2:0);
 const b=S.bil;let bp=0;const bl=[];if(b){[["circ","Circonstanciel"],["amb","Ambiance"],["les","Lésionnel / clinique"]].forEach(([k,l])=>{const ok=b[k]===0;bl.push([l,ok]);if(ok)bp+=2.5});
  const fo=b.fonc!=null&&b.t-b.foncT<=180;bl.push(["Fonctionnel : paramètres récents",fo]);if(fo)bp+=2.5;const tt=!!b.ttt;bl.push(["Gestes et thérapeutiques",tt]);if(tt)bp+=2.5;const ev=b.evo===b.evoT;bl.push(["Évolution",ev]);if(ev)bp+=2.5}
 const dp=sc.dest.best.includes(S.dest)?12:sc.dest.ok.includes(S.dest)?6:0,out=outcome(),op=out.ok?8:0;
 const nE=S.err.filter(e=>e.lvl=="err").length,nD=S.err.filter(e=>e.lvl=="danger").length;
 const total=clamp(Math.round(kp+bagp+scp+bp+dp+op-nE*3-nD*10),0,100);
 return{total,rows,kp,bagp,scp,bp,bl,dp,op,out,nE,nD}}
function finish(){if(S.ph=="debrief")return;S.ph="debrief";S.sco=score();const sc=S.sc,s=S.sco.total;
 const st=store.get("smurst",{}),o=st[sc.id]&&typeof st[sc.id]=="object"?st[sc.id]:{};st[sc.id]={best:Math.max(+o.best||0,s),last:s,n:(+o.n||0)+1,d:Date.now(),lvl:S.lvl};store.set("smurst",st);
 const lg=store.get("smurlog",[]);lg.push({id:sc.id,s,lvl:S.lvl,d:Date.now()});store.set("smurlog",lg.slice(-50));restoreW();draw();scrollTo(0,0)}

/* ---------- poids du patient dans le champ #w (doses des fiches d'aide), restauré ensuite ---------- */
const wEl=()=>document.getElementById("w");
function putW(v){const w=wEl();if(!w)return;if(w.value!==v){w.value=v;w.dispatchEvent(new Event("input",{bubbles:true}))}}
function setSimW(kg){const w=wEl();if(!w)return;if(store.get("smurWsave",null)==null)store.set("smurWsave",w.value);putW(String(kg).replace(".",","))}
function restoreW(){const s=store.get("smurWsave",null);if(s==null)return;store.del("smurWsave");putW(String(s))}

/* ---------- ECG animé (canvas) ---------- */
const gs=(x,s)=>Math.exp(-x*x/(2*s*s)),sg=x=>1/(1+Math.exp(-x));
function beat(d,k){if(k=="w")return .5*gs(d,.06)-.15*gs(d-.13,.05)+.12*gs(d-.42,.09);
 let y=(k=="f"?0:.12*gs(d+.17,.025))-.08*gs(d+.03,.008)+gs(d,.011)-.22*gs(d-.03,.01)+.28*gs(d-.3,.055);if(k=="st")y+=.24*sg((d-.045)/.008)*sg((.3-d)/.03);return y}
function monState(){if(!S)return null;const nn=S.mon=="v2"&&S.v2;const rh=nn?S.rh2:S.rh,v=nn?S.v2:S.v,con=nn?(S.f.nnspo2||S.f.nnsec!=null):(S.f.scope||S.f.pads);return{rh,v,con,nn}}
function sample(tt){const m=monState();if(!m||!m.con)return 0;const rh=m.rh,f=S.f;let y=0;
 if(rh=="fv")y=(.35*Math.sin(2*Math.PI*4.8*tt)+.22*Math.sin(2*Math.PI*6.9*tt+1.3)+.12*Math.sin(2*Math.PI*3.1*tt+.5))*(.7+.3*Math.sin(2*Math.PI*.4*tt));
 else if(rh=="tv")y=.8*Math.sin(2*Math.PI*3*tt)+.2*Math.sin(2*Math.PI*6*tt);
 else if(rh=="asys")y=.015*Math.sin(2*Math.PI*.3*tt);
 else{const fc=rh=="aesp"?36:Math.max(30,m.v.fc||60);if(tt>=ecgS.nextR){ecgS.prevR=ecgS.nextR;ecgS.nextR+=60/fc*(rh=="fa"?.65+Math.random()*.7:1)}
  const k=rh=="aesp"?"w":rh=="fa"?"f":(f.st&&!m.nn&&!isArr())||(S.sc.id=="acr"&&f.rosc!=null&&!m.nn)?"st":"n";y=beat(tt-ecgS.prevR,k)+beat(tt-ecgS.nextR,k);if(rh=="fa")y+=.05*Math.sin(2*Math.PI*6.3*tt)+.03*Math.sin(2*Math.PI*8.7*tt)}
 if(!m.nn&&ARR.includes(rh)&&(f.mce||f.lucas))y+=(f.lucas?.45:.4+.15*Math.sin(tt*.9))*Math.sin(2*Math.PI*1.85*tt);
 return y+(Math.random()-.5)*.02}
const RM=()=>matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function frame(ts){raf=0;const cv=root&&root.querySelector("#smcv");if(!cv||!S||S.ph!="pec")return;raf=requestAnimationFrame(frame);
 const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(cv.clientWidth*dpr),H=Math.round(cv.clientHeight*dpr);if(!W||!H)return;const ctx=cv.getContext("2d");
 if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H;ecgS.x=0;ecgS.py=null;ecgS.last=ts/1000;ctx.clearRect(0,0,W,H)}
 const now=ts/1000;let dt=now-ecgS.last;ecgS.last=now;if(dt<=0)return;if(dt>.25)dt=.05;const m=monState(),pxs=100*dpr,mid=H*.62,amp=H*.42;
 ctx.strokeStyle=m&&m.con?"#3fe07f":"#2c4a40";ctx.lineWidth=1.6*dpr;ctx.lineJoin="round";
 if(RM()){if(now-(ecgS.stat||0)<1)return;ecgS.stat=now;ctx.clearRect(0,0,W,H);ctx.beginPath();const n=Math.ceil(W/pxs*250);for(let i=0;i<n;i++){ecgS.tt+=1/250;const x=i*pxs/250,y=mid-sample(ecgS.tt)*amp;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();return}
 const n=Math.max(1,Math.ceil(dt*250));ctx.beginPath();if(ecgS.py!=null)ctx.moveTo(ecgS.x,ecgS.py);
 for(let i=0;i<n;i++){ecgS.tt+=dt/n;ecgS.x+=pxs*dt/n;if(ecgS.x>W){ecgS.x=0;ctx.stroke();ctx.beginPath();ecgS.py=null}ctx.clearRect(ecgS.x,0,14*dpr,H);const y=mid-sample(ecgS.tt)*amp;if(ecgS.py==null)ctx.moveTo(ecgS.x,y);else ctx.lineTo(ecgS.x,y);ecgS.py=y}
 ctx.stroke()}

/* ---------- RENDU ---------- */
const CSS=`<style>
.smx{display:grid;gap:10px}.smx .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}.smx .hint{color:var(--mut);font-size:13px;margin:4px 0 0}
.smx .it{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;min-height:56px;cursor:pointer}.smx .it small{display:block;color:var(--mut);font-size:13px}.smx .it .tg{flex:none;font-size:12px;color:var(--mut);border:1px solid var(--line);border-radius:8px;padding:2px 7px;min-width:62px;text-align:center}
.smx .sg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.smx .sg button{min-height:44px;padding:0 14px;border-radius:18px;border:1px solid var(--line);background:var(--card);font-size:14px;cursor:pointer}.smx .sg button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.smx .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.smx .bt button,.smx .pb{min-height:48px;padding:0 16px;border-radius:12px;border:0;background:var(--red-fill);color:#fff;font-weight:700;cursor:pointer;font-size:15px}.smx .bt button.alt,.smx .pb.alt{background:var(--card);color:var(--ink);border:1px solid var(--line)}
.smx .lab{font-size:13px;color:var(--mut);font-weight:600;margin-top:8px}.smx .lnk{border:0;background:none;color:var(--teal);font-weight:600;padding:10px 0;min-height:44px;cursor:pointer;font-size:14px;text-align:left}
.smx .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.smx .grid button{min-height:52px;border-radius:12px;border:1px solid var(--line);background:var(--card);text-align:left;padding:8px 10px;font-size:14px;line-height:1.25;cursor:pointer;font-weight:600}
.smx .grid button.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 16%,var(--card))}.smx .grid button.dg{border-color:var(--red)}.smx .grid button small{display:block;font-weight:400;color:var(--mut);font-size:12px}
.smx .gh{grid-column:1/-1;font-size:12px;color:var(--mut);font-weight:700;margin:6px 2px 0;text-transform:uppercase;letter-spacing:.03em}
.smx .opt{display:block;width:100%;text-align:left;min-height:48px;padding:10px 12px;margin:6px 0;border-radius:12px;border:1px solid var(--line);background:var(--bg);cursor:pointer;font-size:15px}.smx .opt.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 16%,var(--bg))}
.smx .smtop{position:sticky;top:var(--smt,0px);z-index:3;display:grid;gap:6px;background:var(--bg);padding:4px 0 6px}
.smx .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.smx .hd b{flex:1 1 100%;font-size:15px}.smx .hd .sg{margin:0}.smx .hd .sg button{min-height:44px;padding:0 10px;font-size:13px}
.smx .mon{background:#041014;border-radius:14px;padding:8px 10px;color:#dfe9eb;border:1px solid #17333a;font-variant-numeric:tabular-nums}
.smx .mh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;font-weight:700}.smx .mh .rh{color:#3fe07f}.smx .mh .ck{color:#dfe9eb;font-size:14px}.smx .mh .pt button{min-height:44px;min-width:44px;padding:0 10px;border-radius:10px;border:1px solid #2c4a50;background:#0b1e23;color:#dfe9eb;font-size:13px;cursor:pointer}.smx .mh .pt button.on{background:#3cc3b6;color:#04201d;border-color:#3cc3b6}
.smx #smcv{display:block;width:100%;height:78px;margin:4px 0}
.smx .mg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px 6px}.smx .mg div{line-height:1.05}.smx .mg i{display:block;font-style:normal;font-size:11px;opacity:.85}.smx .mg b{font-size:24px;font-weight:800;white-space:nowrap}.smx .mg s{text-decoration:none;font-size:11px;opacity:.85;margin-left:2px}
.smx .c-fc b,.smx .c-fc i{color:#3fe07f}.smx .c-pa b,.smx .c-pa i{color:#ff7b7b}.smx .c-sp b,.smx .c-sp i{color:#4dd8f0}.smx .c-co b,.smx .c-co i{color:#ffd34d}.smx .c-fr b,.smx .c-fr i{color:#f4f7f7}.smx .c-x b{font-size:20px;color:#c9d3d6}.smx .c-x i{color:#9fb2b6}
.smx .mg .al b{animation:smbl 1s steps(2) infinite}@keyframes smbl{50%{opacity:.35}}.smx .ms{font-size:12px;color:#9fb2b6;margin-top:4px;min-height:16px}
.smx .srs{border-left:4px solid var(--teal)}.smx .srs b{display:block;margin-bottom:2px}.smx .lg{display:grid;gap:4px;font-size:13px;max-height:260px;overflow:auto}.smx .lg div{display:grid;grid-template-columns:48px minmax(0,1fr);gap:6px;border-top:1px solid var(--line);padding-top:4px}.smx .lg .tm{color:var(--mut);font-variant-numeric:tabular-nums}
.smx .lg .err{color:var(--warn)}.smx .lg .dng{color:var(--red);font-weight:700}.smx .lg .ok{color:var(--ok);font-weight:600}.smx .lg .evt{font-weight:700}
.smx .fm{display:grid;gap:8px;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px;margin-top:8px}.smx .fm label{display:flex;align-items:center;gap:8px;font-size:14px;flex-wrap:wrap}
.smx .fm input,.smx .fm select{height:44px;border-radius:10px;border:1px solid var(--fld);background:var(--card);font-size:16px;padding:0 8px;min-width:0}.smx .fm input{width:110px;text-align:right}
.smx .ob{display:grid;gap:2px;font-size:13px}.smx .ob div{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:6px}.smx .ob .tm{color:var(--mut);font-variant-numeric:tabular-nums}
.smx .big{font-size:34px;font-weight:800;line-height:1}.smx .cd{font-size:44px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--red)}
.smx .kv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;font-size:14px}.smx .kv span:nth-child(2n){font-weight:700;text-align:right}
.smx .ok{color:var(--ok)}.smx .ko{color:var(--red)}.smx .wn{color:var(--warn)}
.smx textarea{width:100%;border-radius:10px;border:1px solid var(--fld);background:var(--card);font:15px/1.4 system-ui;padding:8px}
</style>`;
const sgx=(k,opts,cur)=>`<div class="sg" role="group">${opts.map(o=>`<button type="button" data-xp="${esc(k)}" data-v="${esc(o)}" class="${o==cur?"on":""}" aria-pressed="${o==cur}">${esc(o)}</button>`).join("")}</div>`;
const aide=(id,pre)=>id&&S&&S.lvl=="Interne"?`<button class="lnk" data-o="f:${esc(id)}">${esc(pre||"Aide")} : ${esc(ftitle(id))} ›</button>`:"";
const aideAll=id=>id?`<button class="lnk" data-o="f:${esc(id)}">${esc(ftitle(id))} ›</button>`:"";
function listV(){const p=pref(),st=store.get("smurst",{}),lg=store.get("smurlog",[]);
 return CSS+`<div class="smx"><div class="card"><b>Simulation SMUR</b><p class="hint">Une intervention complète, seul et hors ligne : appel, départ, arrivée, prise en charge, bilan, orientation, débriefing. Le patient évolue avec le temps et selon tes actions ; les doses sont saisies et vérifiées au poids.</p>
 <div class="lab">Niveau</div>${sgx("lvl",["Interne","Senior"],p.lvl)}<p class="hint">Interne : repères de dose, objectifs chronométrés et boutons « aide » vers les fiches. Senior : aucune aide.</p>
 <div class="lab">Temps</div>${sgx("mode",["Temps réel","Accéléré ×4","Pas à pas"],p.mode)}<p class="hint">Chaque geste consomme du temps. Pas à pas : l'horloge n'avance qu'avec tes actions et les boutons +30 s / +2 min.</p></div>
 <div class="list" style="display:grid;gap:8px">${SC.map(c=>{const b=st[c.id];return `<button class="it" data-xs="${c.id}"><span class="tg">${esc(c.cat)}</span><span style="flex:1"><b>${esc(c.n)}</b><small>${esc(c.sx)}, ${esc(c.ag)}, ${fr(c.kg)} kg · ${esc(c.ter)}</small>${b&&typeof b=="object"?`<small>Meilleur score : ${+b.best||0}/100 · ${+b.n||0} essai${(+b.n||0)>1?"s":""}</small>`:""}</span>›</button>`}).join("")}</div>
 ${lg.length?`<div class="card"><b>Derniers essais</b><div class="ob" style="margin-top:6px">${lg.slice(-6).reverse().map(x=>{const c=SC.find(s=>s.id==x.id);return c?`<div><span></span><span>${new Date(+x.d||0).toLocaleDateString("fr-FR",{day:"numeric",month:"short"})} · ${esc(c.n)} (${esc(x.lvl=="Senior"?"Senior":"Interne")})</span><b>${+x.s||0}</b></div>`:""}).join("")}</div><div class="bt"><button class="alt" data-xr>${S&&S.rz?"Confirmer l'effacement":"Effacer la progression"}</button></div></div>`:""}
 <p class="hint">Entraînement : les doses reprennent les fiches de l'appli ; vérifier les protocoles locaux. Données enregistrées sur cet appareil uniquement.</p></div>`}
function callV(){const sc=S.sc,c=sc.call;return CSS+`<div class="smx"><div class="card"><div class="lab">Appel de la régulation · SAMU 77</div><p style="font-size:18px;font-weight:700;margin:6px 0">${esc(c.m)}</p>
 <div class="kv"><span>Contexte</span><span style="font-weight:400;text-align:left">${esc(c.c)}</span><span>Lieu</span><span>${esc(c.l)}</span><span>Patient</span><span>${esc(sc.sx)}, ${esc(sc.ag)}, ${fr(sc.kg)} kg</span><span>Terrain</span><span style="font-weight:400">${esc(sc.ter)}</span><span>Délai estimé</span><span>${c.d} min</span></div>
 <div class="bt"><button data-xg="depart">Départ : vérifier le sac (20 s) ›</button><button class="alt" data-xq>Abandonner</button></div>${aide("iade_sac_smur","Aide")}</div></div>`}
function departV(){const left=Math.max(0,20-(Date.now()-S.dep0)/1000);return CSS+`<div class="smx"><div class="card"><div class="lab">Départ · vérification du sac et du matériel</div><div style="display:flex;align-items:center;gap:12px"><span class="cd" id="smcd">${Math.ceil(left)}</span><span class="hint">secondes. Coche ce que tu emportes en plus de la dotation de base. Ce qui manque coûtera un aller-retour à l'UMH.</span></div>
 <div class="grid" style="margin-top:8px">${BAG.map(b=>`<button data-xb="${b[0]}" class="${S.bag[b[0]]?"on":""}" aria-pressed="${!!S.bag[b[0]]}">${esc(b[1])}${b[2]?"<small>dotation de base</small>":""}</button>`).join("")}</div>
 <div class="bt"><button data-xg="leave">Partir ›</button></div></div></div>`}
function arriveV(){const sc=S.sc,sn=sc.scene;return CSS+`<div class="smx"><div class="card"><div class="lab">Arrivée sur les lieux · ${esc(sc.call.l)} · après ${sc.call.d} min</div><p>${esc(sn.x)}</p>
 <div class="lab">Sécurité et bilan d'ambiance : que fais-tu ? (plusieurs choix)</div>${sn.secu.map((s,i)=>`<button class="opt${S.secu[i]?" on":""}" data-xsec="${i}" aria-pressed="${!!S.secu[i]}">${esc(s[0])}</button>`).join("")}
 <div class="lab">Message d'ambiance immédiat à la régulation</div>${S.ambOrd.map(i=>`<button class="opt${S.amb===i?" on":""}" data-xamb="${i}" aria-pressed="${S.amb===i}">${esc(sn.amb[i])}</button>`).join("")}
 <div class="bt"><button data-xg="contact">Au contact du patient ›</button></div></div></div>`}
function monV(){const sc=S.sc;return `<div class="mon" id="smmon"><div class="mh"><span class="rh" id="smrh"></span>${S.v2?`<span class="pt"><button data-xmon="v" class="${S.mon=="v"?"on":""}">Mère</button> <button data-xmon="v2" class="${S.mon=="v2"?"on":""}">Nouveau-né</button></span>`:""}<span class="ck" id="smclk"></span></div>
 <canvas id="smcv" aria-label="Tracé ECG"></canvas>
 <div class="mg"><div class="c-fc" id="m_fc"><i>FC</i><b>--</b></div><div class="c-pa" id="m_pa"><i>PNI</i><b>--</b></div><div class="c-sp" id="m_sp"><i>SpO2 %</i><b>--</b></div><div class="c-fr" id="m_fr"><i>FR</i><b>--</b></div>
 <div class="c-co" id="m_co"><i>EtCO2</i><b>--</b></div><div class="c-x" id="m_te"><i>T° °C</i><b>--</b></div><div class="c-x" id="m_gl"><i>Gly g/L</i><b>--</b></div><div class="c-x" id="m_gc"><i>GCS</i><b>--</b></div></div><div class="ms" id="smst"></div></div>`}
function formV(){const fm=S.form;if(!fm)return"";const sc=S.sc;
 if(fm.k=="drug"){const dr=DR[fm.id],routes=Object.keys(dr.r),r=fm.route&&dr.r[fm.route]?fm.route:routes[0],nn=S.v2&&S.f.born!=null;
  return `<div class="fm" id="smfm"><b>${esc(dr.n)}</b>${nn?`<label>Patient <select id="smwho"><option value="m"${S.mon=="v"?" selected":""}>Mère (${fr(sc.kg)} kg)</option><option value="nn"${S.mon=="v2"?" selected":""}>Nouveau-né (${fr(sc.kg2)} kg)</option></select></label>`:`<span class="hint">Patient : ${fr(sc.kg)} kg</span>`}
  <label>Voie <select id="smroute">${routes.map(x=>`<option${x==r?" selected":""}>${esc(x)}</option>`).join("")}</select></label>
  ${dr.pse?`<label>Seringue <select id="smconc"><option value="1">1 mg/mL (« 1 dans 1 »)</option><option value="0.5">0,5 mg/mL (« 1 dans 2 »)</option></select></label>`:""}
  <label>${dr.pse?"Débit":"Dose"} <input id="smdose" type="text" inputmode="decimal" autocomplete="off" aria-label="Dose"> <span id="smunit">${esc(dr.r[r])}</span></label>
  ${S.lvl=="Interne"?`<p class="hint">Repère : ${esc(dr.h)}</p>${aide(dr.f)}`:""}<div class="bt"><button data-xgive="${fm.id}">Administrer</button><button class="alt" data-xcf>Annuler</button></div></div>`}
 const a=ACT[fm.id];let body="";
 if(fm.id=="choc")body=`<label>Énergie <input id="smj" type="text" inputmode="numeric" autocomplete="off" aria-label="Énergie en joules"> J</label>`;
 if(fm.id=="vni")body=`<label>PEP <input id="smpep" type="text" inputmode="decimal" autocomplete="off" aria-label="PEP"> cmH2O</label>`;
 if(fm.id=="iot")body=`<label>Hypnotique <select id="smhyp"><option value="eto">Étomidate</option><option value="keta">Kétamine</option><option value="propo">Propofol</option><option value="none">Aucun (ACR, coma aréactif)</option></select></label><label>Dose <input id="smhd" type="text" inputmode="decimal" autocomplete="off" aria-label="Dose d'hypnotique"> mg</label>
  <label>Curare <select id="smcur"><option value="succi">Succinylcholine</option><option value="roc">Rocuronium</option><option value="none">Aucun</option></select></label><label>Dose <input id="smcd" type="text" inputmode="decimal" autocomplete="off" aria-label="Dose de curare"> mg</label><span class="hint">Patient : ${fr(sc.kg)} kg. Préoxygénation, capnographie, plan B prêts.</span>`;
 if(fm.id=="resp")body=`<label>FR <select id="smfr">${[10,14,18,24].map(x=>`<option${x==(S.f.fr||14)?" selected":""}>${x}</option>`).join("")}</select>/min</label><label>FiO2 <select id="smfio"><option value="100">100 %</option><option value="titr"${S.f.fio2=="titr"?" selected":""}>Titrée : SpO2 94-98 %</option></select></label>`;
 if(fm.id=="nninsuf")body=`<label>Gaz <select id="smgas"><option value="air">Air (21 %)</option><option value="o2">O2 100 %</option></select></label>`;
 return `<div class="fm" id="smfm"><b>${esc(a.n.replace("…",""))}</b>${body}${aide(a.f)}<div class="bt"><button data-xdo="${fm.id}">Valider</button><button class="alt" data-xcf>Annuler</button></div></div>`}
function catV(){const sc=S.sc,c=S.cat;
 if(c=="mx")return `<div class="grid">${Object.entries(DR).map(([k,d])=>`<button data-xdr="${k}" class="${S.form&&S.form.id==k?"on":""}">${esc(d.n)}</button>`).join("")}</div>`;
 const l=Object.entries(ACT).filter(([k,a])=>a.c==c&&(!a.obs||sc.obs));let h="",g0=null;
 for(const[k,a]of l){if(a.g&&a.g!=g0){g0=a.g;h+=`<div class="gh">${esc(a.g)}</div>`}const on=(k=="mce"&&S.f.mce)||(k=="lucas"&&S.f.lucas);h+=`<button data-xa="${k}" class="${on?"on":""}${k=="stop"?" dg":""}">${esc(k=="mce"?(S.f.mce?"MCE en cours : arrêter":"MCE : démarrer"):a.n)}${A(k)!=null&&a.c!="ge"?`<small>fait à ${mmss(A(k))}</small>`:""}</button>`}
 return `<div class="grid">${h}</div>`+(c=="rg"?`<div class="bt"><button data-xg="bilan">Passer le bilan à la régulation ›</button></div>`:"")}
function logV(){return S.log.slice(-40).reverse().map(e=>`<div><span class="tm">${mmss(e.t)}</span><span class="${e.k}">${esc(e.x)}</span></div>`).join("")}
function objV(){if(S.lvl!="Interne")return"";const ks=S.sc.keys.filter(k=>!k.lvl||k.lvl==S.lvl),r=rel();
 return ks.map(k=>{let t=null;try{t=k.t()}catch(e){}const ok=t!=null,late=ok&&k.lim!=null&&t>k.lim,over=!ok&&k.lim!=null&&r>k.lim;return `<div><span class="${ok&&!late?"ok":over||late?"ko":""}">${ok?(late?"±":"✓"):over?"✗":"·"}</span><span>${esc(k.l)}</span><span class="tm">${ok?mmss(t):k.lim!=null?"< "+mmss(k.lim):""}</span></div>`}).join("")}
function pecV(){const sc=S.sc;return CSS+`<div class="smx"><div class="smtop"><div class="hd"><b>${esc(sc.n)}</b>${sgx("speed",["Temps réel","Accéléré ×4","Pas à pas"],S.mode)}${S.speed==0?`<button class="pb alt" data-xadv="30">+30 s</button><button class="pb alt" data-xadv="120">+2 min</button>`:""}</div>${monV()}</div>
 ${S.res?`<div class="card srs" id="smres"><b>${esc(S.res.t)}</b>${esc(S.res.x)}</div>`:""}
 <div class="sg" role="tablist">${CATS.map(([k,l])=>`<button data-xc="${k}" class="${S.cat==k?"on":""}" role="tab" aria-selected="${S.cat==k}">${l}</button>`).join("")}</div>
 ${formV()}${catV()}
 ${S.lvl=="Interne"?`<details class="card"><summary><b>Objectifs</b> (niveau Interne)</summary><div class="ob" id="smobj" style="margin-top:6px">${objV()}</div>${aide(sc.ideal[0][1],"Fiche principale")}</details>`:""}
 <div class="card"><b>Journal</b><div class="lg" id="smlog" style="margin-top:6px">${logV()}</div></div>
 <div class="bt">${S.bil?`<button data-xg="orient">Orientation et départ ›</button>`:`<button data-xg="bilan">Bilan à la régulation ›</button>`}<button class="alt" data-xq>${S.cq?"Confirmer l'abandon":"Abandonner"}</button></div></div>`}
function bilanV(){const sc=S.sc,b=S.bil||(S.bil={}),B=sc.bilan;const sec=(k,l)=>{const o=S.bilOrd[k]||(S.bilOrd[k]=shuffle([0,1,2]));return `<div class="lab">${l}</div>${o.map(i=>`<button class="opt${b[k]===i?" on":""}" data-xbil="${k}" data-v="${i}">${esc(B[k][i])}</button>`).join("")}`};
 return CSS+`<div class="smx"><div class="card"><b>Bilan à la régulation</b><p class="hint">Structure : circonstanciel, ambiance, lésionnel/clinique, fonctionnel, gestes, évolution, demande d'orientation. T+${mmss(rel())}.</p>
 ${sec("circ","1. Circonstanciel")}${sec("amb","2. Ambiance")}${sec("les","3. Lésionnel / clinique")}
 <div class="lab">4. Fonctionnel : paramètres</div><button class="opt${b.fonc?" on":""}" data-xbf>${b.fonc?esc(b.fonc):"Insérer les paramètres actuels du moniteur"}</button>
 <div class="lab">5. Gestes et thérapeutiques</div><button class="opt${b.ttt?" on":""}" data-xbt>${b.ttt?esc(b.ttt):"Insérer les gestes et traitements réalisés"}</button>
 <div class="lab">6. Évolution depuis le contact</div>${["Amélioration","Stable","Aggravation"].map((l,i)=>`<button class="opt${b.evo===i?" on":""}" data-xbe="${i}">${l}</button>`).join("")}
 <div class="lab">7. Message libre (facultatif)</div><textarea id="smtxt" rows="3" maxlength="600" placeholder="Demande d'orientation, précisions…">${esc(b.txt||"")}</textarea>
 <div class="bt"><button data-xg="send">Transmettre le bilan ›</button><button class="alt" data-xg="pec">Retour au patient</button></div></div></div>`}
function orientV(){const sc=S.sc,heli=S.f.heliT!=null;return CSS+`<div class="smx"><div class="card"><b>Orientation</b><p class="hint">Le régulateur a reçu ton bilan. Quelle destination demandes-tu ?</p>
 ${DEST.map(([k,l])=>`<button class="opt${S.dest==k?" on":""}" data-xdest="${k}">${esc(l)}</button>`).join("")}
 <div class="lab">Vecteur</div><button class="opt${S.vec=="umh"?" on":""}" data-xvec="umh">UMH (ambulance de réanimation)</button><button class="opt${S.vec=="heli"?" on":""}" data-xvec="heli"${heli?"":" disabled"}>Hélicoptère${heli?"":" (non demandé en renfort)"}</button>
 <div class="bt"><button data-xg="go"${S.dest?"":" disabled"}>Départ vers la destination ›</button><button class="alt" data-xg="pec">Retour au patient</button></div></div></div>`}
function debriefV(){const sc=S.sc,s=S.sco,ou=s.out;const errs=S.err.filter(e=>e.lvl=="err"),dng=S.err.filter(e=>e.lvl=="danger");
 const ln=e=>e.f?` <button class="lnk" data-o="f:${esc(e.f)}" style="min-height:0;padding:0">${esc(ftitle(e.f))} ›</button>`:"";
 return CSS+`<div class="smx"><div class="card"><div class="lab">Débriefing · ${esc(sc.n)} · niveau ${esc(S.lvl)}</div><div style="display:flex;align-items:baseline;gap:10px;margin:6px 0"><span class="big" id="smscore" data-v="${s.total}">${s.total}</span><span>/ 100</span></div>
 <p class="${ou.ok?"ok":"ko"}" style="font-weight:700;margin:4px 0">${esc(ou.x)}</p><p class="hint">Durée sur place : ${mmss(S.depT??rel())} · ${dng.length} danger${dng.length>1?"s":""} · ${errs.length} erreur${errs.length>1?"s":""}</p>
 <div class="kv" style="margin-top:8px"><span>Actions clés et délais</span><span>${fr(s.kp,0)}/55</span><span>Sac</span><span>${fr(s.bagp,0)}/5</span><span>Sécurité, ambiance</span><span>${fr(s.scp,0)}/5</span><span>Bilan à la régulation</span><span>${fr(s.bp,1)}/15</span><span>Destination : ${esc(DESTN[S.dest]||"aucune")}</span><span>${s.dp}/12</span><span>Issue</span><span>${s.op}/8</span><span>Erreurs (−3) et dangers (−10)</span><span>−${s.nE*3+s.nD*10}</span></div></div>
 <div class="card"><b>Actions clés</b><div class="ob" style="margin-top:6px">${s.rows.map(r=>`<div><span class="${r.ok&&!r.late?"ok":"ko"}">${r.ok?(r.late?"±":"✓"):"✗"}</span><span>${esc(r.k.l)}${!r.ok||r.late?(r.k.f?" "+`<button class="lnk" data-o="f:${esc(r.k.f)}" style="min-height:0;padding:0">${esc(ftitle(r.k.f))} ›</button>`:""):""}</span><span class="tm">${r.ok?mmss(r.t):"—"}</span></div>`).join("")}</div></div>
 ${dng.length||errs.length?`<div class="card"><b>Erreurs et dangers</b><div class="ob" style="margin-top:6px">${dng.concat(errs).map(e=>`<div><span class="${e.lvl=="danger"?"ko":"wn"}">${e.lvl=="danger"?"!":"·"}</span><span>${esc(e.x)}${ln(e)}</span><span class="tm">${mmss(e.t)}</span></div>`).join("")}</div></div>`:""}
 <div class="card"><b>Bilan transmis</b>${S.bil&&s.bl.length?`<div class="ob" style="margin-top:6px">${s.bl.map(([l,ok])=>`<div><span class="${ok?"ok":"ko"}">${ok?"✓":"✗"}</span><span>${esc(l)}</span><span></span></div>`).join("")}</div><p class="hint">Attendu : ${esc(sc.bilan.les[0])}.</p>`:`<p class="hint">Aucun bilan transmis.</p>`}<p class="hint">Destination attendue : ${esc(sc.dest.best.map(d=>DESTN[d]).join(" ou "))}.</p></div>
 <div class="card"><b>Ce qu'il fallait faire</b><div class="ob" style="margin-top:6px">${sc.ideal.map(([t,f])=>`<div><span>›</span><span>${esc(t)} <button class="lnk" data-o="f:${esc(f)}" style="min-height:0;padding:0">${esc(ftitle(f))} ›</button></span><span></span></div>`).join("")}</div></div>
 <details class="card"><summary><b>Chronologie complète</b> (${S.log.length} événements, temps depuis le contact)</summary><div class="lg" style="margin-top:6px;max-height:none">${S.log.map(e=>`<div><span class="tm">${mmss(e.t)}</span><span class="${e.k}">${esc(e.x)}</span></div>`).join("")}</div></details>
 <div class="bt"><button data-xs="${sc.id}">Refaire</button><button class="alt" data-xl>Autres scénarios</button></div></div>`}

function draw(){if(!root)return;const top=document.querySelector(".top");if(top)root.style.setProperty("--smt",top.offsetHeight+"px");
 if(!S){restoreW();root.innerHTML=listV();return}
 if(S.ph!="debrief")setSimW(S.mon=="v2"&&S.sc.kg2?S.sc.kg2:S.sc.kg);
 root.innerHTML={call:callV,depart:departV,arrive:arriveV,pec:pecV,bilan:bilanV,orient:orientV,debrief:debriefV}[S.ph]();
 if(S.ph=="pec"){updMon();if(!raf){ecgS.last=performance.now()/1000;raf=requestAnimationFrame(frame)}}}
function setTxt(id,v,al){const e=root.querySelector("#"+id);if(!e)return;const b=e.querySelector("b");if(b.textContent!==v)b.textContent=v;e.classList.toggle("al",!!al)}
function updMon(){if(!root||!S||S.ph!="pec")return;const m=monState(),v=m.v,f=S.f,arr=!m.nn&&isArr(),con=m.con;
 const rhl=!con?"Scope non branché":RHS[m.rh]+(m.rh=="sinus"&&v.fc>100?" (tachycardie)":m.rh=="fa"&&v.fc>110?" rapide":"")+(arr&&(f.mce||f.lucas)?" · MCE":"");
 const r=root.querySelector("#smrh");if(r)r.textContent=(m.nn?"NN · ":"")+rhl;const ck=root.querySelector("#smclk");if(ck){ck.textContent=`T+${mmss(rel())}`;ck.title=`Depuis le contact ; intervention : ${mmss(S.T)}`}
 setTxt("m_fc",con&&!arr?String(Math.round(v.fc)):"--",con&&!arr&&(v.fc<50||v.fc>130)||arr);
 const pa=m.nn?null:(f.scope?S.pa:null);setTxt("m_pa",arr&&f.scope?"--/--":pa?`${Math.round(pa[0])}/${Math.round(pa[1])}`:"--",pa&&pa[0]<90||arr&&f.scope);
 const spc=m.nn?f.nnspo2:f.scope;setTxt("m_sp",spc&&!arr?String(Math.round(v.spo2)):"--",spc&&!arr&&v.spo2<90);
 setTxt("m_fr",(m.nn?con:f.scope)?String(Math.round(v.fr)):"--",(m.nn?con:f.scope)&&(v.fr<8||v.fr>30));
 setTxt("m_co",!m.nn&&f.capno?String(Math.round(v.etco2)):"--",!m.nn&&f.capno&&(v.etco2<30||v.etco2>45));
 const ms=S.mes[S.mon]||{};setTxt("m_te",ms.temp?fr(ms.temp.v,1):"--",ms.temp&&ms.temp.v<35);setTxt("m_gl",ms.gly?fr(ms.gly.v,2):"--",ms.gly&&ms.gly.v<.6);setTxt("m_gc",ms.gcs?String(ms.gcs.v):"--",ms.gcs&&ms.gcs.v<=8);
 const st=[];if(f.mce&&arr)st.push("MCE en cours");if(f.lucas)st.push("massage mécanique");if(f.garrot)st.push("garrot "+mmss(A("garrot")));if(f.ceint)st.push("ceinture pelvienne");if(f.iot)st.push(`intubé, FR ${f.fr}, ${f.fio2=="titr"?"FiO2 titrée":"FiO2 100 %"}`);else if(f.sga)st.push("i-gel");if(f.vniOn&&!f.iot)st.push("CPAP PEP "+f.pep);else if(f.mhc&&!f.iot)st.push("O2 15 L/min");else if(f.lun)st.push("O2 3 L/min");
 if(pa&&S.pna>-1e8)st.push("PNI à "+mmss(S.pna-S.c));if(S.f.pads)st.push("électrodes");const se=root.querySelector("#smst");if(se)se.textContent=st.join(" · ");
 const rs=root.querySelector("#smres");if(rs&&S._rs!==S.res){S._rs=S.res;rs.innerHTML=`<b>${esc(S.res.t)}</b>${esc(S.res.x)}`}
 const lg=root.querySelector("#smlog");if(lg&&S._ll!==S.log.length){S._ll=S.log.length;lg.innerHTML=logV()}const ob=root.querySelector("#smobj");if(ob&&(!S._ot||Date.now()-S._ot>1000)){S._ot=Date.now();ob.innerHTML=objV()}}
function loop(){if(!root||!document.body.contains(root)){clearInterval(tmr);tmr=0;if(raf){cancelAnimationFrame(raf);raf=0}restoreW();return}if(!S)return;
 if(S.ph=="pec"&&S.speed>0&&!document.hidden){const before=S.ph;adv(.25*S.speed);if(S.ph!=before)return;updMon()}
 if(S.ph=="depart"){const left=20-(Date.now()-S.dep0)/1000,e=root.querySelector("#smcd");if(e)e.textContent=Math.max(0,Math.ceil(left));if(left<=0)leave()}}
function leave(){if(S.ph!="depart")return;const sc=S.sc;S.ph="arrive";S.T+=sc.call.d*60;log("act","Départ avec : "+BAG.filter(b=>S.bag[b[0]]).map(b=>b[1].split(/[,:]/)[0]).join(", ")+".");
 const miss=(sc.need||[]).filter(x=>!S.bag[x]);if(miss.length)log("err","Matériel utile non emporté : "+miss.map(x=>BAGN[x]).join(" ; "));draw();scrollTo(0,0)}
function start(id){const sc=SC.find(x=>x.id==id);if(!sc)return;S=newS(sc);ecgS={x:0,tt:0,last:0,prevR:-1,nextR:0,py:null};draw();scrollTo(0,0)}
function contact(){const sc=S.sc;S.T+=30;S.c=S.T;S.ph="pec";const sn=sc.scene;sn.secu.forEach((s,i)=>{if(!!S.secu[i]!=!!s[1])log(s[1]?"err":"err",(s[1]?"Sécurité oubliée : ":"Choix inadapté : ")+s[0])});
 if(S.amb!==0)log("err","Message d'ambiance "+(S.amb==null?"non transmis":"inadapté"));log("evt","Contact patient.");S.sev0=sevS(S.v,S.rh,S.f.seiz?20:0);S.res={t:"Au contact",x:`${sc.sx}, ${sc.ag}, ${fr(sc.kg)} kg. ${sc.ter}.`};draw();scrollTo(0,0)}

function onClick(e){const b=e.target.closest("button");if(!b||!root.contains(b)||b.dataset.o)return;const d=b.dataset;
 if(d.xs){start(d.xs);return}
 if(d.xp){if(d.xp=="speed"){S.mode=d.v;S.speed=SPEED[d.v];draw();return}const p=pref();p[d.xp]=d.v;store.set("smurpref",p);draw();return}
 if(b.hasAttribute("data-xl")){S=null;draw();scrollTo(0,0);return}
 if(b.hasAttribute("data-xr")){if(S&&S.rz||(!S&&root.dataset.rz)){store.set("smurst",{});store.set("smurlog",[]);delete root.dataset.rz;draw()}else{root.dataset.rz=1;b.textContent="Confirmer l'effacement"}return}
 if(!S)return;
 if(b.hasAttribute("data-xq")){if(S.ph!="pec"||S.cq){S=null;draw();scrollTo(0,0)}else{S.cq=1;b.textContent="Confirmer l'abandon";setTimeout(()=>{if(S)S.cq=0},4000)}return}
 if(d.xg){const g=d.xg;if(g=="depart"){S.ph="depart";S.dep0=Date.now();draw()}else if(g=="leave")leave();else if(g=="contact")contact();else if(g=="bilan"){S.ph="bilan";draw();scrollTo(0,0)}
  else if(g=="pec"){S.ph="pec";draw()}else if(g=="send"){const b2=S.bil||{};const t=root.querySelector("#smtxt");b2.txt=t?t.value.slice(0,600):"";b2.evoT=evoTruth();S.bil=b2;sendBilan()}else if(g=="orient"){S.ph="orient";draw();scrollTo(0,0)}else if(g=="go")depart();return}
 if(d.xb){S.bag[d.xb]=S.bag[d.xb]?0:1;b.classList.toggle("on",!!S.bag[d.xb]);b.setAttribute("aria-pressed",String(!!S.bag[d.xb]));return}
 if(d.xsec!=null){S.secu[d.xsec]=S.secu[d.xsec]?0:1;draw();return}
 if(d.xamb!=null){S.amb=+d.xamb;draw();return}
 if(d.xmon){S.mon=d.xmon;draw();return}
 if(d.xadv){adv(+d.xadv);updMon();draw();return}
 if(d.xc){S.cat=d.xc;S.form=null;draw();return}
 if(d.xdr){S.form={k:"drug",id:d.xdr};draw();const i=root.querySelector("#smdose");if(i)i.focus({preventScroll:true});return}
 if(b.hasAttribute("data-xcf")){S.form=null;draw();return}
 if(d.xa){const a=ACT[d.xa];if(a.form){S.form={k:"act",id:d.xa};draw();return}act(d.xa);return}
 if(d.xdo){const id=d.xdo,q=s=>{const x=root.querySelector(s);return x?x.value:""};act(id,{j:q("#smj"),pep:q("#smpep"),h:q("#smhyp"),hd:q("#smhd"),c:q("#smcur"),cd:q("#smcd"),fr:q("#smfr"),fio:q("#smfio"),gas:q("#smgas")});return}
 if(d.xgive){const q=s=>{const x=root.querySelector(s);return x?x.value:""};give(d.xgive,q("#smroute"),q("#smdose"),q("#smwho")=="nn"?"nn":"",q("#smconc"));return}
 if(d.xbil){S.bil=S.bil||{};S.bil[d.xbil]=+d.v;keepTxt();draw();return}
 if(b.hasAttribute("data-xbf")){S.bil=S.bil||{};S.bil.fonc=snap();S.bil.foncT=rel();keepTxt();draw();return}
 if(b.hasAttribute("data-xbt")){S.bil=S.bil||{};const l=S.log.filter(x=>x.k=="act").map(x=>x.x.split(" → ")[0]);S.bil.ttt=l.length?[...new Set(l)].slice(-14).join(" ; "):"Aucun geste";keepTxt();draw();return}
 if(d.xbe!=null){S.bil=S.bil||{};S.bil.evo=+d.xbe;keepTxt();draw();return}
 if(d.xdest){S.dest=d.xdest;draw();return}
 if(d.xvec){S.vec=d.xvec;draw();return}}
function keepTxt(){const t=root.querySelector("#smtxt");if(t&&S.bil)S.bil.txt=t.value.slice(0,600)}
function mount(el){root=el;el.onclick=onClick;
 el.onchange=e=>{if(e.target.id=="smroute"&&S&&S.form){S.form.route=e.target.value;const u=root.querySelector("#smunit"),dr=DR[S.form.id];if(u&&dr)u.textContent=dr.r[e.target.value]||""}};
 el.onkeydown=e=>{if(e.key=="Enter"&&e.target.tagName=="INPUT"){const b=root.querySelector("[data-xgive],[data-xdo]");if(b){e.preventDefault();b.click()}}};
 draw();if(!tmr)tmr=setInterval(loop,250)}
return{mount,SC,DR,ACT,_S:()=>S,_evo:()=>evoTruth()}})();
