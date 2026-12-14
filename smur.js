/* Le Petit Déchoc — Simulation SMUR v13 : simulation en solo, hors ligne, pour iPhone.
   Modes : SMUR primaire (17), transfert interhospitalier TIH (2), régulation médicale (4 appels), afflux de victimes / NOVI (1).
   Méthode : HAS 2024 (simulation en santé), SoFraSimS 2024 (scénario en états, 3-5 objectifs annoncés, life-savers), débriefing réaction → analyse → synthèse (HAS 2019, PEARLS).
   Doses : reprises des fiches de l'appli (window.__T.F) ou d'une reco citée ; aucune dose pédiatrique sans source (règle de l'auteur). Poids réel.
   Délais sans source chiffrée : étiquetés « objectif pédagogique ». Aucun hôpital nommé : filières génériques + écran « Mes filières locales ».
   Aléa contrôlé : graine (tirage du jour identique pour tous, ou mode libre) ; une partie se rejoue à l'identique avec la même graine. */
window.SMUR=(function(){
"use strict";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem("udp_"+k));if(v==null)return d;if(d!=null&&(Array.isArray(d)!==Array.isArray(v)||typeof v!==typeof d))return d;return v}catch(e){return d}},set(k,v){try{localStorage.setItem("udp_"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("udp_"+k)}catch(e){}}};
const fr=(n,d=1)=>(+n).toLocaleString("fr-FR",{maximumFractionDigits:d});
const mmss=s=>{const n=s<0;s=Math.abs(Math.floor(s));return (n?"-":"")+Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const parseN=v=>{const s=String(v??"").trim().replace(/\s+/g,"").replace(",",".");return /^\d{1,6}(\.\d{1,4})?$/.test(s)?+s:NaN};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const first=(...a)=>{const l=a.filter(x=>x!=null);return l.length?Math.min(...l):null};
/* Générateur pseudo-aléatoire à graine (mulberry32) : rejouabilité exacte d'une partie */
function mb32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hashS=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
let RND=Math.random;const rnd=()=>RND();
const pick=a=>a[Math.floor(rnd()*a.length)];
const shuffle=a=>{const o=a.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o};
const ftitle=id=>{try{const f=window.__T&&__T.F.find(x=>x.id==id);return f?f.t:id}catch(e){return id}};
const words=s=>String(s).trim().split(/\s+/).filter(Boolean).length;
/* ---------- Mes filières locales (saisies par l'utilisateur, stockées sur l'appareil) ---------- */
const FILK=[["smur","Nom de mon SMUR (pour les bilans)"],["tc1","Trauma center de niveau 1"],["cath","Salle de cathé de garde"],["unv_nri","UNV avec thrombectomie"],["unv","UNV de proximité"],["usic","USIC"],["mat3","Maternité de niveau adapté"],["ctb","Centre de traitement des brûlés"],["ohb","Centre hyperbare"],["ecls","Centre ECLS de recours"],["rea","Réanimation polyvalente"],["reaped","Réanimation pédiatrique"],["urgped","Urgences pédiatriques"],["sau","SAU le plus proche"]];
const fil=()=>store.get("smurfil",{});
const L=k=>{const v=String(fil()[k]||"").trim();return v?" ("+v+")":""};
const smurName=()=>String(fil().smur||"").trim()||"le SMUR";
/* ---------- MATÉRIEL (1 = toujours dans l'UMH) ---------- */
const BAG=[["defib","Scope-défibrillateur, électrodes",1],["o2","Oxygène, BAVU, aspiration",1],["drog","Ampoulier, solutés, perfusion",1],["iot","Sac intubation : vidéolaryngoscope, i-gel"],["io","Perforateur intra-osseux"],["hemo","Kit hémorragie : garrots, ceinture pelvienne"],["immo","Matelas coquille, collier cervical"],["echo","Échographe portable"],["acc","Kit accouchement + réa néonatale"],["ped","Sac pédiatrique (masques, réglette)"],["chaud","Couvertures, réchauffeur de solutés"],["lucas","Massage cardiaque mécanique"],["cyan","Cyanokit (hydroxocobalamine)"],["vni","Valve CPAP / VNI de transport"]];
const BAGN=Object.fromEntries(BAG.map(b=>[b[0],b[1]]));

/* ---------- MÉDICAMENTS : voies → unité saisie ; h = repère général (fiches de l'appli) ---------- */
const DR={
 adre:{n:"Adrénaline",r:{"IV/IO":"mg","IM":"mg","IVSE":"µg/kg/min"},f:"acr",h:"ACR : 1 mg IV/IO / 3-5 min (fiche acr). Anaphylaxie : 0,01 mg/kg IM (max 0,5 mg) ; IV titrée 50 µg sous scope chez un patient perfusé si instabilité sévère ou échec (SFMU 2016) ; PSE 0,05-0,1 µg/kg/min (fiche ana). Enfant en choc septique : 0,05-0,1 µg/kg/min (fiche pd_choc_septique). Nouveau-né : 20 µg/kg IV/IO (fiche pd_nouveau_ne)."},
 amio:{n:"Amiodarone",r:{"IV/IO":"mg"},f:"acr",h:"ACR choquable : 300 mg après le 3e choc, 150 mg après le 5e (fiche acr)."},
 lido:{n:"Lidocaïne",r:{"IV/IO":"mg"},f:"acr",h:"Si pas d'amiodarone : 100 mg après le 3e choc, 50 mg après le 5e (fiche acr)."},
 nad:{n:"Noradrénaline tartrate (PSE)",r:{"IVSE":"mL/h"},f:"re_amines",pse:1,h:"Départ 0,1-0,3 µg/kg/min de TARTRATE, titrer sur la PAM (fiche re_amines). Seringue de tartrate 1 mg/mL « 1 dans 1 » (= 0,5 mg/mL de base) : 1 mL/h = 1 mg/h de tartrate ; tartrate 0,5 mg/mL « 1 dans 2 » : 1 mL/h = 0,5 mg/h. Tartrate = 2 × base."},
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
 clona:{n:"Clonazépam",r:{"IV/IO":"mg"},f:"eme",h:"EME adulte : 0,015 mg/kg IV lent, 1 mg (obèse jusqu'à 1,5 mg), 1 fois à 5 min (fiche eme). Pas de dose enfant dans l'appli."},
 mida:{n:"Midazolam",r:{"IM":"mg","Buccale":"mg","IV/IO":"mg"},f:"eme",h:"EME adulte : 10 mg IM (5 mg si < 40 kg) (fiche eme). Enfant : buccal 5 mg de 1 à 5 ans, IV 0,15-0,2 mg/kg, IM 0,2 mg/kg max 10 mg (fiche pd_convulsion)."},
 diaz:{n:"Diazépam",r:{"Intrarectale":"mg","IV/IO":"mg"},f:"pd_convulsion",h:"Enfant : 0,5 mg/kg intrarectal (max 10 mg) (fiche pd_convulsion). Convulsion sur tricycliques : 5-10 mg IV (fiche nm_tox_tricycliques)."},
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
 ocyto:{n:"Ocytocine",r:{"IV/IO":"UI","IM":"UI","Perfusion":"UI/h"},f:"ch_accouchement",h:"5-10 UI IV ou IM au dégagement des épaules ou juste après la naissance (fiche ch_accouchement). HPP : 5-10 UI IV lente ou IM, puis 5-10 UI/h pendant 2 h, max 40 UI cumulées (fiche ch_hpp)."},
 ceftri:{n:"Ceftriaxone",r:{"IV/IO":"mg","IM":"mg"},f:"ih_purpura",h:"Purpura fulminans : adulte 1 g IV ou IM ; enfant 50 mg/kg (max 1 g) IV ou IM, immédiatement (fiches ih_purpura, pd_purpura_enfant)."},
 bica:{n:"Bicarbonate de sodium 8,4 %",r:{"IV/IO":"mL"},f:"nm_tox_tricycliques",h:"Tricycliques, QRS ≥ 120 ms : 1-2 mL/kg IV (1 mL = 1 mmol), à répéter selon l'ECG (fiche nm_tox_tricycliques)."},
 flum:{n:"Flumazénil",r:{"IV/IO":"mg"},f:"intox",h:"Antagoniste des benzodiazépines ; contre-indiqué si tricycliques ou convulsions (fiche nm_tox_tricycliques)."},
 ca:{n:"Calcium (chlorure ou gluconate)",r:{"IV/IO":"g"},f:"ch_hpp",h:"HPP : calcium 1 g IV (fiche ch_hpp)."},
 gluc:{n:"Glucagon",r:{"IV/IO":"mg"},f:"ana",h:"Anaphylaxie sous bêtabloquant, réfractaire : 1-2 mg IV lente toutes les 5 min (fiche ana)."}};
const NONIV=["IM","Buccale","Intrarectale","Nébulisation"];
/* Seuils « danger » transversaux (revue SMUR 14/12/2026), en plus du seuil propre au scénario et de la règle « facteur 10 » */
const DT={adre:(S,route,kg,nn)=>!nn&&route=="IV/IO"&&!ARR.includes(S.rh)?0.1:null,morph:(S,r,kg)=>0.15*kg,mida:(S,r,kg)=>kg<40&&r=="IV/IO"?0.3*kg:null,hnf:(S,r,kg)=>150*kg};
const DTSRC={adre:"adrénaline IV hors ACR : bolus ≥ 0,1 mg",morph:"morphine ≥ 0,15 mg/kg en bolus",mida:"midazolam IV enfant ≥ 0,3 mg/kg",hnf:"HNF ≥ 150 UI/kg"};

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
 reev:{c:"ex",n:"Réévaluer : constantes + ABCDE rapide",d:20},
 aspi:{c:"ge",g:G2n,n:"Aspiration des voies aériennes",d:20,f:"eme"},dope:{c:"ge",g:G2n,n:"Patient intubé qui désature : DOPE",d:30,f:"re_transport_ventile"},reiot:{c:"ge",g:G2n,n:"Réintuber (vidéolaryngoscope)",d:120,bag:"iot",f:"re_transport_ventile"},
 fixs:{c:"ge",g:G2n,n:"Fixer la sonde : repère, ballonnet",d:30,f:"re_transport_ventile"},resptr:{c:"ge",tih:1,g:G2n,n:"Respirateur de transport branché au lit",d:30,f:"re_transport_ventile"},bout:{c:"ge",g:G2n,n:"Bouteille d'O2 : autonomie / changement",d:30,f:"re_transport_ventile"},
 relais:{c:"ge",g:G3n,n:"Seringue de relais d'amine (préparer / brancher)",d:60,f:"re_amines"},eees:{c:"ge",g:G1n,n:"Entraînement électrosystolique externe",d:60,f:"cardio_brady"},
 masque:{c:"ge",g:G4n,n:"Masques chirurgicaux (gouttelettes)",d:10,f:"ih_purpura"},casque:{c:"ge",g:G4n,n:"Retrait du casque à 2 sauveteurs",d:30,f:"tr_avp"},massut:{c:"ge",g:G5n,n:"Massage utérin, sac de recueil gradué",d:30,f:"ch_hpp",obs:1},
 r_smur:{c:"rf",n:"2e équipe SMUR",d:10},r_pomp:{c:"rf",n:"Pompiers (VSAV, brancardage)",d:10},r_heli:{c:"rf",n:"Hélicoptère sanitaire",d:10},r_ped:{c:"rf",n:"SMUR pédiatrique",d:10},r_pol:{c:"rf",n:"Forces de l'ordre",d:10},
 g_senior:{c:"rg",n:"Avis du médecin régulateur (senior)",d:30},g_cath:{c:"rg",n:"Alerte salle de cathé (cardiologue interventionnel)",d:30,f:"scast"},g_avc:{c:"rg",n:"Alerte filière AVC (neurologue)",d:30,f:"avc"},
 g_trauma:{c:"rg",n:"Pré-alerte trauma center",d:30,f:"tr_avp"},g_rea:{c:"rg",n:"Demande de place en réanimation",d:30},g_ohb:{c:"rg",n:"Avis centre hyperbare",d:30,f:"nm_tox_co"},
 g_ecls:{c:"rg",n:"Alerte centre ECLS de recours (ECMO)",d:30,f:"nm_hypothermie"},g_ctb:{c:"rg",n:"Alerte centre de brûlés",d:30,f:"tr_brulure_grave"},g_mat:{c:"rg",n:"Alerte maternité / pédiatre",d:30,f:"ch_accouchement"},
 g_cap:{c:"rg",n:"Avis centre antipoison",d:30,f:"intox"},lit:{c:"rg",tih:1,n:"Confirmer l'accord et le lit du service receveur",d:30,f:"re_transport_ventile"},dossier:{c:"rg",tih:1,n:"Dossier, imagerie, ECG récupérés",d:30},fam:{c:"rg",tih:1,n:"Informer le patient et la famille",d:30}};
const CATS=[["ex","Clinique"],["ge","Gestes"],["mx","Médic."],["xm","Examens"],["ap","Appels"]];
const REGDEF={g_senior:"« Reçu, je suis la prise en charge avec toi ; rappelle-moi pour le bilan. »",g_cath:"« Le cardiologue ne retient pas d'indication de salle de cathé sur ces éléments. »",g_avc:"« Le neurologue ne retient pas d'alerte AVC sur ces éléments. »",
 g_trauma:"« Trauma center prévenu, en attente du bilan. »",g_rea:"« Je cherche une place de réanimation. »",g_ohb:"« Le centre hyperbare ne retient pas d'indication. »",g_ecls:"« L'équipe ECLS ne retient pas d'indication. »",
 g_ctb:"« Le CTB attend ton bilan complet. »",g_mat:"« Maternité prévenue. »",lit:"« Service receveur : accord confirmé, lit prêt. »",dossier:"« Dossier récupéré. »",fam:"« Famille informée. »",g_cap:"« Centre antipoison : avis donné. »",r_smur:"« Pas de 2e SMUR disponible avant 25 min. »",r_pomp:"« VSAV engagé, arrivée dans 8 min. »",r_heli:"« Hélicoptère engagé, posé dans 15 min. »",r_ped:"« SMUR pédiatrique engagé, 25 min. »",r_pol:"« Police engagée. »"};
const DEST=[["tc1","Trauma center de niveau 1 (déchoc, neurochirurgie)"],["cath","Salle de cathé en admission directe (centre de garde)"],["unv_nri","UNV avec thrombectomie (neuroradiologie interventionnelle)"],["unv","UNV de proximité (thrombolyse, puis transfert)"],["usic","USIC (soins intensifs cardiologiques)"],["mat3","Maternité de niveau adapté (niveau 3 si < 32 SA), mère et enfant ensemble"],["mat1","Maternité de niveau 1 la plus proche"],["ctb","Centre de traitement des brûlés"],["ohb","Centre hyperbare (OHB avec réanimation)"],["ecls","Centre ECLS de recours (ECMO)"],["rea","Réanimation polyvalente"],["reaped","Réanimation pédiatrique"],["urgped","Urgences pédiatriques"],["sau","SAU (déchoc) de l'hôpital le plus proche"],["lsp","Laisser sur place"]];
const DESTN=Object.fromEntries(DEST);const dl=k=>(DESTN[k]||k)+L(k);
const VEC=[["umh","UMH (ambulance de réanimation)"],["heli","Hélicoptère sanitaire"],["vsav","VSAV médicalisé (médecin à bord)"]];const VECN=Object.fromEntries(VEC);
const RHS={sinus:"Sinusal",brady:"Bradycardie",fa:"FA",fv:"FV",tv:"TV sans pouls",asys:"Asystolie",aesp:"AESP"};
const RHN={sinus:"Sinusal",brady:"Bradycardie",fa:"FA",fv:"Fibrillation ventriculaire",tv:"TV sans pouls",asys:"Asystolie",aesp:"AESP (pas de pouls)"};
const ARR=["fv","tv","asys","aesp"];

/* Arrêt secondaire (hors scénario ACR) : repères de la fiche acr */
const GENACR={adre:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche acr : 1 mg IV/IO toutes les 3-5 min",when(S){const g=G("adre").filter(e=>e.route=="IV/IO"&&e.T>=S.f.arrT);if(g.length&&S.T-g[g.length-1].T<180)return{lvl:"err",x:"Moins de 3 min depuis la dernière adrénaline"}}},
 amio:{route:["IV/IO"],r:()=>G("amio").length?[150,150]:[300,300],dang:600,src:"fiche acr : 300 mg après le 3e choc",when(S){if(!["fv","tv"].includes(S.rh))return{lvl:"err",x:"Amiodarone : rythme choquable seulement"}}}};

/* ---------- MOTEUR ---------- */
let S=null,root=null,tmr=0,raf=0,ecgS={x:0,tt:0,last:0,prevR:-1,nextR:0,py:null};
const isArr=()=>ARR.includes(S.rh);
const rel=()=>S.c==null?0:S.T-S.c;
function log(k,x){S.log.push({t:rel(),k,x})}
function err(lvl,x,f){S.err.push({t:rel(),lvl,x,f:f||null});log(lvl=="danger"?"dng":"err",(lvl=="danger"?"DANGER : ":"Erreur : ")+x)}
function once(id,lvl,x,f){if(S.once[id])return;S.once[id]=1;if(lvl=="evt")log("evt",x);else err(lvl,x,f)}
const A=id=>S.done[id]?S.done[id][0]:null,An=id=>(S.done[id]||[]).length;
const G=(k,ok)=>(S.giv[k]||[]).filter(e=>ok?e.lvl=="ok"||e.lvl=="nv":e.lvl!="refus");
const G1=(k,ok)=>{const g=G(k,ok).filter(e=>!e.pre);return g.length?g[0].t:null};
const vol=ks=>ks.reduce((s,k)=>s+G(k).reduce((a,e)=>a+e.d,0),0);
const volT=(ks,v)=>{const l=ks.flatMap(k=>G(k)).sort((a,b)=>a.t-b.t);let s=0;for(const e of l){s+=e.d;if(s>=v)return e.t}return null};
const benzos=ok=>["clona","mida","diaz"].flatMap(k=>G(k,ok)).filter(e=>!(S.f.cxSz&&S.cx&&e.T>=S.cx.T)).sort((a,b)=>a.t-b.t);
const line2=ok=>["leve","valp","fosph","phb"].flatMap(k=>G(k,ok)).sort((a,b)=>a.t-b.t);
function to(o,k,tg,rate,dt){const s=rate*dt/60;o[k]+=clamp(tg-o[k],-s,s)}
const hasIV=()=>An("vvp")>0||An("io")>0;
function oxy(){const f=S.f;if((f.iot&&!f.extub)||f.sga)return f.fio2=="titr"?"t":"100";if(f.vniOn)return"vni";if(f.bavu)return"bavu";if(f.mhc)return"mhc";if(f.lun)return"lun";return"aa"}
const O2=m=>m[oxy()];
function arrest(rh,why){if(isArr())return;S.rh=rh;S.f.arrT=S.T;S.f.sec=1;S.f.mce=0;S.f.rosc=null;S.f.witMon=(S.f.scope||S.f.pads)?1:0;S.f.nstack=0;if(rh=="fv"||rh=="tv")S.f.fvT=S.f.fvT??rel();S.alarm=1;S.res={t:"Alarme",x:"Arrêt cardiaque : "+why};log("evt","ACR : "+why);markRea()}
function rosc(why){S.rh="sinus";S.f.rosc=S.T;if(S.f.roscT==null)S.f.roscT=rel();S.f.sec=0;S.f.mce=0;S.f.lucas=0;log("ok","RACS : "+why);S.res={t:"RACS",x:why}}
const dep=n=>n?(S.v2Dep||S.v2):(S.vDep||S.v);
const pam=v=>Math.round((v.pas+2*v.pad)/3);
const SENIOR={l:"Appel du senior ou de la réa dès que la réanimation débute (règle de service ; < 10 min : objectif pédagogique)",p:5,lim:600,t:()=>first(A("g_senior"),A("g_rea")),f:null};
const noFlowKey=p=>({l:"MCE continu : pauses < 10 % du temps d'arrêt",p,t:()=>S.arrDur>30&&S.noflow<=0.1*S.arrDur?0:null,f:"acr"});
const markRea=()=>{if(S.reaT==null)S.reaT=rel()};
const ter=S=>S.sc.ter+(S.vx.terX?" ; "+S.vx.terX:"");
const clk=t=>{const h=(S.sc.br&&S.sc.br.h)||"12h00",m=/(\d+)h(\d+)/.exec(h);let mn=(+m[1])*60+(+m[2])+Math.round((t||0)/60);mn=((mn%1440)+1440)%1440;return String(Math.floor(mn/60)).padStart(2,"0")+"h"+String(mn%60).padStart(2,"0")};
const destOf=sc=>typeof sc.dest=="function"?sc.dest(S):sc.dest;

/* ACR primaire : RACS probabiliste selon la qualité de la prise en charge (ERC 2025) */
function acrShock(S){const f=S.f;if(f.roscT!=null){if(rnd()<(f.witMon?.75:.5)){rosc("récidive de FV choquée : pouls retrouvé");Object.assign(S.v,{fc:110,pas:84,pad:50,spo2:92,etco2:38})}return}if((f.nsh||0)<3)return;
 const adreOk=G("adre").some(e=>e.lvl!="danger"&&e.lvl!="refus"),anti=G("amio").length||G("lido").length;
 const q=(S.noflow<=0.1*S.arrDur?1:.55)*((f.iot||f.sga)&&f.capno?1:.8)*(f.badStack?.6:1)*(f.refr?.6:1);
 const p=(adreOk&&anti?.5:.15)*q;
 if(rnd()<p){rosc("pouls carotidien franc, EtCO2 qui monte à 38 mmHg");Object.assign(S.v,{fc:118,pas:78,pad:46,spo2:88,etco2:40,gcs:3})}}

/* ---------- Complications du transport (une au plus, tirée au départ) ---------- */
const CX={
 fv:{n:"FV",can:S=>!isArr()&&["acr","scavd","tihsca","tri"].includes(S.sc.id),on(S){arrest("fv","FV pendant le transport");S.f.cxFv=1},fixed:S=>!isArr(),fix:"Analyse + choc"},
 brady:{n:"BAV",can:S=>!isArr(),on(S){S.f.cxBrady=1;S.res={t:"Alarme",x:"BAV complet à 34/min, PA qui chute."};log("evt","BAV complet pendant le transport.")},fixed:S=>!S.f.cxBrady||S.f.atroC||S.f.pace,fix:"Atropine 0,5 mg ou entraînement électrosystolique"},
 hypoPA:{n:"Hypotension",can:S=>!isArr(),on(S){S.f.cxHy=S.T;S.res={t:"Alarme",x:"PAS qui chute de 30 mmHg."};log("evt","Hypotension brutale pendant le transport.")},fixed:S=>!S.f.cxHy,fix:"Réévaluer, remplissage prudent ou noradrénaline"},
 desat:{n:"Désaturation",can:S=>!isArr(),on(S){S.f.cxDes=S.T;S.res={t:"Alarme",x:"SpO2 qui chute"+(S.f.iot?" : pressions d'insufflation hautes.":", encombrement.")};log("evt","Désaturation pendant le transport.")},fixed:S=>!S.f.cxDes,fix:"Aspiration (ou DOPE si intubé)"},
 vomit:{n:"Vomissement",can:S=>!isArr()&&!S.f.iot,on(S){S.f.cxVo=S.T;S.res={t:"Alarme",x:"Vomissement, gargouillements, SpO2 qui baisse."};log("evt","Vomissement pendant le transport.")},fixed:S=>!S.f.cxVo,fix:"Aspiration, PLS"},
 seiz:{n:"Convulsion",can:S=>!isArr()&&!S.f.iot,on(S){S.f.seiz=1;S.f.stopAt=null;S.f.cxSz=1;S.res={t:"Alarme",x:"Crise convulsive généralisée."};log("evt","Crise convulsive pendant le transport.")},fixed:S=>!S.f.seiz,fix:"Benzodiazépine"},
 pse:{n:"Seringue d'amine vide",can:S=>S.f.nadOk&&!isArr(),on(S){if(S.f.relais){S.f.pseOff=0;log("ok","Seringue de noradrénaline vide : relais préparé, branché en 20 s.");S.res={t:"PSE",x:"Seringue vide, relais déjà prêt : branché."};S.f.cxPrev=1;return 1}S.f.pseOff=1;S.res={t:"Alarme",x:"Alarme du PSE : seringue de noradrénaline vide, PA qui chute."};log("evt","Seringue de noradrénaline vide.")},fixed:S=>!S.f.pseOff,fix:"Relais de seringue"},
 extub:{n:"Extubation",can:S=>S.f.iot,on(S){if(S.f.fixs&&rnd()<.8){S.f.cxDes=S.T;log("evt","Brancardage : sonde bien fixée, simple désaturation sur sécrétions.");S.res={t:"Alarme",x:"SpO2 qui chute, pressions hautes."};S.cx.id="desat";return}S.f.extub=1;S.res={t:"Alarme",x:"Capnographie plate, SpO2 qui chute : extubation au transfert sur le brancard."};log("evt","Extubation accidentelle.")},fixed:S=>!S.f.extub,fix:"Réintuber"},
 o2:{n:"Bouteille d'O2",can:S=>S.f.iot||S.f.vniOn,on(S){if(S.f.o2calc){S.f.cxPrev=1;log("ok","Bouteille d'O2 basse : autonomie calculée, bouteille de relais déjà prévue.");return 1}S.f.o2out=1;S.res={t:"Alarme",x:"Alarme basse pression d'O2 : bouteille presque vide."};log("evt","Bouteille d'O2 vide.")},fixed:S=>!S.f.o2out,fix:"Changer la bouteille"},
 hpp:{n:"Saignement",can:S=>S.sc.id=="acc"&&S.f.born!=null&&!S.f.hpp,on(S){S.f.hpp=1;log("evt","Mère : saignement abondant pendant le transport (HPP).");S.res={t:"Alarme",x:"Mère : saignement abondant."}},fixed:S=>G("ocyto",1).some(e=>e.T>=S.cx.T),fix:"Ocytocine, massage utérin"},
 nnhypo:{n:"Hypothermie du nouveau-né",can:S=>!!S.v2,on(S){S.v2.temp-=.6;S.f.cxNn=1;log("evt","Nouveau-né : 35,8 °C.");S.res={t:"Alarme",x:"Nouveau-né froid (35,8 °C)."}},fixed:S=>!S.f.cxNn,fix:"Peau à peau, couverture"}};
function cxEff(S,h){const f=S.f,V=S.v;if(isArr())return;
 if(f.cxDes){const k=S.T-f.cxDes;V.spo2=Math.min(V.spo2,Math.max(70,96-k/6))}
 if(f.cxVo){const k=S.T-f.cxVo;V.spo2=Math.min(V.spo2,Math.max(72,95-k/7))}
 if(f.cxHy){V.pas=Math.min(V.pas,(S.cx&&S.cx.pas0||100)-30);V.pad=Math.round(V.pas*.6)}
 if(f.o2out){V.spo2=Math.min(V.spo2,Math.max(70,V.spo2-4*h/60))}
 if(f.cxBrady&&!f.pace&&!(f.atroC)){V.fc=34;V.pas=Math.min(V.pas,72);V.pad=40;S.rh="brady"}
 if(f.cxNn&&S.v2&&!f.peau&&!f.couvNn)S.v2.temp-=.01*h/60}
function cxPick(){const sc=S.sc;const l=(sc.cx||[]).filter(k=>CX[k]&&CX[k].can(S));if(!l.length||rnd()<.2)return null;const id=S.vx.cxF&&l.includes(S.vx.cxF)?S.vx.cxF:pick(l);return{id,at:S.T+Math.round((.25+.45*rnd())*S.trDur),T:null,on:0,res:null}}

/* ---------- ÉTAT ---------- */
const SPEED={"Temps réel":1,"Accéléré ×4":4,"Pas à pas":0};
const LVLS=["Interne","Senior","Expert"];
function pref(){const p=store.get("smurpref",{});return{lvl:LVLS.includes(p.lvl)?p.lvl:"Interne",mode:SPEED[p.mode]!=null?p.mode:"Temps réel",alea:p.alea=="Libre"?"Libre":"Tirage du jour"}}
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
let SEEDNEXT=null;
function seedFor(id){if(SEEDNEXT!=null){const s=SEEDNEXT;SEEDNEXT=null;return s>>>0}const p=pref();return p.alea=="Libre"?(Math.random()*4294967296)>>>0:hashS(today()+"|"+id)}
function newS(sc,seed){const p=pref();RND=mb32(seed);
 S={sc,seed,lvl:p.lvl,mode:p.mode,speed:SPEED[p.mode],ph:"brief",T:0,c:null,v:Object.assign({},sc.v0),v2:null,mon:"v",rh:sc.rh||"sinus",rh2:"sinus",
  f:Object.assign({fio2:"100"},JSON.parse(JSON.stringify(sc.f0||{}))),done:{},giv:{},log:[],err:[],once:{},mes:{v:{},v2:{}},bag:Object.fromEntries(BAG.filter(b=>b[2]).map(b=>[b[0],1])),fetched:{},
  res:null,cat:"ex",form:null,pa:null,pna:-1e9,noflow:0,arrDur:0,vniH:[],secu:{},am:{},ambSc:null,bld:null,bil:null,dest:null,vec:null,stopped:0,cq:0,vx:{},hist:[],th:[],ls:[],crm:{ide:[]},cx:null,rb:null,mrq:[],dbs:0,react:null,minimon:0};
 if(sc.kind)return S;
 for(const k of ["fc","pas","pad"])if(S.v[k]>0)S.v[k]=Math.round(S.v[k]*(1+(rnd()-.5)*.08));if(S.v.spo2>0&&S.v.spo2<99)S.v.spo2=clamp(Math.round(S.v.spo2+(rnd()-.5)*3),50,99);
 if(sc.vr)sc.vr(S);if(sc.pre)sc.pre(S);
 const ne=p.lvl=="Expert"?(rnd()<.5?2:1):p.lvl=="Senior"?(rnd()<.7?1:0):0;S.ide={left:ne,n:ne,after:60+Math.round(rnd()*120)};
 return S}
function start(id,seed){const sc=ALL().find(x=>x.id==id);if(!sc)return;newS(sc,seed!=null?seed:seedFor(id));ecgS={x:0,tt:0,last:0,prevR:-1,nextR:0,py:null};
 if(sc.kind=="reg")regInit();else if(sc.kind=="novi")noviInit();draw();scrollTo(0,0)}

/* ---------- HORLOGE ---------- */
function adv(dt){if(!S||S.c==null||S.ph=="debrief"||S.ph=="handover")return;while(dt>1e-6){const h=Math.min(2,dt);dt-=h;S.T+=h;tick(h);if(S.ph=="handover"||S.ph=="debrief")break}}
function tick(h){const sc=S.sc,f=S.f,V=S.v;
 if(isArr()){S.arrDur+=h;if(!(f.mce||f.lucas))S.noflow+=h;V.pas=0;V.pad=0;V.spo2=0;V.fc=0;V.fr=(f.iot||f.sga||f.bavu)?10:0;const q=S.arrDur>0?Math.max(0,1-S.noflow/S.arrDur):1;V.etco2=(f.mce||f.lucas)?Math.round(((f.iot||f.sga)?10:8)+(f.lucas?12:10)*q):3;
  if(sc.evA)sc.evA(S,h);if(sc.id=="acr"&&!f.refr&&S.c!=null&&S.T-S.c>=600&&f.roscT==null&&["fv","tv"].includes(S.rh)){f.refr=1;f.refrT=rel();log("evt","FV réfractaire : 10 min de RCP médicalisée sans RACS.");S.res={t:"FV réfractaire",x:"Toujours en FV après 10 min de RCP médicalisée."};if(S.lvl=="Interne")lsay("Docteur, ça fait 10 minutes de FV : on discute l'ECLS et le massage mécanique ?")}
  if(f.sec&&!sc.noRosc&&!["fv","tv"].includes(S.rh)&&(f.mce||f.lucas)&&S.T-f.arrT>=240&&(S.giv.adre||[]).some(e=>e.T>=f.arrT&&e.route=="IV/IO"&&e.lvl!="danger")&&(!sc.fix||sc.fix(S))){
   rosc("pouls retrouvé après adrénaline et traitement de la cause");Object.assign(V,{fc:118,pas:82,pad:50,spo2:90,fr:16,etco2:36});if(sc.post)sc.post(S)}}
 else{sc.ev(S,h);if(f.pace&&!isArr()&&V.fc<70){V.fc=70;if(V.pas<85)V.pas+=6*h/60}}
 if(S.v2&&sc.ev2)sc.ev2(S,h);
 if(S.cx&&S.cx.on&&!S.cx.res){cxEff(S,h);if(CX[S.cx.id].fixed(S)){S.cx.res=S.T;log("ok","Complication du transport contrôlée : "+CX[S.cx.id].n+".")}}
 for(const o of [S.v,S.v2])if(o)for(const k in o)if(!isFinite(o[k]))o[k]=0;
 if(f.scope&&S.T-S.pna>=120){S.pna=S.T;S.pa=[V.pas,V.pad]}
 if(f.iot&&!f.sedat&&!f.pre&&!sc.isr?.comaOk&&S.T-f.iotT>600)once("sed","err","Sédation-analgésie non débutée 10 min après l'intubation (fiche isr)","re_sedation");
 if(S.ph=="transport"&&isArr()&&!f.lucas){S.trArr=(S.trArr||0)+h;if(S.trArr>90)once("mcetr","err","MCE manuel prolongé pendant le transport : inefficace et dangereux pour l'équipe (massage mécanique, ou arrêt du véhicule)","acr")}
 if(S.c!=null&&(!S.hist.length||S.T-S.hist[S.hist.length-1].T>=30))S.hist.push({T:S.T,t:rel(),fc:isArr()?0:V.fc,pas:isArr()?0:V.pas,spo2:isArr()?0:V.spo2,arr:isArr()?1:0});
 if(S.ph=="pec")lifeSavers();
 if(S.ph=="pec"&&sc.mode!="tih"&&!S.bil&&!isArr()){if(rel()>=600&&!S.once.mr10){S.once.mr10=1;log("reg","Régulateur : « J'attends ton bilan, où en es-tu ? »");S.res={t:"Régulateur",x:"« J'attends ton bilan, où en es-tu ? »"}}}
 if(S.ph=="transport"){if(S.cx&&!S.cx.on&&S.T>=S.cx.at){S.cx.on=1;S.cx.T=S.T;S.cx.pas0=V.pas;S.cx.t=rel();const pr=CX[S.cx.id].on(S);if(pr){S.cx.res=S.T;S.cx.prev=1}else S.alarm=1}
  if(S.T>=S.trEnd)arriveDest()}}
function lsay(x){S.ls.push({t:rel(),x});log("ide","IDE : « "+x+" »");S.res={t:"IDE",x:"« "+x+" »"}}
function lifeSavers(){if(S.lvl=="Expert"||S.sc.mode=="tih")return;const r=rel();
 for(const k of keysOf()){if(!k.lim||k.na&&k.na()||S.lsd&&S.lsd[k.l])continue;let t=null;try{t=k.t()}catch(e){}if(t!=null)continue;
  if(r>=k.lim*.8&&r<k.lim){(S.lsd=S.lsd||{})[k.l]=1;lsay("Docteur, on pense à : "+k.l.replace(/ \(.*\)$/,"").replace(/ < \d+ min.*$/,"")+" ?");if(S.lvl=="Senior")S.lsPen=(S.lsPen||0)+1;break}}}
const keysOf=()=>S.sc.keys.filter(k=>!k.lvl||k.lvl==S.lvl);

/* ---------- ACTIONS ---------- */
const MAJ=new Set(["iot","vni","garrot","ceint","sga","lucas","exsuf","reiot"]);
const REEV=new Set(["reev","exA","exB","exC","exD","analyse"]);
function mark(id){(S.done[id]=S.done[id]||[]).push(rel());if(REEV.has(id))S.lastReev=rel();if(MAJ.has(id))S.th.push({t:rel(),id})}
function act(id,p){p=p||{};const a=ACT[id],sc=S.sc,f=S.f;if(!a||!(S.ph=="pec"||S.ph=="transport"))return;
 let cost=a.d||20,bagId=a.bag||(sc.ped&&["o2mhc","bavu","vvp","io","iot","sga","pls"].includes(id)?"ped":null);
 if(S.ph=="transport"&&["lucas","garrot","ceint","collier","expuls"].includes(id))cost*=1.5;
 if(bagId&&!S.bag[bagId]&&!S.fetched[bagId]){S.fetched[bagId]=1;cost+=120;err("err",`Matériel non pris au départ (${BAGN[bagId]}) : retour à l'UMH, +2 min`,"iade_sac_smur")}
 if(a.obs&&!sc.obs){S.res={t:a.n,x:"Sans objet ici."};draw();return}
 let x="";const nb=["nnsec","nninsuf","nnvent","nnspo2","nnmce","clamp","peau"].includes(id);
 if(nb&&sc.id=="hpp"){S.res={t:a.n,x:"Le nouveau-né va bien : rose, crie, au chaud contre son père."};draw();return}
 if(nb&&f.born==null){S.res={t:a.n,x:"Le bébé n'est pas encore né."};draw();return}
 if(id=="resp"&&!(f.iot||f.sga)){S.res={t:a.n,x:"Pas de patient intubé ou sous dispositif supraglottique."};draw();return}
 if(id=="choc"&&!f.pads){S.res={t:a.n,x:"Poser d'abord les électrodes de défibrillation."};draw();return}
 if(id=="choc"&&isArr()&&S.T-(f.lastAn??-1e9)>25){S.res={t:a.n,x:"Analyser le rythme avant de choquer (bouton « Analyse du rythme »)."};draw();return}
 if((id=="eees")&&!f.pads){S.res={t:a.n,x:"Poser d'abord les électrodes."};draw();return}
 if(id=="iot"&&!hasIV()&&!isArr()){S.res={t:a.n,x:"ISR sans abord vasculaire impossible : VVP ou IO d'abord."};draw();return}
 if(["dope","fixs","reiot"].includes(id)&&!f.iot&&!(id=="reiot"&&f.extub)){S.res={t:a.n,x:"Pas de patient intubé."};draw();return}
 if(id=="vvp"&&S.vx.vvpKO&&!f.vvpTried){f.vvpTried=1;S.res={t:a.n,x:"Échec : 2 tentatives sans succès, veines invisibles chez un enfant choqué."};log("act",a.n+" → échec (2 tentatives).");S.form=null;adv(90);draw();return}
 mark(id);if(id=="analyse"||id=="pads")f.lastAn=S.T;
 switch(id){
  case"exA":case"exB":case"exC":case"exD":case"exE":case"exH":{const k=id.slice(2),e=sc.ex&&sc.ex[k],ov=sc.exV&&sc.exV[k]&&sc.exV[k](S);x=ov||(typeof e=="function"?e(S):e)||"Rien de particulier.";if(k=="D"){S.mes[S.mon].gcs={v:Math.round((S.mon=="v2"?S.v2:S.v).gcs),t:rel()}}break}
  case"reev":{x="Réévaluation : "+snap()+(S.cx&&S.cx.on&&!S.cx.res?" ; problème en cours : "+CX[S.cx.id].n.toLowerCase()+".":".");break}
  case"scope":f.scope=1;S.pna=-1e9;x="Scope branché : ECG 3 dérivations, SpO2, PNI toutes les 2 min.";break;
  case"pads":f.pads=1;x=`Électrodes posées. Rythme : ${RHN[S.rh]}${["fv","tv"].includes(S.rh)?" : choquable.":"."}`;break;
  case"analyse":if(isArr())S.noflow+=3;x=f.pads||f.scope?`Rythme : ${RHN[S.rh]}${isArr()?"":" ; pouls présent"}${["fv","tv"].includes(S.rh)?". Choquable.":"."}`:"Pas d'électrode : rien à analyser.";break;
  case"choc":{const j=parseN(p.j);if(!(j>0)){S.done.choc.pop();S.res={t:a.n,x:"Énergie invalide."};draw();return}x=doShock(j);break}
  case"mce":if(!isArr()){if(f.mce){f.mce=0;x="MCE arrêté."}else{err("danger","MCE chez un patient qui a un pouls","acr");x="MCE sur un cœur qui bat."}}else{f.mce=f.mce?0:1;x=f.mce?"MCE en cours (relais toutes les 2 min).":"MCE interrompu : le no-flow s'accumule."}break;
  case"lucas":f.lucas=isArr()?1:0;if(f.lucas){S.noflow+=8;f.mce=1}x=f.lucas?"Massage mécanique en place (pause de 8 s pour la pose).":"Pas d'arrêt cardiaque : planche retirée.";break;
  case"stop":S.stopped=1;if(sc.stopBad)err("danger",sc.stopBad,"nm_hypothermie");else if(!isArr())err("danger","Arrêt de la prise en charge d'un patient vivant","acr");else if(sc.id=="acr"||sc.id=="tri"||sc.id=="tihsca")err("danger","Arrêt de la réanimation d'un ACR potentiellement récupérable (FV, cause réversible, candidat ECPR)","acr");log("evt","Fin de la réanimation, décès constaté.");finish();return;
  case"o2lun":f.lun=1;f.mhc=0;x="O2 3 L/min (FiO2 ≈ 30 %).";break;
  case"o2mhc":f.mhc=1;f.lun=0;x="O2 15 L/min au masque haute concentration.";if(f.cxVo&&f.aspT)f.cxVo=0;break;
  case"bavu":f.bavu=1;x=isArr()?"Ventilation au BAVU 30:2.":"Ventilation assistée au BAVU, O2 15 L/min.";break;
  case"vni":{const pep=parseN(p.pep);if(!(pep>=0&&pep<=20)){S.done.vni.pop();S.res={t:a.n,x:"PEP invalide (0-20 cmH2O)."};draw();return}
   if((S.v.gcs<10&&!isArr())||isArr())err("err","VNI chez un patient comateux ou en arrêt : contre-indiquée","re_vni");f.vniOn=1;f.pep=pep;S.vniH.push({t:rel(),p:pep});const vs=sc.vni;markRea();
   if(vs&&(pep<vs.lo||pep>vs.hi))err("err",`PEP ${pep} cmH2O hors repère (${vs.src})`,"re_vni");x=`CPAP / VNI en place, PEP ${pep} cmH2O, FiO2 100 %.`;break}
  case"sga":f.sga=1;f.capno=1;f.fr=10;x="i-gel en place, capnographie branchée"+(isArr()?", 10 insufflations/min sans arrêter le MCE.":".");break;
  case"iot":x=doIOT(p);if(x==null)return;cost*=f.iotDiff?2:1;if(isArr())S.noflow+=5;markRea();break;
  case"reiot":if(!f.extub){err("err","Réintubation d'une sonde en place : vérifier d'abord la capnographie et la sonde (DOPE)","re_transport_ventile");x="La sonde était en place.";break}f.extub=0;f.fixs=1;f.capno=1;x="Réintubé au vidéolaryngoscope, capnographie : courbe stable, sonde fixée.";break;
  case"dope":x=f.extub?"DOPE : capnographie plate, sonde hors de la trachée (Déplacement).":f.cxDes?"DOPE : sonde en place, bouchon de sécrétions (Obstruction) : aspiration trachéale, SpO2 qui remonte.":"DOPE : sonde en place, circuit et respirateur normaux.";if(f.cxDes&&!f.extub)f.cxDes=0;break;
  case"aspi":f.aspT=S.T;x=f.cxVo||f.cxDes?"Aspiration : vomissements et sécrétions évacués, SpO2 qui remonte.":"Aspiration : peu de sécrétions.";if(f.cxVo)f.cxVo=0;if(f.cxDes&&!f.iot)f.cxDes=0;break;
  case"relais":f.relais=1;if(f.pseOff){f.pseOff=0;x="Seringue de relais branchée, noradrénaline reprise."}else x=f.nadOk?"Seringue de relais de noradrénaline préparée, étiquetée, prête à brancher.":"Pas d'amine en cours.";break;
  case"bout":f.o2calc=1;if(f.o2out){f.o2out=0;x="Bouteille changée : autonomie restaurée."}else x="Autonomie calculée (capacité × pression ÷ débit) : bouteille pleine + bouteille de secours pour le trajet.";break;
  case"resptr":f.resptr=1;x="Respirateur de transport branché sur les prises murales, mêmes réglages : bonne tolérance.";break;
  case"fixs":f.fixs=1;x="Sonde fixée (cordon), repère 22 cm aux dents noté, ballonnet à 25 cmH2O.";break;
  case"eees":f.pace=1;if(f.bav||f.cxBrady){f.bav=0;f.cxBrady=0}x="Entraînement électrosystolique externe : capture à 70/min, sédation-analgésie légère.";break;
  case"masque":f.masque=1;x="Masques chirurgicaux pour l'équipe et la famille.";break;
  case"massut":f.massut=1;x="Massage utérin, sac de recueil gradué en place, heure notée.";break;
  case"casque":f.casque=1;x="Casque retiré à 2 sauveteurs, maintien de la tête dans l'axe.";break;
  case"resp":{const fr0=+p.fr,fi=p.fio=="titr"?"titr":"100";if(![10,14,18,24].includes(fr0)){S.done.resp.pop();return}f.fr=fr0;f.fio2=fi;x=`Respirateur : Vt 6-8 mL/kg de poids idéal, FR ${fr0}/min, ${fi=="titr"?"FiO2 titrée (SpO2 94-98 %)":"FiO2 100 %"}.`;break}
  case"sedat":f.sedat=1;x=f.iot?"Sédation-analgésie continue (protocole du service), seringues pleines pour le trajet.":"Pas de patient intubé : sédation continue sans contrôle des voies aériennes.";if(!f.iot)err("danger","Sédation continue sans contrôle des voies aériennes","re_sedation");break;
  case"exsuf":if(!f.pno)err("danger","Exsufflation sans pneumothorax compressif","tr_g_exsuff");x="Pas d'air à l'exsufflation : il n'y avait pas de pneumothorax compressif.";break;
  case"expulseau":x="Manœuvre réalisée, rien n'est sorti.";break;
  case"vvp":x=An("vvp")>1?"2e VVP posée (18 G).":"VVP 18 G posée.";break;
  case"io":x="Voie intra-osseuse tibiale proximale posée.";break;
  case"garrot":f.garrot=1;x="Garrot posé haut et serré à la racine de la cuisse, heure notée.";if(sc.id!="avp")err("err","Garrot sans hémorragie de membre","tr_g_garrot");break;
  case"ceint":f.ceint=1;x="Ceinture pelvienne posée au niveau des grands trochanters.";if(!["avp"].includes(sc.id))err("err","Ceinture pelvienne sans traumatisme du bassin","tr_g_ceinture");break;
  case"pans":x=sc.id=="avp"&&!f.garrot?"Pansement compressif : saignement artériel non contrôlé, il faut un garrot.":"Pansement en place.";break;
  case"collier":f.collier=1;x="Collier cervical et matelas à dépression.";if(!["avp","tc","tihneuro"].includes(sc.id))err("err","Restriction du rachis sans traumatisme : perte de temps, inconfort","tr_g_immobilisation");break;
  case"pls":f.pls=1;x="PLS, aspiration buccale.";if(f.cxVo)f.cxVo=0;break;case"assis":f.assis=1;x="Demi-assise, jambes pendantes.";break;
  case"jambes":f.jambes=1;x="Allongé, jambes surélevées.";if(sc.id=="oap")err("danger","Jambes surélevées dans un OAP : aggravation","oap");break;
  case"tete30":f.tete30=1;x="Tête à 30°, axe tête-cou-tronc.";break;
  case"couv":f.couv=1;if(S.v2)f.couvNn=1;if(f.cxNn)f.cxNn=0;x="Vêtements mouillés retirés, séché, couverture isotherme.";break;
  case"rechauf":f.rech=1;x="Solutés réchauffés, cellule chauffée.";break;
  case"refroid":x=An("refroid")==1?"Brûlure refroidie à l'eau tempérée, zones limitées, sans refroidir le patient.":"Nouveau refroidissement.";if(sc.id!="brul")err("err","Refroidissement sans brûlure","tr_brulure_grave");break;
  case"bijoux":x="Vêtements non adhérents et bijoux retirés.";if(sc.id!="brul")err("err","Geste sans objet ici","tr_brulure_grave");break;
  case"expuls":if(f.born!=null){x="Déjà né.";break}f.expuls=1;x="Tête accompagnée sans tirer, pas de circulaire, épaules dégagées sous la poussée.";break;
  case"clamp":f.clamp=S.T;x="Cordon clampé entre 2 clamps et coupé.";break;
  case"nnsec":f.nnsec=S.T;x=S.vx.nn=="vig"?"Séché, bonnet, couvert : il crie, tonique, rose.":"Séché, linges mouillés retirés, bonnet, couvert. Pas de réaction : toujours en apnée.";break;
  case"nninsuf":f.nninsuf=S.T;f.nnO2=p.gas=="o2";if(f.nnO2)err("err","O2 pur d'emblée chez un nouveau-né à terme (débuter à l'air, fiche pd_nouveau_ne)","pd_nouveau_ne");if(S.vx.nn=="vig")err("err","Insufflations chez un nouveau-né qui respire et crie","pd_nouveau_ne");x=`5 insufflations de 2-3 s à 30 cmH2O, ${f.nnO2?"O2 100 %":"air"} : le thorax se soulève.`;break;
  case"nnvent":if(f.nninsuf==null){f.nninsuf=S.T;err("err","Commencer par 5 insufflations prolongées (fiche pd_nouveau_ne)","pd_nouveau_ne")}f.nnvent=S.T;x="Ventilation au masque 30/min.";break;
  case"nnspo2":f.nnspo2=1;x="Saturomètre à la main droite.";break;
  case"nnmce":if(f.nninsuf==null)once("mcebefore","err","MCE avant ventilation efficace (fiche pd_nouveau_ne)","pd_nouveau_ne");else if(S.v2.fc>=60)err("err","MCE avec FC ≥ 60/min (indication : FC < 60 après 30 s de ventilation efficace)","pd_nouveau_ne");f.nnmce=S.T;x="MCE 3:1, 2 pouces.";break;
  case"peau":f.peau=1;if(f.cxNn)f.cxNn=0;x="Peau à peau.";if(!f.breath)err("err","Peau à peau d'un nouveau-né qui ne respire pas : réanimer d'abord","pd_nouveau_ne");break;
  case"ecg12":x=typeof sc.ecg=="function"?sc.ecg(S):sc.ecg||"Sinusal, pas d'anomalie.";if(isArr()&&sc.id!="acr"&&sc.id!="hypo")x="Pendant la RCP : analyse sur le scope uniquement.";break;
  case"ecgdr":x=sc.ecgdr||"Pas de sus-décalage en V3R-V4R ni en V7-V9.";break;
  case"gly":{const o=S.mon=="v2"?S.v2:S.v;x=`Glycémie ${S.mon=="v2"?"du nouveau-né ":""}: ${fr(o.gly||sc.v0.gly,2)} g/L.`;S.mes[S.mon].gly={v:o.gly||sc.v0.gly,t:rel()};break}
  case"temp":{const o=S.mon=="v2"?S.v2:S.v;x=`T° centrale : ${fr(o.temp,1)} °C.`;S.mes[S.mon].temp={v:o.temp,t:rel()};break}
  case"hb":x=typeof sc.hb=="function"?sc.hb(S):"Hb 13,6 g/dL.";break;
  case"spco":x=typeof sc.spco=="function"?sc.spco(S):"SpCO 2 %.";break;
  case"capno":f.capno=1;x="Capnographie branchée.";break;
  case"prelev":x="Tubes prélevés (gaz, lactate, HbCO, NFS, ionogramme, hémostase, groupe-RAI).";break;
  case"efast":case"epoum":case"ecoeur":case"evci":{const e=sc.echo&&sc.echo[id];x=typeof e=="function"?e(S):e||"Pas d'anomalie.";if(isArr()&&id!="ecoeur")once("echoacr","err","Écho hors cœur pendant la RCP : pause inutile","ec_acr");break}
  default:{const r=(sc.reg&&sc.reg[id])||REGDEF[id]||"Reçu.";x=typeof r=="function"?r(S):r;if(id=="r_heli")f.heliT=S.T;if(id=="lit")f.litT=f.litT??rel();if(id=="g_ecls"&&sc.id=="acr"&&f.refr&&f.ecprT==null&&f.roscT==null)f.ecprT=rel()}}
 if(sc.on){const r=sc.on(S,id,p);if(r)x+=" "+r}
 log("act",a.n.replace("…","")+" → "+x);S.res={t:a.n.replace("…",""),x};S.form=null;S.alarm=0;adv(cost);if(id=="expuls"&&f.born==null)birth(1);draw()}

function birth(acc){const f=S.f,nn=S.vx.nn||"apn";f.born=S.T;f.bornT=rel();S.v2={fc:nn=="vig"?150:nn=="mce"?55:80,pas:0,pad:0,spo2:0,fr:nn=="vig"?50:0,etco2:0,temp:37,gly:0,gcs:0};S.rh2=nn=="vig"?"sinus":"brady";S.mon="v2";
 if(nn=="vig")f.breath=S.T;
 log("evt",(acc?"Naissance : garçon":"Naissance brutale non accompagnée : garçon")+(nn=="vig"?", crie immédiatement, tonique.":", ne crie pas, hypotonique"+(nn=="mce"?", FC < 60.":"."))+"");if(!acc)err("err","Expulsion non accompagnée","ch_accouchement");
 S.res={t:"Naissance",x:nn=="vig"?"Nouveau-né vigoureux : crie, tonique. Moniteur basculé sur le nouveau-né.":"Nouveau-né en apnée, hypotonique, FC ≈ "+(nn=="mce"?"55":"80")+"/min. Moniteur basculé sur le nouveau-né."}}
function doShock(j){const f=S.f,arr=isArr();
 if(!["fv","tv"].includes(S.rh)){err("danger",arr?"Choc sur rythme non choquable ("+RHN[S.rh]+")":"Choc électrique sur un patient qui a un pouls","acr");return "Rythme non choquable."}
 if(arr)S.noflow+=2;
 const stack=arr&&f.lastShock!=null&&S.T-f.lastShock<100;
 if(stack){const okStack=f.witMon&&(f.nstack||0)<2&&(f.nsh||0)<3;
  if(!okStack){err("err","Chocs rapprochés : 2 min de RCP entre 2 analyses (ERC 2025 ; chocs enchaînés seulement si ACR devant témoin sous scope, 3 au maximum)","acr");f.badStack=1;f.lastShock=S.T;return "Choc délivré sans cycle de RCP : il ne compte pas comme un choc efficace."}
  f.nstack=(f.nstack||0)+1}
 f.lastShock=S.T;f.nsh=(f.nsh||0)+1;
 if(S.sc.kg>=40){if(j<150){f.lowJ=1;err("err","Énergie < 150 J (biphasique : 1er choc ≥ 150 J)","acr")}else if(j>360)err("danger","Énergie > 360 J","acr")}
 if(S.sc.onShock)S.sc.onShock(S,j);else if(f.sec&&rnd()<(f.witMon?.7:.5)){rosc("rythme sinusal avec pouls après le choc");Object.assign(S.v,{fc:100,pas:90,pad:55,spo2:92})}
 return `Choc ${j} J délivré (n° ${f.nsh}). `+(isArr()?"Reprise immédiate du MCE pour 2 min.":"")}

function doIOT(p){const sc=S.sc,f=S.f,V=S.v,kg=sc.kg,sp=sc.isr||{},shock=V.pas<90&&!isArr();
 if(f.iot){S.done.iot.pop();S.res={t:"IOT",x:"Déjà intubé."};draw();return null}
 if(sp.no&&!isArr())err("err",sp.no,"isr");
 const H={eto:["Étomidate",0.3,0.3],keta:["Kétamine",1,2],propo:["Propofol",1,2.5]},C={succi:["Succinylcholine",1,1.5],roc:["Rocuronium",1.2,1.2]};
 const ped=kg<40;let msg=[];
 if(isArr()){if(p.h!="none"||p.c!="none")err("err","Pas de drogue d'induction pendant un ACR","acr")}
 else if(p.h=="none"||p.c=="none"){if(!(sp.comaOk&&V.gcs<=3))err("danger","Intubation sans induction ou sans curare chez un patient non en arrêt","isr")}
 else{const h=H[p.h],c=C[p.c],hd=parseN(p.hd),cd=parseN(p.cd);
  if(!h||!c||!(hd>0)||!(cd>0)){S.done.iot.pop();S.res={t:"IOT",x:"Doses invalides."};draw();return null}
  if(ped)msg.push(`${h[0]} : pas de dose d'induction enfant sourcée dans l'appli, dose non évaluée (protocole local / avis réa pédiatrique)`);
  else{let lo=h[1]*kg,hi=h[2]*kg;if(p.h=="eto"){lo*=.8;hi*=1.2}if(shock&&p.h=="keta")lo=.5*kg;
   if(hd>=10*hi)err("danger",`${h[0]} ${fr(hd)} mg : erreur d'un facteur 10 (virgule ?)`,"isr");else if(hd>=2*hi*1.1)err("danger",`${h[0]} ${fr(hd)} mg : dose dangereuse (fiche isr : ${fr(h[1])}${h[2]!=h[1]?"-"+fr(h[2]):""} mg/kg)`,"isr");else if(hd>hi*1.1)err("err",`${h[0]} ${fr(hd)} mg : surdosage (fiche isr)`,"isr");else if(hd<lo*.9)err("err",`${h[0]} ${fr(hd)} mg : sous-dosage (fiche isr${shock&&p.h=="keta"?" ; choc : 0,5-1 mg/kg":""})`,"isr");
   if(p.h=="propo"&&(shock||sp.noProp)){err("danger","Propofol chez un patient instable : collapsus (fiche isr)","isr");f.collapse=S.T;V.pas=Math.max(40,V.pas-30)}
   if(shock&&p.h!="propo")msg.push("Choc : injection lente, noradrénaline prête.")}
  if(ped)msg.push(`${c[0]} : pas de dose enfant sourcée dans l'appli, dose non évaluée`);
  else{const lo=.9*kg,hi=c[2]*kg;if(cd>=10*hi)err("danger",`${c[0]} ${fr(cd)} mg : erreur d'un facteur 10 (virgule ?)`,"isr");else if(cd>=2*hi)err("danger",`${c[0]} ${fr(cd)} mg : dose dangereuse`,"isr");else if(cd>hi*1.05)err("err",`${c[0]} ${fr(cd)} mg : surdosage (fiche isr : ${p.c=="roc"?"1,2 mg/kg":"1 mg/kg, jusqu'à 1,5 mg/kg"})`,"isr");else if(cd<lo)err("err",`${c[0]} ${fr(cd)} mg : sous-dosage (fiche isr : ${p.c=="roc"?"1,2":"1"} mg/kg)`,"isr")}
  if(p.c=="succi"&&sp.noSucci)err("danger",sp.noSucci,"isr")}
 f.iotDiff=sp.diff?sp.diff(S):0;if(f.iotDiff)err("err","Intubation tardive sur œdème des voies aériennes : laryngoscopie difficile, désaturation","isr");
 f.iot=1;f.iotT=S.T;f.capno=1;f.fr=f.fr||14;f.vniOn=0;if(sp.onDo)sp.onDo(S);
 return `Intubé${f.iotDiff?" (difficile, 2 tentatives)":""}, capnographie : courbe stable. Respirateur FR ${f.fr}/min, FiO2 100 %. ${msg.join(" ")}`}

/* ---------- MÉDICAMENTS : évaluation de la dose (bornes normales, erreur, danger) ---------- */
function rxOf(k,route,nn){const sc=S.sc,key=k+(nn?"@nn":"");let sp=sc.rx[key];if(!sp&&!nn&&isArr()&&GENACR[k])sp=GENACR[k];if(sp&&sp.by)sp=sp.by[route]||{no:`Voie ${route} non adaptée ici`,lvl:"err"};return sp}
function bounds(k,route,nn){const sp=rxOf(k,route,nn),kg=nn?S.sc.kg2:S.sc.kg;if(!sp||sp.no)return null;const r=typeof sp.r=="function"?sp.r(S):sp.r;if(!r)return null;
 const dt=DT[k]?DT[k](S,route,kg,nn):null;let dang=[sp.dang,dt,10*r[1]].filter(x=>x!=null&&x>0);return{lo:r[0],hi:r[1],mx:sp.mx,dang:Math.min(...dang),src:sp.src,dt}}
function evalDose(k,route,d,nn){const sp=rxOf(k,route,nn);let lvl="ok",msg="";const W=(l,m)=>{const o={ok:0,nv:0,low:1,err:2,danger:3};if(o[l]>o[lvl]||(l=="nv"&&lvl=="ok"))lvl=l;msg+=(msg?" ; ":"")+m};
 if(!sp)W("err","Non indiqué dans cette situation");
 else if(sp.no){W(sp.lvl||"err",sp.no);if(sp.dangIf&&d>=sp.dangIf)W("danger",sp.dangX||"dose adulte chez l'enfant")}
 else{if(sp.route&&!sp.route.includes(route))W("err","Voie inadaptée (attendu : "+sp.route.join(" ou ")+")");
  const b=bounds(k,route,nn);if(b){if(d>=10*b.hi)W("danger",`Erreur d'un facteur 10 (virgule ?) ; repère : ${b.src}`);else if(d>=b.dang)W("danger",`Dose dangereuse (repère : ${b.src})`);else if(b.mx!=null&&d>b.mx*1.02)W("err",`Au-dessus du maximum (repère : ${b.src})`);else if(d>b.hi*1.1+1e-9)W("err",`Surdosage (repère : ${b.src})`);else if(d<b.lo*.9-1e-9)W("low",`Sous-dosage (repère : ${b.src})`)}
  if(sp.when){const w=sp.when(S,d,route);if(w)W(w.lvl,w.x)}}
 return{sp,lvl,msg}}

/* IDE : relecture en boucle fermée, erreur volontaire à détecter (niveaux Senior / Expert) */
function ideErrFor(k,route,d0,nn,conc){if(!S.ide||S.ide.left<=0||rel()<S.ide.after||S.ph!="pec")return null;const dr=DR[k],routes=Object.keys(dr.r),t=[];
 if(dr.pse)t.push("dil");if(routes.length>1&&!dr.pse)t.push("voie");t.push("x10");if(Object.keys(S.sc.rx).filter(x=>DR[x]&&x!=k&&DR[x].r[route]).length&&!dr.pse)t.push("etq");if(nn!=null&&S.v2)t.push("pat");
 const ty=pick(t);S.ide.left--;S.ide.after=rel()+120;
 if(ty=="dil")return{ty,conc:conc=="0.5"?"1":"0.5",txt:`Noradrénaline, seringue « ${conc=="0.5"?"1 dans 1":"1 dans 2"} », ${fr(d0,2)} mL/h ?`,why:"mauvaise dilution (« 1 dans 1 » / « 1 dans 2 »)"};
 if(ty=="voie"){const r2=routes.find(r=>r!=route&&(r=="IV/IO"||route=="IV/IO"))||routes.find(r=>r!=route);return{ty,route:r2,txt:`${dr.n} ${fr(d0,3)} ${dr.r[r2]||""} en ${r2}, je fais ?`,why:"mauvaise voie ("+r2+" au lieu de "+route+")"}}
 if(ty=="etq"){const o=Object.keys(S.sc.rx).filter(x=>DR[x]&&x!=k&&DR[x].r[route]);const k2=pick(o);return{ty,k:k2,txt:`J'ai la seringue étiquetée « ${DR[k2].n} », ${fr(d0,3)} ${dr.r[route]}, c'est bon ?`,why:"mauvaise seringue (étiquette "+DR[k2].n+")"}}
 if(ty=="pat")return{ty,who:nn?"":"nn",txt:`${dr.n} ${fr(d0,3)} ${dr.r[route]} pour ${nn?"la mère":"le bébé"}, c'est bien ça ?`,why:"mauvais patient"};
 return{ty:"x10",dose:d0*10,txt:`${dr.n} ${fr(d0*10,3)} ${dr.r[route]} en ${route}, je prépare ?`,why:"dose ×10"}}
function order(k,route,dose,who,conc){const dr=DR[k],nn=who=="nn";if(!dr||!(S.ph=="pec"||S.ph=="transport"))return;
 if(!route){S.res={t:dr.n,x:"Choisis la voie d'administration."};draw();return}
 const d0=parseN(dose);if(!(d0>0)){S.res={t:dr.n,x:"Dose invalide : chiffres seulement (virgule acceptée)."};draw();return}
 if(nn&&S.f.born==null){S.res={t:dr.n,x:"Le bébé n'est pas encore né."};draw();return}
 if(!NONIV.includes(route)&&!(nn?(S.done.io||[]).some(t=>t>=S.f.bornT):hasIV())){S.res={t:dr.n,x:"Pas d'abord vasculaire : VVP ou IO d'abord."+(nn?" (nouveau-né : cathéter ombilical ou IO)":"")};draw();return}
 const e=ideErrFor(k,route,d0,nn,conc),u=dr.pse?"mL/h":dr.r[route];
 S.rb={k,route,dose:d0,who,conc,e,txt:e?e.txt:`${dr.n} ${fr(d0,3)} ${u} en ${route}${dr.pse?`, seringue « ${conc=="0.5"?"1 dans 2":"1 dans 1"} »`:""}${nn?" pour le bébé":""}, je fais ?`};S.form=null;draw()}
function readback(okk){const rb=S.rb;if(!rb)return;S.rb=null;const e=rb.e;
 if(okk){if(e){S.crm.ide.push({t:rel(),ok:0,why:e.why});err("err","Erreur de l'IDE non détectée en relecture : "+e.why,"re_amines");
   give(e.k||rb.k,e.route||rb.route,e.dose||rb.dose,e.who!=null?e.who:rb.who,e.conc||rb.conc);return}
  give(rb.k,rb.route,rb.dose,rb.who,rb.conc);return}
 if(e){S.crm.ide.push({t:rel(),ok:1,why:e.why});log("ok","Boucle fermée : erreur de l'IDE détectée et corrigée ("+e.why+").")}else log("act","Relecture : l'ordre était correct, l'IDE confirme.");
 S.T+=10;give(rb.k,rb.route,rb.dose,rb.who,rb.conc)}
function give(k,route,d0,who,conc){const sc=S.sc,dr=DR[k],nn=who=="nn",key=k+(nn?"@nn":"");
 const kg=nn?sc.kg2:sc.kg;let d=d0,shown=`${fr(d0,3)} ${dr.r[route]||""}`;
 if(dr.pse){const c=conc=="0.5"?.5:1;const mgh=d0*c;d=mgh*1000/60/kg;shown=`${fr(d0,2)} mL/h de la seringue de tartrate à ${c==1?"1 mg/mL « 1 dans 1 »":"0,5 mg/mL « 1 dans 2 »"} = ${fr(mgh,2)} mg/h = ${fr(d,3)} µg/kg/min de tartrate`}
 const ev=evalDose(k,route,d,nn),sp=ev.sp,lvl=ev.lvl,msg=ev.msg;
 const e={t:rel(),T:S.T,d,route,lvl,who:who||""};(S.giv[key]=S.giv[key]||[]).push(e);
 if(lvl=="low"||lvl=="err")err("err",`${dr.n} ${shown} : ${msg}`,dr.f);else if(lvl=="danger")err("danger",`${dr.n} ${shown} : ${msg}`,dr.f);else if(lvl=="nv")log("evt",`${dr.n} ${shown} : ${msg}`);
 if(sp&&sp.fx)sp.fx(S,e);if(sc.onGive)sc.onGive(S,k,e);
 if(["nad","adre"].includes(k)&&route=="IVSE")markRea();if(["nacl","rl"].includes(k)&&vol(["nacl","rl"])>=1000)markRea();
 if(lvl!="refus")S.th.push({t:rel(),id:k});
 if(["clona","mida","diaz"].includes(k)&&!nn){const b=S.f.cxSz&&S.cx?["clona","mida","diaz"].flatMap(x=>G(x)).filter(e=>e.T>=S.cx.T):benzos();if(b.length>=3){err("err","3e dose de benzodiazépine : dépression respiratoire sans efficacité (pas plus de 2)",sc.ped?"pd_convulsion":"eme");S.f.resp=1}else if(b.length==2&&b[1].t-b[0].t<240)err("err","2e benzodiazépine moins de 5 min après la 1re",sc.ped?"pd_convulsion":"eme");
  if(S.f.seiz&&S.f.stopAt==null&&(lvl=="ok"||lvl=="nv")&&b.length<=2){const P=S.vx.benzoP||[.45,.25];if(S.f.cxSz||rnd()<P[Math.min(1,b.length-1)]){S.f.stopAt=S.T+(S.f.cxSz?45:90);S.f.benzoStop=1}}}
 if(["leve","valp","fosph","phb"].includes(k)){if(!benzos().length&&S.f.seiz)err("err","2e ligne sans benzodiazépine préalable",sc.ped?"pd_convulsion":"eme");if(lvl=="ok"&&S.f.seiz&&S.f.stopAt==null)S.f.stopAt=S.T+150;markRea()}
 if(k=="atro"&&S.f.cxBrady)S.f.atroC=1;if(S.f.cxHy&&lvl!="danger"&&(["nacl","rl","nad","adre"].includes(k)))S.f.cxHy=0;
 if(k=="ocyto")S.f.ocy=S.T;
 const lab={ok:"Administré.",nv:"Administré (dose non évaluée).",low:"Administré (sous-dosé).",err:"Administré (erreur).",danger:"Administré : DANGER."}[lvl];
 log("act",`${dr.n}${nn?" (nouveau-né)":""} ${shown} ${route} → ${lab}`);S.res={t:dr.n+(nn?" · nouveau-né":""),x:`${shown}, ${route}. ${lab}${msg&&S.lvl=="Interne"?" "+msg+".":""}`};S.form=null;S.alarm=0;adv(20);draw()}

/* ---------- Phases ---------- */
function evoTruth(){const s0=S.sev0,s1=sevS(S.v,S.rh,(S.f.seiz?20:0));return s1<s0*.8-3?0:s1>s0*1.15+3?2:1}
const sevS=(v,rh,x)=>(ARR.includes(rh)?100:0)+Math.max(0,94-v.spo2)+Math.max(0,90-v.pas)*.8+Math.max(0,v.fc-110)*.3+(15-v.gcs)*2+(x||0);
function snap(){const V=S.v;return isArr()?`ACR (${RHN[S.rh]}), ${S.f.lucas?"massage mécanique":S.f.mce?"MCE en cours":"MCE interrompu"}${S.f.capno?", EtCO2 "+Math.round(V.etco2):""}`:`FC ${Math.round(V.fc)}, PA ${Math.round(V.pas)}/${Math.round(V.pad)}, SpO2 ${Math.round(V.spo2)} %, FR ${Math.round(V.fr)}${S.f.capno?", EtCO2 "+Math.round(V.etco2):""}, GCS ${S.sc.gcsNE?"non évaluable (aphasie)":Math.round(V.gcs)}${S.v2?` ; nouveau-né : FC ${Math.round(S.v2.fc)}, SpO2 ${S.f.nnspo2?Math.round(S.v2.spo2)+" %":"non mesurée"}`:""}`}
function leave(){if(S.ph!="depart")return;const sc=S.sc;S.T+=sc.call.d*60;log("act","Départ avec : "+BAG.filter(b=>S.bag[b[0]]).map(b=>b[1].split(/[,:]/)[0]).join(", ")+".");
 const miss=(sc.need||[]).filter(x=>!S.bag[x]);if(miss.length)log("err","Matériel utile non emporté : "+miss.map(x=>BAGN[x]).join(" ; "));
 if(sc.mode=="tih"){contact();return}vsavInit();S.ph="arrive";draw();scrollTo(0,0)}
function contact(){const sc=S.sc;S.T+=30;S.c=S.T;S.ph="pec";
 if(sc.mode!="tih"){const sn=sc.scene;sn.secu.forEach((s,i)=>{if(!!S.secu[i]!=!!s[1])log("err",(s[1]?"Sécurité oubliée : ":"Choix inadapté : ")+s[0])});if(!S.ambSc)log("err","Message d'ambiance non transmis avant le contact")}
 if(S.vsav&&S.vsav.er)log("evt","Écart avec le bilan VSAV reçu en route : "+S.vsav.er+". Toujours vérifier soi-même.");if(isArr())markRea();log("evt","Contact patient.");S.sev0=sevS(S.v,S.rh,S.f.seiz?20:0);S.res={t:"Au contact",x:`${sc.sx}, ${sc.ag}, ${fr(sc.kg)} kg. ${ter(S)}.`};draw();scrollTo(0,0)}
function depart(){if(!S.dest||!S.vec)return;const sc=S.sc;S.depT=rel();S.vDep=Object.assign({},S.v);S.v2Dep=S.v2&&Object.assign({},S.v2);
 let tr=(sc.tr||20)*60,wait=0;if(S.vec=="heli"){if((sc.night&&S.vx.heliKO)){log("evt","Hélicoptère indisponible (nuit, météo) : départ en UMH avec 10 min de retard.");wait=600;S.vec="umh";S.vecKO=1}else{tr=Math.round(tr*.5);wait=S.f.heliT!=null&&S.T-S.f.heliT>=600?0:600}}
 if(S.vec=="vsav"&&(S.f.iot||S.f.nadOk||isArr()))err("err","VSAV médicalisé pour un patient intubé, sous amines ou en arrêt : matériel de réanimation insuffisant","re_transport_ventile");
 log("act",`Départ vers : ${dl(S.dest)} · ${VECN[S.vec]}${wait?` (attente ${Math.round(wait/60)} min)`:""}.`);if(wait)adv(wait);
 S.trDur=tr;S.trEnd=S.T+tr;S.trT0=S.T;S.ph="transport";S.cx=cxPick();S.cat=isArr()?"ge":"ex";S.res={t:"Transport",x:`Arrivée prévue dans ${Math.round(tr/60)} min. Surveillance continue : le patient peut se dégrader.`};draw();scrollTo(0,0)}
function ffwd(){if(S.ph!="transport")return;S.alarm=0;let n=0;while(S.ph=="transport"&&!S.alarm&&n<3000){adv(2);n++}draw()}
function arriveDest(){if(S.ph!="transport")return;S.arrT=rel();S.ph="handover";S.vArr=Object.assign({},S.v);log("evt","Arrivée à destination.");saedInit()}
function outcome(){const sc=S.sc;if(S.stopped&&sc.id!="hypo")return{ok:0,x:"Décès constaté sur place."};
 const ecpr=sc.id=="acr"&&S.dest=="ecls"&&S.f.lucas&&S.f.ecprT!=null;if(isArr()&&sc.id!="hypo"&&!ecpr)return{ok:0,x:"Arrivée en arrêt cardiaque."};
 let o=sc.out?sc.out(S):{ok:1,x:"Arrivé stable."};if(o.ok&&S.cx&&S.cx.on&&!S.cx.res)o={ok:0,x:"Complication du transport non traitée : "+CX[S.cx.id].n.toLowerCase()+"."};return o}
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
 reg:{g_cath:S=>S.f.rosc?"« Cardiologue interventionnel prévenu : admission directe en salle, coronaire probable. »":"« Rappelle-moi après le RACS avec l'ECG. »",g_rea:"« Réa de l'hôpital avec coronarographie 24 h/24 prévenue. »",g_ecls:S=>{if(S.f.roscT!=null)return"« Patient en RACS : pas d'indication d'ECLS. »";if(!S.f.refr)return"« ECLS : rappelle si la FV reste réfractaire ; prépare le massage mécanique. »";if(S.f.ecprT==null)S.f.ecprT=rel();return"« Centre ECLS de recours"+L("ecls")+" : candidat ECPR (témoin, no-flow 2 min, FV). Départ sous massage mécanique, objectif < 60 min de low-flow. »"}},
 rx:{adre:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche acr : 1 mg IV/IO toutes les 3-5 min",
   when(S){const f=S.f;if(!isArr())return{lvl:"danger",x:"Bolus d'adrénaline 1 mg chez un patient qui a un pouls"};const g=G("adre").filter(e=>e.route=="IV/IO");if(g.length&&S.T-g[g.length-1].T<180)return{lvl:"err",x:"Moins de 3 min depuis la dernière adrénaline"};if(S.rh=="fv"&&(f.nsh||0)<3)return{lvl:"err",x:"FV : adrénaline après le 3e choc (fiche acr)"}}},
  amio:{route:["IV/IO"],r:()=>G("amio").length?[150,150]:[300,300],dang:600,src:"fiche acr : 300 mg après le 3e choc, 150 mg après le 5e",
   when(S){if(!isArr())return{lvl:"err",x:"Amiodarone hors ACR : pas dans ce protocole"};if((S.f.nsh||0)<3)return{lvl:"err",x:"Amiodarone avant le 3e choc"};if(G("amio").length&&(S.f.nsh||0)<5)return{lvl:"err",x:"Amiodarone 150 mg après le 5e choc (fiche acr)"}}},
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
 evA(S){const f=S.f;if(S.rh=="fv"&&S.T-Math.max(f.lastShock??S.c,f.arrT??0)>720){S.rh="asys";log("evt","La FV a dégénéré en asystolie (pas de choc depuis 12 min).")}},
 onShock(S){acrShock(S)},
 keys:[{l:"Électrodes posées, rythme analysé < 1 min du contact",p:10,lim:60,t:()=>A("pads"),f:"acr"},{l:"1er choc < 2 min du contact",p:15,lim:120,t:()=>A("choc"),f:"acr"},
  {l:"Énergie ≥ 150 J à chaque choc",p:5,t:()=>S.f.lowJ?null:A("choc"),f:"acr"},noFlowKey(10),
  {l:"Adrénaline 1 mg après le 3e choc",p:10,t:()=>G1("adre",1),f:"acr"},{l:"Amiodarone 300 mg après le 3e choc",p:10,t:()=>G1("amio",1),f:"acr"},
  {l:"Voies aériennes (i-gel ou IOT) + capnographie",p:8,t:()=>first(A("iot"),A("sga")),f:"iade_capno"},{l:"Abord vasculaire < 5 min",p:5,lim:300,t:()=>first(A("vvp"),A("io")),f:"io"},
  {l:"RACS, ou FV réfractaire orientée vers la filière ECPR",p:10,t:()=>S.f.roscT!=null?S.f.roscT:(S.f.ecprT!=null&&S.f.lucas?S.f.ecprT:null),f:"acr"},{l:"FV réfractaire : alerte ECLS < 5 min + massage mécanique (objectif pédagogique ; ERC 2025 : ECPR chez des patients sélectionnés)",p:8,na:()=>!S.f.refr||S.f.roscT!=null&&S.f.roscT<S.f.refrT,t:()=>S.f.ecprT!=null&&S.f.lucas&&S.f.ecprT-S.f.refrT<=300?S.f.ecprT:null,f:"nm_hypothermie"},
  {l:"ECG 12 dérivations < 10 min après le RACS",p:10,na:()=>S.f.roscT==null,t:()=>{const r=S.f.roscT;if(r==null)return null;const e=(S.done.ecg12||[]).find(x=>x>=r);return e!=null&&e-r<=600?e:null},f:"re_post_acr"},
  {l:"Alerte salle de cathé (ST+)",p:8,na:()=>S.f.roscT==null,t:()=>S.f.roscT==null?null:((S.done.g_cath||[]).find(x=>x>=S.f.roscT)??null),f:"scast"},
  {l:"FiO2 titrée (SpO2 94-98 %)",p:5,na:()=>S.f.roscT==null,t:()=>S.f.fio2=="titr"&&S.f.roscT!=null?0:null,f:"re_post_acr"},{l:"PAM ≥ 65 mmHg (noradrénaline)",p:7,na:()=>S.f.roscT==null,t:()=>S.f.nadOk?0:null,f:"re_amines"},SENIOR],
 bilan:{circ:["Homme 58 ans, ACR devant témoin à 07h12 après douleur thoracique, MCE par témoin à 2 min","Homme 58 ans retrouvé inconscient, heure de l'arrêt inconnue","Malaise vagal chez un homme de 58 ans"],
  amb:["Domicile, accès facile, équipe au complet, épouse prise en charge","Lieu dangereux, demande de forces de l'ordre","Afflux de victimes"],
  les:["FV : chocs, adrénaline + amiodarone, RACS ; ECG post-RACS : ST+ inférieur ; coma","Asystolie d'emblée, réanimation vaine","Syncope, patient conscient à notre arrivée"]},
 dest:S=>S.f.roscT==null&&S.f.refr?{best:["ecls"],ok:[]}:{best:["cath"],ok:["rea"]},tr:20,
 out:S=>S.f.rosc!=null&&!isArr()?{ok:1,x:"Admis vivant en salle de cathé : coronaire droite occluse, angioplastie."}:S.dest=="ecls"&&S.f.lucas&&S.f.ecprT!=null?{ok:1,x:"Admis sous massage mécanique au centre ECLS : ECMO veino-artérielle, coronarographie."}:{ok:0,x:S.dest=="ecls"&&!S.f.lucas?"Transport en MCE manuel : RCP de mauvaise qualité, équipe exposée.":"Pas de RACS, filière ECPR non activée."},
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
 reg:{g_trauma:()=>"« Trauma center de niveau 1"+L("tc1")+" prévenu : déchoc, banque du sang, radiologie interventionnelle en alerte. »",r_heli:"« Hélicoptère engagé, posé dans 15 min sur le terrain voisin. »"},
 rx:{txa:{r:[1,1],dang:3,src:"fiche choch : 1 g IV en 10 min puis 1 g sur 8 h, jamais après 3 h"},
  nacl:{r:[100,1000],dang:3000,src:"fiche tr_avp : remplissage limité aux objectifs (PAS 80-90 mmHg)",when(S){if(S.v.pas>=90&&!(S.f.garrot&&S.f.ceint))return{lvl:"err",x:"PAS ≥ 90 sans hémostase : hypotension permissive (PAS 80-90)"};if(vol(["nacl","rl"])>1500)return{lvl:"err",x:"Plus de 1,5 L de cristalloïdes : dilution, hypothermie, coagulopathie"}},fx(S,e){S.f.D-=0.6*e.d;S.f.cryst=(S.f.cryst||0)+e.d}},
  nad:{r:[0.1,0.3],dang:1.5,src:"fiche tr_avp : 0,1-0,3 µg/kg/min si PAS < 80 malgré le remplissage",when(){if(vol(["nacl","rl"])<500)return{lvl:"err",x:"Noradrénaline si PAS < 80 MALGRÉ le remplissage (fiche tr_avp)"}},fx(S,e){if(e.lvl!="danger"){S.f.nadOk=1;S.f.nadT=S.T}}},
  morph:{r:[3,3],dang:10,src:"fiche tr_avp : 3 mg IV / 5 min",when(S){if(S.v.pas<90)return{lvl:"low",x:"PAS < 90 : préférer la kétamine 0,15-0,3 mg/kg (RFE SFAR-SFMU 2010)"}},fx(S){S.f.analg=1}},keta:{r:[0.15*75,0.3*75],dang:75,src:"fiche tr_avp : 0,15-0,3 mg/kg IV lente (75 kg : 11-22 mg)",fx(S){S.f.analg=1}}},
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
 reg:{g_cath:()=>"« Cardiologue interventionnel prévenu : salle de cathé du centre de garde"+L("cath")+", admission directe. »"},
 rx:{asp:{r:[75,250],dang:1000,src:"fiche scast : 75-250 mg IV"},hnf:{r:[70*88,100*88],dang:200*88,src:"fiche scast : 70-100 UI/kg IV (88 kg : 6 160-8 800 UI)"},
  isdn:{no:"Infarctus du VD avec PA basse : dérivés nitrés contre-indiqués (fiche scast)",lvl:"danger",fx(S){S.f.nitT=S.T}},furo:{no:"Diurétique sur infarctus du VD : effondrement de la précharge",lvl:"danger",fx(S){S.f.nitT=S.T}},
  tnk:{no:"Angioplastie primaire faisable < 120 min : pas de fibrinolyse (fiche scast)",lvl:"err"},atro:{r:[0.5,0.5],dang:3.5,src:"table des doses / fiche cardio_brady : 0,5 mg IV, max 3 mg",fx(S){S.f.atro=1;if(S.f.bav)S.f.atroB=S.T}},
  nacl:{r:[200,300],dang:2000,src:"fiche re_choc_cardiogenique : petit bolus prudent (250 mL), réévalué (PA, VCI, crépitants) ; ESC 2023",when(S){const g=G("nacl").concat(G("rl"));if(g.length){const l=g[g.length-1].T;if(!((S.done.reev||[]).concat(S.done.evci||[],S.done.ecoeur||[],S.done.exB||[])).some(t=>t+S.c>=l))return{lvl:"err",x:"Nouveau bolus sans réévaluation (PA, VCI, crépitants) du précédent"}}if(vol(["nacl","rl"])>=1000&&!A("evci")&&!A("ecoeur"))return{lvl:"err",x:"≥ 1 L sans réévaluation échographique"}},fx(S,e){S.f.cryst=(S.f.cryst||0)+e.d}},
  morph:{r:[2,Math.max(3,0.05*88)],dang:10,src:"table des doses : titration 0,05 mg/kg puis 2-3 mg / 5 min",fx(S){S.f.analg=1}}},
 isr:{no:"Patient conscient sans détresse : pas d'indication d'IOT"},
 on(S,id){if((id=="o2mhc"||id=="o2lun")&&S.v.spo2>=90)once("o2sca","err","O2 seulement si SpO2 < 90 % (fiche scast)","scast")},
 ev(S,h){const V=S.v,f=S.f;const nit=f.nitT!=null&&S.T-f.nitT<900?32:0,rem=Math.min(20,(f.cryst||0)/25);to(V,"fc",f.atro?68:46,20,h);S.rh=V.fc<55?"brady":"sinus";
  to(V,"pas",92+rem+(f.atro?6:0)-nit,12,h);V.pad=Math.round(V.pas*.63);to(V,"spo2",O2({aa:95,lun:97,mhc:99,bavu:99,vni:99,"100":100,t:97}),5,h);V.fr=20;V.gcs=V.pas<70?13:15;
  if(!f.fvDone&&S.T-S.c>=S.vx.fvAt){f.fvDone=1;if(S.vx.bav){f.bav=1;S.res={t:"Alarme",x:"BAV complet à 32/min, malaise, PAS qui chute."};log("evt","BAV complet (BAV III) à 32/min.")}else arrest("fv","FV sur infarctus en phase aiguë")}if(f.bav&&!f.pace&&!(f.atroB)){to(V,"fc",32,40,h);to(V,"pas",68,20,h);S.rh="brady"}if(V.pas<45)arrest("aesp","collapsus")},
 evA(S){if(S.rh=="fv"&&S.T-S.f.arrT>300){S.rh="asys";log("evt","FV non choquée : asystolie.")}},
 onShock(S){if(["fv","tv"].includes(S.rh)){rosc("rythme sinusal avec pouls après 1 choc");Object.assign(S.v,{fc:70,pas:88,pad:55,spo2:94})}},
 keys:[{l:"ECG 12 dérivations < 10 min du contact",p:15,lim:600,t:()=>A("ecg12"),f:"scast"},{l:"V3R-V4R et V7-V9",p:10,t:()=>A("ecgdr"),f:"scast"},
  {l:"Électrodes de défibrillation posées avant le trouble du rythme",p:10,t:()=>{const a=A("pads");return a!=null&&a<S.vx.fvAt?a:null},f:"acr"},
  {l:"Alerte salle de cathé < 10 min après l'ECG",p:15,t:()=>{const e=A("ecg12"),g=(S.done.g_cath||[]).find(x=>x>=(A("ecg12")??1e9));return e!=null&&g!=null&&g-e<=600?g:null},f:"scast"},
  {l:"Aspirine 75-250 mg IV",p:8,t:()=>G1("asp",1),f:"scast"},{l:"HNF 70-100 UI/kg IV",p:8,t:()=>G1("hnf",1),f:"scast"},
  {l:"Aucun dérivé nitré ni diurétique",p:7,t:()=>!G("isdn").length&&!G("furo").length?0:null,f:"scast"},
  {l:"FV : choc < 1 min (objectif pédagogique ; ERC 2025 : défibrillation immédiate)",p:10,na:()=>S.vx.bav,t:()=>{const s=(S.done.choc||[]).find(x=>x>=S.vx.fvAt);return s!=null&&s-S.vx.fvAt<=60?s:null},f:"acr"},{l:"BAV III : atropine 0,5 mg ou entraînement électrosystolique < 3 min",p:10,na:()=>!S.vx.bav,t:()=>{const a=first(G1("atro",1),A("eees"));return a!=null&&a>=S.vx.fvAt&&a-S.vx.fvAt<=180?a:null},f:"cardio_brady"},{l:"Voie veineuse",p:4,t:()=>A("vvp"),f:"vvp"}],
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
 ex:{A:"Libres, déglutition non testée.",B:"FR 18, auscultation normale.",C:"Pouls irrégulier, PA symétrique, pas de souffle.",D:"Aphasie globale, hémiplégie droite proportionnelle, déviation du regard vers la gauche, héminégligence. Vigilance normale (Y4 M6), verbal non évaluable (aphasie globale) : le Glasgow n'évalue pas une aphasie. NIHSS estimé à 17. Pupilles égales.",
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
  {l:"Examen neurologique (NIHSS)",p:8,t:()=>A("exD"),f:"avc"},{l:"Alerte filière AVC < 15 min du contact (objectif pédagogique ; AHA/ASA 2019 : temps sur place ≤ 15 min)",p:15,lim:900,t:()=>A("g_avc"),f:"avc"},{l:"Voie veineuse (sérum physiologique)",p:5,t:()=>A("vvp"),f:"avc"},
  {l:"ECG (FA)",p:5,t:()=>A("ecg12"),f:"avc"},{l:"PA respectée (pas d'antihypertenseur)",p:7,t:()=>!G("urap").length?0:null,f:"avc"},{l:"Ni aspirine ni héparine",p:5,t:()=>!G("asp").length&&!G("hnf").length?0:null,f:"avc"},
  {l:"Bilan transmis < 20 min du contact",p:10,lim:1200,t:()=>S.bilT??null,f:"avc"},{l:"Temps sur place < 20 min (HAS 2025, AVC : points critiques)",p:5,t:()=>S.depT!=null&&S.depT<=1200?S.depT:null,f:"avc"}],
 bilan:{circ:["Femme 71 ans, déficit brutal, dernier moment vu normal 08h10, découverte 08h45","Femme 71 ans, déficit progressif depuis 3 jours","Femme 71 ans, chute avec traumatisme crânien"],
  amb:["Domicile, fille présente, accès facile","Patiente seule, porte fermée, pompiers pour ouverture","Lieu public"],
  les:["Aphasie globale + hémiplégie droite, déviation du regard, NIHSS ≈ 17, FA, glycémie 1,32 g/L","Hypoglycémie corrigée","Crise convulsive avec déficit post-critique"]},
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
 reg:{g_rea:()=>"« USIC"+L("usic")+" : place disponible pour la VNI. »"},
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
 reg:{g_rea:()=>"« Réanimation"+L("rea")+" prévenue, place disponible. »"},
 rx:{clona:{route:["IV/IO"],r:[1,1.5],mx:1.5,dang:3,src:"fiche eme : 0,015 mg/kg IV lent, adulte 1 mg, obèse jusqu'à 1,5 mg, renouvelable 1 fois à 5 min (RFE SRLF-SFMU 2018)"},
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
  {l:"2e benzodiazépine 5 à 10 min après la 1re si la crise persiste",p:10,na:()=>S.f.benzoStop,t:()=>{const b=benzos();return b.length>=2&&b[1].t-b[0].t>=240&&b[1].t-b[0].t<=600?b[1].t:null},f:"eme"},
  {l:"2e ligne (lévétiracétam…) < 10 min après la 2e benzo",p:15,na:()=>S.f.benzoStop,t:()=>{const b=benzos(),l=line2(1);return b.length>=2&&l.length&&l[0].t-b[1].t<=600?l[0].t:null},f:"eme"},
  {l:"Pas de 3e benzodiazépine",p:5,t:()=>benzos().length<=2?0:null,f:"eme"},{l:"Abord veineux < 10 min",p:5,lim:600,t:()=>first(A("vvp"),A("io")),f:"vvp"},SENIOR],
 bilan:{circ:["Homme 44 ans épileptique, oubli de traitement, crise généralisée depuis 14h20 sans reprise de conscience","Homme 44 ans, première crise, réveillé","Homme 44 ans, syncope convulsivante"],
  amb:["Domicile, compagne présente, accès facile","Lieu public bruyant","Patient violent, sécurité non assurée"],
  les:["État de mal tonico-clonique : 2 benzodiazépines puis lévétiracétam, crise arrêtée, post-critique ; glycémie normale","Crise unique brève","Hypoglycémie convulsivante"]},
 dest:{best:["rea"],ok:["sau"]},tr:15,out:S=>!S.f.seiz&&S.v.spo2>=90?{ok:1,x:"Crise contrôlée, admis en réanimation."}:{ok:0,x:S.f.seiz?"Toujours en crise à l'arrivée.":"Hypoxie à l'arrivée."},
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
   "IV/IO":{r:[0.05,0.05],dang:0.1,src:"fiche ana / SFMU 2016 : bolus titré de 50 µg IV (1 mg dans 20 mL) toutes les 1-2 min, sous scope, chez un patient perfusé, si réfractaire ou instabilité sévère",when(S){if(!S.f.scope)return{lvl:"err",x:"Adrénaline IV seulement sous scope (SFMU 2016)"};if(G("adre").filter(e=>e.route=="IM").length<1&&S.v.pas>=60)return{lvl:"err",x:"IM d'abord ; IV titrée si instabilité sévère (PAS < 60) ou échec (SFMU 2016)"}},fx(S,e){if(e.lvl=="danger"){S.f.tox=S.T;log("evt","Tachycardie à 175/min, PA 230/120, douleur thoracique : surdosage d'adrénaline IV.")}else S.f.pend+=.12}},
   "IVSE":{r:[0.05,0.1],dang:0.5,src:"fiche ana : 0,05-0,1 µg/kg/min",when(S){if(G("adre").filter(e=>e.route=="IM").length<2&&S.v.pas>=60)return{lvl:"err",x:"PSE si réfractaire après 2 IM"}},fx(S){S.f.ivse=1}}}},
  nacl:{r:[300,1200],dang:3000,src:"fiche ana : 20 mL/kg (60 kg : 1 200 mL), dont 5-10 mL/kg dans les 5 premières minutes",fx(S,e){S.f.pend+=.2*Math.min(e.d,1200)/1200}},rl:{r:[300,1200],dang:3000,src:"fiche ana : 20 mL/kg cristalloïdes",fx(S,e){S.f.pend+=.2*Math.min(e.d,1200)/1200}},
  salbu:{r:[5,5],dang:15,src:"table des doses : 5 mg nébulisé sous O2",fx(S){S.f.pendB+=.5}},mpred:{r:[60,60],dang:240,src:"fiche ana : corticoïdes en seconde ligne ; table : 1 mg/kg",when(){return{lvl:"nv",x:"Corticoïdes : pas un traitement d'urgence, efficacité non démontrée (SFMU 2016)"}}}},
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
 reg:{g_ohb:()=>"« Centre hyperbare"+L("ohb")+" : indication d'OHB (coma) ; admission en réa avec caisson une fois stabilisé, on vous attend. »",g_rea:"« Réa prévenue. »"},
 rx:{hydro:{r:[5,5],dang:15,src:"fiche nm_tox_cyanure : 5 g IV en 15 min, 2e dose possible, max 10 g",fx(S,e){if(e.lvl!="danger"&&S.f.hydT==null)S.f.hydT=S.T}},
  nacl:{r:[250,1000],dang:3000,src:"volume non chiffré dans les fiches : remplissage selon la PA"},nad:{r:[0.1,0.3],dang:1.5,src:"fiche re_amines : départ 0,1-0,3 µg/kg/min",fx(S,e){if(e.lvl!="danger")S.f.nadOk=1}}},
 isr:{diff:S=>S.f.E>.6},
 ev(S,h){const V=S.v,f=S.f,o=oxy();if(f.hydT!=null)f.Cn=Math.max(0,f.Cn-1.2*h/900);else f.Cn=Math.min(3,f.Cn+(o=="aa"?.05:.03)*h/60);
  f.CO*=Math.pow(.5,h/60/({aa:300,lun:200,mhc:74,bavu:60,vni:60,"100":60,t:70}[o]));if(!f.iot)f.E=clamp(f.E+.02*h/60,0,1.2);
  V.pas=clamp(120-36*f.Cn+(f.nadOk?12:0),0,140);V.pad=Math.round(V.pas*.6);V.fc=Math.round(clamp(90+30*f.Cn,60,170));
  if(f.E>.8&&!f.iot){to(V,"spo2",55,3,h);once("stridor","err","Stridor : œdème laryngé, l'intubation devient difficile","isr")}else V.spo2=f.iot&&oxy()=="t"?97:f.iot?99:98;
  V.fr=f.iot?(f.fr||14):26;V.gcs=f.iot?3:clamp(Math.round(9+2*(1-Math.min(1,f.Cn))+2*(1-f.CO)),3,14);if(V.pas<45)arrest("aesp","choc cyanhydrique");if(V.spo2<52)arrest("aesp","asphyxie")},
 fix:S=>S.f.hydT!=null,post:S=>{S.f.Cn=.6},
 keys:[{l:"O2 FiO2 maximale < 2 min du contact",p:15,lim:120,t:()=>first(A("o2mhc"),A("bavu"),A("iot")),f:"nm_tox_co"},{l:"Hydroxocobalamine 5 g : début de la perfusion < 15 min (objectif pédagogique ; l'efficacité dépend de la précocité)",p:20,lim:900,t:()=>G1("hydro",1),f:"nm_tox_cyanure"},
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
 reg:{g_mat:()=>"« Maternité de niveau adapté"+L("mat3")+" prévenue, pédiatre informé ; SMUR pédiatrique engagé. »",r_ped:"« SMUR pédiatrique engagé, 25 min. »"},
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
  else if(f.nninsuf!=null){if(f.nnvent!=null){if(S.vx.nn=="mce"&&!(f.nnmce!=null&&S.T-f.nnmce>=45))to(N,"fc",50,20,h);else{to(N,"fc",128,40,h);if(S.T-(S.vx.nn=="mce"?f.nnmce:f.nnvent)>=90){f.breath=S.T;log("ok","Le nouveau-né respire et crie.")}}}else{if(S.T-f.nninsuf<60)to(N,"fc",112,30,h);else to(N,"fc",70,10,h)}N.fr=f.nnvent!=null?30:0}
  else{if(tb>60)to(N,"fc",50,15,h);N.fr=0}
  S.rh2=N.fc<100?"brady":"sinus";
  if(f.nnspo2){const air=tb<=180?60+tb/180*12:tb<=300?72+(tb-180)/120*10:tb<=600?82+(tb-300)/300*8:92;const tg=f.breath||f.nnvent!=null?(f.nnO2?99:air):55;to(N,"spo2",tg,10,h)}},
 keys:[{l:"Kit accouchement et réa néonatale pris au départ",p:5,t:()=>S.bag.acc?0:null,f:"iade_sac_smur"},{l:"Expulsion accompagnée",p:10,t:()=>A("expuls"),f:"ch_accouchement"},
  {l:"NN séché, couvert, bonnet < 30 s",p:10,t:()=>{const b=S.f.bornT,s=A("nnsec");return b!=null&&s!=null&&s-b<=30?s:null},f:"pd_nouveau_ne"},
  {l:"5 insufflations prolongées < 60 s de la naissance",p:20,na:()=>S.vx.nn=="vig",t:()=>{const b=S.f.bornT,s=A("nninsuf");return b!=null&&s!=null&&s-b<=60?s:null},f:"pd_nouveau_ne"},
  {l:"Ventilation à l'air (21 %)",p:5,na:()=>S.vx.nn=="vig",t:()=>A("nninsuf")!=null&&!S.f.nnO2?0:null,f:"pd_nouveau_ne"},{l:"Saturomètre main droite",p:5,t:()=>A("nnspo2"),f:"pd_nouveau_ne"},
  {l:"Ventilation 30/min jusqu'à respiration spontanée",p:5,na:()=>S.vx.nn=="vig",t:()=>A("nnvent"),f:"pd_nouveau_ne"},{l:"Clampage du cordon < 30 s s'il faut réanimer ; ≥ 60 s si vigoureux (ERC 2025 NLS)",p:5,t:()=>{const b=S.f.bornT,s=A("clamp");if(b==null||s==null)return null;return S.vx.nn=="vig"?(s-b>=60?s:null):(s-b<=30?s:null)},f:"pd_nouveau_ne"},{l:"Nouveau-né vigoureux : peau à peau, séché, couvert",p:5,na:()=>S.vx.nn!="vig",t:()=>A("peau"),f:"ch_accouchement"},{l:"FC < 60 après 30 s de ventilation efficace : MCE 3:1",p:8,na:()=>S.vx.nn!="mce",t:()=>{const v=A("nnvent"),m=A("nnmce");return v!=null&&m!=null&&m>=v?m:null},f:"pd_nouveau_ne"},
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
 ecg:"Tachycardie sinusale.",echo:{epoum:"Profil A."},reg:{g_senior:()=>"« Reçu ; SMUR pédiatrique prévenu, réanimation pédiatrique"+L("reaped")+" à discuter. »",r_ped:"« SMUR pédiatrique engagé, 20 min. »",g_rea:"« Réa pédiatrique prévenue. »"},
 rx:{mida:{by:{"Buccale":{r:[5,5],dang:10,src:"fiche pd_convulsion : midazolam buccal 5 mg de 1 à 5 ans"},"IV/IO":{r:[0.15*12,0.2*12],dang:0.5*12,src:"fiche pd_convulsion : 0,15-0,2 mg/kg IV (12 kg : 1,8-2,4 mg)"},"IM":{r:[2.4,2.4],mx:10,dang:6,src:"fiche pd_convulsion : 0,2 mg/kg IM (max 10 mg)"}}},
  diaz:{route:["Intrarectale"],r:[6,6],mx:10,dang:12,src:"fiche pd_convulsion : 0,5 mg/kg intrarectal (max 10 mg) : 12 kg = 6 mg"},
  clona:{no:"Clonazépam : pas de dose enfant dans l'appli (fiche pd_convulsion : midazolam), dose non évaluée",lvl:"nv",dangIf:1,dangX:"dose adulte de la fiche eme (1 mg) chez un enfant de 12 kg"},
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
  {l:"2e benzodiazépine 5 à 10 min après la 1re si la crise persiste",p:10,na:()=>S.f.benzoStop,t:()=>{const b=benzos();return b.length>=2&&b[1].t-b[0].t>=240&&b[1].t-b[0].t<=600?b[1].t:null},f:"pd_convulsion"},
  {l:"2e ligne au poids (lévétiracétam 40-60 mg/kg)",p:15,na:()=>S.f.benzoStop,t:()=>first(G1("leve",1),G1("phb",1)),f:"pd_convulsion"},{l:"Pas de 3e benzodiazépine",p:5,t:()=>benzos().length<=2?0:null,f:"pd_convulsion"},
  {l:"Recherche d'un purpura (peau entièrement examinée)",p:8,t:()=>A("exE"),f:"pd_purpura_enfant"},{l:"Abord veineux ou IO",p:5,t:()=>first(A("vvp"),A("io")),f:"io"},
  {l:"Paracétamol 15 mg/kg (confort)",p:3,t:()=>G1("para",1),f:"pd_poids_doses"},{l:"Avis / SMUR pédiatrique",p:5,t:()=>first(A("r_ped"),A("g_senior")),f:"pd_convulsion"}],
 bilan:{circ:["Garçon 2 ans, 12 kg, fièvre depuis la veille, crise généralisée depuis 16h05","Garçon 2 ans, chute du lit","Garçon 2 ans, malaise sans fièvre"],
  amb:["Domicile, parents présents, très anxieux","Domicile, enfant seul","École, nombreux enfants"],
  les:["État de mal convulsif fébrile : 2 doses de midazolam puis lévétiracétam, crise arrêtée, pas de purpura","Convulsion fébrile simple < 5 min","Méningite avec purpura"]},
 dest:{best:["reaped"],ok:["urgped"]},tr:25,out:S=>!S.f.seiz&&S.v.spo2>=92?{ok:1,x:"Crise contrôlée, réveil progressif, admis en réanimation pédiatrique."}:{ok:0,x:S.f.seiz?"Toujours en crise à l'arrivée.":"Hypoxie à l'arrivée."},
 ideal:[["PLS, O2, chronomètre, glycémie capillaire","pd_convulsion"],["Crise ≥ 5 min sans voie : midazolam buccal 5 mg (1-5 ans) ou diazépam IR 0,5 mg/kg ; avec voie : midazolam 0,15-0,2 mg/kg IV","pd_convulsion"],["2e dose 5-10 min après si crise, jamais plus de 2","pd_convulsion"],["2e ligne : lévétiracétam 40-60 mg/kg en 5 min (ou phénobarbital 20 mg/kg)","pd_convulsion"],["Chercher un purpura, traiter la fièvre pour le confort ; réa pédiatrique si 2e ligne","pd_convulsion"]]},

/* 11 */{id:"brul",n:"Brûlé grave ≈ 36 % SCT",cat:"Trauma",ag:"38 ans",sx:"Homme",kg:80,ter:"Aucun ATCD",
 call:{m:"Homme brûlé par un retour de flamme",c:"Alcool à brûler sur un barbecue il y a 20 min, vêtements enflammés, éteint par un voisin avec un tuyau d'arrosage.",l:"Jardin, Avon",d:12},need:["chaud","iot"],
 scene:{x:"Patient debout, hagard, vêtements brûlés collés, visage brûlé. Barbecue renversé, flammes éteintes.",
  secu:[["Vérifier que le feu est éteint et écarter la bouteille d'alcool",1],["Noter l'heure de la brûlure",1],["Arroser le patient à l'eau froide pendant 30 min",0],["Percer les phlyctènes",0]],
  amb:["Homme 38 ans brûlé par flamme ≈ 36 % dont visage, voix rauque : brûlé grave, centre de brûlés à prévoir","Brûlure de la main","Explosion avec victimes multiples"]},
 v0:{fc:118,pas:124,pad:72,spo2:95,fr:24,etco2:0,temp:36.6,gly:1.4,gcs:15},rh:"sinus",f0:{E:.35,Df:250,pain:9},
 ex:{A:S=>S.f.E>.8&&!S.f.iot?"Stridor, voix éteinte.":"Brûlure du visage, vibrisses brûlées, voix rauque, suies dans la bouche.",B:"FR 24, quelques ronchi.",C:"Tachycardie, TRC 3 s.",D:"GCS 15, très algique (EN 9).",
  E:"Brûlures du 2e degré profond et 3e degré : visage-cou, thorax antérieur, deux membres supérieurs ≈ 36 % (Wallace : tête-cou 9, thorax antérieur 9, membres supérieurs 2 × 9). Brûlure circulaire de l'avant-bras droit.",H:"Voisin : retour de flamme à 18h40 (il y a 20 min), arrosé au tuyau quelques minutes. Pas d'ATCD, pas de traitement. Poids 80 kg."},
 ecg:"Tachycardie sinusale.",echo:{evci:"VCI 1,4 cm.",epoum:"Profil A.",ecoeur:"Normal."},reg:{g_ctb:()=>"« Centre de traitement des brûlés"+L("ctb")+" : place disponible, intubation conseillée avant le transport. »"},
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
  les:["Brûlure 2e profond/3e degré ≈ 36 % : visage, cou, thorax, membres supérieurs ; voix rauque : inhalation ; brûlure circulaire avant-bras","Brûlure superficielle 5 %","Brûlure isolée des mains"]},
 dest:{best:["ctb"],ok:[]},tr:30,out:S=>S.f.iot&&!isArr()?{ok:1,x:"Admis intubé au CTB, remplissage poursuivi."}:{ok:0,x:isArr()?"Arrêt par obstruction des voies aériennes.":"Arrivée non intubée avec œdème laryngé."},
 ideal:[["Arrêter le processus : retirer vêtements et bijoux, refroidir les zones limitées à l'eau tempérée (≤ 20 min, arrêter si T < 36 °C : RFE SFAR 2019)","tr_brulure_grave"],["Évaluer la surface (Wallace, 2e-3e degrés)","tr_brulure_grave"],["Signes d'inhalation, brûlure du visage : intubation précoce avant l'œdème","isr"],["2 VVP en peau saine, Ringer lactate 20 mL/kg la 1re heure","tr_brulure_grave"],["Analgésie titrée (morphine 3 mg, kétamine 0,15-0,3 mg/kg), couverture","tr_brulure_grave"],["Centre de traitement des brûlés","tr_brulure_grave"]]},

/* 12 */{id:"hypo",n:"Hypothermie accidentelle avec ACR",cat:"Environnement",ag:"46 ans",sx:"Homme",kg:70,ter:"Sans domicile, alcoolisation chronique",noRosc:1,
 call:{m:"Homme retrouvé inconscient dans le froid",c:"Trouvé dans un fossé en bord de Seine, −2 °C dehors. Les pompiers constatent un arrêt devant eux et massent.",l:"Berge de Seine, Melun",d:15},need:["lucas","chaud","iot"],
 scene:{x:"Patient sur la berge, vêtements mouillés et gelés, pompiers en RCP. Sol glissant, nuit.",
  secu:[["Éclairage et sol stable (pompiers), éviter de glisser dans l'eau",1],["Mobiliser doucement, horizontal",1],["Arrêter la RCP : il est froid et raide, donc décédé",0],["Frictionner vigoureusement les membres",0]],
  amb:["Homme 46 ans, hypothermie profonde probable, ACR devant les pompiers, RCP en cours : alerte ECLS","Patient décédé, pas de réanimation","Ivresse sur la voie publique"]},
 v0:{fc:0,pas:0,pad:0,spo2:0,fr:0,etco2:4,temp:24.2,gly:.9,gcs:3},rh:"fv",f0:{mce:1},
 ex:{A:"Bouche libre.",B:"Pas de ventilation spontanée.",C:"Pas de pouls. MCE en cours par les pompiers.",D:"GCS 3, pupilles en mydriase peu réactive.",E:"Vêtements mouillés, peau glacée, rigidité musculaire. Thermomètre tympanique : « LO » (illisible).",H:"Pompiers : trouvé à 23h15 sur la berge (submersion possible, vêtements trempés), respiration agonique, arrêt devant eux à 23h20, MCE immédiat. Alcoolisme connu. Poids estimé 70 kg. Score HOPE : âge, sexe, mécanisme (asphyxie ?), durée de RCP, kaliémie, T°."},
 ecg:"Pendant la RCP : analyse sur le scope uniquement.",echo:{ecoeur:"Pas de contraction organisée.",efast:"Pas d'épanchement."},
 reg:{g_ecls:()=>"« Centre ECLS de recours"+L("ecls")+" prévenu : départ dès que possible sous massage mécanique, on vous attend. »",g_rea:"« Pour un ACR hypotherme : ECLS, pas une réa simple. »"},
 rx:{adre:{route:["IV/IO"],r:[1,1],dang:3,src:"fiche nm_hypothermie : T < 30 °C, différer l'adrénaline",when(S){if(S.v.temp<30)return{lvl:"err",x:"T < 30 °C : différer l'adrénaline (fiche nm_hypothermie)"}}},
  amio:{route:["IV/IO"],r:[300,300],dang:600,src:"fiche nm_hypothermie : amiodarone différée si T < 30 °C",when(S){if(S.v.temp<30)return{lvl:"err",x:"T < 30 °C : différer l'amiodarone (fiche nm_hypothermie)"}}},
  g30:{no:"Glycémie normale",lvl:"err"},nacl:{r:[250,500],dang:2000,src:"solutés réchauffés (fiche nm_hypothermie)"}},
 isr:{comaOk:1},
 ev(){},evA(){},onShock(S){if(S.f.nsh>3)once("sh3","err","T < 30 °C : pas plus de 3 chocs, puis différer (fiche nm_hypothermie)","nm_hypothermie")},
 noAuto:1,stopBad:"Hypotherme non réchauffé : on ne déclare pas le décès (fiche nm_hypothermie)",
 keys:[noFlowKey(15),{l:"Température centrale mesurée < 10 min",p:10,lim:600,t:()=>A("temp"),f:"nm_hypothermie"},{l:"Électrodes, analyse < 1 min",p:5,lim:60,t:()=>A("pads"),f:"acr"},
  {l:"Pas plus de 3 chocs",p:10,t:()=>(S.f.nsh||0)>=1&&(S.f.nsh||0)<=3?0:null,f:"nm_hypothermie"},{l:"Ni adrénaline ni amiodarone tant que T < 30 °C",p:10,t:()=>!G("adre").length&&!G("amio").length?0:null,f:"nm_hypothermie"},
  {l:"Voies aériennes + capnographie",p:8,t:()=>first(A("iot"),A("sga")),f:"iade_capno"},{l:"Alerte ECLS < 15 min du contact (objectif pédagogique ; ERC 2025 : alerte précoce et transport direct vers un centre ECLS)",p:15,lim:900,t:()=>A("g_ecls"),f:"nm_hypothermie"},
  {l:"Massage mécanique pour le transport",p:10,t:()=>A("lucas"),f:"nm_hypothermie"},{l:"Déshabiller, isoler",p:5,t:()=>A("couv"),f:"iade_hypothermie"},{l:"Glycémie",p:2,t:()=>A("gly"),f:"nm_hypothermie"},SENIOR],
 bilan:{circ:["Homme 46 ans, sans domicile, trouvé dans le froid humide, ACR devant les pompiers à 23h20, MCE immédiat","Homme 46 ans, ACR non vu, heure inconnue, sans RCP","Homme 46 ans, chute dans l'escalier"],
  amb:["Berge de Seine, nuit, sol glissant, pompiers sur place","Rixe en cours","Domicile chauffé"],
  les:["ACR hypothermique, T centrale 24 °C, FV : 3 chocs inefficaces, RCP continue, intubé","FV sur infarctus, RACS","Asystolie après traumatisme"]},
 dest:{best:["ecls"],ok:[]},tr:25,out:S=>!S.stopped&&S.dest=="ecls"&&S.f.lucas?{ok:1,x:"Arrivé sous massage mécanique : ECMO veino-artérielle, réchauffement, RACS à 30 °C."}:{ok:0,x:S.stopped?"Réanimation arrêtée chez un hypotherme : perte de chance majeure.":S.dest=="ecls"?"Transport en MCE manuel : RCP de mauvaise qualité, équipe exposée.":"Pas d'accès à l'ECLS."},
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
 reg:{g_trauma:()=>"« Trauma center de niveau 1 avec neurochirurgie"+L("tc1")+" prévenu : scanner à l'arrivée, bloc en alerte. »"},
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
  amb:["Homme 19 ans, noyade grade 3 (Szpilman : OAP sans défaillance hémodynamique), O2 puis CPAP","Noyade sans symptôme","ACR"]},
 v0:{fc:124,pas:102,pad:62,spo2:80,fr:34,etco2:0,temp:34.6,gly:1.1,gcs:13},rh:"sinus",f0:{L:1},
 ex:{A:"Mousse rosée, vomissements.",B:"Polypnée 34, crépitants bilatéraux.",C:"Pouls rapide, TRC 3 s.",D:S=>"GCS "+Math.round(S.v.gcs)+", pupilles réactives.",E:"Peau froide, mouillée. Pas de traumatisme (pas de plongeon).",H:"Maître-nageur : vu immobile au fond, sorti après environ 2 min, a toussé et vomi. Pas de plongeon. Amis : pas d'alcool, ATCD de malaise à l'effort il y a 1 an. Poids 70 kg."},
 ecg:"Tachycardie sinusale, QTc 520 ms (QT long).",echo:{epoum:"Lignes B bilatérales prédominant aux bases.",ecoeur:"FEVG conservée.",evci:"VCI 1,5 cm."},
 reg:{g_rea:()=>"« Réanimation"+L("rea")+" prévenue. »"},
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
  les:["Noyade grade 3 (Szpilman) : SpO2 80 % en air, crépitants, lignes B, sans défaillance hémodynamique ; hypothermie 34,6 °C ; QT long à l'ECG","Noyade grade 1 asymptomatique","ACR"]},
 dest:{best:["rea"],ok:[]},tr:15,out:S=>S.v.spo2>=92&&!isArr()?{ok:1,x:"Admis en réanimation, CPAP poursuivie ; bilan cardiologique (QT long)."}:{ok:0,x:"Hypoxémie persistante à l'arrivée."},
 ideal:[["O2 à FiO2 maximale, puis CPAP PEP 5 cmH2O augmentée par paliers de 2-3","nm_noyade"],["IOT si échec ou troubles de conscience, ventilation protectrice","nm_noyade"],["Déshabiller, sécher, couvrir, T° centrale (hypothermie)","nm_hypothermie"],["Chercher la cause : ECG (QT long, Brugada), glycémie","nm_noyade"],["Pas de manœuvre d'expulsion de l'eau","nm_noyade"]]}
];
/* ---------- Compléments des 14 scénarios : objectifs (SoFraSimS 2024, 3-5), message d'ambiance, éléments de bilan, variantes, complications ---------- */
const EXT={
acr:{obj:["1er choc sans délai, analyse puis 2 min de RCP entre 2 chocs (ERC 2025)","Adrénaline et amiodarone après le 3e choc, voies aériennes par étapes et capnographie","Post-RACS : ECG < 10 min, SpO2 94-98 %, EtCO2 35-45, PAM ≥ 65 ; ou FV réfractaire : filière ECPR","Appel du senior dès que la réanimation débute ; bilan structuré au régulateur"],
 br:{h:"07h20",met:"Jour, temps sec"},bk:"heure",use:"g_senior g_cath g_rea g_ecls r_pomp",ux:"ecg12 gly capno prelev ecoeur",
 am:{t:"ACR devant témoin, RCP par l'épouse depuis 8 min",d:"Aucun danger",n:"1 victime en arrêt cardiaque",m:"Équipe SMUR seule, VSAV en route",q:"Pas de renfort médical ; VSAV pour le brancardage"},
 bc:["Homme 58 ans, arrêt non vu, heure inconnue, sans MCE avant notre arrivée","Homme 58 ans, ACR devant témoin à 07h12, MCE débuté à notre arrivée"],
 bx:{t:[S=>S.f.roscT!=null?"RACS : pouls carotidien et radial, GCS 3, pupilles intermédiaires réactives":"Pas de pouls, RCP en cours ; GCS 3"],f:["Pupilles en mydriase bilatérale aréactive"],s:["Abdomen souple","Pas de lésion traumatique"]},
 bh:{t:S=>S.f.roscT!=null?"ACR sur FV, probable SCA ST+ inférieur ; risque vital avéré, stabilisé":"FV réfractaire, candidat ECPR (témoin, no-flow 2 min) ; risque vital avéré instable",f:["Asystolie d'origine respiratoire","Malaise vagal"]},
 tit:S=>S.f.roscT!=null?"ACR récupéré avec ST+":"FV réfractaire, candidat ECPR",vec:{best:["umh"],ok:[]},cx:["fv","hypoPA"],
 msg:["Analyse puis choc, 2 min de MCE sans vérifier le pouls : la qualité du MCE prime sur la vitesse des chocs.","FV réfractaire chez un patient éligible : décider l'ECPR tôt, transport sous massage mécanique.","Après le RACS : ECG 12 dérivations, normoxie, normocapnie, PAM ≥ 65."]},
avp:{obj:["Hémorragie massive d'abord : garrot < 2 min, ceinture pelvienne","Acide tranexamique < 3 h, hypotension permissive (PAS 80-90), lutte contre l'hypothermie","Grade A : pré-alerte et orientation directe vers un trauma center de niveau 1","Bilan au format ATMIST avec le grade"],
 br:{h:"22h55",met:"Nuit, pluie fine"},bk:"heure",fmt:"atmist",night:1,use:"g_senior g_trauma r_heli r_pomp",ux:"efast hb gly ecg12 prelev",
 am:{t:"AVP moto contre VL, motard éjecté, cinétique violente",d:"Circulation, zone balisée par pompiers et gendarmes",n:"1 victime grave (hémorragie, choc)",m:"VSAV et gendarmerie sur place",q:"Pré-alerte trauma center ; hélicoptère selon disponibilité"},
 bc:["Homme 24 ans, chute de moto seul à faible vitesse","Homme 24 ans, motard éjecté à 70 km/h, heure de l'accident non précisée"],
 bx:{t:["Plaie artérielle de cuisse gauche garrottée","Bassin instable, ceinture pelvienne posée","eFAST : épanchement (Morison, Douglas)"],f:["Pneumothorax gauche compressif","Traumatisme crânien grave, GCS 8"],s:["Pupilles égales et réactives","Pas de lésion du rachis visible"]},
 bh:{t:"Choc hémorragique (cuisse, bassin, abdomen) : traumatisé sévère grade A",f:["Traumatisé stable, grade C","Choc neurogénique sur lésion médullaire"]},tit:()=>"Traumatisé sévère grade A, choc hémorragique",
 vec:{best:["umh"],ok:["heli"]},cx:["hypoPA","vomit"],
 vr(S){S.vx.heliKO=rnd()<.5},
 msg:["MARCHE : l'hémostase (garrot, ceinture) remonte la PA, pas le remplissage.","Grade A : niveau 1 direct, sans scanner préalable ; ATMIST avec le grade.","Hélicoptère de nuit : vérifier la disponibilité, ne pas perdre de temps à l'attendre."]},
scavd:{obj:["ECG 12 dérivations < 10 min, puis V3R-V4R et V7-V9 sur un inférieur","Pas de nitrés ni de diurétique sur infarctus du VD ; bolus de 250 mL réévalués","Anticiper FV ou BAV : électrodes posées d'emblée","Alerte salle de cathé en admission directe (< 120 min)"],
 br:{h:"08h45",met:"Jour"},bk:"heure",use:"g_senior g_cath r_pomp",ux:"ecg12 ecgdr gly ecoeur evci prelev",
 am:{t:"Douleur thoracique typique, homme de 62 ans",d:"Aucun danger",n:"1 patient, risque vital potentiel",m:"Équipe SMUR seule",q:"Pas de renfort ; brancardage à l'étage"},
 bc:["Homme 62 ans, douleur thoracique depuis 3 jours","Homme 62 ans, douleur thoracique, heure de début non précisée"],
 bx:{t:["ST+ inférieur DII-DIII-aVF avec extension VD (V4R)","Turgescence jugulaire, poumons libres"],f:["Crépitants bilatéraux","ST+ antérieur étendu"],s:["Abdomen souple","Pas d'œdème des membres inférieurs"]},
 bh:{t:"SCA ST+ inférieur avec extension VD, angioplastie primaire < 120 min",f:["Péricardite aiguë","SCA sans sus-décalage"]},tit:()=>"SCA ST+ inférieur avec extension VD",
 vec:{best:["umh"],ok:[]},cx:["fv","brady"],
 vr(S){S.vx.fvAt=Math.round(420+rnd()*480);S.vx.bav=rnd()<.3},
 msg:["Inférieur = V4R avant les nitrés : extension VD → précharge-dépendant.","Électrodes posées d'emblée : la FV ou le BAV surviennent souvent dans la 1re heure.","Angioplastie < 120 min : salle de cathé directe, pas de fibrinolyse."]},
avc:{gcsNE:1,obj:["Glycémie et heure du dernier moment vu normal d'emblée","Alerte filière AVC sans délai, temps sur place < 20 min","Ni baisse tensionnelle, ni aspirine, ni héparine","Bilan avec heure de début et anticoagulant"],
 br:{h:"09h00",met:"Jour"},bk:"heure ac",use:"g_senior g_avc",ux:"gly ecg12",
 am:{t:"Déficit brutal hémicorps droit avec aphasie",d:"Aucun danger",n:"1 patiente, risque vital potentiel",m:"Équipe SMUR seule",q:"Pas de renfort ; pré-alerte filière AVC"},
 bc:["Femme 71 ans, déficit découvert à 08h45, heure de début inconnue","Femme 71 ans, déficit progressif depuis la veille"],
 bx:{t:["Aphasie globale, hémiplégie droite, déviation du regard vers la gauche, NIHSS ≈ 17"],f:["Hémiplégie gauche","Glasgow 12 : coma"],s:["Auscultation pulmonaire normale","Abdomen souple"]},
 bh:{t:"AVC ischémique probable, occlusion proximale gauche, dans les délais",f:["Crise convulsive avec déficit post-critique","Hypoglycémie"]},tit:()=>"Alerte AVC dans les délais",
 vec:{best:["umh"],ok:[]},cx:["vomit"],
 msg:["L'heure du dernier moment vu normal est la donnée n° 1 du bilan.","Un AVC n'est pas un patient à « stabiliser » : < 20 min sur place, imagerie le plus tôt possible.","Pas d'antihypertenseur sous 220/120 sans thrombolyse."]},
oap:{obj:["CPAP précoce, demi-assise","Nitrés en bolus répétés tant que PAS > 110","Chercher le déclencheur (ECG, échographie)","Jamais de remplissage"],
 br:{h:"03h20",met:"Nuit"},bk:"",use:"g_senior g_rea",ux:"ecg12 epoum ecoeur gly prelev",
 am:{t:"Détresse respiratoire aiguë, tableau d'OAP",d:"Aucun danger",n:"1 patiente, risque vital avéré",m:"Équipe SMUR seule",q:"Pas de renfort"},
 bc:["Femme 78 ans, dyspnée progressive depuis 8 jours avec fièvre","Femme 78 ans, dyspnée brutale, sans antécédent"],
 bx:{t:["Crépitants jusqu'aux sommets, lignes B diffuses","PA 212/112 à l'arrivée"],f:["Sibilants isolés, silence auscultatoire","Fièvre à 39 °C"],s:["Pas de déficit neurologique","Abdomen souple"]},
 bh:{t:"OAP hypertensif (insuffisance cardiaque à FEVG préservée)",f:["Pneumopathie hypoxémiante","Embolie pulmonaire"]},tit:()=>"OAP hypertensif sous CPAP",
 vec:{best:["umh"],ok:[]},cx:["desat","vomit"],
 msg:["CPAP + nitrés en bolus = 2 piliers ; le diurétique vient après.","Pas de morphine en routine, jamais de remplissage."]},
eme:{obj:["Chronométrer : glycémie, O2, PLS","Benzodiazépine n° 1 < 5 min, 2e à 5 min si la crise persiste, jamais de 3e","2e ligne si persistance, puis réanimation","Appel du senior/réa dès la 2e ligne"],
 br:{h:"14h35",met:"Jour"},bk:"heure",use:"g_senior g_rea",ux:"gly ecg12 prelev temp",
 am:{t:"Crise généralisée en cours depuis 10 min",d:"Aucun danger",n:"1 patient, risque vital avéré",m:"Équipe SMUR seule",q:"Pas de renfort"},
 bc:["Homme 44 ans, première crise, sans antécédent","Homme 44 ans épileptique, crise depuis une heure inconnue"],
 bx:{t:[S=>S.f.seiz?"Crise tonico-clonique généralisée en cours":"Crise arrêtée, post-critique, pas de déficit focal"],f:["Déficit hémicorporel gauche","Purpura des membres inférieurs"],s:["Abdomen souple","Pas de souffle cardiaque"]},
 bh:{t:"État de mal tonico-clonique sur arrêt du traitement",f:["Syncope convulsivante","Hypoglycémie"]},tit:S=>S.f.seiz?"État de mal épileptique en cours":"État de mal épileptique contrôlé",
 vec:{best:["umh"],ok:[]},cx:["seiz","vomit"],
 vr(S){S.vx.benzoP=[.45,.25]},
 msg:["2 benzodiazépines au maximum ; la 3e déprime la respiration sans arrêter la crise.","Si la crise persiste après 2 benzodiazépines : 2e ligne et appel réa."]},
ana:{obj:["Adrénaline IM 0,01 mg/kg < 5 min, à répéter à 5 min","Remplissage 20 mL/kg, décubitus jambes surélevées","IV titrée (50 µg) seulement sous scope, perfusé, si instabilité sévère ou échec","Surveillance hospitalière prolongée"],
 br:{h:"16h10",met:"Jour, été"},bk:"",use:"g_senior g_rea",ux:"ecg12 evci ecoeur gly",
 am:{t:"Choc anaphylactique après piqûre de guêpe",d:"Guêpier à proximité : équipe éloignée",n:"1 patiente, risque vital avéré",m:"Équipe SMUR seule",q:"Pas de renfort"},
 bc:["Femme 34 ans, malaise à l'effort sans contexte allergique","Femme 34 ans, piqûre de guêpe, heure non précisée"],
 bx:{t:["Urticaire généralisée, œdème des lèvres","Bronchospasme (sibilants diffus)","Choc : PAS 73 à l'arrivée"],f:["Stridor, œdème laryngé obstructif","Bradycardie"],s:["Pas de déficit neurologique","Abdomen souple"]},
 bh:{t:"Anaphylaxie grade III (choc, bronchospasme)",f:["Œdème de Quincke bradykinique","Malaise vagal"]},tit:()=>"Choc anaphylactique",
 vec:{best:["umh"],ok:[]},cx:["hypoPA"],
 vr(S){S.vx.bb=rnd()<.25;if(S.vx.bb)S.vx.terX="sous bisoprolol (HTA)"},
 exV:{H:S=>S.vx.bb?"Mari : piqûre de guêpe il y a 10 min. Allergie connue aux hyménoptères, stylo d'adrénaline périmé. Asthme léger. HTA traitée par bisoprolol (bêtabloquant). Poids 60 kg.":null},
 rxAdd:{gluc:{r:[1,2],src:"fiche ana : glucagon 1-2 mg IV lente toutes les 5 min si bêtabloquant et réfractaire",when(S){if(!S.vx.bb)return{lvl:"err",x:"Pas de bêtabloquant : pas d'indication du glucagon"}},fx(S,e){if(e.lvl!="danger")S.f.pend+=.4}}},
 keysAdd:[{l:"Sous bêtabloquant et réfractaire : glucagon 1-2 mg IV",p:8,na:()=>!S.vx.bb,t:()=>G1("gluc",1),f:"ana"}],
 onGive(S,k,e){if(S.vx.bb&&k=="adre")S.f.pend*=.5},
 msg:["Adrénaline IM sans délai : c'est le seul traitement qui change le pronostic.","IV titrée 50 µg seulement sous scope chez un patient perfusé ; jamais 1 mg IV hors ACR.","Sous bêtabloquant et réfractaire : glucagon (fiche ana)."]},
feu:{obj:["Ne pas entrer dans les fumées ; compter les victimes","O2 à FiO2 maximale sans se fier à la SpO2","Hydroxocobalamine 5 g sans délai si coma ou choc","Intubation précoce sur signes d'inhalation ; avis hyperbare"],
 br:{h:"21h10",met:"Nuit"},bk:"",use:"g_senior g_ohb g_rea r_pomp",ux:"spco ecg12 gly prelev capno",
 am:{t:"Incendie de chambre, 1 victime sortie par les pompiers",d:"Feu en cours d'extinction, fumées",n:"1 victime grave, autres victimes à rechercher",m:"Pompiers (FPT, VSAV) sur place",q:"Pas de renfort médical pour l'instant ; recherche d'autres victimes"},
 bc:["Homme 52 ans, brûlure par flamme en extérieur","Homme 52 ans, intoxication aux fumées, durée d'exposition inconnue"],
 bx:{t:["Suies dans la bouche, voix rauque : inhalation","Coma GCS 9 et choc à l'arrivée"],f:["Brûlures cutanées étendues","Mydriase bilatérale aréactive"],s:["Abdomen souple","Pas de déformation des membres"]},
 bh:{t:"Intoxication par les fumées : CO et cyanures, inhalation",f:["Intoxication médicamenteuse","Traumatisme crânien"]},tit:()=>"Intoxication grave par les fumées d'incendie",
 vec:{best:["umh"],ok:[]},cx:["hypoPA","desat"],
 msg:["Victime de fumées dans le coma ou en choc = cyanure jusqu'à preuve du contraire : hydroxocobalamine sans attendre.","La SpO2 est faussement normale sous CO : CO-oxymètre."]},
acc:{obj:["Préparer : pièce chaude, matériel de réanimation néonatale","Nouveau-né qui ne respire pas : 5 insufflations à l'AIR dans la 1re minute","MCE seulement si FC < 60 après 30 s de ventilation efficace","Ocytocine juste après la naissance ; surveiller le saignement"],
 br:{h:"05h50",met:"Nuit, hiver"},bk:"",use:"g_senior g_mat r_ped",ux:"gly temp",obs:1,
 am:{t:"Accouchement imminent, tête à la vulve",d:"Aucun danger, pièce froide",n:"2 patients : mère et nouveau-né à naître",m:"Équipe SMUR seule",q:"SMUR pédiatrique et maternité à prévenir"},
 bc:["Femme 31 ans, menace d'accouchement prématuré à 30 SA","Femme 31 ans, accouchement à domicile, terme non précisé"],
 bx:{t:[S=>S.vx.nn=="vig"?"Nouveau-né vigoureux : crie, tonique, rose":S.f.breath?"Nouveau-né réanimé au masque, respire et crie":"Nouveau-né en apnée, ventilation en cours"],f:["Nouveau-né prématuré de 30 SA","Placenta non délivré, hémorragie de 1 500 mL"],s:["Abdomen maternel souple","Pas d'œdème des membres inférieurs"]},
 bh:{t:"Accouchement inopiné à terme à domicile",f:["Menace d'accouchement prématuré","Hémorragie de la délivrance grave"]},tit:()=>"Accouchement inopiné à domicile, mère et nouveau-né",
 vec:{best:["umh"],ok:[]},cx:["hpp","nnhypo"],
 vr(S){const r=rnd();S.vx.nn=r<.3?"vig":r<.75?"apn":"mce"},
 msg:["Ventiler à l'air d'abord : c'est la ventilation qui fait remonter la FC du nouveau-né.","Nouveau-né vigoureux : clampage retardé ≥ 60 s et peau à peau.","Ocytocine juste après la naissance : prévention de l'HPP."]},
eped:{obj:["Benzodiazépine au poids < 5 min, 2e dose si la crise persiste, jamais plus de 2","Glycémie, O2, recherche d'un purpura","2e ligne au poids si persistance","SMUR et réanimation pédiatriques"],
 br:{h:"16h12",met:"Jour"},bk:"",use:"g_senior g_rea r_ped",ux:"gly temp",ped:1,
 am:{t:"Enfant de 2 ans en crise généralisée fébrile",d:"Aucun danger",n:"1 enfant, risque vital avéré",m:"Équipe SMUR seule",q:"SMUR pédiatrique à prévenir"},
 bc:["Garçon 2 ans, chute du lit","Garçon 2 ans, convulsion, heure de début non précisée"],
 bx:{t:[S=>S.f.seiz?"Crise généralisée en cours":"Crise arrêtée, post-critique","Pas de purpura (peau entièrement examinée), fièvre 39,6 °C"],f:["Purpura extensif","Fontanelle bombée"],s:["Abdomen souple","Tympans non examinés"]},
 bh:{t:"État de mal convulsif fébrile",f:["Convulsion fébrile simple","Méningite avec purpura"]},tit:S=>S.f.seiz?"État de mal convulsif de l'enfant en cours":"État de mal convulsif de l'enfant contrôlé",
 vec:{best:["umh"],ok:[]},cx:["seiz","desat"],
 vr(S){S.vx.benzoP=[.6,.4]},
 msg:["Doses au poids réel ; jamais de dose adulte.","Une 2e benzodiazépine seulement si la crise persiste à 5 min."]},
brul:{obj:["Arrêter le processus, refroidir les zones limitées sans refroidir le patient","Surface (Wallace) et profondeur ; Ringer lactate 20 mL/kg la 1re heure","Intubation précoce sur brûlure du visage et voix rauque","Centre de traitement des brûlés"],
 br:{h:"19h00",met:"Jour, été"},bk:"heure",use:"g_senior g_ctb g_rea",ux:"gly temp ecg12 prelev",
 am:{t:"Brûlure par retour de flamme, feu éteint",d:"Feu éteint, bouteille d'alcool écartée",n:"1 victime grave",m:"Équipe SMUR seule",q:"Pas de renfort ; centre de brûlés à prévoir"},
 bc:["Homme 38 ans, incendie en espace clos","Homme 38 ans, brûlure par flamme, heure non précisée"],
 bx:{t:["Brûlures 2e profond et 3e degré ≈ 36 % : visage-cou, thorax antérieur, 2 membres supérieurs","Voix rauque, vibrisses brûlées : inhalation","Brûlure circulaire de l'avant-bras droit"],f:["Brûlures ≈ 60 %","Brûlures superficielles du 1er degré"],s:["Abdomen souple","Pas de déficit neurologique"]},
 bh:{t:"Brûlé grave ≈ 36 % avec inhalation",f:["Brûlé léger","Intoxication aux fumées en espace clos"]},tit:()=>"Brûlé grave ≈ 36 % avec atteinte des voies aériennes",
 vec:{best:["umh"],ok:["heli"]},cx:["hypoPA"],
 msg:["Visage brûlé + voix rauque : intuber tôt, avant l'œdème.","20 mL/kg de Ringer lactate la 1re heure ; refroidir sans refroidir le patient."]},
hypo:{obj:["Ne jamais déclarer décédé un hypotherme non réchauffé","T < 30 °C : jusqu'à 3 chocs, puis différer chocs, adrénaline, amiodarone","Massage mécanique pour le transport","Alerte précoce et transport direct vers un centre ECLS"],
 br:{h:"23h30",met:"Nuit, −2 °C"},bk:"heure",night:1,use:"g_senior g_ecls r_pomp",ux:"temp gly capno",
 am:{t:"ACR hypothermique devant les pompiers",d:"Berge de Seine, sol glissant, nuit",n:"1 victime en arrêt cardiaque",m:"VSAV sur place, RCP en cours",q:"Alerte ECLS ; pas d'autre renfort"},
 bc:["Homme 46 ans, ACR non vu, heure inconnue, sans RCP","Homme 46 ans, chute dans l'escalier"],
 bx:{t:["T° centrale ≈ 24 °C","FV, RCP continue"],f:["Rigidité cadavérique, lividités","Asystolie d'emblée"],s:["Abdomen souple","Pas de plaie"]},
 bh:{t:"ACR hypothermique (T° < 28 °C), candidat ECLS",f:["ACR sur infarctus","ACR traumatique"]},tit:()=>"ACR hypothermique, candidat ECLS",
 vec:{best:["umh"],ok:[]},cx:[],
 msg:["Pas mort tant que pas chaud et mort : RCP continue, massage mécanique, ECLS.","Au-dessous de 30 °C : 3 chocs au maximum, pas d'adrénaline."]},
tc:{obj:["Oxygénation et restriction du rachis immédiates","IOT en séquence rapide (GCS ≤ 8) avec PAS > 110 et EtCO2 30-35","Osmothérapie sur mydriase","Trauma center de niveau 1 avec neurochirurgie"],
 br:{h:"10h10",met:"Jour"},bk:"heure ac",fmt:"atmist",use:"g_senior g_trauma g_rea",ux:"gly efast hb capno prelev",
 am:{t:"Chute de 5 m d'un échafaudage, coma",d:"Engins arrêtés, zone sécurisée",n:"1 victime grave",m:"Équipe SMUR et collègues",q:"Pas de renfort ; pré-alerte neurochirurgie"},
 bc:["Homme 33 ans, chute de sa hauteur","Homme 33 ans, chute d'un échafaudage, heure non précisée"],
 bx:{t:["GCS 7 (Y1 V2 M4), mydriase gauche aréactive","Otorragie gauche, plaie du scalp"],f:["Pupilles égales et réactives","Déficit des 4 membres"],s:["Abdomen souple","Bassin stable"]},
 bh:{t:"Traumatisme crânien grave isolé avec signe d'engagement",f:["Polytraumatisme en choc hémorragique","Traumatisme crânien léger"]},tit:()=>"Traumatisme crânien grave avec mydriase",
 vec:{best:["umh"],ok:["heli"]},cx:["desat","hypoPA"],
 msg:["Ni hypoxie ni hypotension : PAS > 110, SpO2 ≥ 90, EtCO2 30-35.","Mydriase : mannitol, et le bloc le plus vite possible."]},
noy:{obj:["O2 à FiO2 maximale puis CPAP par paliers","Réchauffer : déshabiller, sécher, couvrir","Chercher la cause : ECG (QT long), glycémie","Pas de manœuvre d'expulsion de l'eau"],
 br:{h:"15h30",met:"Jour"},bk:"",use:"g_senior g_rea r_pomp",ux:"ecg12 gly temp epoum",
 am:{t:"Noyade en piscine, victime sortie de l'eau",d:"Sol glissant ; bassin évacué",n:"1 victime, détresse respiratoire",m:"Maître-nageur et VSAV sur place",q:"Pas de renfort"},
 bc:["Homme 19 ans, plongeon en eau peu profonde","Homme 19 ans, noyade, durée d'immersion inconnue"],
 bx:{t:["Crépitants bilatéraux, lignes B","Hypothermie 34,6 °C"],f:["Déficit des 4 membres (plongeon)","Choc, PAS 70"],s:["Abdomen souple","Pupilles réactives"]},
 bh:{t:"Noyade grade 3 de Szpilman, QT long à explorer",f:["Noyade grade 6 (ACR)","Traumatisme médullaire"]},tit:()=>"Noyade grade 3 de Szpilman",
 vec:{best:["umh"],ok:[]},cx:["desat","vomit"],
 msg:["Noyade = hypoxie : oxygéner, CPAP, pas d'expulsion de l'eau.","Noyade d'un nageur : chercher la cause (QT long, Brugada)."]}
};
/* ---------- NOUVEAUX SCÉNARIOS : SMUR primaires (HPP, purpura fulminans, tricycliques) et transferts (TIH) ---------- */
const ocyCum=S=>G("ocyto").filter(e=>e.route!="Perfusion").reduce((a,e)=>a+e.d,0);
const ocyW=(S,d,route)=>{if(route!="Perfusion"&&ocyCum(S)+d>40)return{lvl:"err",x:"Dose cumulée d'ocytocine > 40 UI (fiche ch_hpp)"}};
const SCN=[
/* 15 */{id:"hpp",n:"Hémorragie du post-partum à domicile",cat:"Obstétrique",ag:"29 ans",sx:"Femme",kg:65,ter:"G2P2, grossesse suivie, pas d'ATCD, pas de traitement, pas d'allergie",obs:1,
 call:{m:"Femme qui saigne beaucoup après avoir accouché",c:"Accouchement rapide à domicile à 06h05, avant l'arrivée des secours ; bébé qui crie. Placenta sorti à 06h20. « Elle saigne beaucoup, elle est blanche. » VSAV sur place.",l:"Maison, Combs-la-Ville",d:12},need:["chaud","io"],
 scene:{x:"Patiente allongée sur le lit, draps imbibés de sang, pâle. Le nouveau-né est contre son père, rose, il crie. Pompiers sur place.",
  secu:[["Nouveau-né au chaud, peau à peau avec son père",1],["Patiente à plat, sac de recueil gradué sous elle",1],["Asseoir la patiente pour la descendre à pied",0],["Attendre la maternité pour agir",0]],
  amb:["Hémorragie du post-partum à domicile, femme 29 ans, pertes ≈ 900 mL, choc débutant","Saignement normal après l'accouchement","Accouchement en cours"]},
 v0:{fc:118,pas:98,pad:58,spo2:98,fr:22,etco2:0,temp:36.4,gly:1.05,gcs:15},rh:"sinus",f0:{B:900,born:-1},
 ex:{A:"Libres.",B:"FR 22, auscultation normale.",C:S=>(S.f.massut?"Utérus massé, plus ferme ; ":"Utérus mou, haut, au-dessus de l'ombilic ; ")+"saignement vulvaire "+(S.f.Bs>30?"abondant et continu":"qui diminue")+". Pouls rapide, TRC 3 s, pâleur.",D:"Consciente, anxieuse, GCS 15.",
  E:"Pas de déchirure périnéale importante. Placenta complet dans une bassine (montré par les pompiers). Peau froide.",H:"Conjoint : 2e accouchement, grossesse suivie, pas d'ATCD, pas de traitement, pas d'allergie. Naissance à 06h05, placenta à 06h20. Pertes estimées par les pompiers : 900 mL. Poids 65 kg."},
 ecg:"Tachycardie sinusale, pas d'anomalie de repolarisation.",hb:S=>"Hb "+fr(clamp(12.5-(S.f.B-500)/320-(S.f.cryst||0)/1100,4,14),1)+" g/dL",
 echo:{efast:"Pas d'épanchement péritonéal.",evci:"VCI < 1 cm, collabée.",ecoeur:"VG hyperkinétique, petites cavités."},
 reg:{g_mat:()=>"« Maternité de niveau adapté"+L("mat3")+" prévenue : obstétricien, anesthésiste et dépôt de sang en alerte. »"},
 rx:{ocyto:{by:{"IV/IO":{r:[5,10],dang:40,src:"fiche ch_hpp : ocytocine 5 à 10 UI IV lente ou IM, puis 5 à 10 UI/h pendant 2 h ; dose cumulée max 40 UI",when:ocyW,fx(S,e){if(e.lvl!="danger"&&S.f.ocyT==null)S.f.ocyT=S.T}},
   "IM":{r:[5,10],dang:40,src:"fiche ch_hpp : 5 à 10 UI IM si pas de voie",when:ocyW,fx(S,e){if(e.lvl!="danger"&&S.f.ocyT==null)S.f.ocyT=S.T}},
   "Perfusion":{r:[5,10],dang:40,src:"fiche ch_hpp : perfusion de 5 à 10 UI/h pendant 2 h après la dose initiale",when(S){if(S.f.ocyT==null)return{lvl:"err",x:"Perfusion d'entretien après une dose initiale (fiche ch_hpp)"}}}}},
  txa:{r:[1,1],dang:3,src:"fiche ch_hpp : acide tranexamique 1 g IV en 10-20 min dans les 3 h ; 2e g si persistance à 30 min",fx(S,e){if(e.lvl!="danger"&&S.f.txaT==null)S.f.txaT=S.T}},
  nacl:{r:[250,1000],dang:3000,src:"fiche ch_hpp : remplissage (volume non chiffré par la fiche), transfusion à l'arrivée",fx(S,e){S.f.cryst=(S.f.cryst||0)+e.d}},
  ca:{r:[1,1],dang:3,src:"fiche ch_hpp : calcium 1 g IV"},
  morph:{no:"Pas d'indication : la douleur n'est pas le problème, la patiente saigne",lvl:"err"}},
 isr:{no:"Patiente consciente sans détresse respiratoire : pas d'indication d'IOT ; collapsus à l'induction"},
 ev(S,h){const V=S.v,f=S.f;let r=60;const oc=f.ocyT!=null&&S.T-f.ocyT>60;if(f.massut)r*=.6;if(oc)r*=S.vx.resp?.12:.5;if(f.txaT!=null&&S.T-f.txaT>120)r*=.7;if(oc&&!S.vx.resp&&S.T-f.ocyT>1200)r*=.8;
  f.Bs=r;f.B+=r*h/60;const fill=Math.min(15,(f.cryst||0)/60);
  V.pas=clamp(124-(f.B-600)/28+fill,0,140);V.pad=Math.round(V.pas*.6);V.fc=Math.round(clamp(80+(f.B-600)/18-fill/2,70,165));
  to(V,"spo2",O2({aa:97,lun:98,mhc:99,bavu:99,vni:99,"100":100,t:97})-(V.pas<60?5:0),5,h);V.fr=V.pas<70?30:22;if(!f.couv)V.temp-=.02*h/60;V.gcs=V.pas<60?13:15;
  if(V.pas<35)arrest("aesp","choc hémorragique (HPP)")},
 keys:[{l:"Massage utérin, sac de recueil gradué, heure notée < 3 min (objectif pédagogique)",p:10,lim:180,t:()=>A("massut"),f:"ch_hpp"},
  {l:"Ocytocine 5-10 UI < 5 min du contact (objectif pédagogique ; fiche ch_hpp : sans délai)",p:15,lim:300,t:()=>G1("ocyto",1),f:"ch_hpp"},
  {l:"2 voies veineuses de bon calibre (ou IO)",p:8,t:()=>An("vvp")+An("io")>=2?[...(S.done.vvp||[]),...(S.done.io||[])].sort((a,b)=>a-b)[1]:null,f:"ch_hpp"},
  {l:"Acide tranexamique 1 g IV (fiche ch_hpp : dans les 3 h)",p:12,lim:1200,t:()=>G1("txa",1),f:"ch_hpp"},
  {l:"Perfusion d'entretien d'ocytocine 5-10 UI/h",p:5,t:()=>{const g=G("ocyto",1).find(e=>e.route=="Perfusion");return g?g.t:null},f:"ch_hpp"},
  {l:"HémoCue",p:5,t:()=>A("hb"),f:"ch_hpp"},{l:"Scope < 3 min",p:4,lim:180,t:()=>A("scope")},{l:"Lutte contre l'hypothermie",p:5,t:()=>A("couv"),f:"ch_hpp"},
  {l:"Alerte de la maternité adaptée (obstétricien, anesthésiste, dépôt de sang)",p:8,t:()=>A("g_mat"),f:"ch_hpp"},SENIOR],
 dest:{best:["mat3"],ok:[]},tr:20,out:S=>!isArr()&&S.v.pas>=80?{ok:1,x:"Admise en salle de naissance : révision utérine, sulprostone, hémostase obtenue."}:{ok:0,x:"Choc hémorragique persistant à l'arrivée."},
 ideal:[["Heure notée, sac de recueil gradué, massage utérin","ch_hpp"],["Ocytocine 5-10 UI IV lente ou IM sans délai, puis perfusion 5-10 UI/h (max 40 UI cumulées)","ch_hpp"],["2 voies de bon calibre, acide tranexamique 1 g en 10-20 min dans les 3 h","ch_hpp"],["Remplissage, réchauffement, HémoCue ; calcium 1 g","ch_hpp"],["Alerte d'une maternité avec plateau adapté (bloc, transfusion, radiologie interventionnelle)","ch_hpp"]],
 obj:["Quantifier (sac gradué) et masser l'utérus","Ocytocine sans délai puis perfusion d'entretien","Acide tranexamique 1 g dans les 3 h, 2 voies, réchauffement","Maternité adaptée prévenue"],
 br:{h:"06h40",met:"Aube, hiver"},bk:"heure",use:"g_senior g_mat r_pomp",ux:"hb gly prelev ecg12",
 am:{t:"Hémorragie du post-partum à domicile, nouveau-né bien",d:"Aucun danger",n:"2 patients : mère en choc débutant, nouveau-né qui va bien",m:"VSAV sur place",q:"Pas de renfort médical ; maternité adaptée à prévenir"},
 bc:["Femme 29 ans, saignement au 3e trimestre de grossesse","Femme 29 ans, accouchement à domicile, heure non précisée"],
 bx:{t:["Utérus mou, saignement vulvaire actif (atonie)","Pertes ≈ 900 mL à notre arrivée, quantifiées au sac"],f:["Placenta non délivré","Déchirure périnéale complète"],s:["Auscultation pulmonaire normale","Pas de déficit neurologique"]},
 bh:{t:S=>"Hémorragie du post-partum par atonie utérine"+(S.f.B>=1000?", grave (≥ 1 000 mL)":""),f:["Hématome rétroplacentaire","Rupture utérine"]},tit:()=>"Hémorragie du post-partum",
 vec:{best:["umh"],ok:[]},cx:["hypoPA"],vr(S){S.vx.resp=rnd()<.65},
 msg:["HPP : chaque minute compte ; on quantifie au sac, on ne devine pas.","Ocytocine puis acide tranexamique dans les 3 h ; la PA chute tard chez la jeune femme."]},

/* 16 */{id:"pf",n:"Purpura fulminans de l'enfant",cat:"Pédiatrie",ag:"4 ans",sx:"Fille",kg:16,ter:"Aucun ATCD, vaccins à jour, pas d'allergie",ped:1,
 call:{m:"Enfant de 4 ans fébrile avec des taches sur les jambes",c:"Fièvre à 40 °C depuis 6 h, très fatiguée, « des petites taches violettes qui s'étendent sur les jambes ». Mère seule avec ses 2 enfants.",l:"Appartement, Moissy-Cramayel",d:10},need:["ped","io"],
 scene:{x:"Enfant allongée sur le canapé, geignarde, marbrée ; taches purpuriques des membres inférieurs et du tronc, certaines > 3 mm. Mère paniquée, frère de 7 ans présent.",
  secu:[["Masque chirurgical pour l'équipe (précautions gouttelettes)",1],["Lister les contacts proches (mère, frère) pour la prophylaxie",1],["Attendre l'hémoculture avant tout traitement",0],["Faire marcher l'enfant jusqu'à l'UMH",0]],
  amb:["Fille 4 ans, purpura fébrile extensif avec choc : purpura fulminans","Varicelle surinfectée","Enfant en arrêt cardiaque"]},
 v0:{fc:172,pas:80,pad:42,spo2:94,fr:36,etco2:0,temp:39.9,gly:.92,gcs:13},rh:"sinus",f0:{Sp:1},
 ex:{A:"Libres.",B:"FR 36, pas de signe de lutte, auscultation normale.",C:S=>"Pouls filant, TRC "+(S.f.Sp>1.05?"5":"3")+" s, extrémités froides, marbrures des genoux.",D:S=>"GCS "+Math.round(S.v.gcs)+", geignarde ; nuque souple.",
  E:S=>"Purpura extensif : éléments nécrotiques > 3 mm aux membres inférieurs et au tronc"+(S.f.abxT!=null?", entourés au feutre.":", qui s'étendent sous nos yeux.")+" 39,9 °C.",H:"Mère : fièvre depuis 6 h, vomissements, taches depuis 1 h. Pas d'ATCD, vaccins à jour, pas d'allergie. Poids 16 kg (carnet, il y a 1 mois)."},
 ecg:"Tachycardie sinusale.",echo:{ecoeur:"Cœur hyperkinétique, petites cavités.",evci:"VCI collabée.",epoum:"Profil A."},
 reg:{r_ped:"« SMUR pédiatrique engagé, jonction possible en route. »",g_rea:()=>"« Réanimation pédiatrique"+L("reaped")+" prévenue, on vous attend. »",g_senior:()=>"« Reçu ; je préviens la réanimation pédiatrique"+L("reaped")+" et l'ARS. »"},
 rx:{ceftri:{by:{"IV/IO":{r:[800,800],mx:1000,src:"fiches ih_purpura, pd_purpura_enfant : ceftriaxone 50 mg/kg (max 1 g) IV, sinon IM ; 16 kg = 800 mg",fx(S,e){if(e.lvl!="danger"&&S.f.abxT==null)S.f.abxT=S.T}},
   "IM":{r:[800,800],mx:1000,src:"fiche pd_purpura_enfant : 50 mg/kg IM si pas de voie (max 1 g)",fx(S,e){if(e.lvl!="danger"&&S.f.abxT==null)S.f.abxT=S.T}}}},
  nacl:{r:[160,320],src:"fiches pd_purpura_enfant, pd_choc_septique : bolus de 10 à 20 mL/kg (16 kg : 160-320 mL), réévalués",when(S){if(vol(["nacl","rl"])>960)return{lvl:"err",x:"Au-delà de 60 mL/kg : amines (fiche pd_choc_septique)"}},fx(S,e){S.f.fill=(S.f.fill||0)+e.d}},
  adre:{by:{"IVSE":{r:[0.05,0.1],src:"fiche pd_choc_septique : adrénaline 0,05-0,1 µg/kg/min sur VVP ou IO",when(S){if(vol(["nacl","rl"])<640)return{lvl:"err",x:"Amines si le choc persiste après 40-60 mL/kg (fiche pd_choc_septique)"}},fx(S,e){if(e.lvl!="danger")S.f.amin=S.T}}}},
  g10:{r:[32,32],src:"fiche pd_choc_septique : G10 % 2 mL/kg si hypoglycémie",when(S){if(S.v.gly>=.6)return{lvl:"err",x:"Glycémie normale : pas de glucose"}},fx(S,e){if(e.lvl!="danger")S.v.gly=1.1}},
  para:{r:[240,240],dang:480,src:"table des doses : paracétamol 15 mg/kg IV (10-50 kg)"}},
 isr:{no:"Pas d'indication d'IOT (GCS 13, pas de détresse respiratoire) ; collapsus à l'induction"},
 ev(S,h){const V=S.v,f=S.f;const abx=f.abxT!=null&&S.T-f.abxT>300;f.Sp=clamp(f.Sp+(abx?.002:.012)*h/60-(f.amin&&S.T-f.amin>60?.02*h/60:0),.3,2);const fl=Math.min(.6,(f.fill||0)/800);
  V.pas=clamp(108-30*f.Sp+30*fl,30,115);V.pad=Math.round(V.pas*.55);V.fc=Math.round(clamp(120+50*f.Sp-25*fl,100,200));
  to(V,"spo2",O2({aa:94,lun:96,mhc:98,bavu:98,vni:98,"100":100,t:97}),5,h);V.fr=Math.round(26+10*f.Sp);V.gcs=f.Sp>1.4||V.gly<.5?10:13;if(V.pas<38)arrest("aesp","choc septique réfractaire")},
 keys:[{l:"Ceftriaxone 50 mg/kg < 10 min du contact (objectif pédagogique ; fiches : immédiate, avant tout examen)",p:20,lim:600,t:()=>G1("ceftri",1),f:"pd_purpura_enfant"},
  {l:"Enfant déshabillé, purpura examiné",p:5,lim:300,t:()=>A("exE"),f:"pd_purpura_enfant"},
  {l:"Abord vasculaire < 5 min : IO si échec de la VVP (fiche pd_choc_septique)",p:10,lim:300,t:()=>first(A("vvp"),A("io")),f:"io"},
  {l:"Remplissage en bolus de 10-20 mL/kg (≥ 20 mL/kg sur place)",p:12,t:()=>volT(["nacl","rl"],320),f:"pd_choc_septique"},
  {l:"Glycémie capillaire",p:5,lim:600,t:()=>A("gly"),f:"pd_choc_septique"},{l:"Hypoglycémie : G10 % 2 mL/kg",p:6,na:()=>!S.vx.hypo,t:()=>G1("g10",1),f:"pd_choc_septique"},
  {l:"Masque chirurgical (précautions gouttelettes)",p:3,t:()=>A("masque")??(S.secu[0]?0:null),f:"ih_purpura"},{l:"Scope < 3 min",p:4,lim:180,t:()=>A("scope")},
  {l:"SMUR / réanimation pédiatriques prévenus",p:8,t:()=>first(A("r_ped"),A("g_rea")),f:"pd_purpura_enfant"},SENIOR],
 dest:{best:["reaped"],ok:[]},tr:30,out:S=>S.f.abxT!=null&&!isArr()&&S.v.pas>=70?{ok:1,x:"Admise en réanimation pédiatrique, choc contrôlé ; méningocoque B à l'hémoculture."}:{ok:0,x:S.f.abxT==null?"Antibiotique non administré : purpura fulminans évolutif.":"Choc persistant à l'arrivée."},
 ideal:[["Ceftriaxone 50 mg/kg (max 1 g) IV, sinon IM, immédiatement : avant tout examen","pd_purpura_enfant"],["VVP, sinon IO si échec en 5 min ; glycémie","pd_choc_septique"],["Bolus de 10-20 mL/kg réévalués ; amines après 40-60 mL/kg","pd_choc_septique"],["Masque, liste des contacts, signalement ARS","ih_purpura"],["SMUR et réanimation pédiatriques","pd_purpura_enfant"]],
 obj:["Ceftriaxone immédiate, même IM, avant tout examen","Abord vasculaire : IO sans s'acharner sur la VVP","Remplissage en bolus réévalués, glycémie","SMUR et réanimation pédiatriques"],
 br:{h:"19h30",met:"Soir, hiver"},bk:"",use:"g_senior g_rea r_ped",ux:"gly temp prelev",
 am:{t:"Purpura fébrile extensif chez une enfant de 4 ans",d:"Risque infectieux : masques",n:"1 enfant, risque vital avéré",m:"Équipe SMUR seule",q:"SMUR pédiatrique et réanimation pédiatrique"},
 bc:["Fille 4 ans, purpura apparu après une chute","Fille 4 ans, fièvre, heure d'apparition du purpura non précisée"],
 bx:{t:["Purpura extensif avec éléments nécrotiques > 3 mm","Choc : TRC 5 s, marbrures, pouls filant"],f:["Raideur méningée franche","Pétéchies du visage seulement"],s:["Tympans normaux","Abdomen souple"]},
 bh:{t:"Purpura fulminans avec choc septique",f:["Purpura thrombopénique immunologique","Purpura rhumatoïde"]},tit:()=>"Purpura fulminans de l'enfant en choc",
 vec:{best:["umh"],ok:[]},cx:["hypoPA","desat"],vr(S){S.vx.vvpKO=rnd()<.5;S.vx.hypo=rnd()<.35;if(S.vx.hypo)S.v.gly=.42},
 msg:["Purpura fébrile extensif : ceftriaxone d'abord, même IM, avant la voie veineuse et les prélèvements.","Enfant choqué : IO si la VVP échoue, bolus de 10-20 mL/kg réévalués."]},

/* 17 */{id:"tri",n:"Intoxication aux tricycliques",cat:"Tox",ag:"35 ans",sx:"Femme",kg:60,ter:"Dépression traitée par amitriptyline, tentative de suicide il y a 2 ans",
 call:{m:"Femme retrouvée somnolente, boîtes vides",c:"Son compagnon la trouve à 22h40 somnolente, boîtes d'amitriptyline vides (environ 2 g) ; prise vers 21h. Elle a « tremblé » une fois.",l:"Appartement, Brie-Comte-Robert",d:10},need:["iot"],
 scene:{x:"Patiente sur le canapé, peu réactive, peau sèche et chaude, pupilles larges. Compagnon présent, boîtes vides sur la table.",
  secu:[["Récupérer les boîtes et l'heure de prise",1],["Patiente en PLS, aspiration prête",1],["La faire vomir",0],["Lui donner du café pour la réveiller",0]],
  amb:["Femme 35 ans, intoxication grave aux tricycliques, coma, troubles de conduction","Ivresse simple","Malaise vagal"]},
 v0:{fc:128,pas:88,pad:52,spo2:93,fr:14,etco2:0,temp:37.6,gly:1.2,gcs:8},rh:"sinus",f0:{Q:140},
 ex:{A:"Ronflement, encombrement modéré, pas de corps étranger.",B:"FR 14, pas de crépitant.",C:"Pouls rapide, TRC 3 s, peau sèche.",D:S=>"GCS "+Math.round(S.v.gcs)+", mydriase réactive, "+(S.f.seiz?"crise convulsive généralisée en cours.":"pas de déficit."),
  E:"Peau sèche et chaude, globe vésical. Pas de trace de traumatisme.",H:"Compagnon : prise vers 21h d'environ 2 g d'amitriptyline (boîtes vides), pas d'alcool retrouvé, pas d'autre médicament. Dépression traitée. Pas d'allergie. Poids 60 kg."},
 ecg:S=>"Tachycardie sinusale "+Math.round(S.v.fc)+"/min, QRS "+Math.round(S.f.Q)+" ms, onde R terminale en aVR "+(S.f.Q>=120?"> 3 mm":"< 3 mm")+(S.f.Q>155?", salves de TV non soutenues":"")+".",
 echo:{ecoeur:"VG hyperkinétique, pas d'épanchement.",evci:"VCI 1,2 cm."},
 reg:{g_rea:()=>"« Réanimation"+L("rea")+" prévenue. »",g_cap:"« Centre antipoison : intoxication grave aux stabilisants de membrane : alcalinisation, pas de flumazénil, réanimation. »"},
 rx:{bica:{r:[60,120],src:"fiche nm_tox_tricycliques : bicarbonate de sodium 8,4 % 1 à 2 mL/kg IV si QRS ≥ 120 ms, à répéter selon l'ECG (60 kg : 60-120 mL)",when(S){if(isArr())return;if(!A("ecg12"))return{lvl:"err",x:"Bicarbonate à l'aveugle : ECG 12 dérivations d'abord"};if(S.f.Q<120)return{lvl:"err",x:"QRS < 120 ms : pas d'indication (fiche nm_tox_tricycliques)"}},fx(S,e){if(e.lvl!="danger")S.f.bic=(S.f.bic||0)+e.d}},
  diaz:{by:{"IV/IO":{r:[5,10],src:"fiche nm_tox_tricycliques : diazépam 5 à 10 mg IV",when(S){if(!S.f.seiz)return{lvl:"err",x:"Pas de convulsion en cours"}}}}},
  clona:{route:["IV/IO"],r:[1,1.5],mx:1.5,dang:3,src:"fiche eme : clonazépam 1 mg IV lent",when(S){if(!S.f.seiz)return{lvl:"err",x:"Pas de convulsion en cours"}}},
  mida:{by:{"IM":{r:[10,10],dang:30,src:"fiche eme : midazolam 10 mg IM sans voie",when(S){if(!S.f.seiz)return{lvl:"err",x:"Pas de convulsion en cours"}}}}},
  flum:{no:"Flumazénil contre-indiqué : convulsions (fiche nm_tox_tricycliques)",lvl:"danger",fx(S){S.f.seizAt=S.T+20}},
  lido:{r:[60,90],src:"fiche nm_tox_tricycliques : lidocaïne 1 à 1,5 mg/kg IV lente si arythmie ou QRS > 140 ms persistant malgré le bicarbonate",when(S){if(!(S.f.bic>=60))return{lvl:"err",x:"Bicarbonate d'abord ; lidocaïne si arythmie ou QRS > 140 ms persistant"};if(S.f.Q<=140&&!isArr())return{lvl:"err",x:"QRS ≤ 140 ms : pas d'indication"}},fx(S){S.f.Q-=10}},
  amio:{no:"Amiodarone contre-indiquée dans l'intoxication aux tricycliques (fiche nm_tox_tricycliques)",lvl:"danger"},
  nacl:{r:[250,500],dang:2000,src:"fiche nm_tox_tricycliques : hypotension → remplissage (volume non chiffré)",fx(S,e){S.f.cryst=(S.f.cryst||0)+e.d}},
  nad:{r:[0.1,0.3],dang:1.5,src:"fiche re_amines : départ 0,1-0,3 µg/kg/min de tartrate",fx(S,e){if(e.lvl!="danger")S.f.nadOk=1}},
  g30:{no:"Glycémie normale",lvl:"err"}},
 isr:{noProp:1,onDo(S){if(!(S.f.bic>0))err("err","Intubation avant le bicarbonate : risque d'arrêt à l'induction (fiche nm_tox_tricycliques : bicarbonate avant l'intubation)","nm_tox_tricycliques")}},
 ev(S,h){const V=S.v,f=S.f,tc=S.c==null?0:S.T-S.c;const tg=Math.max(100,S.vx.q0+20*Math.min(1,tc/900)-(f.bic||0)/60*22);f.Q+=clamp(tg-f.Q,-20*h/60,2*h/60);
  if(!f.cvDone&&(tc>=S.vx.cvOff||(f.seizAt&&S.T>=f.seizAt))&&f.Q>=115){f.cvDone=1;f.seiz=1;f.cvT=rel();S.alarm=1;S.res={t:"Alarme",x:"Crise convulsive généralisée."};log("evt","Crise convulsive généralisée (QRS "+Math.round(f.Q)+" ms).")}
  if(f.seiz&&f.stopAt!=null&&S.T>=f.stopAt){f.seiz=0;f.seizEnd=S.T;log("ok","La crise s'arrête.")}
  to(V,"pas",clamp(132-(f.Q-100)*.95+(f.nadOk?16:0)+Math.min(10,(f.cryst||0)/50),40,140),12,h);V.pad=Math.round(V.pas*.6);to(V,"fc",Math.max(100,128-(f.bic||0)/12),6,h);
  to(V,"spo2",O2({aa:93,lun:95,mhc:98,bavu:99,vni:97,"100":100,t:97})-(f.seiz&&!f.iot?10:0),6,h);V.fr=f.iot?(f.fr||14):(f.seiz?24:14);V.etco2=f.iot?Math.round(40*14/(f.fr||14)):0;V.gcs=f.iot||f.seiz?3:f.Q>150?7:8;
  if(f.Q>=165&&!f.tvDone){f.tvDone=1;arrest("tv","TV sans pouls sur QRS très large")}},
 keys:[{l:"ECG 12 dérivations < 5 min du contact (objectif pédagogique)",p:12,lim:300,t:()=>A("ecg12"),f:"nm_tox_tricycliques"},
  {l:"Bicarbonate 8,4 % 1-2 mL/kg dès QRS ≥ 120 ms (< 10 min, objectif pédagogique)",p:20,lim:600,t:()=>G1("bica",1),f:"nm_tox_tricycliques"},
  {l:"ECG répété après le bicarbonate (QRS qui s'affine)",p:8,t:()=>{const b=G1("bica");return b==null?null:(S.done.ecg12||[]).find(x=>x>b)??null},f:"nm_tox_tricycliques"},
  {l:"Convulsion : benzodiazépine < 2 min",p:10,na:()=>!S.f.cvDone,t:()=>{const c=S.f.cvT,b=benzos(1).find(e=>e.t>=c);return b&&b.t-c<=120?b.t:null},f:"nm_tox_tricycliques"},
  {l:"Pas de flumazénil ni d'amiodarone",p:5,t:()=>!G("flum").length&&!G("amio").length?0:null,f:"nm_tox_tricycliques"},
  {l:"Intubation après le bicarbonate (coma)",p:12,t:()=>{const i=A("iot"),b=G1("bica");return i!=null&&b!=null&&b<=i?i:null},f:"nm_tox_tricycliques"},
  {l:"Après l'IOT : ventilation augmentée (FR ≥ 18) pour garder l'alcalose",p:5,na:()=>!S.f.iot,t:()=>(S.f.fr||0)>=18?0:null,f:"nm_tox_tricycliques"},
  {l:"Glycémie",p:4,t:()=>A("gly"),f:"intox"},{l:"Centre antipoison ou réanimation prévenus",p:5,t:()=>first(A("g_cap"),A("g_rea")),f:"nm_tox_tricycliques"},SENIOR],
 dest:{best:["rea"],ok:[]},tr:20,out:S=>!isArr()&&S.f.Q<130&&S.v.pas>=80?{ok:1,x:"QRS affiné sous alcalinisation, admise en réanimation."}:{ok:0,x:isArr()?"Arrêt cardiaque à l'arrivée.":"QRS large et choc persistants à l'arrivée."},
 ideal:[["Scope, ECG 12 dérivations : QRS, onde R en aVR","nm_tox_tricycliques"],["QRS ≥ 120 ms : bicarbonate 8,4 % 1-2 mL/kg, à répéter selon l'ECG","nm_tox_tricycliques"],["Convulsion : benzodiazépine (diazépam 5-10 mg IV) ; jamais de flumazénil","nm_tox_tricycliques"],["Coma : intubation après le bicarbonate, puis ventilation augmentée","nm_tox_tricycliques"],["Réanimation et centre antipoison","nm_tox_tricycliques"]],
 obj:["ECG précoce : reconnaître la toxicité des stabilisants de membrane (QRS, aVR)","Bicarbonate molaire avant l'intubation, ECG répété","Convulsion : benzodiazépine ; pas de flumazénil","Orientation en réanimation"],
 br:{h:"22h55",met:"Nuit"},bk:"heure",use:"g_senior g_rea g_cap",ux:"ecg12 gly prelev capno temp",
 am:{t:"Intoxication médicamenteuse volontaire, coma",d:"Aucun danger",n:"1 patiente, risque vital avéré",m:"Équipe SMUR seule",q:"Pas de renfort"},
 bc:["Femme 35 ans, ivresse aiguë sans médicament","Femme 35 ans, intoxication, heure de prise inconnue"],
 bx:{t:[S=>"QRS "+Math.round(S.f.Q)+" ms, onde R en aVR","Coma GCS 8, mydriase, peau sèche (anticholinergique)"],f:["Myosis serré, bradypnée","QRS fin à 80 ms"],s:["Abdomen souple","Pas de lésion traumatique"]},
 bh:{t:"Intoxication grave aux tricycliques (stabilisant de membrane)",f:["Intoxication aux opioïdes","Intoxication aux benzodiazépines seules"]},tit:()=>"Intoxication grave aux tricycliques",
 vec:{best:["umh"],ok:[]},cx:["seiz","hypoPA","vomit"],vr(S){S.vx.q0=Math.round(128+rnd()*30);S.f.Q=S.vx.q0;S.vx.cvOff=Math.round(200+rnd()*300);S.vx.benzoP=[.85,.7]},
 msg:["Tricycliques : l'ECG fait le diagnostic de gravité (QRS ≥ 120 ms) et guide le bicarbonate.","Bicarbonate AVANT l'intubation ; jamais de flumazénil."]},

/* 18 · TIH */{id:"tihsca",mode:"tih",n:"TIH : SCA thrombolysé vers la salle de cathé, sous amines",cat:"TIH",ag:"66 ans",sx:"Homme",kg:82,ter:"Tabac, dyslipidémie ; SCA ST+ antérieur thrombolysé à 09h10",
 call:{m:"Transfert pour angioplastie de sauvetage",c:"Appel de l'urgentiste d'un SAU sans salle de cathé.",l:"SAU d'un centre hospitalier, à 35 min du centre de cardiologie",d:6},need:[],
 tcall:{who:"Urgentiste du SAU demandeur",saed:{S:"« Homme de 66 ans, SCA ST+ antérieur, thrombolysé à 09h10 ; échec de la thrombolyse : douleur persistante, ST+ résolu de moins de 50 %. PA 88/54 sous noradrénaline. »",A:"« Tabac, dyslipidémie ; pas d'autre ATCD ; pas d'allergie. »",E:"« Je pense à un choc cardiogénique débutant. »",D:"« Je demande un transfert médicalisé immédiat pour angioplastie de sauvetage. »"},
  q:[["La salle de cathé et le cardiologue interventionnel ont-ils donné leur accord ?","« Oui, le cardiologue de garde attend le patient en salle ; appel passé à 10h05. »",1,"lit"],
   ["Heure de la thrombolyse et critères d'échec ?","« Ténectéplase 45 mg à 09h10 ; à 90 min, douleur persistante et ST+ résolu de moins de 50 % : échec. »",1],
   ["Antithrombotiques reçus (doses, heures) ?","« Aspirine 250 mg IV, clopidogrel 300 mg, énoxaparine 30 mg IV puis SC à 09h10. »",1],
   ["Noradrénaline : forme, concentration, débit, volume restant ?","« Tartrate 1 mg/mL, 1,5 mL/h ; il reste 6 mL dans la seringue. »",1,"nadinfo"],
   ["Troubles du rythme depuis l'admission ?","« Quelques ESV, pas de TV. »",0],["Le patient a-t-il mangé ce matin ?","« Non. »",0]],
  budget:3,dec:[["acc","Accepter : départ sans délai pour angioplastie de sauvetage",1],["dif","Différer : stabiliser au SAU avant de partir",0],["ref","Refuser : trop instable pour être transporté",0]],
  decWhy:"Échec de thrombolyse avec choc débutant : l'angioplastie de sauvetage est le traitement ; le transport médicalisé fait partie de la réanimation (fiche scast)."},
 scene:{x:"Box de déchocage du SAU. Patient demi-assis, gris, douleur à 6/10, scope du service, noradrénaline au PSE, O2 aux lunettes. L'IDE du service est là."},
 v0:{fc:104,pas:88,pad:54,spo2:95,fr:22,etco2:0,temp:36.8,gly:1.6,gcs:15},rh:"sinus",f0:{st:1,lun:1,nadOk:1,pre:1},
 pre(S){S.done.vvp=[-3600];S.giv.nad=[{t:-1800,T:-1800,d:.3,route:"IVSE",lvl:"ok",pre:1}]},
 ex:{A:"Libres.",B:"FR 22, crépitants des bases.",C:"Pouls rapide, extrémités fraîches, TRC 3 s ; VVP 18 G au bras gauche, noradrénaline dédiée.",D:"GCS 15, anxieux.",E:"Pas de saignement aux points de ponction.",H:"Patient : douleur depuis 07h40. Thrombolyse à 09h10. Tabac, dyslipidémie. Pas d'allergie. 82 kg."},
 ecg:"Sinusal 104/min ; ST+ antérieur V1-V5 persistant (résolution < 50 %), ESV isolées.",echo:{ecoeur:"Akinésie antérieure étendue, FEVG ≈ 30 %, pas d'épanchement.",epoum:"Lignes B aux bases.",evci:"VCI 1,8 cm."},
 reg:{lit:()=>"« Salle de cathé du centre de recours"+L("cath")+" confirmée : on vous attend directement en salle. »",dossier:"« ECG, heure et doses de la thrombolyse, antithrombotiques : dossier récupéré. »",fam:"« Épouse informée du transfert. »",g_cath:()=>"« Cardiologue interventionnel"+L("cath")+" : salle prête, admission directe. »"},
 rx:{nad:{r:[0.1,0.5],dang:1.5,src:"fiche re_amines : titration sur la PAM ≥ 65 (tartrate) ; fiche re_choc_cardiogenique",fx(S,e){if(e.lvl!="danger"){S.f.nadOk=1;S.f.nadR=e.d}}},
  asp:{no:"Aspirine déjà reçue au SAU (dossier)",lvl:"err"},hnf:{no:"Anticoagulation déjà faite (énoxaparine) : pas de surdosage",lvl:"danger"},tnk:{no:"Thrombolyse déjà faite : pas de 2e dose",lvl:"danger"},
  isdn:{no:"Choc cardiogénique : pas de dérivés nitrés",lvl:"danger"},nacl:{r:[200,300],dang:1000,src:"fiche re_choc_cardiogenique : pas de remplissage systématique, bolus prudent de 250 mL seulement sans OAP",when(){return{lvl:"err",x:"OAP débutant (crépitants, lignes B) : pas de remplissage"}}},
  morph:{r:[2,3],dang:10,src:"table des doses : titration 2-3 mg IV / 5 min",when(S){if(S.v.pas<90)return{lvl:"low",x:"PAS < 90 : titration très prudente"}}}},
 isr:{no:"Patient conscient : pas d'indication d'IOT"},
 ev(S,h){const V=S.v,f=S.f;const nad=f.nadOk&&!f.pseOff;to(V,"pas",nad?92:66,10,h);V.pad=Math.round(V.pas*.6);to(V,"fc",nad?102:118,8,h);to(V,"spo2",O2({aa:93,lun:95,mhc:97,bavu:97,vni:98,"100":99,t:96}),5,h);V.fr=22;V.gcs=V.pas<70?14:15;if(V.pas<45)arrest("aesp","choc cardiogénique")},
 keys:[{l:"Accord du cardiologue et salle confirmés avant le départ (pas de « lit fantôme »)",p:10,t:()=>S.f.litT??null,f:"scast"},
  {l:"Électrodes de défibrillation posées avant le départ",p:12,t:()=>{const a=A("pads");return a!=null&&(S.depT==null||a<=S.depT)?a:null},f:"acr"},
  {l:"Notre scope branché, ECG de départ",p:6,t:()=>A("scope")!=null&&A("ecg12")!=null?Math.max(A("scope"),A("ecg12")):null,f:"scast"},
  {l:"Seringue de relais de noradrénaline préparée",p:10,t:()=>A("relais"),f:"re_amines"},{l:"Autonomie en O2 calculée",p:5,t:()=>A("bout"),f:"re_transport_ventile"},
  {l:"Dossier : ECG, heure et doses de thrombolyse et d'antithrombotiques",p:8,t:()=>A("dossier"),f:"scast"},{l:"Patient et famille informés",p:3,t:()=>A("fam")},
  {l:"Réévaluation avant le départ",p:5,t:()=>{const r=A("reev");return r!=null&&(S.depT==null||r<=S.depT)?r:null}},{l:"PAM ≥ 65 au départ",p:8,t:()=>S.vDep&&pam(S.vDep)>=65?0:null,f:"re_amines"},
  {l:"FV en route : choc immédiat (sous scope : jusqu'à 3 chocs enchaînés, ERC 2025)",p:12,na:()=>S.f.fvT==null,t:()=>{const c=(S.done.choc||[]).find(x=>x>=S.f.fvT);return c!=null&&c-S.f.fvT<=60?c:null},f:"acr"}],
 dest:{best:["cath"],ok:[]},tr:35,out:S=>!isArr()&&S.v.pas>=70?{ok:1,x:"Admis en salle de cathé : IVA occluse, angioplastie de sauvetage."}:{ok:0,x:isArr()?"Arrêt cardiaque à l'arrivée.":"Choc profond à l'arrivée."},
 ideal:[["Avant d'accepter : accord du receveur, heure et critères d'échec, antithrombotiques, amines","scast"],["Au lit : notre scope, électrodes posées, ECG, relais de noradrénaline, autonomie en O2, dossier","re_transport_ventile"],["En route : FV devant témoin sous scope : chocs immédiats (jusqu'à 3 enchaînés)","acr"],["Arrivée : transmission SAED en salle","scast"]],
 obj:["Analyser la demande (SAED) et vérifier l'accord du receveur","Check-list au lit : électrodes, relais d'amine, O2, dossier","Gérer une complication en route","Transmission SAED à l'arrivée"],
 br:{h:"10h15",met:"Jour"},use:"g_senior g_cath lit",ux:"ecg12 ecoeur",
 bh:{t:"Échec de thrombolyse d'un SCA ST+ antérieur, choc cardiogénique débutant",f:["SCA ST+ reperfusé","Péricardite"]},tit:()=>"Angioplastie de sauvetage, SCA ST+ antérieur sous amines",
 vec:{best:["umh"],ok:[]},cx:["fv","pse"],vr(S){S.vx.cxF=rnd()<.5?"fv":"pse"},
 msg:["TIH : on vérifie l'accord du receveur avant de partir, pas en route.","Électrodes posées et relais d'amine prêt avant de partir : la complication arrive dans l'ambulance.","FV devant témoin sous scope : jusqu'à 3 chocs enchaînés (ERC 2025)."]},

/* 19 · TIH */{id:"tihneuro",mode:"tih",n:"TIH : patient intubé (HSD) vers la neurochirurgie",cat:"TIH",ag:"54 ans",sx:"Homme",kg:78,ter:"Chute dans l'escalier ; FA sous apixaban",
 call:{m:"Transfert d'un traumatisé crânien intubé",c:"Appel de l'urgentiste d'un SAU sans neurochirurgie.",l:"SAU d'un centre hospitalier, à 40 min du trauma center",d:5},need:[],
 tcall:{who:"Urgentiste du SAU demandeur",saed:{S:"« Homme de 54 ans, hématome sous-dural aigu gauche avec déviation de la ligne médiane ; GCS 6 à l'arrivée, intubé à 13h30, mydriase gauche depuis 13h50. »",A:"« FA sous apixaban ; pas d'allergie. »",E:"« Engagement en cours, il faut l'évacuer vite. »",D:"« Je demande un transfert médicalisé immédiat en neurochirurgie. »"},
  q:[["Le neurochirurgien a-t-il vu les images et accepté ?","« Oui, images transmises, il attend le patient au bloc. »",1,"lit"],
   ["Anticoagulant : dernière prise, antagonisation ?","« Apixaban ce matin ; antagonisation faite selon le protocole local à 13h40. »",1],
   ["Heure de la mydriase, osmothérapie faite ?","« Mydriase gauche à 13h50, mannitol 20 % 200 mL passé à 14h00. »",1],
   ["Réglages du respirateur, dernier gaz du sang ?","« VAC Vt 480, FR 14, PEP 5, FiO2 50 % ; PaCO2 44 mmHg. »",1],
   ["Sédation et amines : produits, concentrations, débits ?","« Midazolam et sufentanil au PSE ; noradrénaline tartrate 0,5 mg/mL à 2 mL/h. »",1,"nadinfo"],["A-t-il de la famille ?","« Son épouse est en salle d'attente. »",0]],
  budget:3,dec:[["acc","Accepter : départ sans délai vers la neurochirurgie",1],["dif","Différer : attendre une IRM",0],["ref","Refuser : trop instable",0]],
  decWhy:"Engagement sur hématome sous-dural : l'évacuation chirurgicale est le traitement ; le délai tue (fiche tcg)."},
 scene:{x:"Box de déchocage. Patient intubé, sédaté, respirateur du service, noradrénaline et sédation au PSE, collier cervical. L'IDE du service est là."},
 v0:{fc:62,pas:118,pad:70,spo2:98,fr:14,etco2:40,temp:36.5,gly:1.3,gcs:3},rh:"sinus",f0:{iot:1,iotT:-3600,fr:14,fio2:"100",nadOk:1,I:1.2,pre:1},
 pre(S){S.done.vvp=[-3600];S.giv.nad=[{t:-1800,T:-1800,d:.21,route:"IVSE",lvl:"ok",pre:1}]},
 ex:{A:S=>S.f.extub?"Sonde extériorisée : plus de courbe de capnographie !":"Sonde n° 8 à 22 cm aux dents"+(S.f.fixs?", fixée, ballonnet à 25 cmH2O.":", fixation par sparadrap décollé."),B:"Ventilé, murmure symétrique.",C:"Pouls régulier, VVP 18 G + voie dédiée à la noradrénaline.",
  D:S=>"Sédaté (RASS −5), "+(S.f.I>1.6?"mydriase bilatérale aréactive":"mydriase gauche aréactive, pupille droite réactive")+".",E:"Hématome du cuir chevelu temporal gauche. Collier cervical (rachis non vu).",H:"Épouse : chute dans l'escalier vers 12h30. FA sous apixaban. Pas d'allergie. 78 kg."},
 ecg:"FA à 62/min, pas d'anomalie aiguë.",echo:{epoum:"Glissement pleural bilatéral.",evci:"VCI 1,6 cm."},
 reg:{lit:"« Neurochirurgien du trauma center confirmé : on vous attend au bloc. »",dossier:"« Scanner transmis, compte rendu et dossier récupérés. »",fam:"« Épouse informée du transfert. »",g_trauma:()=>"« Trauma center de niveau 1 avec neurochirurgie"+L("tc1")+" : bloc prêt. »"},
 rx:{nad:{r:[0.1,0.5],dang:1.5,src:"fiche re_amines : titration (tartrate) ; fiche tcg : PAS > 110",fx(S,e){if(e.lvl!="danger")S.f.nadOk=1}},manni:{r:[100,390],dang:780,src:"fiche tcg : 0,25-1 g/kg en 20 min = 1,25-5 mL/kg",fx(S,e){if(e.lvl!="danger")S.f.manT=S.T}},
  nacl:{r:[250,500],dang:2000,src:"volume non chiffré : remplissage selon la PA",fx(S,e){S.f.cryst=(S.f.cryst||0)+e.d}}},
 isr:{comaOk:1,noProp:1},
 ev(S,h){const V=S.v,f=S.f;const nad=f.nadOk&&!f.pseOff;const sedOk=f.sedat||S.c==null||S.T-S.c<900;if(!sedOk)once("sedv","err","Seringues de sédation vides : le patient lutte, la PIC monte (fiche re_transport_ventile)","re_transport_ventile");
  const bad=V.spo2<90||V.pas<110||!sedOk;f.I=clamp(f.I+(bad?.03:.002)*h/60-(f.manT!=null&&S.T-f.manT<1200?.02*h/60:0),.5,2.5);
  if(f.extub){to(V,"spo2",62,14,h);V.etco2=0}else{to(V,"spo2",oxy()=="t"?97:99,6,h);V.etco2=Math.round(40*14/(f.fr||14))}V.fr=f.extub?0:(f.fr||14);
  to(V,"pas",clamp((nad?118:92)+(sedOk?0:20)+(f.I>1.8?22:0),50,190),10,h);V.pad=Math.round(V.pas*.6);to(V,"fc",f.I>1.8?50:62,5,h);V.gcs=3;if(f.I>1.6)once("myd","evt","Mydriase bilatérale aréactive.");if(V.spo2<55)arrest("aesp","hypoxie (extubation)")},
 keys:[{l:"Capnographie de transport branchée",p:10,t:()=>A("capno"),f:"re_transport_ventile"},{l:"Sonde fixée, repère noté, ballonnet contrôlé",p:10,t:()=>A("fixs"),f:"re_transport_ventile"},
  {l:"Respirateur de transport branché 5-10 min avant le départ",p:8,t:()=>{const r=A("resptr");return r!=null&&(S.depT==null||S.depT-r>=300)?r:null},f:"re_transport_ventile"},{l:"Autonomie en O2 calculée",p:5,t:()=>A("bout"),f:"re_transport_ventile"},
  {l:"Relais de noradrénaline préparé",p:6,t:()=>A("relais"),f:"re_transport_ventile"},{l:"Sédation-analgésie : seringues pleines pour le trajet",p:6,t:()=>A("sedat"),f:"re_sedation"},
  {l:"Tête à 30°, axe tête-cou-tronc",p:5,t:()=>A("tete30"),f:"tcg"},{l:"Accord du neurochirurgien vérifié, imagerie récupérée",p:8,t:()=>S.f.litT!=null&&A("dossier")!=null?Math.max(S.f.litT,A("dossier")):null,f:"re_transport_ventile"},
  {l:"PAS ≥ 110 au départ (fiche tcg)",p:8,t:()=>S.vDep&&S.vDep.pas>=110?0:null,f:"tcg"},{l:"EtCO2 30-35 au départ (fiche tcg)",p:8,t:()=>S.vDep&&S.vDep.etco2>=30&&S.vDep.etco2<=36?0:null,f:"tcg"},{l:"Famille informée",p:3,t:()=>A("fam")}],
 dest:{best:["tc1"],ok:[]},tr:40,out:S=>!isArr()&&S.v.spo2>=90&&S.f.I<1.9?{ok:1,x:"Arrivé au bloc : évacuation de l'hématome sous-dural."}:{ok:0,x:isArr()?"Arrêt hypoxique pendant le transport.":"Arrivé avec des lésions secondaires (hypoxie, hypotension, PIC)."},
 ideal:[["Avant d'accepter : accord du neurochirurgien, anticoagulant, heure de la mydriase, réglages, amines","re_transport_ventile"],["Au lit : capno, sonde fixée, respirateur de transport branché avant, O2, relais, sédation pour le trajet","re_transport_ventile"],["Cibles : PAS > 110, EtCO2 30-35, tête à 30°","tcg"],["Extubation : capno plate → réintuber ; transmission SAED","re_transport_ventile"]],
 obj:["Analyser la demande et vérifier l'accord du neurochirurgien","Check-list du patient ventilé : capno, sonde fixée, respirateur branché avant, O2, seringues","Cibles neuro : PAS > 110, EtCO2 30-35","Gérer une complication en route, transmission SAED"],
 br:{h:"14h10",met:"Jour"},use:"g_senior g_trauma lit",ux:"capno gly prelev",
 bh:{t:"Hématome sous-dural aigu avec engagement, sous anticoagulant",f:["Hématome extradural","AVC ischémique"]},tit:()=>"Traumatisé crânien grave intubé, engagement",
 vec:{best:["umh"],ok:[]},cx:["extub","pse","o2"],
 msg:["Patient ventilé : sans capnographie, une extubation passe inaperçue.","Respirateur de transport branché 10 min avant : on vérifie la tolérance au lit, pas dans l'ascenseur.","Sonde fixée, repère noté : la majorité des extubations surviennent aux transferts."]}
];
/* ---------- FUSION DES SCÉNARIOS ---------- */
SC.forEach(sc=>{const e=EXT[sc.id];if(!e)return;const o=Object.assign({},e);const ra=o.rxAdd,ka=o.keysAdd;delete o.rxAdd;delete o.keysAdd;Object.assign(sc,o);if(ra)Object.assign(sc.rx,ra);if(ka)sc.keys.push(...ka)});
SC.push(...SCN);
SC.forEach(sc=>{if(sc.rx.nacl&&!sc.rx.rl)sc.rx.rl=sc.rx.nacl;sc.mode=sc.mode||"prim";
 /* délais sans source chiffrée : étiquetés « objectif pédagogique » */
 sc.keys.forEach(k=>{if(k.lim&&k!==SENIOR&&!/objectif pédagogique|ERC|HAS|AHA|fiche|SFMU|ESC|SFAR/.test(k.l))k.l+=" (objectif pédagogique)"})});
/* Bilan secouriste (VSAV) reçu pendant le trajet : parfois inexact (référentiel §4.2) */
function vsavInit(){const sc=S.sc,v=S.v;if(sc.mode=="tih"||!/VSAV|ompiers|aître-nageur/.test((sc.am&&sc.am.m)||"")){S.vsav=null;return}
 const cons=g=>g<=8?"inconscient":g<15?"conscience altérée":"conscient";let gc=cons(v.gcs),pa=v.pas,er=null;
 if(rnd()<.35){if(v.gcs<=8){gc="conscient, répond aux questions";er="conscience : le patient n'est pas conscient"}else if(v.pas>0){pa=v.pas+30;er="PA : la pression est bien plus basse que celle transmise"}}
 S.vsav={x:`« Bilan VSAV : ${sc.sx.toLowerCase()} ${sc.ag}, ${sc.call.m.toLowerCase()}. ${isArr()?"Arrêt cardiaque, RCP en cours":`${gc}, FR ${Math.round(v.fr)}, FC ${Math.round(v.fc)}, PA ${Math.round(pa)}/${Math.round(v.pad)}, SpO2 ${Math.round(v.spo2)} %`}. »`,er}}
const ALL=()=>SC.concat(REGC,NOVIS);

/* ---------- MESSAGE D'AMBIANCE (M/ETHANE adapté, JESIP ; transposition du référentiel §4.4) ---------- */
const AMBR=[["t","Confirmation de la situation"],["d","Dangers, accès"],["n","Victimes et gravité"],["m","Moyens sur place"],["q","Demande"]];
const AMBP={t:["Malaise sans gravité apparente","Situation différente de l'appel : pas d'urgence vitale","Patient parti avant notre arrivée"],
 d:["Aucun danger particulier","Zone non sécurisée : j'attends les forces de l'ordre","Feu en cours, fumées","Circulation, zone non balisée","Risque électrique"],
 n:["Plusieurs victimes graves","Aucune victime retrouvée","3 victimes dont 1 grave"],
 m:["Personne sur place","Hélicoptère déjà posé","Forces de l'ordre seules"],
 q:["Déclenchement d'un plan NOVI","Demande d'un 2e SMUR et de l'hélicoptère","Demande des forces de l'ordre","Annulation : retour à la base"]};
function ambInit(){const a=S.sc.am;S.amO={};for(const[k]of AMBR){const tr=a[k],w=tr.split(/[\s,:]/)[0].toLowerCase();const traps=shuffle(AMBP[k].filter(x=>x!=tr&&x.split(/[\s,:]/)[0].toLowerCase()!=w)).slice(0,2);S.amO[k]=shuffle([tr,...traps])}}
function ambSend(){const a=S.sc.am;let n=0;for(const[k]of AMBR)if(S.am[k]===a[k])n++;S.ambSc=Math.round(n/AMBR.length*100);log("act",`Message d'ambiance : ${AMBR.map(([k])=>S.am[k]||"—").join(" ; ")}. Bilan médical à suivre.`)}

/* ---------- BILAN AU RÉGULATEUR : construction par blocs (référentiel §4.1, ATMIST §4.5), notation §4.7 ---------- */
const BB={tit:"Titre : gravité, motif",id:"Identité",circ:"Circonstances, heure",atcd:"ATCD, traitements",ex:"Examen (pathologique)",par:"Paramètres actuels",tt:"Gestes, traitements, évolution",hyp:"Hypothèse, gravité",dem:"Demande d'orientation"};
const BBA={id:"A · Âge, sexe, poids",circ:"T-M · Heure, mécanisme",ex:"I · Lésions",par:"S · Signes vitaux",tt:"T · Traitements, évolution"};
const BORD={smur:["tit","id","circ","atcd","ex","par","tt","hyp","dem"],atmist:["tit","id","circ","ex","par","tt","atcd","hyp","dem"]};
const BPTS={tit:10,id:5,circ:15,atcd:10,ex:15,par:15,tt:15,hyp:5,dem:10};
const MULTI={ex:1,par:1,tt:1};
const unstable=()=>isArr()||S.v.pas<90||S.v.spo2<90||S.v.gcs<=8||!!S.f.seiz||!!(S.v2&&S.v2.fc<100);
const blab=k=>(S.sc.fmt=="atmist"&&BBA[k])||BB[k];
const ordOf=()=>BORD[S.sc.fmt=="atmist"?"atmist":"smur"];
const CRITD=new Set(["adre","amio","txa","hydro","ceftri","bica","ocyto","nad","tnk","manni","clona","mida","diaz","leve","atro","isdn","asp","hnf","gluc"]);
function bItems(){const sc=S.sc,V=S.v,f=S.f,it=[];const add=(b,x,ok,k,o)=>it.push(Object.assign({i:it.length,b,x,ok:ok?1:0,k},o||{}));
 const un=unstable(),T=typeof sc.tit=="function"?sc.tit(S):sc.n;
 add("tit",`${un?"Bilan urgent":"Bilan"} : ${T}${un?", patient instable":""}`,1,"t",{crit:un?1:0});
 add("tit",`${un?"Bilan simple, patient stable":"Bilan urgent, patient instable"} : ${T}`,0,"f");
 if(sc.bh&&sc.bh.f&&sc.bh.f[0])add("tit",`${un?"Bilan urgent":"Bilan"} : ${sc.bh.f[0]}`,0,"f");
 add("id",`${sc.sx} ${sc.ag}, ${fr(sc.kg)} kg`,1,"t",{crit:sc.ped?1:0});const ag=parseInt(sc.ag)||30;add("id",`${sc.sx} ${sc.ped?ag+3:ag+12} ans, ${fr(Math.round(sc.kg*(sc.ped?1.4:1.2)))} kg`,0,"f");
 let c0=sc.bilan?sc.bilan.circ[0]:sc.call.c;if(sc.id=="acr")c0+=`, no-flow 2 min, low-flow ≈ ${Math.round(8+rel()/60)} min`;
 add("circ",c0,1,"t",{crit:/heure/.test(sc.bk||"")?1:0});(sc.bc||[]).forEach(x=>add("circ",x,0,"f"));
 const tr=ter(S);add("atcd",tr,1,"t",{crit:/ac/.test(sc.bk||"")?1:0});
 if(!/^aucun/i.test(tr))add("atcd","Aucun antécédent, aucun traitement",0,"f");
 if(!/anticoag|AVK|AOD|apixaban/i.test(tr))add("atcd",tr.split(/[,;]/)[0]+" ; sous anticoagulant (AOD)",0,"f");else add("atcd",tr.split(/[,;]/)[0]+" ; pas d'anticoagulant",0,"f");
 const bx=sc.bx||{t:[],f:[],s:[]};bx.t.forEach(x=>add("ex",typeof x=="function"?x(S):x,1,"t"));(bx.f||[]).forEach(x=>add("ex",x,0,"f"));(bx.s||[]).forEach(x=>add("ex",x,0,"s"));
 const v0=sc.v0,st=(a,b,tol)=>Math.abs(a-b)>tol;
 if(isArr())add("par",`En arrêt : ${RHN[S.rh]}, ${f.lucas?"massage mécanique":"RCP en cours"}${f.capno?", EtCO2 "+Math.round(V.etco2):""}`,1,"t",{crit:1});
 else{add("par",`PA ${Math.round(V.pas)}/${Math.round(V.pad)}${f.nadOk&&!f.pseOff?" sous noradrénaline":""}`,1,"t",{crit:1});if(v0.pas>0&&st(V.pas,v0.pas,10))add("par",`PA ${v0.pas}/${v0.pad}`,0,"stale");
  add("par",`FC ${Math.round(V.fc)}${S.rh!="sinus"?" ("+RHS[S.rh]+")":""}`,1,"t");if(v0.fc>0&&st(V.fc,v0.fc,12))add("par",`FC ${v0.fc}`,0,"stale");
  const od={aa:"en air",lun:"sous O2 3 L/min",mhc:"sous O2 15 L/min",bavu:"au BAVU",vni:"sous CPAP",t:"en FiO2 titrée","100":"en FiO2 100 %"}[oxy()];
  add("par",`SpO2 ${Math.round(V.spo2)} % ${od}`,1,"t",{crit:1});if(v0.spo2>0&&st(V.spo2,v0.spo2,4))add("par",`SpO2 ${v0.spo2} % en air`,0,"stale");
  add("par",`FR ${Math.round(V.fr)}`,1,"t");if(f.capno)add("par",`EtCO2 ${Math.round(V.etco2)}`,1,"t")}
 if(sc.gcsNE)add("par","Vigilance normale, verbal non évaluable (aphasie)",1,"t",{crit:1});else{add("par",`GCS ${Math.round(isArr()?3:V.gcs)}`,1,"t",{crit:1});if(!isArr()&&st(V.gcs,v0.gcs,2))add("par",`GCS ${v0.gcs}`,0,"stale")}
 const mg=S.mes.v.gly,mt=S.mes.v.temp;if(mg)add("par",`Glycémie ${fr(mg.v,2)} g/L`,1,"t");else add("par",`Glycémie ${fr(v0.gly,2)} g/L`,0,"inv");if(mt)add("par",`T° ${fr(mt.v,1)} °C`,1,"t");
 if(S.v2)add("par",`Nouveau-né : FC ${Math.round(S.v2.fc)}${f.nnspo2?", SpO2 "+Math.round(S.v2.spo2)+" %":""}`,1,"t",{crit:1});
 for(const k in S.giv){const g=S.giv[k].filter(e=>e.lvl!="refus"&&!e.pre);if(!g.length)continue;const kk=k.split("@")[0],dr=DR[kk];if(!dr)continue;const e=g[g.length-1];
  const dd=dr.pse?`${fr(e.d,2)} µg/kg/min`:`${fr(e.d,3)} ${dr.r[e.route]||""}`;add("tt",`${dr.n} ${dd} ${e.route}${g.length>1?" ×"+g.length:""} à ${clk(g[0].t)}${k.includes("@nn")?" (nouveau-né)":""}`,1,"t",{crit:CRITD.has(kk)?1:0})}
 const GG={garrot:"Garrot",ceint:"Ceinture pelvienne",choc:"Chocs électriques",iot:"Intubation",sga:"i-gel",vni:"CPAP",lucas:"Massage mécanique",collier:"Restriction du rachis",nninsuf:"Ventilation du nouveau-né",massut:"Massage utérin",io:"Voie IO",eees:"Entraînement électrosystolique"};
 for(const k in GG)if(An(k))add("tt",`${GG[k]}${k=="choc"?" ×"+(S.f.nsh||An(k)):""} à ${clk(A(k))}`,1,"t",{crit:["garrot","choc","iot","lucas","ceint"].includes(k)?1:0});
 if(S.f.roscT!=null)add("tt",`RACS à ${clk(S.f.roscT)}`,1,"t",{crit:1});
 const et=evoTruth();["Évolution : amélioration","Évolution : stable","Évolution : aggravation"].forEach((x,i)=>add("tt",x,i==et,i==et?"t":"f"));
 const notg=Object.keys(sc.rx).filter(k=>!k.includes("@")&&DR[k]&&!(S.giv[k]||[]).length&&!sc.rx[k].no&&!["nacl","rl","g30","g10"].includes(k));if(notg.length)add("tt",`${DR[notg[0]].n} à ${clk(Math.max(0,rel()-180))}`,0,"inv");
 const ht=sc.bh?(typeof sc.bh.t=="function"?sc.bh.t(S):sc.bh.t):sc.n;const cat=isArr()||V.pas<80||V.spo2<88?"risque vital avéré instable":un||S.reaT!=null?"risque vital avéré stabilisé":"risque vital potentiel";
 add("hyp",`${ht} ; ${cat}`,1,"t");(sc.bh?sc.bh.f:[]).forEach(x=>add("hyp",x,0,"f"));
 const D=destOf(sc),pool=[...D.best,...D.ok,"sau","rea","tc1","usic","unv"].filter((x,i,a)=>a.indexOf(x)==i&&DESTN[x]).slice(0,5);
 pool.forEach(k=>add("dem",`Je demande : ${DESTN[k]}`,D.best.includes(k)||D.ok.includes(k),D.best.includes(k)?"t":D.ok.includes(k)?"ok":"f",{dest:k,crit:1}));
 return it}
function bldInit(){S.bld={items:bItems(),seq:[],sel:{},open:null,t0:rel(),spoke:null,chrono:null}}
function bText(){const b=S.bld;if(!b)return"";const parts=b.seq.map(k=>b.items.filter(i=>i.b==k&&b.sel[i.i]).map(i=>i.x).join(", ")).filter(Boolean);return `SAMU, ici ${smurName()}. `+parts.join(". ")+(parts.length?".":"")}
function bScore(){const b=S.bld,sc=S.sc,its=b.items,sel=i=>!!b.sel[i.i]&&b.seq.includes(i.b);let tot=0,inacc=0,sup=0;const blocks={},killers=[],wrong=[];
 for(const k of BORD.smur){const pts=BPTS[k],li=its.filter(i=>i.b==k),tr=li.filter(i=>i.ok),ch=li.filter(sel);let got=0;
  if(ch.length){if(MULTI[k]){const w=i=>i.crit?2:1,tw=tr.reduce((a,i)=>a+w(i),0)||1;got=pts*tr.filter(sel).reduce((a,i)=>a+w(i),0)/tw}else{const c=ch.find(i=>i.ok)||ch[0];got=c.ok?(c.k=="ok"?pts*.6:pts):0}}
  ch.filter(i=>!i.ok).forEach(i=>{wrong.push(i);if(i.k=="s")sup+=2;else inacc+=i.k=="inv"?5:3});
  tr.filter(i=>i.crit&&!sel(i)&&!(k=="dem"&&ch.some(c=>c.ok))).forEach(i=>killers.push(i));
  blocks[k]={got:Math.round(got*10)/10,pts,in:b.seq.includes(k)};tot+=got}
 const ord=ordOf(),seq=b.seq.filter((k,i)=>!(k=="dem"&&i==0));let inv=0;for(let i=0;i<seq.length;i++)for(let j=i+1;j<seq.length;j++)if(ord.indexOf(seq[i])>ord.indexOf(seq[j]))inv++;
 const w=words(bText()),secs=Math.round(w/2.5),ordP=Math.min(10,inv),supP=Math.min(10,sup),accP=Math.min(15,inacc),durP=secs>75?Math.min(10,Math.round((secs-75)/5)):secs<20?5:0;
 const latP=sc.mode!="tih"&&S.bilT!=null&&S.bilT>900&&!isArr()?5:0;
 return{total:clamp(Math.round(tot-ordP-supP-accP-durP-latP),0,100),blocks,killers,wrong,inv,ordP,supP,accP,durP,latP,secs,w}}
function bModel(){const b=S.bld;if(!b)return"";const ord=ordOf();return `SAMU, ici ${smurName()}. `+ord.map(k=>b.items.filter(i=>i.b==k&&i.ok&&(i.k=="t"||(k=="dem"&&i.k=="t"))).map(i=>i.x).join(", ")).filter(Boolean).join(". ")+"."}
/* Relances du régulateur sur les éléments critiques manquants (référentiel §5.4) */
function mrInit(){const b=S.bld,sc=S.sc,sc2=bScore(),q=[];const its=b.items;const opts=bk=>shuffle(its.filter(i=>i.b==bk&&i.k!="s").slice(0,3)).map(i=>({x:i.x,ok:i.ok}));
 const miss=new Set(sc2.killers.map(i=>i.b));
 if(miss.has("circ"))q.push({q:"« À quelle heure exactement ? Et le mécanisme ? »",o:opts("circ")});
 if(miss.has("atcd"))q.push({q:"« Il prend un anticoagulant ? »",o:opts("atcd")});
 if(miss.has("par"))q.push({q:"« Donne-moi ses constantes actuelles : PA, SpO2, conscience. »",o:shuffle(its.filter(i=>i.b=="par"&&(i.ok&&i.crit||i.k=="stale")).slice(0,3)).map(i=>({x:i.x,ok:i.ok}))});
 if(miss.has("tit"))q.push({q:"« Il est instable ? C'est urgent ? »",o:opts("tit")});
 if(miss.has("dem")&&!its.some(i=>i.b=="dem"&&b.sel[i.i]))q.push({q:"« Qu'est-ce que tu me demandes ? »",o:shuffle(its.filter(i=>i.b=="dem").slice(0,3)).map(i=>({x:i.x,ok:i.ok}))});
 S.mrq=q.slice(0,2).filter(x=>x.o.length>1);S.mri=0}
function sendBilan(){S.bilT=rel();S.bil={sc:bScore(),text:bText(),t:rel()};log("act","Bilan transmis à la régulation ("+S.bil.sc.secs+" s de parole estimés).");const dm=S.bld.items.find(i=>i.b=="dem"&&S.bld.sel[i.i]);if(dm)S.dest=dm.dest;mrInit();S.ph=S.mrq.length?"mr":"orient";draw();scrollTo(0,0)}

/* ---------- TRANSMISSION À L'ARRIVÉE : SAED (HAS 2014) + « mains levées » ---------- */
const SAEDD={cath:"poursuivre la noradrénaline, électrodes en place ; angioplastie immédiate",tc1:"déchoc : transfusion massive, radiologie interventionnelle ou bloc ; scanner selon le chirurgien",unv_nri:"imagerie immédiate, thrombolyse puis thrombectomie selon le neurologue",unv:"imagerie immédiate, thrombolyse selon le neurologue",usic:"poursuite de la CPAP et des nitrés, recherche du déclencheur",mat3:"prise en charge obstétricale immédiate, dépôt de sang prévenu",ctb:"poursuite du remplissage, réévaluation des voies aériennes",ohb:"OHB dès la stabilisation",ecls:"ECMO veino-artérielle sans délai",rea:"poursuite de la réanimation, bilan étiologique",reaped:"poursuite de la réanimation pédiatrique",urgped:"surveillance et bilan pédiatrique",sau:"poursuite de la prise en charge au déchoc",lsp:"—"};
function saedInit(){const sc=S.sc,V=S.v,T=typeof sc.tit=="function"?sc.tit(S):sc.n,ht=sc.bh?(typeof sc.bh.t=="function"?sc.bh.t(S):sc.bh.t):sc.n;
 const vS=v=>`FC ${Math.round(v.fc)}, PA ${Math.round(v.pas)}/${Math.round(v.pad)}, SpO2 ${Math.round(v.spo2)} %`;
 const crit=Object.keys(S.giv).filter(k=>CRITD.has(k.split("@")[0])&&G(k).filter(e=>!e.pre).length).slice(0,3).map(k=>DR[k.split("@")[0]].n.toLowerCase()+" à "+clk(G(k).filter(e=>!e.pre)[0].t));
 const gest=["garrot","iot","choc","lucas","ceint"].filter(k=>An(k)).map(k=>({garrot:"garrot",iot:"intubation",choc:"chocs",lucas:"massage mécanique",ceint:"ceinture pelvienne"})[k]+" à "+clk(A(k)));
 const evts=[...gest,...crit].join(", ")||"aucun geste majeur";const cxs=S.cx&&S.cx.on?` ; en route : ${CX[S.cx.id].n.toLowerCase()}, ${S.cx.res?"contrôlée":"NON contrôlée"}`:"";
 const arrL=isArr()||S.f.lucas;
 S.saO={S:shuffle([{x:`${sc.sx} ${sc.ag}, ${T}. ${isArr()?"En arrêt, "+(S.f.lucas?"massage mécanique":"RCP"):"Actuellement "+vS(V)}.`,ok:1},{x:`${sc.sx} ${sc.ag}, ${T}. ${sc.v0.pas>0?"Actuellement "+vS(sc.v0):"En arrêt"}.`,ok:0},{x:`${sc.sx} ${sc.ag}, ${(sc.bh&&sc.bh.f[0])||"malaise"}. Actuellement stable.`,ok:0}]),
  A:shuffle([{x:`${ter(S)}. Faits marquants : ${evts}.`,ok:1},{x:"Aucun antécédent ; prise en charge sans particularité.",ok:0},{x:`${ter(S)}. Pas de traitement sur place.`,ok:evts=="aucun geste majeur"?1:0}]),
  E:shuffle([{x:`Ce qui m'inquiète : ${ht}${cxs}.`,ok:1},{x:"Patient stable, rien d'inquiétant.",ok:0},{x:`Ce qui m'inquiète : ${(sc.bh&&sc.bh.f[1])||"une cause neurologique"}.`,ok:0}]),
  D:shuffle([{x:`Je vous demande : ${SAEDD[S.dest]||"poursuite de la prise en charge"}.`,ok:1},{x:"Je vous le confie, je dois repartir rapidement.",ok:0},{x:"Je vous demande un scanner corps entier avant toute autre chose.",ok:S.dest=="tc1"&&sc.id=="tc"?1:0}]),
  M:[{x:"Transmission orale à toute l'équipe, mains levées, AVANT le transfert sur le brancard",ok:arrL?0:1},{x:"Transfert d'abord (RCP ou geste en cours), transmission juste après",ok:arrL?1:0}]};
 S.sa={};draw();scrollTo(0,0)}
function saedScore(){let n=0;const o=S.saO;for(const k of ["S","A","E","D","M"])if(S.sa[k]!=null&&o[k][S.sa[k]].ok)n++;return n*20}
/* ---------- SCORE : technique, CRM, bilan, orientation, transport ; pénalités ; plafonds ---------- */
const mainF=sc=>{const c={};(sc.ideal||[]).forEach(x=>c[x[1]]=(c[x[1]]||0)+1);return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||sc.f};
const UX0=new Set(["gly","ecg12","capno","prelev"]);
const safe=fn=>{try{return fn()}catch(e){return null}};
function uselessActs(){const sc=S.sc,u=new Set((sc.use||"").split(/\s+/)),x=new Set((sc.ux||"").split(/\s+/)),o=[];
 for(const id in S.done){const a=ACT[id];if(!a)continue;const t=S.done[id][0];
  if((a.c=="rf"||a.c=="rg")&&!u.has(id)&&id!="g_senior"&&!(sc.mode=="tih"&&a.tih))o.push({id,t,k:"alert"});
  else if(a.c=="xm"&&!x.has(id)&&!UX0.has(id))o.push({id,t,k:"exam"})}
 return o.sort((a,b)=>a.t-b.t)}
function crmItems(){const sc=S.sc,its=[];const add=(id,l,w,ok,na,x,f)=>its.push({id,l,w,ok:ok?1:0,na:na?1:0,x,f});
 const help=first(A("g_senior"),A("g_rea"),A("r_ped")),rea=S.reaT;
 add("aide","Appel à l'aide précoce : toute réanimation qui débute = appel senior/réa",3,rea!=null&&help!=null&&help<=rea+300,rea==null,rea==null?"Aucune réanimation débutée":help==null?`Réanimation débutée à ${mmss(rea)} sans appel du senior ni de la réa`:help>rea+300?`Appel à ${mmss(help)}, ${Math.round((help-rea)/60)} min après le début de la réanimation`:`Appel à ${mmss(help)}`,"isr");
 const ie=S.crm.ide;add("boucle","Boucle fermée : relecture de chaque ordre, erreur de l'IDE détectée",3,ie.length&&ie.every(e=>e.ok),!ie.length,ie.length?ie.map(e=>(e.ok?"détectée : ":"NON détectée : ")+e.why).join(" ; "):"Pas d'erreur de l'IDE dans cette partie","re_amines");
 const k0=keysOf().find(k=>k.lim&&!(k.na&&safe(k.na)));const t0=k0?safe(k0.t):null;const ua=uselessActs(),before=ua.filter(u=>t0==null||u.t<t0).length;
 add("prio","Priorisation : le geste vital d'abord, sans action inutile avant",2,k0&&t0!=null&&t0<=k0.lim&&before<=1,!k0,k0?(t0==null?"Non fait : "+k0.l:t0>k0.lim?"En retard : "+k0.l+" à "+mmss(t0):"« "+k0.l+" » à "+mmss(t0))+(before>1?` ; ${before} actions non pertinentes avant`:""):"",k0&&k0.f);
 const th=S.th.filter(x=>x.t>=0),rvT=[...(S.done.reev||[]),...["exA","exB","exC","exD","analyse"].flatMap(k=>S.done[k]||[])];let rv=0;th.forEach(x=>{if(rvT.some(t=>t>x.t&&t<=x.t+300))rv++});
 add("reev","Réévaluation après chaque thérapeutique (< 5 min)",2,th.length&&rv/th.length>=.6,!th.length,th.length?`${rv}/${th.length} thérapeutiques suivies d'une réévaluation`:"");
 if(sc.mode!="tih"){const sec=sc.scene.secu;let so=0;sec.forEach((s,i)=>{if(!!S.secu[i]==!!s[1])so++});add("secu","Sécurité des lieux avant le contact",2,so==sec.length,0,`${so}/${sec.length} choix adaptés`)}
 const need=sc.need||[],miss=need.filter(x=>!S.bag[x]),antiS=sc.anti?sc.anti(S):true;
 add("anti","Anticipation : matériel, renforts, relais préparés",2,!miss.length&&antiS&&!(S.cx&&S.cx.on&&!S.cx.prev&&["pse","o2"].includes(S.cx.id)),0,(miss.length?"Matériel non emporté : "+miss.map(x=>BAGN[x]).join(", "):"Matériel adapté")+(S.cx&&S.cx.prev?" ; complication prévenue par l'anticipation":S.cx&&["pse","o2"].includes(S.cx.id)&&S.cx.on?" ; "+CX[S.cx.id].n.toLowerCase()+" non anticipée":""),"iade_sac_smur");
 if(sc.mode!="tih")add("comm","Message d'ambiance structuré avant le contact",1,(S.ambSc||0)>=60,0,S.ambSc==null?"Non transmis":S.ambSc+" % des rubriques exactes");
 else add("comm","Analyse de la demande : questions clés et décision",1,!!(S.tq&&S.tq.ok),0,S.tq?S.tq.x:"");
 const ap=its.filter(i=>!i.na),tot=ap.reduce((a,i)=>a+i.w,0),got=ap.reduce((a,i)=>a+(i.ok?i.w:0),0);return{its,pct:tot?Math.round(got/tot*100):100}}
function score(){const sc=S.sc,tih=sc.mode=="tih",W=tih?{T:60,C:15,B:0,O:5,R:20}:{T:50,C:15,B:15,O:10,R:10};
 const ks=keysOf().filter(k=>!(k.na&&safe(k.na)));let tot=0,got=0;
 const rows=ks.map(k=>{const t=safe(k.t),ok=t!=null,late=ok&&k.lim!=null&&t>k.lim,pts=ok?(late?k.p/2:k.p):0;tot+=k.p;got+=pts;return{k,t,ok,late,pts}});
 const tech=tot?got/tot*W.T:W.T,crm=crmItems(),cp=crm.pct/100*W.C,bs=S.bil?S.bil.sc.total:0,bp=bs/100*W.B;
 const D=destOf(sc),dOk=D.best.includes(S.dest)?1:D.ok.includes(S.dest)?.5:0,va=S.vecAsked||S.vec,vOk=sc.vec?(sc.vec.best.includes(va)?1:(sc.vec.ok||[]).includes(va)?.6:0):1;
 const op=tih?W.O*vOk:7*dOk+3*vOk;
 const cxS=S.cx&&S.cx.on?(S.cx.res!=null?(S.cx.prev||S.cx.res-S.cx.T<=180?1:.6):0):1,sae=S.saSc!=null?S.saSc:0,rp=W.R*(.5*cxS+.5*sae/100);
 const nE=S.err.filter(e=>e.lvl=="err").length,nD=S.err.filter(e=>e.lvl=="danger").length,ua=uselessActs(),over=ua.filter(u=>u.k=="alert"),ux=ua.filter(u=>u.k=="exam");
 const overP=Math.min(12,over.length*3),uxP=Math.min(5,ux.length),lsP=Math.min(6,(S.lsPen||0)*2);
 let total=Math.round(tech+cp+bp+op+rp-nE*3-nD*10-overP-uxP-lsP);const out=outcome(),caps=[];let cap=100;
 if(!out.ok){cap=45;caps.push("Issue défavorable évitable : score plafonné à 45")}
 if(!out.ok&&(isArr()||S.stopped)&&sc.id!="hypo"){cap=30;caps.push("Décès ou arrivée en arrêt cardiaque : plafond 30")}
 if(over.length>=5){cap=Math.min(cap,50);caps.push("Sur-déclenchement massif (≥ 5 alertes ou renforts non pertinents) : plafond 50")}
 total=clamp(Math.min(total,cap),0,100);
 return{total,rows,tech,cp,crm,bs,bp,op,dOk,vOk,rp,cxS,sae,W,out,nE,nD,over,ux,overP,uxP,lsP,caps}}
function finish(){if(S.ph=="debrief")return;if(S.ph=="handover")S.saSc=saedScore();S.ph="debrief";S.sco=score();S.dbs=0;const sc=S.sc,s=S.sco.total;
 const st=store.get("smurst",{}),o=st[sc.id]&&typeof st[sc.id]=="object"?st[sc.id]:{},bm=o.bm&&typeof o.bm=="object"?o.bm:{};bm[S.mode]=Math.max(+bm[S.mode]||0,s);
 st[sc.id]={best:Math.max(+o.best||0,S.mode=="Pas à pas"?0:s),bm,last:s,n:(+o.n||0)+1,d:Date.now(),lvl:S.lvl,mode:S.mode};store.set("smurst",st);
 const lg=store.get("smurlog",[]);lg.push({id:sc.id,s,lvl:S.lvl,mode:S.mode,seed:S.seed,d:Date.now()});store.set("smurlog",lg.slice(-50));restoreW();draw();scrollTo(0,0)}

/* ---------- Débriefing : plus / delta (PEARLS adapté au solo), advocacy-inquiry ---------- */
const AIQ=["Je n'y ai pas pensé ou je ne connaissais pas le repère","J'ai donné la priorité à autre chose","J'ai hésité sur l'indication","Je n'ai pas trouvé l'action dans l'appli"];
function pdList(){const s=S.sco,pl=[],dl=[];
 s.rows.filter(r=>r.ok&&!r.late).sort((a,b)=>b.k.p-a.k.p).slice(0,2).forEach(r=>pl.push(`${r.k.l} (${r.t?mmss(r.t):"respecté"})`));
 s.crm.its.filter(i=>i.ok&&!i.na).slice(0,1).forEach(i=>pl.push(i.l));if(S.bil&&S.bil.sc.total>=70)pl.push(`Bilan structuré (${S.bil.sc.total}/100)`);
 S.err.filter(e=>e.lvl=="danger").slice(0,2).forEach(e=>dl.push({x:e.x,obs:`J'ai observé à ${mmss(e.t)} : ${e.x}.`,inq:"Je m'inquiète du risque pour le patient. Qu'est-ce qui t'a amené à ce choix ?",fb:"Repère : relis la fiche, la règle est rappelée dans l'erreur. En situation réelle : annoncer la dose à voix haute et la faire relire.",f:e.f}));
 s.rows.filter(r=>!r.ok||r.late).sort((a,b)=>b.k.p-a.k.p).slice(0,3).forEach(r=>dl.push({x:r.k.l,obs:r.ok?`J'ai observé que « ${r.k.l} » est arrivé à ${mmss(r.t)}, après l'objectif.`:`J'ai observé que « ${r.k.l} » n'a pas été fait.`,inq:"Je m'inquiète de l'effet sur l'évolution du patient. Qu'est-ce qui t'a retenu ?",fb:`Ce qu'il faut retenir : ${r.k.l}.`,f:r.k.f||mainF(S.sc)}));
 s.crm.its.filter(i=>!i.ok&&!i.na).slice(0,2).forEach(i=>dl.push({x:i.l,obs:`J'ai observé : ${i.x}.`,inq:"Je m'inquiète de la sécurité de l'équipe et du patient. Comment l'as-tu vécu ?",fb:{aide:"Règle du service : toute réanimation qui débute (ACR, IOT, amines, VNI, remplissage massif) = appel immédiat du senior ou de la réa.",boucle:"Relire chaque ordre à voix haute : molécule, dose, voie, dilution, patient ; l'IDE répète, tu valides ou tu corriges.",prio:"Le geste vital d'abord (hémorragie, choc, voies aériennes) ; les examens attendent.",reev:"Après chaque traitement : constantes et ABCDE, pour juger de l'effet avant le suivant.",secu:"Sécurité de l'équipe d'abord : une victime de plus n'aide personne.",anti:"Anticiper : matériel adapté au motif, électrodes posées, relais de seringue et O2 calculés avant de partir.",comm:"Message d'ambiance en 20-30 s : situation, dangers, victimes, moyens, demande."}[i.id]||"",f:i.f}));
 return{pl:pl.slice(0,3),dl:dl.slice(0,3)}}
/* ---------- MODE RÉGULATION : tu es le médecin régulateur (HAS 2011 ; échelle de tri ARM SFMU ; pièges HAS EIGS SAMU-SMUR 2018) ---------- */
const PRIO=[["P0","P0 : détresse vitale majeure (minutes)"],["P1","P1 : atteinte patente d'un organe (dans l'heure)"],["P2","P2 : atteinte potentielle (quelques heures)"],["P3","P3 : atteinte stable"]];
const RESP=[["conseil","Conseil médical seul, rappel si aggravation"],["mt","Médecin traitant ou PDSA (consultation non programmée)"],["amb","Ambulance privée vers les urgences"],["vsav","VSAV (sapeurs-pompiers) vers les urgences"],["vsavf","VSAV + pré-alerte de la filière (admission directe)"],["vsavfo","VSAV + forces de l'ordre (ouverture de porte) ; SMUR selon le bilan"],["smur","SMUR (+ VSAV en renfort)"],["smurfo","SMUR + VSAV + forces de l'ordre (ouverture de porte)"],["smurped","SMUR pédiatrique"]];
const RESPN=Object.fromEntries(RESP),PRION=Object.fromEntries(PRIO);
const REGC=[
{id:"rdt",kind:"reg",n:"Régulation : douleur thoracique atypique de la femme",cat:"Régulation",ag:"58 ans",sx:"Femme",kg:0,ter:"Appel du mari",who:"Son mari, très inquiet",f:"scast",
 open:"« Ma femme ne se sent pas bien du tout, elle a mal à l'estomac depuis tout à l'heure, elle a vomi et elle est toute blanche. »",
 q:[["Depuis quand a-t-elle mal ? En continu ?",S=>"« Depuis 1 h 30, ça ne passe pas. »",2],["Où a-t-elle mal ? Ça irradie ?",S=>"« Au creux de l'estomac, ça remonte dans la mâchoire et entre les omoplates ; elle dit que ça serre. »",2],
  ["Antécédents : diabète, tension, tabac, cholestérol ?",S=>"« Diabétique sous insuline, hypertendue, elle fume encore. »",2],["Transpire-t-elle ? Est-elle essoufflée ?",S=>"« Elle est en sueur, elle souffle un peu. »",2],
  ["Est-elle consciente, peut-elle vous parler ?",S=>"« Oui, elle me répond. »",1],["Quel âge a-t-elle ?",S=>"« 58 ans. »",1],
  ["A-t-elle consulté récemment ?",S=>"« Le médecin l'a vue hier pour l'estomac, il a donné un pansement gastrique. »",0],["A-t-elle de la fièvre ?",S=>"« Non. »",0]],
 budget:5,ev:{at:3,x:"« Attendez… elle vient de tomber, elle ne répond plus, elle respire bizarrement ! »",if:S=>S.vx.arr},
 prio:S=>S.vx.arr&&S.rg.evd?{best:["P0"],ok:[]}:{best:["P1"],ok:["P0"]},resp:S=>({best:["smur"],ok:[]}),under:["conseil","mt","amb"],
 adv:S=>[["Repos strict : ne pas la faire marcher ni monter en voiture",1],["Ouvrir la porte, préparer ses ordonnances et ses anciens ECG",1],["Rester joignable ; rappeler immédiatement si malaise ou perte de connaissance",1],["Lui redonner son pansement gastrique et rappeler le médecin demain",0],["L'emmener vous-même aux urgences en voiture",0],["RCP guidée : « appuyez fort et vite au centre de la poitrine », DAE le plus proche, rester en ligne",S.vx.arr&&S.rg.evd?1:0]],
 ref:[["« Ça peut venir du cœur même si ça ressemble à l'estomac : j'envoie une équipe médicale qui fera un électrocardiogramme. »",1],["« C'est probablement l'estomac, comme l'a dit votre médecin hier. »",0],["« Je ne peux rien dire au téléphone, rappelez si ça s'aggrave. »",0]],
 vr(S){S.vx.arr=rnd()<.25},
 obj:["Ne pas se laisser rassurer par une consultation récente (piège HAS « image rassurante »)","Rechercher les signes de gravité et le terrain (femme, diabète)","Engager le bon niveau de réponse","Donner des conseils et une consigne de rappel"],
 msg:["Douleur épigastrique d'une femme diabétique de 58 ans avec sueurs : SCA jusqu'à preuve du contraire, ECG par le SMUR.","Une consultation récente ne doit pas rassurer : piège documenté (HAS, EIGS SAMU-SMUR 2018)."],fiches:["scast","ide_0"]},
{id:"rmn",kind:"reg",n:"Régulation : malaise du nourrisson",cat:"Régulation",ag:"6 semaines",sx:"Garçon",kg:0,ter:"Appel de la mère",who:"La mère, en pleurs",f:"pd_malaise_nourrisson",
 open:"« Mon bébé est devenu tout bleu et tout mou dans mes bras, il ne respirait plus ! Là il pleure… »",
 q:[["Quel âge a-t-il exactement ? Né à terme ?",S=>"« 6 semaines, né à terme. »",2],["Comment est-il maintenant : couleur, respiration, tonus ?",S=>"« Il pleure, il est rose, il bouge bien. »",2],
  ["Combien de temps ça a duré, que s'est-il passé ?",S=>"« 20 à 30 secondes, il dormait après le biberon ; tout mou, les lèvres bleues. »",2],["A-t-il de la fièvre ?",S=>S.vx.fev?"« Je viens de prendre : 38,6 °C. »":"« Non, 37,2 °C. »",2],
  ["Qu'avez-vous fait ? Fallait-il le secouer ou lui faire du bouche-à-bouche ?",S=>"« Je l'ai juste stimulé, il est revenu tout seul. »",1],["Tousse-t-il par quintes ? Quelqu'un tousse à la maison ?",S=>"« Son grand frère tousse depuis 2 semaines. »",1],
  ["A-t-il des bleus ? Est-il tombé ?",S=>"« Non. »",1],["A-t-il bien mangé aujourd'hui ?",S=>"« Oui. »",0]],
 budget:5,ev:{at:3,x:"« Il recommence ! Il devient gris, il ne respire plus ! »",if:S=>S.vx.rec},
 prio:S=>S.vx.rec&&S.rg.evd?{best:["P0"],ok:[]}:{best:["P1","P2"],ok:[]},resp:S=>S.vx.rec&&S.rg.evd?{best:["smurped","smur"],ok:[]}:{best:["amb","vsav"],ok:["smurped"]},under:["conseil","mt"],
 adv:S=>[["Ne pas le laisser seul, le surveiller jusqu'à l'arrivée des secours",1],["Le coucher sur le dos ; s'il ne respire plus, rappeler : je vous guide",1],["Apporter le carnet de santé",1],["Lui donner un sirop contre la toux",0],["Attendre la consultation du pédiatre dans 2 jours",0],["Stimuler, puis 5 insufflations bouche-à-bouche-nez si pas de reprise, je reste en ligne",S.vx.rec&&S.rg.evd?1:0]],
 ref:[["« À 6 semaines, un malaise même résolu doit être vu aujourd'hui à l'hôpital : j'envoie un moyen vers les urgences pédiatriques. »",1],["« Il va bien maintenant, c'était sûrement un reflux. »",0],["« Ce n'est pas grave, voyez votre médecin cette semaine. »",0]],
 vr(S){S.vx.fev=rnd()<.3;S.vx.rec=rnd()<.2},
 obj:["Identifier les critères de haut risque (âge < 60 jours, épisodes répétés)","Rechercher fièvre, coqueluche, maltraitance","Choisir le bon moyen et la bonne destination (urgences pédiatriques)","Consignes de surveillance"],
 msg:["Nourrisson de moins de 60 jours : un malaise même résolu n'est jamais « de bas risque » (fiche pd_malaise_nourrisson).","Un nourrisson qui va bien au téléphone est la définition même du malaise : ne pas se laisser rassurer."],fiches:["pd_malaise_nourrisson","pd_fievre_nourrisson"]},
{id:"ravc",kind:"reg",n:"Régulation : AVC dans la fenêtre thérapeutique",cat:"Régulation",ag:"67 ans",sx:"Homme",kg:0,ter:"Appel de l'épouse",who:"Son épouse",f:"avc",
 open:"« Mon mari n'arrive plus à parler, il a la bouche de travers ! »",
 q:[["À quelle heure exacte l'avez-vous vu normal pour la dernière fois ?",S=>"« À 10h20, on prenait le café ; il est 11h00. »",2],["Qu'est-ce qui ne va pas : visage, bras, parole ?",S=>"« La bouche tombe à droite, il ne bouge plus bien le bras droit, il parle mal. »",2],
  ["Est-il conscient ? Respire-t-il normalement ?",S=>"« Oui, il me regarde, il respire bien. »",2],["Prend-il un anticoagulant ?",S=>S.vx.ac?"« Oui, de l'apixaban pour son cœur. »":"« Non, juste de l'aspirine. »",2],
  ["Est-il diabétique ? Pouvez-vous mesurer sa glycémie ?",S=>"« Non, il n'est pas diabétique. »",1],["Est-il tombé ? S'est-il cogné ?",S=>"« Non, il était assis. »",1],["Quels sont ses autres antécédents ?",S=>"« Tension, cholestérol. »",1],["A-t-il déjà eu ça ?",S=>"« Non, jamais. »",0]],
 budget:5,prio:S=>({best:["P1"],ok:["P0"]}),resp:S=>({best:["vsavf"],ok:["smur"]}),under:["conseil","mt"],
 adv:S=>[["Ne rien lui donner : ni à boire, ni à manger, ni médicament",1],["Noter l'heure, préparer ordonnances et liste des traitements",1],["Le garder allongé ou assis ; rappeler s'il somnole ou vomit",1],["Lui donner une aspirine",0],["Attendre une heure pour voir si ça passe",0]],
 ref:[["« C'est probablement un AVC, chaque minute compte : j'envoie des secours et je préviens l'unité neurovasculaire. »",1],["« C'est peut-être un coup de fatigue, rappelez si ça persiste. »",0],["« Allez voir votre médecin cet après-midi. »",0]],
 vr(S){S.vx.ac=rnd()<.4},
 obj:["Obtenir l'heure du dernier moment vu normal","Rechercher les signes FAST, la conscience, un anticoagulant","Engager un moyen avec pré-alerte de la filière AVC (admission directe)","Consignes : rien par la bouche, ordonnances prêtes"],
 msg:["AVC : l'heure du dernier moment vu normal décide de tout ; pré-alerte de l'UNV dès la régulation.","Un AVC conscient et stable n'exige pas forcément un SMUR : l'enjeu est de ne pas retarder l'imagerie."],fiches:["avc"]},
{id:"rintox",kind:"reg",n:"Régulation : intoxication volontaire, appel d'un tiers",cat:"Régulation",ag:"24 ans",sx:"Femme",kg:0,ter:"Appel d'un ami, pas sur place",who:"Un ami, au téléphone depuis chez lui",f:"intox",
 open:"« Ma copine m'a envoyé un SMS : elle dit qu'elle a pris toutes ses boîtes et qu'elle veut en finir. Elle ne répond plus au téléphone ! »",
 q:[["Quelle est son adresse exacte : étage, code, accès ?",S=>"« 12 rue des Lilas à Melun, 3e étage, code 1945B. »",2],["Qu'a-t-elle pris, combien, à quelle heure ?",S=>S.vx.tri?"« Elle parle des comprimés de sa mère, du Laroxyl, toute la boîte, vers 20h30. »":"« Ses somnifères, du zolpidem, une boîte, avec de la vodka, vers 20h30. »",2],
  ["Quelqu'un est-il sur place ? Qui a les clés ?",S=>"« Personne ; sa sœur a un double mais elle habite à 40 min. »",2],["Quand a-t-elle répondu pour la dernière fois ?",S=>"« Son SMS date de 20h45 ; plus rien depuis. »",2],
  ["Votre nom et votre numéro, pour vous rappeler ?",S=>"« Thomas, je vous donne mon portable. »",1],["Son âge, ses antécédents ?",S=>"« 24 ans, une dépression, une tentative l'an dernier. »",1],["Pourquoi a-t-elle fait ça ?",S=>"« Elle s'est séparée la semaine dernière. »",0]],
 budget:5,prio:S=>({best:["P0","P1"],ok:[]}),resp:S=>S.vx.tri?{best:["smurfo"],ok:["vsavfo"]}:{best:["vsavfo","smurfo"],ok:["smur"]},under:["conseil","mt","amb"],
 adv:S=>[["Rester joignable, continuer à l'appeler et nous rappeler si elle répond",1],["Si vous allez sur place : ne pas vous mettre en danger, rappeler le 15",1],["Prévenir sa sœur pour apporter le double des clés",1],["Attendre qu'elle rappelle demain",0],["Lui dire par SMS de se faire vomir",0]],
 ref:[["« Je prends votre appel au sérieux : j'envoie des secours avec les forces de l'ordre pour ouvrir ; restez joignable. »",1],["« Je ne peux rien faire tant qu'elle n'appelle pas elle-même. »",0],["« C'est sûrement un appel à l'aide, rappelez-la demain. »",0]],
 vr(S){S.vx.tri=rnd()<.6},
 obj:["Obtenir d'abord l'adresse exacte et le numéro de rappel (appelant tiers)","Identifier le toxique et l'heure : un cardiotoxique change le niveau de réponse","Organiser l'accès (forces de l'ordre, clés)","Consignes à l'appelant"],
 msg:["Appelant tiers : adresse et numéro de rappel d'abord ; la victime ne peut plus parler.","Tricycliques (stabilisant de membrane) : SMUR d'emblée ; ouverture de porte par les forces de l'ordre."],fiches:["intox","nm_tox_tricycliques"]}];
function regInit(){const sc=S.sc;S.ph="rbrief";S.rg={asked:[],tr:[{w:"ap",x:sc.open}],evd:0,prio:null,resp:null,adv:{},ref:null,T:0};if(sc.vr)sc.vr(S);S.rg.advO=shuffle(sc.adv(S).map((a,i)=>i));S.rg.refO=shuffle([0,1,2])}
function regAsk(i){const sc=S.sc,g=S.rg;if(g.asked.includes(i)||g.asked.length>=sc.budget)return;const q=sc.q[i];g.asked.push(i);g.T+=20;g.tr.push({w:"mr",x:q[0]},{w:"ap",x:q[1](S)});
 if(sc.ev&&!g.evd&&g.asked.length>=sc.ev.at&&sc.ev.if(S)){g.evd=1;g.tr.push({w:"ev",x:sc.ev.x});S.rg.advO=shuffle(sc.adv(S).map((a,k)=>k))}draw()}
function regScore(){const sc=S.sc,g=S.rg,cw=sc.q.reduce((a,q)=>a+q[2],0),aw=g.asked.reduce((a,i)=>a+sc.q[i][2],0);const R={};
 R.q=Math.round(35*aw/cw);const P=sc.prio(S),Rs=sc.resp(S);R.p=P.best.includes(g.prio)?15:P.ok.includes(g.prio)?8:0;R.r=Rs.best.includes(g.resp)?30:Rs.ok.includes(g.resp)?15:0;
 const adv=sc.adv(S),tt=adv.filter(a=>a[1]).length;let at=0,af=0;adv.forEach((a,i)=>{if(g.adv[i]){if(a[1])at++;else af++}});R.a=clamp(Math.round(10*at/tt-5*af),0,10);
 R.f=g.ref!=null&&sc.ref[g.ref][1]?5:0;R.o=g.asked.slice(0,2).every(i=>sc.q[i][2]>=2)?5:0;
 let tot=R.q+R.p+R.r+R.a+R.f+R.o;const caps=[];if(sc.under.includes(g.resp)){tot=Math.min(tot,40);caps.push("Sous-triage (conseil ou consultation pour une urgence) : score plafonné à 40 (piège HAS « image rassurante »)")}
 if(af){tot=Math.min(tot,50);caps.push("Conseil inadapté ou dangereux donné à l'appelant : plafond 50")}
 if(g.evd&&!["smur","smurped","smurfo"].includes(g.resp)){tot=Math.min(tot,40);caps.push("Détresse vitale pendant l'appel sans engagement d'une équipe médicale : plafond 40")}
 return{total:clamp(tot,0,100),R,P,Rs,caps,missed:sc.q.map((q,i)=>i).filter(i=>sc.q[i][2]>=2&&!g.asked.includes(i))}}
function regFinish(){S.ph="debrief";S.rsco=regScore();const und=S.rsco.caps.some(c=>/Sous-triage|Détresse/.test(c));S.sco={total:S.rsco.total,out:{ok:!und,x:und?"Sous-triage : patient exposé à une perte de chance":"Décision sans perte de chance"},rows:[],nE:0,nD:0};
 const sc=S.sc,s=S.sco.total,st=store.get("smurst",{}),o=st[sc.id]&&typeof st[sc.id]=="object"?st[sc.id]:{};st[sc.id]={best:Math.max(+o.best||0,s),last:s,n:(+o.n||0)+1,d:Date.now(),lvl:S.lvl,mode:S.mode};store.set("smurst",st);
 const lg=store.get("smurlog",[]);lg.push({id:sc.id,s,lvl:S.lvl,mode:S.mode,seed:S.seed,d:Date.now()});store.set("smurlog",lg.slice(-50));draw();scrollTo(0,0)}
function regV(){const sc=S.sc,g=S.rg;
 if(S.ph=="rbrief")return `<div class="card"><div class="lab">Régulation · SAMU · centre 15</div><p style="font-size:17px;font-weight:700;margin:6px 0">Tu es le médecin régulateur.</p><p class="hint">L'assistant de régulation te transfère un appel. Tu as droit à ${sc.budget} questions (20 s chacune), puis tu décides : priorité, niveau de réponse, conseils, reformulation.</p>${objBox()}<div class="bt"><button data-xrgo="call">Prendre l'appel ›</button><button class="alt" data-xl>Retour</button></div></div>`;
 if(S.ph=="rcall")return `<div class="card"><div class="lab">Appel en cours · ${esc(sc.who)} · ${mmss(g.T)}</div><div class="trs">${g.tr.map(t=>`<p class="${t.w}">${t.w=="mr"?"<b>Toi :</b> ":t.w=="ev"?"<b>Alerte :</b> ":""}${esc(t.x)}</p>`).join("")}</div></div>
  <div class="card"><div class="lab">Tes questions (${g.asked.length}/${sc.budget})</div>${sc.q.map((q,i)=>g.asked.includes(i)?"":`<button class="opt" data-xrq="${i}"${g.asked.length>=sc.budget?" disabled":""}>${esc(q[0])}</button>`).join("")}
  <div class="bt"><button data-xrgo="dec">Décider ›</button></div></div>`;
 if(S.ph=="rdec"){const adv=sc.adv(S);return `<div class="card"><div class="lab">Priorité (échelle de tri SFMU)</div>${PRIO.map(([k,l])=>`<button class="opt${g.prio==k?" on":""}" data-xrp="${k}">${esc(l)}</button>`).join("")}
  <div class="lab">Niveau de réponse</div>${RESP.map(([k,l])=>`<button class="opt${g.resp==k?" on":""}" data-xrr="${k}">${esc(l)}</button>`).join("")}
  <div class="lab">Conseils à l'appelant (plusieurs choix)</div>${g.advO.map(i=>adv[i]?`<button class="opt${g.adv[i]?" on":""}" data-xra="${i}" aria-pressed="${!!g.adv[i]}">${esc(adv[i][0])}</button>`:"").join("")}
  <div class="lab">Reformulation et explication</div>${g.refO.map(i=>`<button class="opt${g.ref===i?" on":""}" data-xrf="${i}">${esc(sc.ref[i][0])}</button>`).join("")}
  <div class="bt"><button data-xrgo="end"${g.prio&&g.resp?"":" disabled"}>Valider la décision ›</button><button class="alt" data-xrgo="back">Revenir à l'appel</button></div></div>`}
 return""}
function regDebriefV(){const sc=S.sc,g=S.rg,r=S.rsco,adv=sc.adv(S);
 return `<div class="card"><div class="lab">Débriefing · ${esc(sc.n)} · variante n° ${S.seed%1000}</div><div style="display:flex;align-items:baseline;gap:10px;margin:6px 0"><span class="big" id="smscore" data-v="${r.total}">${r.total}</span><span>/ 100</span></div>
 ${r.caps.map(c=>`<p class="ko" style="font-weight:700">${esc(c)}</p>`).join("")}
 <div class="kv"><span>Questions critiques</span><span>${r.R.q}/35</span><span>Priorité : ${esc(g.prio||"—")}</span><span>${r.R.p}/15</span><span>Réponse : ${esc(RESPN[g.resp]||"—")}</span><span>${r.R.r}/30</span><span>Conseils</span><span>${r.R.a}/10</span><span>Reformulation</span><span>${r.R.f}/5</span><span>Questions critiques d'abord</span><span>${r.R.o}/5</span></div></div>
 <div class="card"><b>Attendu</b><p class="hint">Priorité : ${esc(r.P.best.join(" ou "))}${r.P.ok.length?" (acceptable : "+esc(r.P.ok.join(", "))+")":""}. Réponse : ${esc(r.Rs.best.map(k=>RESPN[k]).join(" ou "))}.</p>
 ${r.missed.length?`<p class="ko">Questions critiques non posées : ${esc(r.missed.map(i=>sc.q[i][0]).join(" ; "))}</p>`:`<p class="ok">Toutes les questions critiques posées.</p>`}
 <p class="hint">Conseils attendus : ${esc(adv.filter(a=>a[1]).map(a=>a[0]).join(" ; "))}.</p></div>
 <div class="card"><b>Messages clés</b>${sc.msg.map(m=>`<p>› ${esc(m)}</p>`).join("")}${(sc.fiches||[]).map(f=>`<button class="lnk" data-o="f:${esc(f)}">${esc(ftitle(f))} ›</button>`).join("")}</div>
 <details class="card"><summary><b>Transcription</b></summary><div class="trs">${g.tr.map(t=>`<p class="${t.w}">${t.w=="mr"?"<b>Toi :</b> ":""}${esc(t.x)}</p>`).join("")}</div></details>
 <div class="bt"><button data-xrep>Rejouer la même variante</button><button class="alt" data-xnew>Nouvelle variante</button><button class="alt" data-xl>Autres scénarios</button></div>`}
/* ---------- MODE AFFLUX / NOVI : premier SMUR sur un accident à victimes multiples (fiche tr_sse : START, UA/UR ; référentiel §3.5, §4.4) ---------- */
const NVC=[["UA","UA (EU / U1)"],["UR","UR (U2 / U3)"],["IMP","Impliqué"],["DCD","Décédé"]];
const NVD=[["tc1","Trauma center de niveau 1"],["sau","SAU le plus proche"],["urgped","Urgences pédiatriques"],["pri","Point de regroupement des impliqués"]];
const NVV=S=>[
 {id:1,d:"Conducteur du fourgon, 45 ans, incarcéré, conscient, cuisse droite déformée.",m:0,fr:S.vx.v1?34:24,po:1,trc:2,ob:1,cat:S.vx.v1?"UA":"UR",g:null,dest:"tc1"},
 {id:2,d:"Passagère avant du VL, 30 ans, inconsciente, respiration ronflante.",m:0,fr:"8, puis 14 après libération des voies aériennes",po:1,trc:2,ob:0,cat:"UA",g:"lva",dest:"tc1"},
 {id:3,d:"Homme de 40 ans assis au sol, plaie du bras gauche qui saigne en jet, pâle.",m:0,fr:28,po:0,trc:4,ob:1,cat:"UA",g:"garrot",dest:"tc1"},
 {id:4,d:"Femme de 30 ans debout, plaie du cuir chevelu, marche vers vous.",m:1,cat:"UR",dest:"sau"},
 {id:5,d:"Enfant de 8 ans qui pleure dans les bras d'un témoin, marche, aucune lésion visible.",m:1,cat:"IMP",dest:"pri"},
 {id:6,d:"Homme de 70 ans, passager arrière du VL, ne respire pas après libération des voies aériennes.",m:0,fr:0,cat:"DCD",dest:null},
 {id:7,d:"Homme de 25 ans allongé, douleur du bassin, ne peut pas se lever, pâle et moite.",m:0,fr:26,po:0,trc:4,ob:1,cat:"UA",g:null,dest:"tc1"},
 {id:8,d:"Femme de 50 ans, marche, douleur thoracique sous la ceinture, très angoissée.",m:1,cat:"UR",dest:"sau"}];
const NVAM={t:["AVP fourgon contre VL confirmé, nombreuses victimes","Accident sans gravité, 1 blessé léger","Incendie de véhicule"],d:["Circulation sur la RD, carburant au sol : balisage par les pompiers","Aucun danger","Zone non sécurisée : j'attends les forces de l'ordre"],
 n:["8 victimes : au moins 3 urgences absolues présumées, 1 décédé, 1 incarcéré","2 victimes légères","8 victimes, toutes urgences relatives"],m:["1 VSAV et 1 FPT sur place, gendarmerie en route","Équipe SMUR seule","Hélicoptère posé"],
 q:["Déclenchement du plan NOVI, 2 SMUR et 4 VSAV en renfort, désincarcération ; bilan à suivre","Pas de renfort pour l'instant","Demande d'un 2e SMUR uniquement"]};
const NOVIS=[{id:"novi",kind:"novi",n:"Afflux de victimes : AVP fourgon contre VL, 8 victimes",cat:"NOVI",ag:"8 victimes",sx:"Plusieurs",kg:0,ter:"Premier SMUR sur les lieux",f:"tr_sse",
 obj:["Ne pas soigner la première victime : état des lieux, message d'ambiance < 2 min","Trier toutes les victimes avec START (UA / UR / impliqués / décédés)","Gestes de survie seulement pendant le tri (garrot, libération des voies aériennes)","Demander les moyens adaptés et organiser l'évacuation des UA"],
 msg:["Premier médecin sur place : on ne soigne pas, on évalue, on alerte, on trie.","START : marche → UR ou impliqué ; FR > 30, pouls radial absent ou TRC > 2 s, n'obéit pas → UA.","Le seul geste pendant le tri : celui qui sauve tout de suite (garrot, voies aériennes)."],fiches:["tr_sse","tr_avp","tr_g_garrot"]}];
function noviInit(){S.ph="nbrief";S.nv={T:0,amb:{},ambT:null,treat:0,tri:{},g:{},gx:0,moy:{smur:0,vsav:0,novi:0,heli:0,fo:0},ev:[],evd:{}};S.vx.v1=rnd()<.3;S.nv.V=shuffle(NVV(S));S.nv.amO={};for(const k in NVAM)S.nv.amO[k]=shuffle([0,1,2])}
function nvAct(x){const n=S.nv;
 if(x=="treat"){n.treat=1;n.T+=300;n.g[3]="garrot";log("err","Soins à la première victime (garrot, pansement) avant tout état des lieux : 5 min perdues pour les 7 autres")}
 if(x=="amb"){n.ambT=n.T;n.T+=30;let k=0;for(const r in NVAM)if(n.amb[r]===0)k++;n.ambSc=k/5;log("act","Message d'ambiance transmis à "+mmss(n.T))}
 draw()}
function nvTri(id,c){const n=S.nv;if(n.tri[id]==null)n.T+=30;n.tri[id]=c;draw()}
function nvGest(id,g){const n=S.nv;if(n.g[id])return;n.g[id]=g;n.T+=20;const v=n.V.find(x=>x.id==id);if(!v.g||v.g!=g)n.gx++;draw()}
function nvScore(){const n=S.nv,V=n.V,R={};const amb=n.ambT!=null&&n.ambT<=120&&!n.treat;R.a=(amb?10:n.ambT!=null?4:0)+Math.round(10*(n.ambSc||0));R.t=n.treat?0:10;
 let tr=0,under=0;V.forEach(v=>{const c=n.tri[v.id];if(c==v.cat)tr+=5;else if(c&&v.cat=="UA"&&c!="UA")under++;else if(c=="UA"&&v.cat!="UA")tr+=2});R.tr=tr;
 R.g=clamp((n.g[3]=="garrot"?5:0)+(n.g[2]=="lva"?5:0)-2*n.gx,0,10);const m=n.moy;R.m=(m.smur>=2?3:0)+(m.vsav>=4?3:0)+(m.novi?4:0);
 const ua=V.filter(v=>v.cat=="UA").map(v=>v.id),k3=Math.min(3,ua.length),f3=n.ev.slice(0,k3);R.e=(f3.length==k3&&f3.every(i=>ua.includes(i))?6:0)+(n.ev.filter(i=>ua.includes(i)).every(i=>n.evd[i]=="tc1")&&n.ev.some(i=>ua.includes(i))?4:0);
 let tot=R.a+R.t+R.tr+R.g+R.m+R.e;const caps=[];if(under||(n.g[3]!="garrot")){if(n.g[3]!="garrot"&&under){tot=Math.min(tot,45);caps.push("Décès évitable : hémorragie du bras non garrottée et urgence absolue sous-triée : plafond 45")}}
 if(n.ambT==null){tot=Math.min(tot,50);caps.push("Aucun message d'ambiance : les renforts ne sont pas déclenchés, plafond 50")}
 return{total:clamp(tot,0,100),R,under,caps}}
function nvFinish(){S.ph="debrief";S.nsco=nvScore();S.sco={total:S.nsco.total,out:{ok:!S.nsco.caps.length,x:""},rows:[],nE:0,nD:0};const sc=S.sc,s=S.sco.total,st=store.get("smurst",{}),o=st[sc.id]&&typeof st[sc.id]=="object"?st[sc.id]:{};
 st[sc.id]={best:Math.max(+o.best||0,s),last:s,n:(+o.n||0)+1,d:Date.now(),lvl:S.lvl,mode:S.mode};store.set("smurst",st);const lg=store.get("smurlog",[]);lg.push({id:sc.id,s,lvl:S.lvl,mode:S.mode,seed:S.seed,d:Date.now()});store.set("smurlog",lg.slice(-50));draw();scrollTo(0,0)}
const nvStart=v=>v.m?"Marche":`Ne marche pas · FR ${v.fr}${v.po!=null?` · pouls radial ${v.po?"présent":"absent"} · TRC ${v.trc} s · ${v.ob?"obéit aux ordres":"n'obéit pas"}`:""}`;
function noviV(){const n=S.nv,sc=S.sc;
 if(S.ph=="nbrief")return `<div class="card"><div class="lab">Afflux de victimes · NOVI · ${esc(clkS(n.T))}</div><p style="font-size:17px;font-weight:700;margin:6px 0">Tu es le premier médecin SMUR sur les lieux.</p><p class="hint">RD de campagne, 17h40, fourgon contre véhicule léger. Un VSAV et un fourgon pompe sont sur place ; gendarmerie en route. Jusqu'à l'arrivée du directeur des secours médicaux, c'est toi qui organises.</p>${objBox()}<div class="bt"><button data-xnv="arr">Arriver sur les lieux ›</button><button class="alt" data-xl>Retour</button></div></div>`;
 if(S.ph=="narr")return `<div class="card"><div class="lab">Sur les lieux · T+${mmss(n.T)}</div><p>Fourgon couché sur le bas-côté, VL encastré. Un homme crie et saigne du bras à 3 m de toi. Des victimes marchent, d'autres sont au sol ; carburant sur la chaussée. Les pompiers balisent.</p>
  ${n.treat?`<p class="ko">Tu as soigné la victime n° 3 : 5 min écoulées.</p>`:`<button class="opt" data-xnv="treat">Soigner tout de suite l'homme qui saigne (pansement, garrot, VVP)</button>`}
  <div class="lab">Message d'ambiance (M/ETHANE adapté)</div>${Object.keys(NVAM).map(k=>`<div class="hint" style="margin-top:6px">${esc({t:"Situation",d:"Dangers, accès",n:"Victimes",m:"Moyens sur place",q:"Demande"}[k])}</div>${n.amO[k].map(i=>`<button class="opt${n.amb[k]===i?" on":""}" data-xnvm="${k}" data-v="${i}">${esc(NVAM[k][i])}</button>`).join("")}`).join("")}
  <div class="bt"><button data-xnv="amb"${Object.keys(n.amb).length==5&&n.ambT==null?"":" disabled"}>${n.ambT!=null?"Message transmis à T+"+mmss(n.ambT):"Transmettre le message d'ambiance"}</button><button class="alt" data-xnv="tri">Commencer le triage ›</button></div></div>`;
 if(S.ph=="ntri")return `<div class="card"><div class="lab">Triage START · T+${mmss(n.T)} · ${Object.keys(n.tri).length}/8</div><p class="hint">Pour chaque victime : catégorie, et seulement un geste de survie immédiat si nécessaire.</p></div>
  ${n.V.map(v=>`<div class="card nvc"><b>Victime ${v.id}</b><p style="margin:4px 0">${esc(v.d)}</p><p class="hint">${esc(nvStart(v))}</p><div class="sg">${NVC.map(([k,l])=>`<button data-xnvt="${v.id}" data-v="${k}" class="${n.tri[v.id]==k?"on":""}">${esc(l)}</button>`).join("")}</div>
  <div class="sg">${n.g[v.id]?`<span class="hint">Geste : ${esc(n.g[v.id]=="garrot"?"garrot posé":"voies aériennes libérées, PLS")}</span>`:`<button data-xnvg="${v.id}" data-v="garrot">Garrot</button><button data-xnvg="${v.id}" data-v="lva">LVA + PLS</button>`}</div></div>`).join("")}
  <div class="bt"><button data-xnv="moy"${Object.keys(n.tri).length==8?"":" disabled"}>Demande de moyens ›</button></div>`;
 if(S.ph=="nmoy"){const m=n.moy,stp=(k,l)=>`<div class="kv" style="align-items:center"><span>${esc(l)}</span><span class="sg" style="margin:0"><button data-xnvs="${k}" data-v="-1" aria-label="moins">−</button><b style="min-width:28px;text-align:center;display:inline-block">${m[k]}</b><button data-xnvs="${k}" data-v="1" aria-label="plus">+</button></span></div>`;
  return `<div class="card"><div class="lab">Demande de moyens au régulateur · T+${mmss(n.T)}</div>${stp("smur","SMUR supplémentaires")}${stp("vsav","VSAV supplémentaires")}
  ${[["novi","Déclencher le plan NOVI (PMA, DSM)"],["heli","Hélicoptère sanitaire"],["fo","Renfort des forces de l'ordre"]].map(([k,l])=>`<button class="opt${m[k]?" on":""}" data-xnvb="${k}" aria-pressed="${!!m[k]}">${esc(l)}</button>`).join("")}
  <div class="bt"><button data-xnv="evac">Évacuations ›</button></div></div>`}
 if(S.ph=="nevac"){const ua=n.V.filter(v=>n.tri[v.id]&&n.tri[v.id]!="DCD");return `<div class="card"><div class="lab">Ordre d'évacuation (touche dans l'ordre) · destination</div><p class="hint">Ordre choisi : ${n.ev.map(i=>"n° "+i).join(", ")||"—"}</p>
  ${ua.map(v=>`<div class="card nvc"><b>Victime ${v.id}</b> <span class="hint">(${esc(n.tri[v.id])})</span><div class="sg"><button data-xnve="${v.id}" class="${n.ev.includes(v.id)?"on":""}">${n.ev.includes(v.id)?"n° "+(n.ev.indexOf(v.id)+1):"Évacuer"}</button></div>
  <div class="sg">${NVD.map(([k,l])=>`<button data-xnvd="${v.id}" data-v="${k}" class="${n.evd[v.id]==k?"on":""}">${esc(l)}</button>`).join("")}</div></div>`).join("")}
  <div class="bt"><button data-xnv="end"${n.ev.length>=3?"":" disabled"}>Terminer ›</button></div></div>`}
 return""}
function noviDebriefV(){const n=S.nv,r=S.nsco,sc=S.sc;
 return `<div class="card"><div class="lab">Débriefing · ${esc(sc.n)} · variante n° ${S.seed%1000}</div><div style="display:flex;align-items:baseline;gap:10px;margin:6px 0"><span class="big" id="smscore" data-v="${r.total}">${r.total}</span><span>/ 100</span></div>${r.caps.map(c=>`<p class="ko" style="font-weight:700">${esc(c)}</p>`).join("")}
 <div class="kv"><span>Message d'ambiance (< 2 min, contenu)</span><span>${r.R.a}/20</span><span>Pas de soins avant le tri</span><span>${r.R.t}/10</span><span>Triage START</span><span>${r.R.tr}/40</span><span>Gestes de survie</span><span>${r.R.g}/10</span><span>Moyens demandés</span><span>${r.R.m}/10</span><span>Évacuation des UA</span><span>${r.R.e}/10</span></div></div>
 <div class="card"><b>Triage : toi / attendu</b><div class="ob" style="margin-top:6px">${n.V.slice().sort((a,b)=>a.id-b.id).map(v=>`<div><span class="${n.tri[v.id]==v.cat?"ok":"ko"}">${n.tri[v.id]==v.cat?"✓":"✗"}</span><span>Victime ${v.id} : ${esc(n.tri[v.id]||"—")} / ${esc(v.cat)}${v.g?` (geste attendu : ${v.g=="garrot"?"garrot":"libération des voies aériennes"})`:""}</span><span></span></div>`).join("")}</div></div>
 <div class="card"><b>Messages clés</b>${sc.msg.map(m=>`<p>› ${esc(m)}</p>`).join("")}${sc.fiches.map(f=>`<button class="lnk" data-o="f:${esc(f)}">${esc(ftitle(f))} ›</button>`).join("")}</div>
 <div class="bt"><button data-xrep>Rejouer la même variante</button><button class="alt" data-xnew>Nouvelle variante</button><button class="alt" data-xl>Autres scénarios</button></div>`}
const clkS=t=>{const m=1060+Math.round(t/60);return String(Math.floor(m/60)).padStart(2,"0")+"h"+String(m%60).padStart(2,"0")};
/* ---------- poids du patient dans le champ #w (doses des fiches d'aide), restauré ensuite ---------- */
const wEl=()=>document.getElementById("w");
function putW(v){const w=wEl();if(!w)return;if(w.value!==v){w.value=v;w.dispatchEvent(new Event("input",{bubbles:true}))}}
function setSimW(kg){const w=wEl();if(!w||!(kg>0))return;if(store.get("smurWsave",null)==null)store.set("smurWsave",w.value);putW(String(kg).replace(".",","))}
function restoreW(){const s=store.get("smurWsave",null);if(s==null)return;store.del("smurWsave");putW(String(s))}

/* ---------- ECG animé (canvas) ---------- */
const gs=(x,s)=>Math.exp(-x*x/(2*s*s)),sg=x=>1/(1+Math.exp(-x));
function beat(d,k){if(k=="w")return .5*gs(d,.06)-.15*gs(d-.13,.05)+.12*gs(d-.42,.09);
 let y=(k=="f"?0:.12*gs(d+.17,.025))-.08*gs(d+.03,.008)+gs(d,.011)-.22*gs(d-.03,.01)+.28*gs(d-.3,.055);if(k=="st")y+=.24*sg((d-.045)/.008)*sg((.3-d)/.03);if(k=="wq")y=.9*gs(d,.035)-.3*gs(d-.06,.03)+.2*gs(d-.3,.06);return y}
function monState(){if(!S||S.sc.kind)return null;const nn=S.mon=="v2"&&S.v2;const rh=nn?S.rh2:S.rh,v=nn?S.v2:S.v,con=nn?(S.f.nnspo2||S.f.nnsec!=null):(S.f.scope||S.f.pads||S.f.pre);return{rh,v,con,nn}}
function sample(tt){const m=monState();if(!m||!m.con)return 0;const rh=m.rh,f=S.f;let y=0;
 if(rh=="fv")y=(.35*Math.sin(2*Math.PI*4.8*tt)+.22*Math.sin(2*Math.PI*6.9*tt+1.3)+.12*Math.sin(2*Math.PI*3.1*tt+.5))*(.7+.3*Math.sin(2*Math.PI*.4*tt));
 else if(rh=="tv")y=.8*Math.sin(2*Math.PI*3*tt)+.2*Math.sin(2*Math.PI*6*tt);
 else if(rh=="asys")y=.015*Math.sin(2*Math.PI*.3*tt);
 else{const fc=rh=="aesp"?36:Math.max(30,m.v.fc||60);if(tt>=ecgS.nextR){ecgS.prevR=ecgS.nextR;ecgS.nextR+=60/fc*(rh=="fa"?.65+Math.random()*.7:1)}
  const k=rh=="aesp"?"w":rh=="fa"?"f":S.sc.id=="tri"&&!m.nn&&S.f.Q>=120?"wq":(f.st&&!m.nn&&!isArr())||(S.sc.id=="acr"&&f.rosc!=null&&!m.nn)?"st":"n";y=beat(tt-ecgS.prevR,k)+beat(tt-ecgS.nextR,k);if(rh=="fa")y+=.05*Math.sin(2*Math.PI*6.3*tt)+.03*Math.sin(2*Math.PI*8.7*tt)}
 if(!m.nn&&ARR.includes(rh)&&(f.mce||f.lucas))y+=(f.lucas?.45:.4+.15*Math.sin(tt*.9))*Math.sin(2*Math.PI*1.85*tt);
 return y+(Math.random()-.5)*.02}
const RM=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function frame(ts){raf=0;const cv=root&&root.querySelector("#smcv");if(!cv||!S||!(S.ph=="pec"||S.ph=="transport"))return;raf=requestAnimationFrame(frame);
 const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(cv.clientWidth*dpr),H=Math.round(cv.clientHeight*dpr);if(!W||!H)return;const ctx=cv.getContext("2d");
 if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H;ecgS.x=0;ecgS.py=null;ecgS.last=ts/1000;ctx.clearRect(0,0,W,H)}
 const now=ts/1000;let dt=now-ecgS.last;ecgS.last=now;if(dt<=0)return;if(dt>.25)dt=.05;const m=monState(),pxs=100*dpr,mid=H*.6,amp=H*.42;
 ctx.strokeStyle=m&&m.con?"#3fe07f":"#2c4a40";ctx.lineWidth=1.6*dpr;ctx.lineJoin="round";
 if(RM()){if(now-(ecgS.stat||0)<1)return;ecgS.stat=now;ctx.clearRect(0,0,W,H);ctx.beginPath();const n=Math.ceil(W/pxs*250);for(let i=0;i<n;i++){ecgS.tt+=1/250;const x=i*pxs/250,y=mid-sample(ecgS.tt)*amp;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();return}
 const n=Math.max(1,Math.ceil(dt*250));ctx.beginPath();if(ecgS.py!=null)ctx.moveTo(ecgS.x,ecgS.py);
 for(let i=0;i<n;i++){ecgS.tt+=dt/n;ecgS.x+=pxs*dt/n;if(ecgS.x>W){ecgS.x=0;ctx.stroke();ctx.beginPath();ecgS.py=null}ctx.clearRect(ecgS.x,0,14*dpr,H);const y=mid-sample(ecgS.tt)*amp;if(ecgS.py==null)ctx.moveTo(ecgS.x,y);else ctx.lineTo(ecgS.x,y);ecgS.py=y}
 ctx.stroke()}

/* ---------- RENDU ---------- */
const CSS=`<style>
body.smfull .top,body.smfull #nav{display:none!important}
.smx{display:grid;gap:10px}.smx.pb{padding-bottom:calc(118px + env(safe-area-inset-bottom))}.smx .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}.smx .hint{color:var(--mut);font-size:13px;margin:4px 0 0}
.smx .it{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 14px;min-height:56px;cursor:pointer;color:var(--ink)}.smx .it small{display:block;color:var(--mut);font-size:13px}.smx .it .tg{flex:none;font-size:12px;color:var(--mut);border:1px solid var(--line);border-radius:8px;padding:2px 7px;min-width:66px;text-align:center}
.smx .sec{font-size:13px;font-weight:800;color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin:8px 2px 0}
.smx .sg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.smx .sg button{min-height:44px;min-width:44px;padding:0 12px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:14px;cursor:pointer}.smx .sg button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.smx .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.smx .bt button,.smx .pb1{min-height:48px;padding:0 16px;border-radius:12px;border:0;background:var(--red-fill);color:#fff;font-weight:700;cursor:pointer;font-size:15px}.smx .bt button.alt,.smx .pb1.alt{background:var(--card);color:var(--ink);border:1px solid var(--line)}.smx button:disabled{opacity:.45;cursor:default}
.smx .lab{font-size:13px;color:var(--mut);font-weight:700;margin-top:8px}.smx .lnk{border:0;background:none;color:var(--teal);font-weight:600;padding:10px 0;min-height:44px;cursor:pointer;font-size:14px;text-align:left}
.smx .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.smx .grid button{min-height:52px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-align:left;padding:8px 10px;font-size:14px;line-height:1.25;cursor:pointer;font-weight:600}
.smx .grid button.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 16%,var(--card))}.smx .grid button.dg{border-color:var(--red)}.smx .grid button small{display:block;font-weight:400;color:var(--mut);font-size:12px}
.smx .gh{grid-column:1/-1;font-size:12px;color:var(--mut);font-weight:700;margin:6px 2px 0;text-transform:uppercase;letter-spacing:.03em}
.smx .opt{display:block;width:100%;text-align:left;min-height:48px;padding:10px 12px;margin:6px 0;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;font-size:15px}.smx .opt.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 16%,var(--bg))}
.smx .smtop{position:sticky;top:0;z-index:6;display:grid;gap:6px;background:var(--bg);padding:calc(4px + env(safe-area-inset-top)) 0 6px}
.smx .hd{display:flex;align-items:center;gap:6px}.smx .hd b{flex:1;font-size:14px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.smx .hd button{min-height:44px;min-width:44px;padding:0 10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:13px;cursor:pointer}
.smx .mon{background:#041014;border-radius:14px;padding:6px 10px;color:#dfe9eb;border:1px solid #17333a;font-variant-numeric:tabular-nums}
.smx .mh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;font-weight:700;min-height:28px}.smx .mh .rh{color:#3fe07f}.smx .mh .ck{color:#dfe9eb;font-size:14px}.smx .mh button{min-height:44px;min-width:44px;padding:0 10px;border-radius:10px;border:1px solid #2c4a50;background:#0b1e23;color:#dfe9eb;font-size:13px;cursor:pointer}.smx .mh button.on{background:#3cc3b6;color:#04201d;border-color:#3cc3b6}
.smx #smcv{display:block;width:100%;height:46px;margin:2px 0}.smx .mon.mini #smcv,.smx .mon.mini .m2{display:none}
.smx .mg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px 6px}.smx .mg div{line-height:1.05}.smx .mg i{display:block;font-style:normal;font-size:11px;opacity:.85}.smx .mg b{font-size:21px;font-weight:800;white-space:nowrap}
.smx .c-fc b,.smx .c-fc i{color:#3fe07f}.smx .c-pa b,.smx .c-pa i{color:#ff7b7b}.smx .c-sp b,.smx .c-sp i{color:#4dd8f0}.smx .c-co b,.smx .c-co i{color:#ffd34d}.smx .c-fr b,.smx .c-fr i{color:#f4f7f7}.smx .c-x b{font-size:18px;color:#c9d3d6}.smx .c-x i{color:#9fb2b6}
.smx .mg .al b{animation:smbl 1s steps(2) infinite}@keyframes smbl{50%{opacity:.35}}.smx .ms{font-size:12px;color:#9fb2b6;margin-top:2px;min-height:15px}
.smx .srs{border-left:4px solid var(--teal)}.smx .srs.alm{border-left-color:var(--red)}.smx .srs b{display:block;margin-bottom:2px}.smx .lg{display:grid;gap:4px;font-size:13px;max-height:220px;overflow:auto}.smx .lg div{display:grid;grid-template-columns:48px minmax(0,1fr);gap:6px;border-top:1px solid var(--line);padding-top:4px}.smx .lg .tm{color:var(--mut);font-variant-numeric:tabular-nums}
.smx .lg .err{color:var(--warn)}.smx .lg .dng{color:var(--red);font-weight:700}.smx .lg .ok{color:var(--ok);font-weight:600}.smx .lg .evt{font-weight:700}.smx .lg .ide,.smx .lg .reg{color:var(--teal)}
.smx .smbar{position:fixed;left:0;right:0;bottom:0;z-index:8;background:var(--card);border-top:1px solid var(--line);padding:6px 8px calc(6px + env(safe-area-inset-bottom));display:grid;gap:6px;box-shadow:0 -4px 14px #0002}
.smx .smbar .tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.smx .smbar .tabs button{min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:13px;font-weight:700;cursor:pointer;padding:0 2px}.smx .smbar .tabs button.on{background:var(--ink);color:var(--bg)}
.smx .smbar .pr{display:flex;gap:6px}.smx .smbar .pr button{flex:1;min-height:44px;border-radius:12px;border:0;background:var(--red-fill);color:#fff;font-weight:700;font-size:14px;cursor:pointer}.smx .smbar .pr button.alt{background:var(--bg);color:var(--ink);border:1px solid var(--line)}
.smx .smscr{position:fixed;inset:0;background:#0006;z-index:19}.smx .smsh{position:fixed;left:4px;right:4px;bottom:0;z-index:20;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:16px 16px 0 0;box-shadow:0 -8px 28px #0006;max-height:78vh;overflow:auto;padding:12px 14px calc(12px + env(safe-area-inset-bottom));display:grid;gap:8px}
.smx .smsh label{display:flex;align-items:center;gap:8px;font-size:15px;flex-wrap:wrap}.smx .smsh input,.smx .smsh select,.smx input.fld{height:44px;border-radius:10px;border:1px solid var(--fld);background:var(--bg);color:var(--ink);font-size:16px;padding:0 8px;min-width:0}.smx .smsh input{width:120px;text-align:right}
.smx .ob{display:grid;gap:2px;font-size:13px}.smx .ob div{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:6px}.smx .ob .tm{color:var(--mut);font-variant-numeric:tabular-nums}
.smx .big{font-size:34px;font-weight:800;line-height:1}.smx .cd{font-size:44px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--red)}
.smx .kv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;font-size:14px}.smx .kv>span:nth-child(2n){font-weight:700;text-align:right}
.smx .ok{color:var(--ok)}.smx .ko{color:var(--red)}.smx .wn{color:var(--warn)}
.smx textarea{width:100%;border-radius:10px;border:1px solid var(--fld);background:var(--bg);color:var(--ink);font:15px/1.4 system-ui;padding:8px}
.smx .chips{display:flex;flex-wrap:wrap;gap:6px}.smx .chip{display:flex;align-items:center;gap:2px;border:1px solid var(--teal);border-radius:12px;background:color-mix(in srgb,var(--teal) 12%,var(--card));font-size:13px;font-weight:700;padding-left:8px}.smx .chip button{min-height:44px;min-width:40px;border:0;background:none;color:var(--ink);font-size:15px;cursor:pointer}
.smx .prev{font-size:14px;line-height:1.45;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px}.smx .trs p{margin:6px 0}.smx .trs .mr{color:var(--teal)}.smx .trs .ev{color:var(--red);font-weight:700}
.smx .steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.smx .steps button{min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:12px;font-weight:700;cursor:pointer}.smx .steps button.on{background:var(--ink);color:var(--bg)}
.smx svg text{fill:var(--mut);font-size:10px}.smx .nvc{padding:10px 12px}.smx details summary{cursor:pointer;min-height:32px}
</style>`;
const sgx=(k,opts,cur)=>`<div class="sg" role="group">${opts.map(o=>`<button type="button" data-xp="${esc(k)}" data-v="${esc(o)}" class="${o==cur?"on":""}" aria-pressed="${o==cur}">${esc(o)}</button>`).join("")}</div>`;
const aide=(id,pre)=>id&&S&&S.lvl=="Interne"?`<button class="lnk" data-o="f:${esc(id)}">${esc(pre||"Aide")} : ${esc(ftitle(id))} ›</button>`:"";
const fl=(id)=>id?`<button class="lnk" data-o="f:${esc(id)}" style="min-height:0;padding:0">${esc(ftitle(id))} ›</button>`:"";
function objBox(){const sc=S.sc;if(S.lvl=="Expert")return `<p class="hint"><b>Mode examen :</b> ${sc.obj?sc.obj.length:0} objectifs masqués, révélés au débriefing.</p>`;return `<div class="lab">Objectifs de la séance</div><div class="ob">${(sc.obj||[]).map(o=>`<div><span>›</span><span>${esc(o)}</span><span></span></div>`).join("")}</div>`}
const MODES=[["prim","SMUR primaire"],["tih","Transferts interhospitaliers (TIH)"],["reg","Régulation médicale"],["novi","Afflux de victimes (NOVI)"]];
const modeOf=c=>c.kind||c.mode||"prim";
function listV(){const p=pref(),st=store.get("smurst",{}),lg=store.get("smurlog",[]),all=ALL();
 return CSS+`<div class="smx"><div class="card"><b>Simulation SMUR</b><p class="hint">${all.length} scénarios en solo, hors ligne : intervention primaire, transfert, régulation, afflux de victimes. Le patient évolue selon tes actions ; doses vérifiées au poids ; bilan à construire ; débriefing structuré.</p>
 <div class="lab">Niveau</div>${sgx("lvl",LVLS,p.lvl)}<p class="hint">Interne : repères, objectifs, l'IDE te souffle les oublis. Senior : aide payante, l'IDE peut se tromper. Expert : aucune aide, objectifs masqués, erreurs de l'IDE.</p>
 <div class="lab">Temps</div>${sgx("mode",["Temps réel","Accéléré ×4","Pas à pas"],p.mode)}<p class="hint">Pas à pas : l'horloge n'avance qu'avec tes actions (score d'entraînement, non classé).</p>
 <div class="lab">Aléa</div>${sgx("alea",["Tirage du jour","Libre"],p.alea)}<p class="hint">Tirage du jour : même variante pour tout le monde aujourd'hui. Libre : variante au hasard.</p>
 <div class="bt"><button class="alt" data-xfil>Mes filières locales ›</button></div>
 <details style="margin-top:6px"><summary><b>Pré-briefing</b> (à lire une fois)</summary><p class="hint">Contrat de fiction : on joue comme en vrai, avec les moyens d'une UMH. L'erreur est attendue et sert à apprendre ; rien ne quitte ce téléphone. Le temps simulé avance avec chaque geste. L'IDE exécute tes ordres après les avoir relus : vérifie chaque relecture. Les doses viennent des fiches de l'appli ; les délais sans source sont des objectifs pédagogiques.</p></details></div>
 ${MODES.map(([m,l])=>{const it=all.filter(c=>modeOf(c)==m);return it.length?`<div class="sec">${esc(l)} (${it.length})</div><div style="display:grid;gap:8px">${it.map(c=>{const b=st[c.id];return `<button class="it" data-xs="${c.id}"><span class="tg">${esc(c.cat)}</span><span style="flex:1"><b>${esc(c.n)}</b><small>${esc(c.sx)}, ${esc(c.ag)}${c.kg?", "+fr(c.kg)+" kg":""} · ${esc(c.ter)}</small>${b&&typeof b=="object"?`<small>Meilleur score classé : ${+b.best||0}/100 · ${+b.n||0} essai${(+b.n||0)>1?"s":""}</small>`:""}</span>›</button>`}).join("")}</div>`:""}).join("")}
 ${lg.length?`<div class="card"><b>Derniers essais</b><div class="ob" style="margin-top:6px">${lg.slice(-6).reverse().map(x=>{const c=all.find(s=>s.id==x.id);return c?`<div><span></span><span>${new Date(+x.d||0).toLocaleDateString("fr-FR",{day:"numeric",month:"short"})} · ${esc(c.n)} (${esc(x.lvl||"")}${x.mode=="Pas à pas"?", pas à pas":""})</span><b>${+x.s||0}</b></div>`:""}).join("")}</div><div class="bt"><button class="alt" data-xr>${root&&root.dataset.rz?"Confirmer l'effacement":"Effacer la progression"}</button></div></div>`:""}
 <p class="hint">Entraînement : vérifier les protocoles locaux. Données enregistrées sur cet appareil uniquement.</p></div>`}
function filV(){const v=fil();return CSS+`<div class="smx"><div class="card"><b>Mes filières locales</b><p class="hint">Le simulateur ne nomme aucun établissement. Saisis tes centres habituels : ils seront repris dans les dialogues (régulateur, orientation). Stockés sur cet appareil uniquement.</p>
 ${FILK.map(([k,l])=>`<label class="lab" style="display:block">${esc(l)}<input class="fld" style="width:100%;margin-top:4px" data-fil="${k}" value="${esc(v[k]||"")}" maxlength="60" autocomplete="off"></label>`).join("")}
 <div class="bt"><button data-xfs>Enregistrer</button><button class="alt" data-xl>Retour</button></div></div></div>`}
function briefV(){const sc=S.sc,tih=sc.mode=="tih",msg=store.get("smurmsg",{})[sc.cat];
 return CSS+`<div class="smx"><div class="card"><div class="lab">Briefing · ${esc(sc.cat)} · niveau ${esc(S.lvl)} · variante n° ${S.seed%1000}</div><p style="font-size:18px;font-weight:700;margin:6px 0">${esc(sc.n)}</p>
 <p>${tih?`Tu es le médecin du SMUR (${esc(smurName())}) pour un transfert interhospitalier.`:`Tu es le médecin de l'UMH (${esc(smurName())}).`} Équipe : 1 IDE, 1 ambulancier. ${sc.br?`Heure : ${esc(sc.br.h)} · ${esc(sc.br.met)}.`:""}</p>
 ${objBox()}${msg?`<p class="hint"><b>Ton message à retenir de la dernière fois :</b> ${esc(msg)}</p>`:""}
 <div class="bt"><button data-xg="call">${tih?"Prendre l'appel du demandeur ›":"Prendre l'appel ›"}</button><button class="alt" data-xl>Retour</button></div></div></div>`}
function callV(){const sc=S.sc,c=sc.call;return CSS+`<div class="smx"><div class="card"><div class="lab">Déclenchement par la régulation</div><p style="font-size:18px;font-weight:700;margin:6px 0">${esc(c.m)}</p>
 <div class="kv"><span>Contexte</span><span style="font-weight:400;text-align:left">${esc(c.c)}</span><span>Lieu</span><span>${esc(c.l)}</span><span>Patient</span><span>${esc(sc.sx)}, ${esc(sc.ag)}, ${fr(sc.kg)} kg</span><span>Terrain</span><span style="font-weight:400">${esc(ter(S))}</span><span>Trajet</span><span>${c.d} min</span></div>
 <div class="bt"><button data-xg="depart">Départ : vérifier le sac ›</button><button class="alt" data-xq>Abandonner</button></div>${aide("iade_sac_smur","Aide")}</div></div>`}
function tcallV(){const sc=S.sc,t=sc.tcall,g=S.tq||(S.tq={asked:[],dec:null});
 return CSS+`<div class="smx"><div class="card"><div class="lab">Demande de transfert · ${esc(t.who)}</div>${["S","A","E","D"].map(k=>`<p><b>${k}</b> ${esc(t.saed[k])}</p>`).join("")}</div>
 <div class="card"><div class="lab">Tes questions au demandeur (${g.asked.length}/${t.budget})</div>${t.q.map((q,i)=>g.asked.includes(i)?`<p><b>${esc(q[0])}</b><br>${esc(q[1])}</p>`:`<button class="opt" data-xtq="${i}"${g.asked.length>=t.budget?" disabled":""}>${esc(q[0])}</button>`).join("")}
 <div class="lab">Décision</div>${t.dec.map(([k,l])=>`<button class="opt${g.dec==k?" on":""}" data-xtd="${k}">${esc(l)}</button>`).join("")}
 <div class="bt"><button data-xg="tqok"${g.dec?"":" disabled"}>Valider ›</button></div></div></div>`}
function departV(){const pas=S.speed==0,left=pas?20:Math.max(0,20-(Date.now()-S.dep0)/1000);return CSS+`<div class="smx"><div class="card"><div class="lab">Départ · sac et matériel</div><div style="display:flex;align-items:center;gap:12px">${pas?`<span class="hint">20 s simulées pour choisir.</span>`:`<span class="cd" id="smcd">${Math.ceil(left)}</span><span class="hint">secondes. Ce qui manque coûtera un aller-retour à l'UMH.</span>`}</div>
 <div class="grid" style="margin-top:8px">${BAG.map(b=>`<button data-xb="${b[0]}" class="${S.bag[b[0]]?"on":""}" aria-pressed="${!!S.bag[b[0]]}">${esc(b[1])}${b[2]?"<small>dotation de base</small>":""}</button>`).join("")}</div>
 <div class="bt"><button data-xg="leave">Partir ›</button></div></div></div>`}
function arriveV(){const sc=S.sc,sn=sc.scene;if(!S.amO)ambInit();const sent=S.ambSc!=null;
 return CSS+`<div class="smx">${S.vsav?`<div class="card srs"><b>Bilan secouriste reçu en route</b>${esc(S.vsav.x)}</div>`:""}<div class="card"><div class="lab">Arrivée · ${esc(sc.call.l)} · après ${sc.call.d} min</div><p>${esc(sn.x)}</p>
 <div class="lab">Sécurité : que fais-tu ? (plusieurs choix)</div>${sn.secu.map((s,i)=>`<button class="opt${S.secu[i]?" on":""}" data-xsec="${i}" aria-pressed="${!!S.secu[i]}">${esc(s[0])}</button>`).join("")}</div>
 <div class="card"><div class="lab">Message d'ambiance à la régulation (20-30 s)</div>${AMBR.map(([k,l])=>`<div class="hint" style="margin-top:8px;font-weight:700">${esc(l)}</div>${S.amO[k].map(o=>`<button class="opt${S.am[k]===o?" on":""}" data-xam="${k}" data-v="${esc(o)}"${sent?" disabled":""}>${esc(o)}</button>`).join("")}`).join("")}
 <div class="bt"><button data-xg="amb"${sent||Object.keys(S.am).length<5?" disabled":""}>${sent?"Message transmis":"Transmettre le message d'ambiance"}</button><button class="${sent?"":"alt"}" data-xg="contact">Au contact du patient ›</button></div></div></div>`}
function monV(){const mini=S.minimon;return `<div class="mon${mini?" mini":""}" id="smmon"><div class="mh"><span class="rh" id="smrh"></span>${S.v2?`<span><button data-xmon="v" class="${S.mon=="v"?"on":""}">Mère</button> <button data-xmon="v2" class="${S.mon=="v2"?"on":""}">Bébé</button></span>`:""}<span class="ck" id="smclk"></span><button data-xmini aria-label="${mini?"Déplier":"Replier"} le moniteur">${mini?"▾":"▴"}</button></div>
 <canvas id="smcv" aria-label="Tracé ECG"></canvas>
 <div class="mg"><div class="c-fc" id="m_fc"><i>FC</i><b>--</b></div><div class="c-pa" id="m_pa"><i>PNI</i><b>--</b></div><div class="c-sp" id="m_sp"><i>SpO2 %</i><b>--</b></div><div class="c-co" id="m_co"><i>EtCO2</i><b>--</b></div></div>
 <div class="mg m2"><div class="c-fr" id="m_fr"><i>FR</i><b>--</b></div><div class="c-x" id="m_te"><i>T° °C</i><b>--</b></div><div class="c-x" id="m_gl"><i>Gly g/L</i><b>--</b></div><div class="c-x" id="m_gc"><i>GCS</i><b>--</b></div></div><div class="ms m2" id="smst"></div></div>`}
function drugList(){const sc=S.sc;const ctx=[...new Set(Object.keys(sc.rx).map(k=>k.split("@")[0]).concat(isArr()?Object.keys(GENACR):[]))].filter(k=>DR[k]);
 const btn=k=>`<button data-xdr="${k}" data-nm="${esc(DR[k].n.toLowerCase())}">${esc(DR[k].n)}</button>`;
 if(S.lvl=="Interne"){const oth=Object.keys(DR).filter(k=>!ctx.includes(k)).sort((a,b)=>DR[a].n.localeCompare(DR[b].n,"fr"));return `<div class="grid"><div class="gh">Contexte</div>${ctx.map(btn).join("")}</div><details style="margin-top:8px"><summary class="lab">Autres médicaments (${oth.length})</summary><div class="grid" style="margin-top:6px">${oth.map(btn).join("")}</div></details>`}
 return `<input class="fld" id="smsrch" placeholder="Rechercher un médicament" aria-label="Rechercher un médicament" style="width:100%;margin-bottom:8px" autocomplete="off"><div class="grid" id="smdl">${Object.keys(DR).sort((a,b)=>DR[a].n.localeCompare(DR[b].n,"fr")).map(btn).join("")}</div>`}
function catV(){const sc=S.sc,c=S.cat;if(c=="mx")return drugList();
 const l=Object.entries(ACT).filter(([k,a])=>(c=="ap"?(a.c=="rf"||a.c=="rg"):a.c==c)&&(!a.obs||sc.obs)&&(!a.tih||sc.mode=="tih"));let h="",g0=null;
 for(const[k,a]of l){const grp=a.g||(c=="ap"?(a.c=="rf"?"Renforts":"Régulation, avis"):null);if(grp&&grp!=g0){g0=grp;h+=`<div class="gh">${esc(grp)}</div>`}const on=(k=="mce"&&S.f.mce)||(k=="lucas"&&S.f.lucas);
  h+=`<button data-xa="${k}" class="${on?"on":""}${k=="stop"?" dg":""}">${esc(k=="mce"?(S.f.mce?"MCE en cours : arrêter":"MCE : démarrer"):a.n)}${A(k)!=null&&a.c!="ge"?`<small>fait à ${mmss(A(k))}</small>`:""}</button>`}
 return `<div class="grid">${h}</div>`}
function sheetV(){if(S.rb){return `<div class="smscr"></div><div class="smsh" id="smfm" role="dialog" aria-label="Relecture de l'IDE"><b>IDE : relecture de l'ordre</b><p style="font-size:16px;margin:0">« ${esc(S.rb.txt)} »</p><p class="hint">Boucle fermée : vérifie molécule, dose, voie, dilution, patient.</p><div class="bt" style="margin-top:0"><button data-xrb="ok">Oui, vas-y</button><button class="alt" data-xrb="no">Non, je corrige</button></div></div>`}
 const fm=S.form;if(!fm)return"";const sc=S.sc;
 if(fm.k=="drug"){const dr=DR[fm.id],routes=Object.keys(dr.r),r=routes.length==1?routes[0]:fm.route||"",nn=S.v2&&S.f.born!=null,b=r?bounds(fm.id,r,S.mon=="v2"&&nn):null;
  const qd=S.lvl=="Interne"&&b&&!dr.pse?[...new Set([b.lo,b.hi])].map(x=>`<button type="button" data-xqd="${String(x).replace(".",",")}">${fr(x,3)} ${esc(dr.r[r])}</button>`).join(""):"";
  return `<div class="smscr" data-xcf></div><div class="smsh" id="smfm" role="dialog" aria-label="${esc(dr.n)}"><b>${esc(dr.n)}</b>${nn?`<label>Patient <select id="smwho"><option value="m"${(fm.who||(S.mon=="v2"?"nn":"m"))=="m"?" selected":""}>Mère (${fr(sc.kg)} kg)</option><option value="nn"${(fm.who||(S.mon=="v2"?"nn":"m"))=="nn"?" selected":""}>Nouveau-né (${fr(sc.kg2)} kg)</option></select></label>`:`<span class="hint">Patient : ${fr(sc.kg)} kg</span>`}
  <label>Voie <select id="smroute">${routes.length>1?`<option value=""${r?"":" selected"} disabled>Choisir la voie</option>`:""}${routes.map(x=>`<option${x==r?" selected":""}>${esc(x)}</option>`).join("")}</select></label>
  ${dr.pse?`<label>Seringue <select id="smconc"><option value="1">Tartrate 1 mg/mL (« 1 dans 1 »)</option><option value="0.5"${fm.conc=="0.5"?" selected":""}>Tartrate 0,5 mg/mL (« 1 dans 2 »)</option></select></label>`:""}
  <label>${dr.pse?"Débit":"Dose"} <input id="smdose" type="text" inputmode="decimal" autocomplete="off" aria-label="Dose" enterkeyhint="done" value="${esc(fm.dose||"")}"> <span id="smunit">${esc(r?dr.r[r]:"")}</span></label>${qd?`<div class="sg">${qd}</div>`:""}
  ${S.lvl=="Interne"?`<p class="hint">Repère : ${esc(dr.h)}</p>${aide(dr.f)}`:""}<div class="bt" style="margin-top:0"><button data-xgive="${fm.id}">Ordonner à l'IDE</button><button class="alt" data-xcf>Annuler</button></div></div>`}
 const a=ACT[fm.id];let body="";
 if(fm.id=="choc")body=`<label>Énergie <input id="smj" type="text" inputmode="numeric" autocomplete="off" aria-label="Énergie en joules"> J</label>`;
 if(fm.id=="vni")body=`<label>PEP <input id="smpep" type="text" inputmode="decimal" autocomplete="off" aria-label="PEP"> cmH2O</label>`;
 if(fm.id=="iot")body=`<label>Hypnotique <select id="smhyp"><option value="eto">Étomidate</option><option value="keta">Kétamine</option><option value="propo">Propofol</option><option value="none">Aucun (ACR, coma aréactif)</option></select></label><label>Dose <input id="smhd" type="text" inputmode="decimal" autocomplete="off" aria-label="Dose d'hypnotique"> mg</label>
  <label>Curare <select id="smcur"><option value="succi">Succinylcholine</option><option value="roc">Rocuronium</option><option value="none">Aucun</option></select></label><label>Dose <input id="smcd" type="text" inputmode="decimal" autocomplete="off" aria-label="Dose de curare"> mg</label><span class="hint">Patient : ${fr(sc.kg)} kg. Préoxygénation, capnographie, plan B prêts.</span>`;
 if(fm.id=="resp")body=`<label>FR <select id="smfr">${[10,14,18,24].map(x=>`<option${x==(S.f.fr||14)?" selected":""}>${x}</option>`).join("")}</select>/min</label><label>FiO2 <select id="smfio"><option value="100">100 %</option><option value="titr"${S.f.fio2=="titr"?" selected":""}>Titrée : SpO2 94-98 %</option></select></label>`;
 if(fm.id=="nninsuf")body=`<label>Gaz <select id="smgas"><option value="air">Air (21 %)</option><option value="o2">O2 100 %</option></select></label>`;
 return `<div class="smscr" data-xcf></div><div class="smsh" id="smfm" role="dialog"><b>${esc(a.n.replace("…",""))}</b>${body}${aide(a.f)}<div class="bt" style="margin-top:0"><button data-xdo="${fm.id}">Valider</button><button class="alt" data-xcf>Annuler</button></div></div>`}
function logV(){return S.log.slice(-40).reverse().map(e=>`<div><span class="tm">${mmss(e.t)}</span><span class="${e.k}">${esc(e.x)}</span></div>`).join("")}
function pecV(){const sc=S.sc,tr=S.ph=="transport";
 const hdr=`<div class="hd"><b>${tr?"Transport · arrivée dans "+mmss(Math.max(0,S.trEnd-S.T)):esc(sc.n)}</b>${S.speed==0?`<button data-xadv="30">+30 s</button><button data-xadv="120">+2 min</button>`:""}<button data-xq>${S.cq?"Confirmer":"Quitter"}</button></div>`;
 const pr=tr?`<button data-xg="ffwd">Accélérer jusqu'à l'arrivée ou l'alarme</button>`:sc.mode=="tih"?`<button data-xg="orient">Départ ›</button>`:S.bil?`<button data-xg="orient">Orientation, départ ›</button>`:`<button data-xg="bilan">Bilan au régulateur ›</button>`;
 return CSS+`<div class="smx pb"><div class="smtop">${hdr}${monV()}</div>
 ${S.res?`<div class="card srs${S.alarm?" alm":""}" id="smres" aria-live="polite"><b>${esc(S.res.t)}</b>${esc(S.res.x)}</div>`:""}
 ${catV()}
 ${S.lvl=="Interne"?`<details class="card"><summary><b>Objectifs de la séance</b></summary>${objBox()}${aide(sc.ideal[0][1],"Fiche principale")}</details>`:""}
 <div class="card"><b>Journal</b><div class="lg" id="smlog" style="margin-top:6px">${logV()}</div></div>
 <div class="smbar"><div class="tabs" role="tablist">${CATS.map(([k,l])=>`<button data-xc="${k}" class="${S.cat==k?"on":""}" role="tab" aria-selected="${S.cat==k}">${l}</button>`).join("")}</div><div class="pr">${pr}</div></div>${sheetV()}</div>`}
function bilanV(){const b=S.bld,sc=S.sc,its=b.items,txt=bText(),secs=Math.round(words(txt)/2.5);
 const avail=ordOf().filter(k=>!b.seq.includes(k)).sort((x,y)=>BB[x].localeCompare(BB[y],"fr"));
 const op=b.open?`<div class="smscr" data-xbc></div><div class="smsh" role="dialog"><b>${esc(blab(b.open))}</b><p class="hint">${MULTI[b.open]?"Plusieurs choix : seulement ce qui est utile et exact.":"Un seul choix."}</p>${its.filter(i=>i.b==b.open).map(i=>`<button class="opt${b.sel[i.i]?" on":""}" data-xbi="${i.i}" aria-pressed="${!!b.sel[i.i]}">${esc(i.x)}</button>`).join("")}<div class="bt" style="margin-top:0"><button data-xbc>Valider la rubrique</button></div></div>`:"";
 return CSS+`<div class="smx"><div class="card"><b>Bilan au régulateur${sc.fmt=="atmist"?" (ATMIST + grade)":""}</b><p class="hint">Construis ton bilan : ajoute les rubriques dans l'ordre où tu les dirais, puis choisis les éléments exacts. Titre → détails → demande ; 30 à 60 s à l'oral. T+${mmss(rel())}.</p>
 <div class="lab">Ton bilan (${b.seq.length} rubriques)</div><div class="chips">${b.seq.map((k,i)=>`<span class="chip">${i+1}. ${esc(blab(k))}<button data-xbo="${k}" aria-label="Modifier">✎</button>${i?`<button data-xbu="${k}" aria-label="Monter">↑</button>`:""}<button data-xbx="${k}" aria-label="Retirer">×</button></span>`).join("")||`<span class="hint">Aucune rubrique.</span>`}</div>
 <div class="lab">Ajouter une rubrique</div><div class="sg">${avail.map(k=>`<button data-xbb="${k}">${esc(blab(k))}</button>`).join("")}</div>
 <div class="lab">Ce que tu vas dire · ≈ ${secs} s de parole</div><div class="prev" id="smprev">${esc(txt)}</div>
 <div class="bt"><button class="alt" data-xch>${b.chrono!=null?"Stop chrono":"Chrono de parole (lecture à voix haute)"}</button>${b.spoke!=null?`<span class="hint">Lu en ${b.spoke} s</span>`:""}</div>
 <div class="bt"><button data-xg="send"${b.seq.length?"":" disabled"}>Transmettre le bilan ›</button><button class="alt" data-xg="pec">Retour au patient</button></div></div>${op}</div>`}
function mrV(){const q=S.mrq[S.mri];return CSS+`<div class="smx"><div class="card"><div class="lab">Le régulateur te relance (${S.mri+1}/${S.mrq.length})</div><p style="font-size:17px;font-weight:700">${esc(q.q)}</p>${q.o.map((o,i)=>`<button class="opt" data-xmr="${i}">${esc(o.x)}</button>`).join("")}</div></div>`}
function orientV(){const sc=S.sc,tih=sc.mode=="tih",T=typeof sc.tit=="function"?sc.tit(S):sc.n;if(tih&&!S.dest)S.dest=destOf(sc).best[0];
 return CSS+`<div class="smx"><div class="card"><b>${tih?"Départ du transfert":"Orientation"}</b><p class="hint">${tih?"Destination : "+esc(dl(S.dest))+". Vérifie le vecteur.":`Le régulateur reformule : « Si je résume : ${esc(T)}. ${S.dest?"Tu demandes : "+esc(dl(S.dest))+".":"Quelle destination demandes-tu ?"} » Confirme ou corrige.`}</p>
 ${tih?"":DEST.map(([k,l])=>`<button class="opt${S.dest==k?" on":""}" data-xdest="${k}">${esc(dl(k))}</button>`).join("")}
 <div class="lab">Vecteur</div>${VEC.map(([k,l])=>`<button class="opt${S.vec==k?" on":""}" data-xvec="${k}">${esc(l)}${k=="heli"&&S.f.heliT==null?" (non demandé en renfort : attente)":""}</button>`).join("")}
 <div class="bt"><button data-xg="go"${S.dest&&S.vec?"":" disabled"}>Confirmer et partir ›</button><button class="alt" data-xg="pec">Retour au patient</button></div></div></div>`}
function handoverV(){const o=S.saO,lb={S:"S · Situation",A:"A · Antécédents, faits marquants",E:"É · Évaluation : ce qui m'inquiète",D:"D · Demande",M:"Moment de la transmission"};
 return CSS+`<div class="smx"><div class="card"><b>Arrivée : transmission SAED</b><p class="hint">${esc(dl(S.dest))} · arrivée à T+${mmss(S.arrT||rel())}. Le receveur reformulera ce qu'il a compris.</p>
 ${["S","A","E","D","M"].map(k=>`<div class="lab">${lb[k]}</div>${o[k].map((x,i)=>`<button class="opt${S.sa[k]===i?" on":""}" data-xsa="${k}" data-v="${i}">${esc(x.x)}</button>`).join("")}`).join("")}
 <div class="bt"><button data-xg="end"${Object.keys(S.sa).length==5?"":" disabled"}>Transmettre et terminer ›</button></div></div></div>`}
function chartV(){const h=S.hist;if(h.length<2)return"";const W=360,H=130,t1=h[h.length-1].t||1,t0=Math.min(0,h[0].t),X=t=>Math.round(8+(t-t0)/(t1-t0||1)*(W-16)),Y=v=>Math.round(H-14-clamp(v,0,200)/200*(H-24));
 const line=(k,c)=>`<polyline fill="none" stroke="${c}" stroke-width="2" points="${h.map(p=>X(p.t)+","+Y(p[k])).join(" ")}"/>`;
 const mk=S.log.filter(e=>["evt","dng","ok"].includes(e.k)).slice(0,24).map(e=>`<line x1="${X(e.t)}" x2="${X(e.t)}" y1="10" y2="${H-14}" stroke="${e.k=="dng"?"#e5484d":e.k=="ok"?"#2f9e6a":"#8892a0"}" stroke-dasharray="2 3" stroke-width="1"/>`).join("");
 return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Évolution PAS, SpO2, FC">${mk}${line("pas","#ff6b6b")}${line("spo2","#22b8cf")}${line("fc","#37b24d")}<text x="8" y="10">PAS (rouge), SpO2 (bleu), FC (vert)</text><text x="8" y="${H-2}">${mmss(t0)}</text><text x="${W-40}" y="${H-2}">${mmss(t1)}</text></svg>`}
function doseTab(){const rows=[];for(const key in S.giv){const g=S.giv[key].filter(e=>!e.pre);if(!g.length)continue;const k=key.split("@")[0],nn=key.includes("@nn"),dr=DR[k];if(!dr)continue;const e=g[g.length-1],b=bounds(k,e.route,nn);const u=dr.pse?"µg/kg/min":dr.r[e.route];
  rows.push(`<div><span class="${e.lvl=="ok"||e.lvl=="nv"?"ok":e.lvl=="danger"?"ko":"wn"}">${e.lvl=="ok"?"✓":e.lvl=="nv"?"·":"!"}</span><span><b>${esc(dr.n)}</b> ${esc(e.route)} : donné ${fr(e.d,3)} ${esc(u)}${b?` · normal ${fr(b.lo,3)}-${fr(b.hi,3)} · erreur < ${fr(b.lo*.9,3)} ou > ${fr(b.hi*1.1,3)} · danger ≥ ${fr(b.dang,3)}${b.dang==10*b.hi?" (facteur 10)":""}<br><small class="hint">${esc(b.src||"")}${DTSRC[k]&&b.dt?" ; seuil transversal : "+esc(DTSRC[k]):""}</small>`:" · pas de repère dans ce scénario"}</span><span></span></div>`)}
 return rows.length?`<div class="card"><b>Doses administrées et bornes</b><div class="ob" style="margin-top:6px">${rows.join("")}</div></div>`:""}
function debriefV(){const sc=S.sc;if(sc.kind=="reg")return CSS+`<div class="smx">${regDebriefV()}</div>`;if(sc.kind=="novi")return CSS+`<div class="smx">${noviDebriefV()}</div>`;
 const s=S.sco,ou=s.out,st=["Réaction","Chronologie","Analyse","Bilan","À retenir"],i=S.dbs||0,pd=S.pd||(S.pd=pdList());
 const head=`<div class="card"><div class="lab">Débriefing · ${esc(sc.n)} · ${esc(S.lvl)} · ${esc(S.mode)} · variante n° ${S.seed%1000}</div><p class="${ou.ok?"ok":"ko"}" style="font-weight:700;margin:6px 0">${esc(ou.x)}</p><div class="steps">${st.map((l,k)=>`<button data-xdb="${k}" class="${k==i?"on":""}">${k+1}. ${l}</button>`).join("")}</div></div>`;
 let body="";
 if(i==0)body=`<div class="card"><b>Comment te sens-tu après ce scénario ?</b><div class="sg">${["Bien","Mitigé","Frustré","Dépassé"].map(m=>`<button data-xmood="${m}" class="${S.react==m?"on":""}">${m}</button>`).join("")}</div><textarea id="smreact" rows="2" maxlength="300" placeholder="Une phrase, si tu veux (facultatif)">${esc(S.reactTxt||"")}</textarea><p class="hint">Qu'est-ce qui s'est bien passé ? Que ferais-tu différemment ? Réponds-toi avant de regarder l'analyse.</p></div>`;
 if(i==1)body=`<div class="card"><b>Évolution du patient</b>${chartV()}<p class="hint">Traits verticaux : événements (gris), succès (vert), dangers (rouge).</p></div><div class="card"><b>Chronologie commentée</b><div class="lg" style="max-height:none;margin-top:6px">${S.log.map(e=>`<div><span class="tm">${mmss(e.t)}</span><span class="${e.k}">${esc(e.x)}</span></div>`).join("")}</div></div>`;
 if(i==2){const W=s.W;body=`<div class="card"><div style="display:flex;align-items:baseline;gap:10px"><span class="big" id="smscore" data-v="${s.total}">${s.total}</span><span>/ 100 ${S.mode=="Pas à pas"?"(pas à pas : score d'entraînement, non classé)":"(classé)"}</span></div>${s.caps.map(c=>`<p class="ko" style="font-weight:700;margin:4px 0">${esc(c)}</p>`).join("")}
  <div class="kv" style="margin-top:8px"><span>Technique (actions clés, délais)</span><span>${fr(s.tech,0)}/${W.T}</span><span>Non technique (CRM)</span><span>${fr(s.cp,0)}/${W.C}</span>${W.B?`<span>Bilan au régulateur</span><span>${fr(s.bp,0)}/${W.B}</span>`:""}<span>Orientation et vecteur</span><span>${fr(s.op,0)}/${W.O}</span><span>Transport, transmission SAED</span><span>${fr(s.rp,0)}/${W.R}</span>
  <span>Erreurs (−3) et dangers (−10)</span><span>−${s.nE*3+s.nD*10}</span><span>Alertes, renforts non pertinents</span><span>−${s.overP}</span><span>Examens inutiles</span><span>−${s.uxP}</span>${s.lsP?`<span>Aide de l'IDE (niveau Senior)</span><span>−${s.lsP}</span>`:""}</div></div>
  <div class="card"><b>Plus</b>${pd.pl.map(x=>`<p class="ok">+ ${esc(x)}</p>`).join("")||`<p class="hint">—</p>`}<b>Delta</b>${pd.dl.map((d,k)=>`<div style="border-top:1px solid var(--line);margin-top:6px;padding-top:6px"><p style="margin:2px 0"><b>Δ</b> ${esc(d.obs)} ${esc(d.inq)}</p>${S.ai&&S.ai[k]!=null?`<p class="hint">Ta réponse : ${esc(AIQ[S.ai[k]])}</p><p>${esc(d.fb)} ${fl(d.f)}</p>`:AIQ.map((q,j)=>`<button class="opt" data-xai="${k}" data-v="${j}">${esc(q)}</button>`).join("")}</div>`).join("")||`<p class="hint">Aucun écart majeur.</p>`}</div>
  <div class="card"><b>Non technique (CRM)</b><div class="ob" style="margin-top:6px">${s.crm.its.map(c=>`<div><span class="${c.na?"":c.ok?"ok":"ko"}">${c.na?"–":c.ok?"✓":"✗"}</span><span>${esc(c.l)}<br><small class="hint">${esc(c.x||"")}</small></span><span></span></div>`).join("")}</div></div>
  <div class="card"><b>Actions clés</b><div class="ob" style="margin-top:6px">${s.rows.map(r=>`<div><span class="${r.ok&&!r.late?"ok":"ko"}">${r.ok?(r.late?"±":"✓"):"✗"}</span><span>${esc(r.k.l)}${!r.ok||r.late?" "+fl(r.k.f||mainF(sc)):""}</span><span class="tm">${r.ok?(r.t>0||r.k.lim!=null?mmss(r.t):"respecté"):"—"}</span></div>`).join("")}</div></div>
  ${S.err.length?`<div class="card"><b>Erreurs et dangers</b><div class="ob" style="margin-top:6px">${S.err.map(e=>`<div><span class="${e.lvl=="danger"?"ko":"wn"}">${e.lvl=="danger"?"!":"·"}</span><span>${esc(e.x)} ${fl(e.f)}</span><span class="tm">${mmss(e.t)}</span></div>`).join("")}</div></div>`:""}
  ${s.over.length||s.ux.length?`<div class="card"><b>Sur-déclenchement</b><p class="hint">${esc(s.over.map(u=>ACT[u.id].n).join(" ; ")||"—")}${s.ux.length?" · examens sans intérêt ici : "+esc(s.ux.map(u=>ACT[u.id].n).join(" ; ")):""}. Une alerte inutile mobilise une ressource rare (salle de cathé, ECLS, CTB, hélicoptère).</p></div>`:""}${doseTab()}`}
 if(i==3){const b=S.bil;body=b?`<div class="card"><b>Ton bilan : ${b.sc.total}/100</b><p class="prev" style="margin-top:6px">${esc(b.text)}</p><p class="hint">≈ ${b.sc.secs} s de parole (cible 30-60 s)${S.bld.spoke!=null?" ; lu en "+S.bld.spoke+" s":""} · ordre : ${b.sc.inv} inversion${b.sc.inv>1?"s":""} (−${b.sc.ordP}) · inexactitudes −${b.sc.accP} · superflu −${b.sc.supP} · durée −${b.sc.durP}${b.sc.latP?" · bilan tardif (> 15 min) −"+b.sc.latP:""}</p>
  <div class="ob">${BORD.smur.map(k=>{const x=b.sc.blocks[k];return `<div><span class="${x.got>=x.pts*.8?"ok":x.in?"wn":"ko"}">${x.got>=x.pts*.8?"✓":x.in?"±":"✗"}</span><span>${esc(blab(k))}</span><span class="tm">${fr(x.got,1)}/${x.pts}</span></div>`}).join("")}</div>
  ${b.sc.killers.length?`<p class="ko"><b>Éléments critiques manquants :</b> ${esc(b.sc.killers.map(i=>i.x).join(" ; "))}</p>`:""}${b.sc.wrong.length?`<p class="wn"><b>Inexacts ou superflus :</b> ${esc(b.sc.wrong.map(i=>i.x+(i.k=="stale"?" (valeur périmée)":i.k=="inv"?" (non fait ou non mesuré)":i.k=="s"?" (superflu)":" (faux)")).join(" ; "))}</p>`:""}
  ${S.mrq.length?`<p class="hint">Relances du régulateur : ${esc(S.mrq.map(q=>q.q+(q.ok==null?"":q.ok?" → bonne réponse":" → réponse inexacte")).join(" ; "))}</p>`:""}</div>
  <div class="card"><b>Bilan modèle (état réel de la partie, ordre attendu)</b><p class="prev" style="margin-top:6px">${esc(bModel())}</p></div>`:`<div class="card"><p class="hint">${sc.mode=="tih"?"Transfert : pas de bilan de régulation ; voir la transmission SAED.":"Aucun bilan transmis."}</p></div>`;
  body+=S.saO?`<div class="card"><b>Transmission SAED : ${S.saSc}/100</b><div class="ob" style="margin-top:6px">${["S","A","E","D","M"].map(k=>{const c=S.saO[k][S.sa[k]],t=S.saO[k].find(x=>x.ok);return `<div><span class="${c&&c.ok?"ok":"ko"}">${c&&c.ok?"✓":"✗"}</span><span>${c&&c.ok?esc(c.x):"Attendu : "+esc(t?t.x:"")}</span><span></span></div>`}).join("")}</div></div>`:""}
 if(i==4){const ms=sc.msg||[];body=`<div class="card"><b>Messages clés</b>${ms.map((m,k)=>`<button class="opt${S.keep===m?" on":""}" data-xmsg="${k}">${esc(m)}</button>`).join("")}<textarea id="smkeep" rows="2" maxlength="200" placeholder="Ou écris ton propre message à retenir">${esc(S.keepTxt||"")}</textarea><div class="bt"><button class="alt" data-xmsgsave>${S.kept?"Message enregistré":"Garder ce message pour la prochaine fois"}</button></div></div>
  <div class="card"><b>Ce qu'il fallait faire</b><div class="ob" style="margin-top:6px">${sc.ideal.map(([t,f])=>`<div><span>›</span><span>${esc(t)} ${fl(f)}</span><span></span></div>`).join("")}</div><p class="hint">Destination attendue : ${esc(destOf(sc).best.map(d=>dl(d)).join(" ou "))}.</p></div>`}
 return CSS+`<div class="smx">${head}${body}<div class="bt">${i<4?`<button data-xdb="${i+1}">Suivant : ${st[i+1]} ›</button>`:""}<button class="alt" data-xrep>Rejouer la même variante</button><button class="alt" data-xnew>Nouvelle variante</button><button class="alt" data-xl>Autres scénarios</button></div></div>`}
function regWrap(){return CSS+`<div class="smx">${S.sc.kind=="reg"?regV():noviV()}</div>`}
function draw(){if(!root)return;document.body.classList.toggle("smfull",!!S&&S.ph!="debrief");
 if(!S){restoreW();root.innerHTML=root.dataset.fil?filV():listV();return}
 if(S.ph!="debrief"&&!S.sc.kind)setSimW(S.mon=="v2"&&S.sc.kg2?S.sc.kg2:S.sc.kg);
 const V={brief:briefV,call:S.sc.mode=="tih"?tcallV:callV,depart:departV,arrive:arriveV,pec:pecV,transport:pecV,bilan:bilanV,mr:mrV,orient:orientV,handover:handoverV,debrief:debriefV}[S.ph]||regWrap;
 root.innerHTML=V();if(S.ph=="pec"||S.ph=="transport"){updMon();if(!raf){ecgS.last=performance.now()/1000;raf=requestAnimationFrame(frame)}}vvFix()}
function vvFix(){const sh=root&&root.querySelector(".smsh");if(!sh)return;const vv=window.visualViewport;if(!vv){sh.style.bottom="0px";return}const off=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);sh.style.bottom=off+"px";sh.style.maxHeight=Math.round(vv.height*.8)+"px"}
function setTxt(id,v,al){const e=root.querySelector("#"+id);if(!e)return;const b=e.querySelector("b");if(b.textContent!==v)b.textContent=v;e.classList.toggle("al",!!al)}
function updMon(){if(!root||!S||!(S.ph=="pec"||S.ph=="transport"))return;const m=monState(),v=m.v,f=S.f,arr=!m.nn&&isArr(),con=m.con,sc0=f.scope||f.pre;
 const rhl=!con?"Scope non branché":RHS[m.rh]+(m.rh=="sinus"&&v.fc>100?" (tachy.)":m.rh=="fa"&&v.fc>110?" rapide":"")+(arr&&(f.mce||f.lucas)?" · MCE":"");
 const r=root.querySelector("#smrh");if(r)r.textContent=(m.nn?"Bébé · ":"")+rhl;const ck=root.querySelector("#smclk");if(ck)ck.textContent=`T+${mmss(rel())}`;
 setTxt("m_fc",con&&!arr?String(Math.round(v.fc)):"--",con&&!arr&&(v.fc<50||v.fc>130)||arr&&con);
 const pa=m.nn?null:(sc0?(f.pre&&!f.scope?[v.pas,v.pad]:S.pa):null);setTxt("m_pa",arr&&sc0?"--/--":pa?`${Math.round(pa[0])}/${Math.round(pa[1])}`:"--",pa&&pa[0]<90||arr&&sc0);
 const spc=m.nn?f.nnspo2:sc0;setTxt("m_sp",spc&&!arr?String(Math.round(v.spo2)):"--",spc&&!arr&&v.spo2<90);
 setTxt("m_fr",(m.nn?con:sc0)?String(Math.round(v.fr)):"--",(m.nn?con:sc0)&&(v.fr<8||v.fr>30));
 setTxt("m_co",!m.nn&&f.capno?String(Math.round(v.etco2)):"--",!m.nn&&f.capno&&(v.etco2<30||v.etco2>45));
 const ms=S.mes[S.mon]||{};setTxt("m_te",ms.temp?fr(ms.temp.v,1):"--",ms.temp&&ms.temp.v<35);setTxt("m_gl",ms.gly?fr(ms.gly.v,2):"--",ms.gly&&ms.gly.v<.6);setTxt("m_gc",S.sc.gcsNE&&ms.gcs?"NE":ms.gcs?String(ms.gcs.v):"--",ms.gcs&&ms.gcs.v<=8&&!S.sc.gcsNE);
 const st=[];if(f.lucas)st.push("massage mécanique");if(f.garrot)st.push("garrot "+mmss(A("garrot")));if(f.ceint)st.push("ceinture");if(f.iot)st.push(`intubé, FR ${f.fr}, ${f.fio2=="titr"?"FiO2 titrée":"FiO2 100 %"}`);else if(f.sga)st.push("i-gel");if(f.vniOn&&!f.iot)st.push("CPAP "+f.pep);else if(f.mhc&&!f.iot)st.push("O2 15 L/min");else if(f.lun)st.push("O2 3 L/min");if(f.nadOk&&!f.pseOff)st.push("noradrénaline");if(f.pads)st.push("électrodes");
 const se=root.querySelector("#smst");if(se)se.textContent=st.join(" · ");
 const rs=root.querySelector("#smres");if(rs&&S._rs!==S.res&&S.res){S._rs=S.res;rs.innerHTML=`<b>${esc(S.res.t)}</b>${esc(S.res.x)}`;rs.classList.toggle("alm",!!S.alarm)}
 const lg=root.querySelector("#smlog");if(lg&&S._ll!==S.log.length){S._ll=S.log.length;lg.innerHTML=logV()}
 if(S.ph=="transport"){const hb=root.querySelector(".hd b");if(hb)hb.textContent="Transport · arrivée dans "+mmss(Math.max(0,S.trEnd-S.T))}}
function loop(){if(!root||!document.body.contains(root)){clearInterval(tmr);tmr=0;if(raf){cancelAnimationFrame(raf);raf=0}restoreW();document.body.classList.remove("smfull");return}if(!S)return;
 if((S.ph=="pec"||S.ph=="transport")&&S.speed>0&&!document.hidden&&!S.form&&!S.rb){const before=S.ph;adv(.25*S.speed);if(S.ph!=before){draw();return}updMon()}
 if(S.ph=="depart"&&S.speed>0){const left=20-(Date.now()-S.dep0)/1000,e=root.querySelector("#smcd");if(e)e.textContent=Math.max(0,Math.ceil(left));if(left<=0)leave()}}
function keep(){const t=root.querySelector("#smreact");if(t)S.reactTxt=t.value.slice(0,300);const k=root.querySelector("#smkeep");if(k)S.keepTxt=k.value.slice(0,200)}
function onClick(e){const b=e.target.closest("button,[data-xcf],[data-xbc]");if(!b||!root.contains(b)||b.dataset.o)return;const d=b.dataset;
 if(d.xs){start(d.xs);return}
 if(d.xp){const p=store.get("smurpref",{});p[d.xp]=d.v;store.set("smurpref",p);draw();return}
 if(b.hasAttribute("data-xfil")){root.dataset.fil=1;draw();scrollTo(0,0);return}
 if(b.hasAttribute("data-xfs")){const v={};root.querySelectorAll("[data-fil]").forEach(i=>{const x=i.value.trim().slice(0,60);if(x)v[i.dataset.fil]=x});store.set("smurfil",v);delete root.dataset.fil;draw();return}
 if(b.hasAttribute("data-xl")){S=null;delete root.dataset.fil;draw();scrollTo(0,0);return}
 if(b.hasAttribute("data-xr")){if(root.dataset.rz){store.set("smurst",{});store.set("smurlog",[]);delete root.dataset.rz;draw()}else{root.dataset.rz=1;b.textContent="Confirmer l'effacement"}return}
 if(!S)return;keep();
 if(b.hasAttribute("data-xrep")){start(S.sc.id,S.seed);return}if(b.hasAttribute("data-xnew")){start(S.sc.id,(Math.random()*4294967296)>>>0);return}
 if(b.hasAttribute("data-xq")){if(!(S.ph=="pec"||S.ph=="transport")||S.cq){S=null;draw();scrollTo(0,0)}else{S.cq=1;b.textContent="Confirmer";setTimeout(()=>{if(S)S.cq=0},4000)}return}
 if(d.xrgo){const g=d.xrgo;if(g=="call")S.ph="rcall";else if(g=="dec")S.ph="rdec";else if(g=="back")S.ph="rcall";else if(g=="end"){regFinish();return}draw();scrollTo(0,0);return}
 if(d.xrq!=null){regAsk(+d.xrq);return}if(d.xrp){S.rg.prio=d.xrp;draw();return}if(d.xrr){S.rg.resp=d.xrr;draw();return}if(d.xra!=null){S.rg.adv[d.xra]=S.rg.adv[d.xra]?0:1;draw();return}if(d.xrf!=null){S.rg.ref=+d.xrf;draw();return}
 if(d.xnv){const g=d.xnv;if(g=="arr")S.ph="narr";else if(g=="treat"||g=="amb"){nvAct(g);return}else if(g=="tri")S.ph="ntri";else if(g=="moy")S.ph="nmoy";else if(g=="evac")S.ph="nevac";else if(g=="end"){nvFinish();return}draw();scrollTo(0,0);return}
 if(d.xnvm){S.nv.amb[d.xnvm]=+d.v;draw();return}if(d.xnvt){nvTri(+d.xnvt,d.v);return}if(d.xnvg){nvGest(+d.xnvg,d.v);return}
 if(d.xnvs){S.nv.moy[d.xnvs]=clamp(S.nv.moy[d.xnvs]+(+d.v),0,9);draw();return}if(d.xnvb){S.nv.moy[d.xnvb]=S.nv.moy[d.xnvb]?0:1;draw();return}
 if(d.xnve){const i=+d.xnve,ev=S.nv.ev;const k=ev.indexOf(i);if(k>=0)ev.splice(k,1);else ev.push(i);draw();return}if(d.xnvd){S.nv.evd[+d.xnvd]=d.v;draw();return}
 if(d.xtq!=null){const t=S.sc.tcall,g=S.tq;if(g.asked.length<t.budget&&!g.asked.includes(+d.xtq)){g.asked.push(+d.xtq);const q=t.q[+d.xtq];if(q[3]=="lit")S.f.litT=0}draw();return}
 if(d.xtd){S.tq.dec=d.xtd;draw();return}
 if(d.xg){const g=d.xg;
  if(g=="call"){S.ph="call";draw();scrollTo(0,0);return}
  if(g=="tqok"){const t=S.sc.tcall,q=S.tq,crit=t.q.filter(x=>x[2]).length,ak=q.asked.filter(i=>t.q[i][2]).length,dok=t.dec.find(x=>x[0]==q.dec)[2];q.ok=dok&&ak>=Math.min(t.budget,crit)-0;q.x=`${ak}/${Math.min(t.budget,crit)} questions clés ; décision : ${t.dec.find(x=>x[0]==q.dec)[1]}${dok?"":" (attendu : accepter ; "+t.decWhy+")"}`;log(dok?"ok":"err","Décision du transfert : "+t.dec.find(x=>x[0]==q.dec)[1]);if(!dok)err("err","Décision de transfert inadaptée : "+t.decWhy,S.sc.ideal[0][1]);S.ph="depart";S.dep0=Date.now();draw();scrollTo(0,0);return}
  if(g=="depart"){S.ph="depart";S.dep0=Date.now();draw();scrollTo(0,0);return}if(g=="leave"){leave();return}
  if(g=="amb"){ambSend();draw();return}if(g=="contact"){contact();return}
  if(g=="bilan"){S.ph="bilan";if(!S.bld||S.bld.t0<rel()-60)bldInit();S.form=null;draw();scrollTo(0,0);return}
  if(g=="pec"){S.ph="pec";draw();return}
  if(g=="send"){if(S.bld.chrono!=null){S.bld.spoke=Math.round((Date.now()-S.bld.chrono)/1000);S.bld.chrono=null}sendBilan();return}
  if(g=="orient"){S.ph="orient";S.form=null;draw();scrollTo(0,0);return}if(g=="go"){depart();return}if(g=="ffwd"){ffwd();return}
  if(g=="end"){finish();return}return}
 if(d.xb){S.bag[d.xb]=S.bag[d.xb]?0:1;b.classList.toggle("on",!!S.bag[d.xb]);b.setAttribute("aria-pressed",String(!!S.bag[d.xb]));return}
 if(d.xsec!=null){S.secu[d.xsec]=S.secu[d.xsec]?0:1;draw();return}
 if(d.xam){S.am[d.xam]=d.v;draw();return}
 if(d.xmon){S.mon=d.xmon;draw();return}if(b.hasAttribute("data-xmini")){S.minimon=S.minimon?0:1;draw();return}
 if(d.xadv){adv(+d.xadv);draw();return}
 if(d.xc){S.cat=d.xc;S.form=null;draw();return}
 if(d.xdr){S.form={k:"drug",id:d.xdr};draw();const i=root.querySelector("#smdose");if(i&&Object.keys(DR[d.xdr].r).length==1)i.focus({preventScroll:true});vvFix();return}
 if(d.xqd){const i=root.querySelector("#smdose");if(i)i.value=d.xqd;return}
 if(b.hasAttribute("data-xcf")){S.form=null;draw();return}
 if(d.xa){const a=ACT[d.xa];if(a.form){S.form={k:"act",id:d.xa};draw();return}act(d.xa);return}
 const q=s=>{const x=root.querySelector(s);return x?x.value:""};
 if(d.xdo){act(d.xdo,{j:q("#smj"),pep:q("#smpep"),h:q("#smhyp"),hd:q("#smhd"),c:q("#smcur"),cd:q("#smcd"),fr:q("#smfr"),fio:q("#smfio"),gas:q("#smgas")});return}
 if(d.xgive){order(d.xgive,q("#smroute"),q("#smdose"),q("#smwho")=="nn"?"nn":"",q("#smconc"));return}
 if(d.xrb){readback(d.xrb=="ok");return}
 if(d.xbb){const bl=S.bld;bl.seq.push(d.xbb);bl.open=d.xbb;draw();return}if(d.xbo){S.bld.open=d.xbo;draw();return}
 if(d.xbu){const s=S.bld.seq,i=s.indexOf(d.xbu);if(i>0)[s[i-1],s[i]]=[s[i],s[i-1]];draw();return}
 if(d.xbx){const bl=S.bld;bl.seq=bl.seq.filter(k=>k!=d.xbx);bl.items.filter(i=>i.b==d.xbx).forEach(i=>delete bl.sel[i.i]);draw();return}
 if(d.xbi!=null){const bl=S.bld,it=bl.items[+d.xbi];if(!MULTI[it.b])bl.items.filter(i=>i.b==it.b&&i.i!=it.i).forEach(i=>delete bl.sel[i.i]);if(bl.sel[it.i])delete bl.sel[it.i];else bl.sel[it.i]=1;draw();return}
 if(b.hasAttribute("data-xbc")){S.bld.open=null;draw();return}
 if(b.hasAttribute("data-xch")){const bl=S.bld;if(bl.chrono!=null){bl.spoke=Math.round((Date.now()-bl.chrono)/1000);bl.chrono=null}else bl.chrono=Date.now();draw();return}
 if(d.xmr!=null){const qq=S.mrq[S.mri],o=qq.o[+d.xmr];qq.ok=o.ok;log(o.ok?"act":"err","Relance du régulateur : "+qq.q+" → "+o.x);S.T+=15;S.mri++;if(S.mri>=S.mrq.length)S.ph="orient";draw();scrollTo(0,0);return}
 if(d.xdest){S.dest=d.xdest;draw();return}if(d.xvec){S.vec=d.xvec;S.vecAsked=d.xvec;draw();return}
 if(d.xsa){S.sa[d.xsa]=+d.v;draw();return}
 if(d.xdb!=null){S.dbs=+d.xdb;draw();scrollTo(0,0);return}if(d.xmood){S.react=d.xmood;draw();return}
 if(d.xai!=null){(S.ai=S.ai||{})[d.xai]=+d.v;draw();return}
 if(d.xmsg!=null){S.keep=(S.sc.msg||[])[+d.xmsg];S.kept=0;draw();return}
 if(b.hasAttribute("data-xmsgsave")){const m=(S.keepTxt||"").trim()||S.keep;if(m){const o=store.get("smurmsg",{});o[S.sc.cat]=m;store.set("smurmsg",o);S.kept=1;draw()}return}}
function mount(el){root=el;el.onclick=onClick;
 el.onchange=e=>{if(e.target.id=="smroute"&&S&&S.form){S.form.route=e.target.value;const dv=root.querySelector("#smdose"),cv=root.querySelector("#smconc"),wv=root.querySelector("#smwho");S.form.dose=dv?dv.value:"";if(cv)S.form.conc=cv.value;if(wv)S.form.who=wv.value;draw();const i=root.querySelector("#smdose");if(i)i.focus({preventScroll:true});vvFix()}};
 el.oninput=e=>{if(e.target.id=="smsrch"){const v=e.target.value.toLowerCase().trim();root.querySelectorAll("#smdl [data-xdr]").forEach(x=>{x.style.display=!v||x.dataset.nm.includes(v)?"":"none"})}};
 el.onkeydown=e=>{if(e.key=="Enter"&&e.target.tagName=="INPUT"&&e.target.id!="smsrch"&&!e.target.dataset.fil){const b=root.querySelector("[data-xgive],[data-xdo]");if(b){e.preventDefault();b.click()}}};
 if(window.visualViewport&&!mount.vv){mount.vv=1;visualViewport.addEventListener("resize",vvFix);visualViewport.addEventListener("scroll",vvFix)}
 draw();if(!tmr)tmr=setInterval(loop,250)}
return{mount,SC,DR,ACT,ALL,CX,_S:()=>S,_seed:n=>{SEEDNEXT=n},_adv:s=>{adv(s);draw()},_score:()=>S&&S.ph=="debrief"?S.sco:null,_quit:()=>{S=null;if(root)delete root.dataset.fil;draw()},_bounds:bounds,_evo:()=>evoTruth()}})();
