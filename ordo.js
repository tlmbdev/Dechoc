/* Le Petit Déchoc — Ordonnances de sortie des urgences (adulte, enfant, grossesse).
   Données + moteur de calcul (pur, sans DOM : testable sous node). L'interface est dans index.html.
   Champs d'une ordonnance : id, t (titre), m (motif, mots-clés de recherche), p (public : a adulte, e enfant, g grossesse ; ex. "ag"),
   c (catégorie), av (avant de prescrire : diagnostics différentiels, drapeaux rouges), ns (critères de non-sortie),
   rx (lignes de l'ordonnance) ou v ([{n:nom de variante, rx:[…]}]), po (protocole de posologie), su (suivi),
   rc (consignes de reconsultation, langage patient), at (arrêt de travail / certificats), src (sources), f (ids de fiches liées).
   Ligne d'ordonnance : texte fixe, ou objet calculé :
   {d:"amox",kgj:50,n:2,j:6,mx:2000,si:"…"} = dose au poids (mg/kg/j, prises/j, jours, maximum/j) ;
   {wb:[[min,max,"texte"],…],none:"…"} = tranche de poids (bornes du RCP) ; {age:{"1-5":"…",…}} = tranche d'âge.
   Garde-fous : aucune dose calculée sans poids SAISI (le poids par défaut 70 kg ne compte pas), poids < 3 kg ou > 100 kg
   (enfant) ou < 40 kg (ordonnance adulte) = pas de calcul ; pas de ligne pédiatrique sans source. Maxima adultes appliqués.
   Format Mediboard : pas de « à valider », pas de crochets ; rubrique sans objet omise. Vérifié le 25/12/2026, corrigé v19 le 26/12/2026. */
(function(){
"use strict";
const nf=(x,d)=>{d=d==null?1:d;const r=Math.round(x*Math.pow(10,d))/Math.pow(10,d);const s=String(r).split(".");s[0]=s[0].replace(/\B(?=(\d{3})+(?!\d))/g," ");return s.join(",")};
const rmL=x=>x<5?Math.round(x*10)/10:Math.round(x*2)/2; /* seringue : 0,1 mL sous 5 mL, 0,5 mL au-delà */
const FQ={1:"1 fois par jour",2:"matin et soir",3:"3 fois par jour (matin, midi et soir)",4:"toutes les 6 heures"};
const AGES=[["<1","< 1 an"],["1-5","1-5 ans"],["6-11","6-11 ans"],["12+","≥ 12 ans"]];
/* Suspension : volume arrondi à la graduation, jamais au-dessus du plafond par prise */
function susp(t,cap,c){let ml=rmL(t/c);const st=ml<5?0.1:0.5;while(ml*c>cap+1e-9&&ml>st)ml=Math.round((ml-st)*10)/10;return{ml,mg:Math.round(ml*c*10)/10}}
/* Dose-poids : seringue graduée en kg fournie avec la spécialité (RCP). Graduation retenue = poids arrondi vers le bas au pas de la seringue, plafonnée à la dose max par prise */
function dpq(W,st,cap,mgkg,mlkg,mx){const k=Math.floor(Math.min(W,cap/mgkg)/st+1e-9)*st,ml=Math.round(k*mlkg*100)/100,mg=Math.round(k*mgkg*10)/10;
 return{k,ml,mg,dp:{k,st,mgkg,mlkg},q:`1 dose-poids « ${nf(k)} kg » (seringue graduée en kg de la boîte ; soit ${nf(ml,2)} mL = ${nf(mg,mg%1?1:0)} mg${mx&&k>mx?` ; 2 remplissages : « ${nf(mx)} kg » puis « ${nf(k-mx)} kg »`:""})`}}
const rmL25=x=>x<=5?Math.floor(x*4+1e-9)/4:Math.floor(x*2+1e-9)/2; /* amoxicilline générique : seringue en mL graduée tous les 0,25 mL jusqu'à 5 mL */
/* Médicaments à dose pédiatrique sourcée (RCP / HAS / fiches de l'appli). kg = mg/kg/prise par défaut ; n = prises/j ; cap = maximum par prise */
const DR={
 para:{n:4,kg:15,cap:1000,capj:4000,src:"RCP Doliprane 2,4 % (3-26 kg, seringue graduée en kg par demi-kg, 1 kg = 0,625 mL = 15 mg, graduation max 13 kg) ; RCP Doliprane 500 mg (dès 27 kg ; ici 3 prises par jour au maximum de 27 à 33 kg, choix prudent ≤ 60 mg/kg/j) ; HAS 2016",
  q(W,t){if(W>=50)return{f:"Paracétamol 1 g",q:"1 comprimé",mg:1000};if(W>=34)return{f:"Paracétamol 500 mg",q:"1 comprimé",mg:500};if(W>=27)return{f:"Paracétamol 500 mg",q:"1 comprimé",mg:500,n:3};const d=dpq(W,0.5,t,15,0.625,13);return{f:"Paracétamol 2,4 % suspension buvable (24 mg/mL)",q:d.q,mg:d.mg,ml:d.ml,dp:d.dp}},
  ph:(o)=>`${o.q} par prise toutes les 6 heures${o.si?" "+o.si:" si fièvre ou douleur"}, sans dépasser ${o.r&&o.r.n==3?3:4} prises par jour`},
 ibu:{n:4,kg:7.5,cap:400,capj:1200,minW:5,minWt:"Ibuprofène : pas avant 3 mois ni sous 5 kg (RCP) : paracétamol seul",src:"RCP Advilmed 20 mg/mL (3 mois-12 ans, ≈ 30 kg ; 7,5 mg/kg par prise, ≥ 6 h, max 30 mg/kg/j ; seringue graduée en kg, 1 kg = 0,375 mL = 7,5 mg) ; RCP Advil 200 mg (dès 20 kg) ; HAS 2016",
  q(W,t){if(W>=40)return{f:"Ibuprofène 400 mg",q:"1 comprimé",mg:400,n:3};if(W>=30)return{f:"Ibuprofène 200 mg",q:"1 comprimé",mg:200};const d=dpq(W,1,t,7.5,0.375,25);return{f:"Ibuprofène 20 mg/mL suspension buvable",q:d.q,mg:d.mg,ml:d.ml,dp:d.dp}},
  ph:(o)=>o.r&&o.r.n==3?`${o.q} par prise toutes les 8 heures${o.si?" "+o.si:" si douleur"}, au cours du repas, sans dépasser 3 prises par jour`:`${o.q} par prise toutes les 6 heures${o.si?" "+o.si:" si douleur"}, au cours du repas, sans dépasser 4 prises par jour${o.r&&o.r.ml?" (enfant de plus de 3 mois)":""}`},
 amox:{src:"RCP amoxicilline ; HAS 2021-2025 (choix et durées d'antibiothérapie)",
  q(W,t){if(W>=40){const k=Math.round(t/500);if(k>=1&&Math.abs(k*500-t)<=0.15*t&&k*500<=t*1.1)return k%2==0?{f:"Amoxicilline 1 g",q:`${k/2} comprimé${k>2?"s":""}`,mg:k*500}:{f:"Amoxicilline 500 mg",q:`${k} gélule${k>1?"s":""}`,mg:k*500}}
   const c=W<15?50:100,ml=rmL25(t/c),s={ml,mg:Math.round(ml*c*10)/10};return{f:`Amoxicilline suspension buvable ${c==50?"250 mg/5 mL":"500 mg/5 mL"}`,q:`${nf(s.ml,2)} mL (${nf(s.mg,s.mg%1?1:0)} mg)`,mg:s.mg,ml:s.ml}}},
 amoxclav:{src:"RCP amoxicilline-acide clavulanique 100 mg/12,5 mg par mL ; HAS 2021-2025",
  q(W,t){if(W>=40&&Math.abs(1000-t)<=0.15*t&&1000<=t*1.1)return{f:"Amoxicilline-acide clavulanique 1 g/125 mg",q:"1 comprimé",mg:1000};
   if(Math.abs(t/W-80/3)>0.5){const s=susp(t,t,100);return{f:"Amoxicilline-acide clavulanique suspension buvable 100 mg/12,5 mg par mL",q:`${nf(s.ml)} mL (${nf(s.mg,s.mg%1?1:0)} mg d'amoxicilline ; seringue graduée en mL, pas la seringue graduée en kg)`,mg:s.mg,ml:s.ml}}
   const d=dpq(W,1,t,80/3,0.267);return{f:"Amoxicilline-acide clavulanique 100 mg/12,5 mg par mL suspension buvable (nourrisson)",q:d.q.replace(" mg)"," mg d'amoxicilline)"),mg:d.mg,ml:d.ml,dp:d.dp}}},
 cefpo:{src:"RCP cefpodoxime 40 mg/5 mL ; HAS 2021-2025",
  q(W,t){if(W>=40){const k=Math.round(t/100);if(k>=1&&k*100<=t*1.1&&Math.abs(k*100-t)<=0.15*t)return{f:"Cefpodoxime 100 mg",q:`${k} comprimé${k>1?"s":""}`,mg:k*100}}
   if(W<5){const s=susp(t,t,8);return{f:"Cefpodoxime suspension buvable 40 mg/5 mL",q:`${nf(s.ml)} mL (${nf(s.mg,s.mg%1?1:0)} mg)`,mg:s.mg,ml:s.ml}}
   const d=dpq(W,1,t,4,0.5,25);return{f:"Cefpodoxime 40 mg/5 mL suspension buvable",q:d.q,mg:d.mg,ml:d.ml,dp:d.dp}}},
 clari:{minW:7,minWt:"Clarithromycine : pas de donnée avant 6 mois (RCP) : avis pédiatrique",src:"RCP clarithromycine 25 mg/mL (seringue graduée en kg : graduation = dose par prise, 7,5 mg/kg) ; HAS 2024-2025",
  q(W,t){if(W>=40){const k=Math.round(t/250);if(k>=1&&k*250<=t*1.1&&Math.abs(k*250-t)<=0.15*t)return{f:k%2==0?"Clarithromycine 500 mg":"Clarithromycine 250 mg",q:k%2==0?`${k/2} comprimé${k>2?"s":""}`:`${k} comprimé${k>1?"s":""}`,mg:k*250}}
   const d=dpq(W,1,t,7.5,0.3);return{f:"Clarithromycine 25 mg/mL suspension buvable",q:d.q,mg:d.mg,ml:d.ml,dp:d.dp}}},
 /* Érysipèle de l'adulte (HAS 2019) : 50 mg/kg/j en 3 prises, max 6 g/j, prise arrondie à 500 mg, entre 1 et 2 g (repris de l'ancienne ordonnance) */
 amoxerys:{src:"HAS 2019 infections cutanées : amoxicilline 50 mg/kg/j en 3 prises, max 6 g/j",
  q(W){const p=Math.min(2000,Math.max(1000,Math.round(50*W/3/500)*500));return{f:{1000:"Amoxicilline 1 g",1500:"Amoxicilline 500 mg",2000:"Amoxicilline 1 g"}[p],q:{1000:"1 comprimé",1500:"3 gélules",2000:"2 comprimés"}[p],mg:p}}}
};
/* Nom et règle d'une ligne au poids, affichés tant que le poids n'est pas saisi (le senior vérifie le choix avant le calcul) */
const DN={para:"Paracétamol",ibu:"Ibuprofène",amox:"Amoxicilline",amoxclav:"Amoxicilline-acide clavulanique",cefpo:"Cefpodoxime",clari:"Clarithromycine",amoxerys:"Amoxicilline"};
function rule(L){const D=DR[L.d];if(L.d=="amoxerys")return "Amoxicilline 50 mg/kg/j en 3 prises (max 6 g/j)";
 if(L.d=="para")return "Paracétamol 15 mg/kg par prise toutes les 6 heures (max 60 mg/kg/j et 4 g/j)";
 if(L.d=="ibu")return "Ibuprofène 7,5 mg/kg par prise toutes les 6 heures (max 30 mg/kg/j et 1,2 g/j ; pas avant 3 mois)";
 const n=L.n||D.n,kgj=L.kgj||(L.kg||D.kg)*n,mx=L.mx||D.capj;return `${DN[L.d]} ${nf(kgj,0)} mg/kg/j en ${n} prise${n>1?"s":""}${mx?`, max ${nf(mx/1000)} g/j`:""}${L.j?`, ${L.j} jours`:""}`}
/* Âge d'un enfant (antihistaminiques : posologie du RCP par âge, pas par poids) */
function line(L,o){
 if(typeof L=="string")return{t:L};
 const W=o.W,wset=o.wset,k=o.kind;
 const wOK=wset&&W>=3&&W<=(k=="e"?100:250)&&(k!="a"||W>=40);
 if(L.age){if(!o.age)return{need:"age",t:L.lbl||"Choisir l'âge de l'enfant pour cette ligne"};const t=L.age[o.age];return t?{t}:(L.no?{need:"age0",t:L.no}:L.noT?{t:L.noT}:{skip:true})}
 if(L.wb){if(!wOK)return{need:"w",t:L.lbl||"Saisir le poids réel pour cette ligne"};const b=L.wb.find(([a,z])=>W>=a&&W<z);return b?{t:b[2]}:(L.none?{need:"wb",t:L.none}:{skip:true})}
 if(L.kml){if(!wOK)return{need:"w",t:L.lbl||"Saisir le poids réel pour cette ligne"};const raw=L.kml*W,st=raw<30?1:5,v=Math.min(L.cap||1e9,Math.round(raw/st)*st);return{t:L.tpl.replace("%",nf(v,0)),chk:{kml:L.kml,W,v,cap:L.cap}}}
 if(L.d){const D=DR[L.d];if(!wOK)return{need:"w",t:`${rule(L)} : saisir le poids réel pour calculer la dose`};
  const mw=L.minW||D.minW;if(mw&&W<mw)return{need:"wb",t:L.minWt||D.minWt};
  if(L.d=="amoxerys"){const r=D.q(W);return{t:`${r.f} : ${r.q} 3 fois par jour pendant ${L.j||7} jours (${nf(r.mg*3/1000)} g par jour pour ${nf(W)} kg)`,chk:{d:L.d,W,mg:r.mg,n:3,tgt:50*W/3,capj:6000}}}
  let n=L.n||D.n;const kgp=L.kgj?L.kgj/n:(L.kg||D.kg),capp=Math.min(L.mxp||D.cap||1e9,L.mx?L.mx/n:1e9);
  const tgt=Math.min(kgp*W,capp),r=D.q(W,tgt);if(r.n)n=r.n;
  let t;if(D.ph)t=`${r.f} : ${D.ph({q:r.q,si:L.si,r})}${L.j?`, pendant ${L.j} jours`:""}`;
  else t=`${r.f} : ${r.q} ${FQ[n]}${L.si?" "+L.si:""}${L.j?` pendant ${L.j} jours`:""}`;
  if(L.post)t+=L.post;
  return{t,chk:{d:L.d,W,mg:r.mg,ml:r.ml,dp:r.dp||null,n,tgt,capp,capj:L.mx||D.capj||null,kgp}}}
 return{t:String(L.t||"")}}
/* Pourquoi le calcul est refusé (affiché dans la carte) */
function wReason(e,o){const k=/e/.test(e.p)?(/a/.test(e.p)?"ae":"e"):"a";if(!o.wset)return "Poids non saisi (le poids par défaut 70 kg n'est jamais utilisé pour une ordonnance) : saisir le poids réel.";
 if(!(o.W>=3))return "Poids < 3 kg : pas de calcul.";if(k=="e"&&o.W>100)return `Poids ${nf(o.W)} kg incohérent pour une ordonnance enfant : pas de calcul.`;if(k=="a"&&o.W<40)return `Poids ${nf(o.W)} kg (< 40 kg) : ordonnance adulte non calculée, prendre l'ordonnance enfant.`;return ""}
const V=e=>e.v&&e.v.length?e.v:[{n:"",rx:e.rx||[]}];
/* Construit l'ordonnance : o = {W, wset (poids saisi par l'utilisateur, non défaut), age, vi (variante)} */
function build(e,o){o=Object.assign({},o);o.kind=/e/.test(e.p)?(/a/.test(e.p)?"ae":"e"):"a";const v=V(e),vi=Math.min(o.vi||0,v.length-1),L=v[vi].rx.map(x=>line(x,o)).filter(x=>!x.skip);
 const need=[...new Set(L.filter(x=>x.need).map(x=>x.need))],calc=L.some(x=>x.chk)||L.some(x=>x.need=="w")||v[vi].rx.some(x=>x&&(x.d||x.wb));
 const items=L.map(x=>({t:x.t,need:x.need||null}));if(calc&&!need.length&&(o.kind=="e"||(o.kind=="ae"&&o.W<40)))items.unshift({t:`Poids : ${nf(o.W)} kg`,w:1});
 const ages=v[vi].rx.some(x=>x&&typeof x=="object"&&x.age);
 return{lines:items.map(x=>x.t),items,need,ok:!need.length,calc,ages,chk:L.filter(x=>x.chk).map(x=>x.chk),vn:v[vi].n,vi,nv:v.length}}
function text(e,o,withRC){const b=build(e,o);if(!b.ok)return null;let s=b.lines.join("\n");if(withRC)s+="\n\nReconsulter en urgence si : "+e.rc+(e.su&&e.su.length?"\n\nSuivi : "+e.su.filter(x=>!/^\(pro\)/.test(x)).join(" ; "):"");return s}
/* Texte « standard » pour l'index de recherche et l'aperçu (sans poids) */
function plain(e){return V(e).map(v=>v.rx.map(x=>typeof x=="string"?x:x.d?(DR[x.d]?(x.d=="amoxerys"?"Amoxicilline 50 mg/kg/j":({para:"Paracétamol",ibu:"Ibuprofène",amox:"Amoxicilline",amoxclav:"Amoxicilline-acide clavulanique",cefpo:"Cefpodoxime",clari:"Clarithromycine"}[x.d])+" au poids"):""):x.wb?x.wb.map(b=>b[2]).join(" "):x.age?Object.values(x.age).join(" "):"").join("\n")).join("\n")}
window.ORDO_ENGINE={nf,DR,DN,rule,line,build,text,plain,AGES,V,wReason};
})();
(function(){
"use strict";
/* Lignes communes (doses adultes RCP) */
const PA="Paracétamol 1 g : 1 comprimé toutes les 6 heures si douleur ou fièvre, sans dépasser 4 g par jour";
const PA3="Paracétamol 1 g : 1 comprimé toutes les 8 heures si douleur, sans dépasser 3 g par jour";
const IBU="Ibuprofène 400 mg : 1 comprimé 3 fois par jour au milieu du repas pendant 5 jours";
const TRAM="Tramadol cinquante milligrammes (50 mg) : une gélule toutes les six heures si douleur non calmée par le paracétamol (deux gélules par prise au maximum), sans dépasser huit gélules par jour, pendant cinq jours (ordonnance sécurisée)";
const PO_TRAMSEC="Tramadol et codéine : ordonnance sécurisée obligatoire depuis le 1er mars 2025, dosage, posologie et durée écrits en toutes lettres, 12 semaines maximum (ANSM)";
const PEDPARA={d:"para"},PEDIBU={d:"ibu"};
const S_PARA="RCP paracétamol (base de données publique des médicaments) ; ANSM 2024-2026 bon usage du paracétamol";
const S_AINS="RCP ibuprofène, kétoprofène ; ANSM 2019 AINS et infections, 2017 AINS et grossesse";
const S_ATB="HAS 2021-2025 Choix et durées d'antibiothérapie (fiches mémo, avec SPILF, GPIP, SFP)";
const PO_PARA="Paracétamol adulte : 1 g toutes les 6 h (au moins 4 h entre 2 prises), max 4 g/j ; max 3 g/j si poids < 50 kg, insuffisance hépatique, alcoolisme chronique, dénutrition, déshydratation (RCP)";
const PO_PEDPARA="Paracétamol enfant : 15 mg/kg toutes les 6 h, 4 prises par jour au maximum (60 mg/kg/j, 4 g/j) ; suspension 2,4 % (24 mg/mL) de 3 à 26 kg avec la seringue graduée en kg (1 dose-poids = 15 mg/kg, par demi-kg ; 2 remplissages au-delà de 13 kg) ; 500 mg par prise dès 27 kg : 3 prises par jour au maximum de 27 à 33 kg (choix prudent ≤ 60 mg/kg/j ; le RCP autorise 4 prises de 27 à 40 kg, ≤ 80 mg/kg/j), 4 prises dès 34 kg ; 1 g dès 50 kg (RCP Doliprane 2,4 % et 500 mg, HAS 2016)";
const PO_PEDIBU="Ibuprofène enfant (≥ 3 mois et ≥ 5 kg) : 7,5 mg/kg toutes les 6 h (1 dose-poids de la seringue graduée en kg), 4 prises et 30 mg/kg/j au maximum (ou 10 mg/kg toutes les 8 h, HAS 2016) ; suspension 20 mg/mL jusqu'à 30 kg ; 200 mg par prise de 30 à 39 kg (4 par jour au maximum) ; 400 mg × 3/j dès 40 kg ; jamais si varicelle, déshydratation, infection bactérienne non contrôlée (ANSM) ; une seule molécule en 1re intention, pas d'alternance systématique (HAS 2016)";
const RC_DOUL="douleur qui augmente malgré le traitement, fièvre, nouveau symptôme (essoufflement, faiblesse d'un membre, vomissements répétés)";
const L=window.ORDO_L=window.ORDO_L||[];
Object.assign(window,{ORDO_C:{PO_TRAMSEC,PA,PA3,IBU,TRAM,PEDPARA,PEDIBU,S_PARA,S_AINS,S_ATB,PO_PARA,PO_PEDPARA,PO_PEDIBU,RC_DOUL}});

/* ===================== DOULEUR ===================== */
L.push({id:"dl",t:"Douleur aiguë de l'adulte : paliers",m:"douleur antalgique antalgie palier paracétamol AINS ibuprofène tramadol",p:"a",c:"Douleur",
 av:["La cause de la douleur est identifiée et traitée : l'antalgique ne remplace pas le diagnostic","Drapeaux rouges : douleur thoracique, abdominale avec défense, céphalée brutale, douleur disproportionnée d'un membre (ischémie, syndrome des loges, fasciite)","Avant un AINS : insuffisance rénale, ulcère, anticoagulant, grossesse ≥ 24 SA, insuffisance cardiaque, déshydratation","Avant le tramadol : épilepsie, antidépresseur sérotoninergique, insuffisance respiratoire, conduite automobile"],
 ns:["Douleur non contrôlée par voie orale aux urgences","Cause grave non éliminée","Besoin d'un opioïde fort sans réévaluation possible"],
 v:[{n:"Palier 1",rx:[PA]},{n:"Palier 1 + AINS",rx:[PA,IBU]},{n:"Palier 2 (tramadol)",rx:[PA,TRAM]}],
 po:[PO_PARA,"Ibuprofène : 400 mg × 3/j au repas, 5 jours au plus ; CI : grossesse ≥ 24 SA, DFG < 30 mL/min, ulcère évolutif, insuffisance cardiaque sévère, allergie aux AINS ; prudence sous anticoagulant et avec IEC/ARA2 + diurétique ; lithium : association déconseillée ; méthotrexate > 20 mg/semaine : contre-indiqué (RCP, thésaurus ANSM des interactions)","Alternative AINS : kétoprofène LP 100 mg × 2/j (mêmes CI)","Tramadol : 50 à 100 mg par prise toutes les 4 à 6 h, max 400 mg/j ; > 75 ans max 300 mg/j ; DFG < 30 : intervalle 12 h, max 200 mg/j ; CI : épilepsie non contrôlée, IMAO ; risque sérotoninergique avec ISRS/IRSNA, hyponatrémie, hypoglycémie (RCP)",PO_TRAMSEC,"Paracétamol-codéine : alternative au tramadol ; CI avant 12 ans, pendant l'allaitement et chez le métaboliseur ultrarapide (ANSM 2013)","Jamais deux AINS ensemble"],
 su:["Médecin traitant si la douleur dure plus de 5 jours ou si un antalgique reste nécessaire","Réévaluation de la cause selon le motif (ordonnance ou fiche du motif)"],
 rc:"douleur qui augmente malgré le traitement, fièvre, nouveau symptôme (essoufflement, faiblesse d'un membre, vomissements), somnolence ou confusion sous tramadol",
 at:"Selon le motif et le poste ; pas de conduite automobile sous tramadol tant que la tolérance n'est pas connue",
 src:[S_PARA,S_AINS,"RCP tramadol ; ANSM 2020 tramadol (durée de prescription limitée à 12 semaines)","SFAR-SFMU 2010 Sédation et analgésie en structure d'urgence"],f:["re_sedation_procedurale"]});

L.push({id:"dl_age",t:"Douleur du sujet âgé",m:"douleur personne âgée sujet âgé gériatrie 75 ans antalgique fragile",p:"a",c:"Douleur",
 av:["Chercher une cause qui ne se dit pas : fracture (col du fémur, tassement), rétention urinaire, fécalome, zona débutant, ischémie","Confusion, chute, perte d'autonomie : la douleur n'est peut-être pas le seul problème","Fonction rénale (DFG) et poids avant de prescrire ; liste des traitements (anticoagulant, psychotropes)","AINS : à éviter (rein, estomac, cœur) ; jamais sous anticoagulant"],
 ns:["Perte d'autonomie ou maintien à domicile impossible","Confusion nouvelle","Chute avec station au sol prolongée (fiche endoctox_chute_agee)"],
 v:[{n:"Palier 1",rx:[PA3,"Macrogol 4000 10 g : 1 sachet le matin si constipation"]},{n:"Palier 2 (tramadol)",rx:[PA3,"Tramadol cinquante milligrammes (50 mg) : une gélule toutes les huit heures si douleur non calmée par le paracétamol, sans dépasser trois gélules par jour, pendant cinq jours (ordonnance sécurisée)","Macrogol 4000 10 g : 1 sachet le matin pendant le traitement par tramadol"]}],
 po:["Paracétamol : 3 g/j (1 g toutes les 8 h) si poids < 50 kg, dénutrition ou insuffisance hépatique ; sinon jusqu'à 4 g/j (RCP)",PO_TRAMSEC,"Tramadol : > 75 ans, max 300 mg/j et espacer les prises ; DFG < 30 : toutes les 12 h, max 200 mg/j ; démarrer bas (50 mg), risque de confusion, chute, hyponatrémie (RCP)","AINS : déconseillés ; si indispensable, durée la plus courte, DFG contrôlé, protection gastrique","Éviter : néfopam per os (hors AMM), benzodiazépines, antihistaminiques sédatifs (chutes)","Laxatif systématique avec un opioïde"],
 su:["Médecin traitant sous 7 jours : douleur, autonomie, chutes, fonction rénale","IDE à domicile si besoin pour la prise des traitements (pilulier)"],
 rc:"douleur qui augmente, confusion ou somnolence inhabituelle, chute, constipation de plus de 3 jours, impossibilité de se lever ou de s'alimenter",
 src:[S_PARA,"RCP tramadol (sujet âgé, insuffisance rénale)","HAS 2014 Prescription médicamenteuse chez le sujet âgé (programme PMSA)"],f:["endoctox_chute_agee","tr_fracture_adulte"]});

L.push({id:"dl_ir",t:"Douleur et insuffisance rénale",m:"douleur insuffisance rénale IRC dialyse DFG clairance antalgique",p:"a",c:"Douleur",
 av:["DFG récent (CKD-EPI) : il conditionne chaque ligne","Insuffisance rénale aiguë associée (déshydratation, obstacle) : à traiter avant de rentrer","Dialysé : jour de dialyse, hyperkaliémie, surcharge (fiche gastronephro_dialyse)"],
 ns:["Aggravation aiguë de la fonction rénale","Hyperkaliémie","Douleur nécessitant un opioïde fort"],
 v:[{n:"DFG 30-59",rx:["Paracétamol 1 g : 1 comprimé toutes les 6 heures si douleur, sans dépasser 4 g par jour","Tramadol cinquante milligrammes (50 mg) : une gélule toutes les six heures si douleur non calmée, sans dépasser six gélules par jour, pendant cinq jours (ordonnance sécurisée)"]},{n:"DFG 10-29",rx:["Paracétamol 1 g : 1 comprimé toutes les 8 heures si douleur, sans dépasser 3 g par jour","Tramadol cinquante milligrammes (50 mg) : une à deux gélules toutes les douze heures si douleur non calmée, sans dépasser quatre gélules par jour, pendant cinq jours (ordonnance sécurisée)","Pas d'anti-inflammatoire (ibuprofène, kétoprofène, aspirine), y compris en automédication"]},{n:"DFG < 10 ou dialyse",rx:["Paracétamol 1 g : 1 comprimé toutes les 8 heures si douleur, sans dépasser 3 g par jour","Pas d'anti-inflammatoire (ibuprofène, kétoprofène, aspirine), y compris en automédication"]}],
 po:["AINS : contre-indiqués si DFG < 30 et à éviter dès 60 (aggravation, hyperkaliémie) ; jamais en association IEC/ARA2 + diurétique","Paracétamol : pas d'adaptation au-dessus de 30 ; DFG < 30 : intervalle ≥ 6 à 8 h, 3 g/j en pratique (RCP)",PO_TRAMSEC,"Tramadol : DFG 10-29 : intervalle 12 h, max 200 mg/j ; DFG < 10 ou dialyse : non recommandé (RCP) ; si un palier 2 est indispensable, avis néphrologique","Morphine et codéine : métabolites actifs qui s'accumulent ; à éviter si DFG < 30 (avis spécialisé)","Gabapentinoïdes (douleur neuropathique) : doses à réduire selon le DFG (RCP)"],
 su:["Néphrologue ou médecin traitant : contrôle de la créatinine et de la kaliémie sous 7 jours si un traitement a été changé"],
 rc:"diminution des urines, gonflement des jambes, essoufflement, somnolence ou confusion, douleur non calmée",
 src:[S_PARA,"RCP tramadol (adaptation rénale)","Société francophone de néphrologie, dialyse et transplantation : médicaments et rein (GPR)"],f:["gastronephro_ira","gastronephro_dialyse"]});

L.push({id:"dl_gros",t:"Douleur pendant la grossesse",m:"douleur grossesse enceinte antalgique paracétamol AINS contre-indiqué",p:"g",c:"Douleur",
 av:["Terme (SA) : il change tout pour les AINS","Douleur abdominale ou pelvienne : grossesse extra-utérine (1er trimestre), menace d'accouchement, décollement placentaire, pré-éclampsie (barre épigastrique), PNA, appendicite","Céphalée au 3e trimestre ou en post-partum : pré-éclampsie, thrombophlébite cérébrale (PA, protéinurie)"],
 ns:["Douleur abdominale ou pelvienne inexpliquée","Saignement, contractions, perte de liquide","PA ≥ 140/90 avec céphalée ou barre épigastrique"],
 rx:["Paracétamol 1 g : 1 comprimé toutes les 6 heures si douleur, sans dépasser 4 g par jour, à la dose la plus faible et le moins longtemps possible","Pas d'ibuprofène, de kétoprofène ni d'aspirine (y compris en gel) à partir du 6e mois de grossesse"],
 po:["Paracétamol : antalgique de 1re intention à tout terme, dose efficace la plus faible, durée la plus courte (ANSM, CRAT)","AINS (dont ibuprofène, kétoprofène, aspirine > 100 mg/j, topiques) : CONTRE-INDIQUÉS à partir de 24 SA (début du 6e mois) ; à éviter avant sauf nécessité (ANSM 2017)","Tramadol ou codéine : possibles ponctuellement si le paracétamol est insuffisant, sur la durée la plus courte, en prévenant le risque de sevrage néonatal si pris en fin de grossesse (CRAT)","Toujours vérifier une molécule sur le CRAT (lecrat.fr)"],
 su:["Sage-femme ou obstétricien du suivi : informer de la consultation","Médecin traitant si douleur persistante"],
 rc:"douleur du ventre ou du bas-ventre, saignement, contractions, perte de liquide, maux de tête avec troubles de la vue, fièvre, bébé qui bouge moins",
 src:[S_PARA,"ANSM 2017 AINS contre-indiqués à partir du 6e mois de grossesse","CRAT (Centre de référence sur les agents tératogènes), lecrat.fr"],f:["ch_geu","ch_metrorragies_grossesse","ch_preeclampsie"]});

L.push({id:"dl_allait",t:"Douleur pendant l'allaitement",m:"douleur allaitement allaitante antalgique compatible paracétamol ibuprofène codéine contre-indiquée",p:"a",c:"Douleur",
 av:["Âge du bébé et prématurité (molécules à éviter chez le nouveau-né ou le prématuré)","Douleur mammaire fébrile : mastite ou abcès du sein (échographie si collection)","Post-partum : thrombophlébite, endométrite, céphalée post-péridurale (fiche neuropsy_cephalee_post_pl)"],
 ns:["Fièvre avec sein rouge et collection (abcès à drainer)","Céphalée inhabituelle du post-partum non expliquée"],
 rx:[PA,"Ibuprofène 400 mg : 1 comprimé 3 fois par jour au milieu du repas pendant 5 jours si douleur non calmée par le paracétamol"],
 po:["Paracétamol et ibuprofène : compatibles avec l'allaitement (CRAT)","Codéine et tramadol au long cours : à éviter ; codéine contre-indiquée pendant l'allaitement (ANSM 2013, cas de dépression respiratoire du nourrisson)","Kétoprofène : préférer l'ibuprofène (plus de données)","Surveiller le bébé (somnolence, difficulté à téter) si un opioïde est indispensable ; vérifier sur le CRAT"],
 su:["Sage-femme, PMI ou médecin traitant selon le motif","Consultation en lactation si douleur mammaire"],
 rc:"fièvre, sein rouge et dur qui ne s'améliore pas, douleur qui augmente ; pour le bébé : somnolence, difficulté à téter, respiration lente",
 src:[S_PARA,"CRAT, allaitement : paracétamol, ibuprofène","ANSM 2013 Codéine contre-indiquée pendant l'allaitement"],f:[]});

L.push({id:"dl_enf",t:"Douleur ou fièvre de l'enfant : antalgique au poids",m:"douleur enfant antalgique paracétamol ibuprofène pédiatrie traumatisme bénin",p:"e",c:"Douleur",
 av:["Évaluer la douleur avec une échelle adaptée à l'âge (EVA dès 6 ans, visages, EVENDOL avant)","Traumatisme : penser fracture (fiche pd_fracture_enfant), pronation douloureuse, maltraitance si histoire incohérente (fiche pd_maltraitance)","Boiterie fébrile : arthrite septique jusqu'à preuve du contraire (fiche pd_boiterie)","Douleur abdominale : appendicite, invagination (fiche pd_douleur_abdo)"],
 ns:["Douleur non calmée par le paracétamol et l'ibuprofène aux urgences","Suspicion de maltraitance","Cause chirurgicale non éliminée"],
 v:[{n:"Paracétamol",rx:[PEDPARA]},{n:"Paracétamol + ibuprofène",rx:[PEDPARA,{d:"ibu",j:3}]}],
 po:[PO_PEDPARA,PO_PEDIBU,"Codéine : contre-indiquée avant 12 ans ; après 12 ans seulement si échec du paracétamol et de l'ibuprofène (ANSM 2013)","Tramadol (≥ 3 ans) : pas de ligne automatique ici, prescription spécialisée"],
 su:["Médecin traitant ou pédiatre si douleur au-delà de 3 jours","Consultation d'orthopédie pédiatrique selon le traumatisme"],
 rc:"douleur qui augmente malgré le traitement, enfant qui ne bouge plus le membre, fièvre, vomissements, somnolence, refus de boire",
 src:[S_PARA,"HAS 2016 Prise en charge de la fièvre chez l'enfant","AFSSAPS 2009 Prise en charge médicamenteuse de la douleur aiguë de l'enfant","ANSM 2013 Codéine chez l'enfant"],f:["pd_fievre_enfant","pd_fracture_enfant"]});

/* ===================== TRAUMATOLOGIE ===================== */
L.push({id:"entorse",t:"Entorse de cheville",m:"entorse cheville LLE ligament latéral orthèse attelle Aircast",p:"a",c:"Trauma",
 av:["Règles d'Ottawa (onglet Scores) : radio si douleur osseuse des malléoles, base du 5e métatarsien, naviculaire, ou appui impossible (4 pas)","Fracture de la base du 5e métatarsien, du processus latéral du talus, lésion de Maisonneuve (palper le col de la fibula)","Rupture du tendon calcanéen (test de Thompson), luxation des tendons fibulaires"],
 ns:["Fracture déplacée ou instable","Trouble vasculo-nerveux","Appui impossible sans aide à domicile ni béquilles"],
 v:[{n:"Bénigne",rx:[PA+", pendant 7 jours","Orthèse stabilisatrice de cheville, taille adaptée, à porter pendant 3 semaines","Glace 15 minutes 3 à 4 fois par jour, jambe surélevée","Appui autorisé selon la douleur"]},{n:"Moyenne ou grave",rx:[PA+", pendant 7 jours","Orthèse stabilisatrice de cheville, taille adaptée, à porter pendant 4 à 6 semaines","Cannes anglaises : 1 paire","Kinésithérapie : 10 séances de rééducation proprioceptive de la cheville","Glace 15 minutes 3 à 4 fois par jour, jambe surélevée","Appui autorisé selon la douleur"]}],
 po:[PO_PARA,"AINS non systématique ; possible 3 à 5 jours en l'absence de CI (ibuprofène 400 mg × 3/j)","Thromboprophylaxie : seulement si immobilisation rigide et score TRiP(cast) ≥ 7 (ordonnance « Immobilisation du membre inférieur »)"],
 su:["Réévaluation à J3-J5 (médecin traitant) : douleur, œdème, stabilité, intérêt de la kinésithérapie","Pas de radio de contrôle si première radio normale"],
 rc:"douleur du mollet, gonflement important, orteils froids, bleus ou engourdis, impossibilité persistante d'appuyer",
 at:"Selon le poste : en général quelques jours pour un travail sédentaire, plus long pour un travail debout ou physique ; certificat de non-sport à proposer (3 à 6 semaines)",
 src:[S_PARA,"SFMU 1995/2004 conférence de consensus entorse de cheville (réactualisation)","HAS 2023 masso-kinésithérapie entorse de cheville"],f:["entorse","s:ottawa"]});

L.push({id:"genou",t:"Entorse du genou",m:"genou entorse LCA ligament croisé ménisque traumatisme genou attelle",p:"a",c:"Trauma",
 av:["Règle d'Ottawa genou : radio si ≥ 55 ans, douleur isolée de la rotule ou de la tête de la fibula, flexion < 90°, 4 pas impossibles","Luxation du genou réduite (laxité multidirectionnelle) : pouls, IPS ; IPS < 0,9 = angioscanner (fiche tr_genou)","Extension active impossible : rupture de l'appareil extenseur (chirurgie)","Genou bloqué (anse de seau), fracture du plateau tibial, hémarthrose sous tension"],
 ns:["Extension active impossible","Pouls anormal ou IPS < 0,9","Fracture du plateau tibial","Blocage vrai"],
 rx:[PA+", pendant 7 jours","Attelle de genou amovible : à porter selon la douleur pendant 7 à 10 jours","Cannes anglaises : 1 paire","Glace 15 minutes 3 à 4 fois par jour, jambe surélevée","Appui autorisé selon la douleur"],
 po:[PO_PARA,"AINS possible 5 jours si pas de CI (ibuprofène 400 mg × 3/j)","Thromboprophylaxie selon le score TRiP(cast) si immobilisation (ordonnance « Immobilisation du membre inférieur »)"],
 su:["Réexamen à 7-10 jours (médecin du sport, orthopédiste ou médecin traitant) : à chaud l'examen est souvent faussé","IRM décidée par le spécialiste, pas en urgence","Kinésithérapie précoce prescrite au réexamen"],
 rc:"mollet douloureux ou gonflé, pied froid, pâle ou engourdi, genou qui gonfle beaucoup, fièvre, genou bloqué",
 at:"Selon le poste et l'appui ; certificat de non-sport jusqu'au réexamen",
 src:[S_PARA,"Stiell 1996 Ottawa Knee Rule","Fiche tr_genou de l'appli"],f:["tr_genou"]});

L.push({id:"immob",t:"Immobilisation du membre inférieur : thromboprophylaxie",m:"plâtre botte attelle immobilisation membre inférieur HBPM enoxaparine thromboprophylaxie TRiP(cast) béquilles",p:"a",c:"Trauma",
 av:["Calculer le score TRiP(cast) (traumatisme, immobilisation, patient) : < 7 pas d'anticoagulant, ≥ 7 HBPM préventive (essai CASTING 2024)","Contrôle vasculo-nerveux noté avant et après la pose","Contre-indication aux HBPM : saignement actif, thrombopénie, antécédent de TIH, insuffisance rénale sévère (DFG 15-30 : énoxaparine 2 000 UI/j ; DFG < 15 : avis)","Femme en âge de procréer : contraception œstroprogestative = facteur de risque (dans le score)"],
 ns:["Fracture nécessitant une chirurgie","Syndrome des loges ou trouble vasculo-nerveux","Pas de possibilité d'injection ni d'IDE si HBPM indiquée"],
 v:[{n:"TRiP(cast) < 7",rx:[PA+", pendant 7 jours","Cannes anglaises : 1 paire","Surélever le membre, bouger les orteils plusieurs fois par heure"]},
  {n:"TRiP(cast) ≥ 7",rx:[PA+", pendant 7 jours","Énoxaparine 4 000 UI/0,4 mL : 1 injection sous-cutanée par jour, pendant toute la durée de l'immobilisation, jusqu'à la reprise d'un appui complet","Soins infirmiers à domicile : injection sous-cutanée quotidienne de l'énoxaparine, dimanches et jours fériés compris","NFS-plaquettes avant traitement puis 2 fois par semaine pendant 1 mois","Cannes anglaises : 1 paire","Surélever le membre, bouger les orteils plusieurs fois par heure"]},
  {n:"TRiP(cast) ≥ 7, DFG 15-30",rx:[PA+", pendant 7 jours","Énoxaparine 2 000 UI/0,2 mL : 1 injection sous-cutanée par jour, pendant toute la durée de l'immobilisation, jusqu'à la reprise d'un appui complet","Soins infirmiers à domicile : injection sous-cutanée quotidienne de l'énoxaparine, dimanches et jours fériés compris","NFS-plaquettes avant traitement puis 2 fois par semaine pendant 1 mois","Cannes anglaises : 1 paire","Surélever le membre, bouger les orteils plusieurs fois par heure"]}],
 po:["Énoxaparine préventive : 4 000 UI SC 1 fois/j ; DFG 15-30 : 2 000 UI/j (RCP) ; CI : saignement évolutif, TIH, thrombopénie","Surveillance des plaquettes sous HBPM en contexte traumatique ou chirurgical : avant puis 2 fois/semaine pendant 1 mois (ANSM 2011)","Alternative : fondaparinux 2,5 mg SC/j (RCP) ; AOD préventif hors AMM dans cette indication","Score < 7 : pas d'anticoagulant (risque de TVP symptomatique 0,7 % à 3 mois dans CASTING)"],
 su:["Consultation d'orthopédie à la date prévue (contrôle radiologique si fracture)","Arrêt de l'HBPM à la reprise d'un appui complet ou à l'ablation de l'immobilisation"],
 rc:"douleur qui augmente sous le plâtre ou l'attelle, orteils froids, bleus, engourdis ou qui ne bougent plus, douleur ou gonflement du mollet, essoufflement, douleur thoracique, saignement",
 at:"Selon le poste et l'appui autorisé",
 src:["SFMU-SFMV 2023 Prévention de la maladie thromboembolique veineuse en médecine d'urgence","Roy PM et al. CASTING, 2024 (score TRiP(cast), seuil 7)","RCP énoxaparine ; ANSM 2011 surveillance plaquettaire sous HBPM"],f:["ch_g_platre","tvp","tr_fracture_adulte"]});

L.push({id:"ms",t:"Fracture ou entorse immobilisée du membre supérieur",m:"poignet attelle avant-bras fracture radius scaphoïde doigt immobilisation membre supérieur coude écharpe",p:"a",c:"Trauma",
 av:["Scaphoïde : douleur de la tabatière anatomique avec radio normale = immobiliser et contrôler (fiche tr_fracture_adulte)","Trouble vasculo-nerveux, fracture ouverte, déplacement nécessitant réduction : avis orthopédique","Bagues à retirer avant que la main gonfle","Sujet âgé : fracture du poignet = fracture de fragilité, penser ostéoporose"],
 ns:["Fracture ouverte ou déplacée à réduire","Syndrome des loges","Trouble vasculo-nerveux"],
 rx:[PA+", pendant 7 jours","Ibuprofène 400 mg : 1 comprimé 3 fois par jour au milieu du repas pendant 3 jours si pas de contre-indication","Écharpe de soutien du membre supérieur","Surélever la main au-dessus du cœur, bouger les doigts plusieurs fois par heure"],
 po:[PO_PARA,"AINS courts (3 jours) possibles si pas de CI ; à éviter chez le sujet âgé","Pas de thromboprophylaxie pour une immobilisation du membre supérieur"],
 su:["Consultation d'orthopédie ou de chirurgie de la main à 7-10 jours avec radio de contrôle (fracture)","Scaphoïde suspecté : nouvelle radio, scanner ou IRM à 7-10 jours","Sujet âgé : bilan d'ostéoporose par le médecin traitant"],
 rc:"doigts froids, bleus, engourdis ou qui ne bougent plus, douleur qui augmente sous l'attelle, attelle trop serrée, fièvre",
 at:"Selon la main dominante et le poste",
 src:[S_PARA,"Fiches ch_g_platre et tr_fracture_adulte de l'appli"],f:["ch_g_platre","tr_fracture_adulte"]});

L.push({id:"cote",t:"Contusion ou fracture de côte simple",m:"côte fracture costale contusion thorax traumatisme thoracique douleur respiratoire",p:"a",c:"Trauma",
 av:["Pneumothorax, hémothorax, contusion pulmonaire : radio ou échographie pleuropulmonaire","Signes de gravité : ≥ 3 côtes, volet, âge ≥ 65 ans, SpO2 < 92 %, anticoagulant, BPCO","Côtes basses : lésion de rate ou de foie (échographie, scanner)","Douleur thoracique sans traumatisme net : cause cardiaque ou embolique"],
 ns:["≥ 3 côtes fracturées, volet costal","Âge ≥ 65 ans avec plusieurs fractures, ou terrain respiratoire","Épanchement pleural ou pneumothorax","Douleur non contrôlée empêchant de tousser ou de respirer profondément"],
 rx:[PA+", pendant 10 jours","Ibuprofène 400 mg : 1 comprimé 3 fois par jour au milieu du repas pendant 5 jours si pas de contre-indication",TRAM,"Respirer profondément et tousser plusieurs fois par heure en maintenant un coussin contre la poitrine","Ne pas bander le thorax"],
 po:[PO_PARA,"AINS : à éviter chez le sujet âgé ou insuffisant rénal",PO_TRAMSEC,"Tramadol : max 400 mg/j (300 mg > 75 ans) (RCP)","Kinésithérapie respiratoire si terrain respiratoire ou âge avancé"],
 su:["Médecin traitant à J5-J7 : douleur, respiration","Douleur qui dure plus de 3 semaines : radio de contrôle"],
 rc:"essoufflement qui augmente, douleur qui s'aggrave, fièvre ou crachats sales, crachats de sang, malaise, douleur du ventre",
 at:"Souvent 1 à 3 semaines selon le poste (travail physique plus long)",
 src:[S_PARA,"RCP tramadol","SFAR-SFMU 2015 Traumatisme thoracique : prise en charge des 48 premières heures"],f:["tr_thorax"]});

L.push({id:"tcl",t:"Traumatisme crânien léger",m:"TC léger traumatisme crânien commotion surveillance céphalée",p:"a",c:"Trauma",
 av:["Indication de scanner (fiche tc) : GCS < 15 à 2 h, déficit, vomissements répétés, convulsion, signe de fracture de la base, AVK ou AOD, antiagrégant (à discuter), > 65 ans avec perte de connaissance ou amnésie","Anticoagulant (AVK, AOD) : scanner systématique et surveillance hospitalière de 24 h ; antiagrégant seul : scanner à discuter, sortie possible si normal avec un proche (fiche tc)","Intoxication alcoolique : examen non fiable"],
 ns:["Scanner anormal","Anticoagulé (AVK, AOD) : surveillance hospitalière ≥ 24 h","Personne seule sans surveillance possible pendant 24 h","GCS < 15, vomissements répétés, céphalée croissante"],
 rx:["Paracétamol 1 g : 1 comprimé toutes les 6 heures si maux de tête, sans dépasser 4 g par jour","Surveillance par un proche pendant 24 heures","Pas d'alcool ni de somnifère pendant 48 heures","Pas de sport de contact avant l'avis du médecin traitant"],
 po:[PO_PARA,"Pas d'AINS les premiers jours (risque hémorragique théorique)","Pas de benzodiazépine ni d'opioïde (masquent une aggravation)"],
 su:["Médecin traitant si symptômes au-delà de 7 jours (syndrome post-commotionnel : céphalées, fatigue, troubles de concentration)","Reprise progressive des écrans, du travail et du sport ; consultation spécialisée si symptômes > 1 mois"],
 rc:"maux de tête qui augmentent, vomissements répétés, somnolence anormale, confusion, faiblesse d'un membre, troubles de la parole ou de la vue, convulsion, écoulement clair du nez ou de l'oreille",
 at:"Repos 24 à 48 heures, reprise progressive selon les symptômes",
 src:["SFMU 2012 Traumatisme crânien léger (RPC)","Fiche tc de l'appli"],f:["tc","s:cchr"]});

L.push({id:"tcl_e",t:"Traumatisme crânien léger de l'enfant",m:"TC enfant traumatisme crânien PECARN chute bosse surveillance",p:"e",c:"Trauma",
 av:["PECARN (fiche pd_tc_enfant) : GCS < 15, signe de fracture, troubles du comportement = scanner ; hématome du scalp non frontal < 2 ans, mécanisme grave, vomissements, perte de connaissance = surveillance ou scanner","Nourrisson : maltraitance si histoire incohérente, retard de consultation, ecchymoses ailleurs (fiche pd_maltraitance)","Trouble de l'hémostase connu"],
 ns:["Indication de scanner non réalisée ou scanner anormal","Vomissements répétés, somnolence, comportement anormal","Suspicion de maltraitance","Surveillance par les parents impossible"],
 rx:[PEDPARA,"Surveillance par un adulte pendant 24 heures : réveiller l'enfant 1 fois dans la nuit pour vérifier qu'il se réveille normalement","Pas de sport ni de jeux violents pendant 48 heures"],
 po:[PO_PEDPARA,"Pas d'ibuprofène les 24 premières heures (pratique prudente) ; pas de sédatif"],
 su:["Médecin traitant ou pédiatre si maux de tête, fatigue ou troubles du comportement au-delà de quelques jours"],
 rc:"vomissements répétés, enfant difficile à réveiller ou inhabituel, maux de tête qui augmentent, convulsion (appeler le 15), faiblesse d'un bras ou d'une jambe, troubles de la marche ou de la parole, écoulement clair du nez ou de l'oreille",
 src:["Kuppermann 2009 PECARN","SFMU 2012 TC léger","HAS 2016 fièvre de l'enfant (paracétamol)"],f:["pd_tc_enfant","pd_maltraitance"]});

/* ===================== RHUMATOLOGIE ===================== */
L.push({id:"lomb",t:"Lombalgie aiguë commune",m:"lombalgie lumbago mal de dos rachis lombaire",p:"a",c:"Rhumato",
 av:["Drapeaux rouges (fiche lombal) : âge < 20 ou > 55 ans au 1er épisode, fièvre, cancer, amaigrissement, corticoïdes, immunodépression, traumatisme, douleur non mécanique ou nocturne","Syndrome de la queue de cheval : troubles urinaires ou fécaux, anesthésie en selle (fiche pd_lombosciatique_grave)","Dissection ou rupture d'anévrisme de l'aorte, colique néphrétique, PNA chez le sujet âgé"],
 ns:["Drapeau rouge non exploré","Déficit moteur ou troubles sphinctériens","Douleur non contrôlée"],
 rx:[PA+", pendant 7 jours",IBU,"Maintien des activités habituelles autant que possible, éviter le repos au lit"],
 po:[PO_PARA,"AINS : durée courte (≤ 5 jours), dose minimale efficace, si pas de CI (HAS 2019)","Myorelaxants (thiocolchicoside) : non recommandés (HAS 2019, risque génotoxique ANSM)","Opioïdes faibles : seulement si échec, durée courte","Pas d'imagerie en l'absence de drapeau rouge"],
 su:["Médecin traitant à 1-2 semaines si la douleur persiste","Kinésithérapie active si évolution au-delà de 4 semaines"],
 rc:"faiblesse d'une jambe, perte de sensibilité du périnée ou des fesses, difficultés à uriner ou fuites, fièvre, douleur qui empêche de dormir",
 at:"Le plus court possible ; maintien ou reprise précoce du travail recommandés (HAS 2019)",
 src:[S_PARA,"HAS 2019 Prise en charge du patient présentant une lombalgie commune"],f:["lombal","pd_lombosciatique_grave"]});

L.push({id:"sciat",t:"Lombosciatique commune",m:"sciatique lombosciatique radiculalgie hernie discale cruralgie",p:"a",c:"Rhumato",
 av:["Sciatique paralysante (déficit ≤ 3/5) ou hyperalgique : avis chirurgical (fiche pd_lombosciatique_grave)","Queue de cheval : troubles sphinctériens, anesthésie en selle = IRM en urgence","Fièvre, cancer : spondylodiscite, épidurite, métastase","Cruralgie du sujet âgé sous anticoagulant : hématome du psoas"],
 ns:["Déficit moteur","Troubles sphinctériens ou anesthésie en selle","Douleur hyperalgique résistante aux opioïdes"],
 rx:[PA+", pendant 10 jours","Ibuprofène 400 mg : 1 comprimé 3 fois par jour au milieu du repas pendant 7 jours",TRAM,"Maintien des activités autant que la douleur le permet"],
 po:[PO_PARA,"AINS 5 à 7 jours si pas de CI (alternative kétoprofène LP 100 mg × 2/j)",PO_TRAMSEC,"Tramadol : max 400 mg/j ; nausées, vertiges, constipation (RCP)","Corticoïdes oraux : pas d'usage systématique (bénéfice faible et transitoire)","Gabapentinoïdes : pas en aigu","Pas d'IRM en urgence sans drapeau rouge"],
 su:["Médecin traitant à 1 semaine","IRM et avis rhumatologue ou chirurgien du rachis si persistance au-delà de 6 à 8 semaines ou déficit"],
 rc:"faiblesse d'une jambe ou pied qui tombe, perte de sensibilité du périnée, difficultés à uriner ou fuites, fièvre, douleur insupportable malgré le traitement",
 at:"Selon le poste : souvent 1 à 2 semaines pour un travail physique",
 src:[S_PARA,S_AINS,"HAS 2019 Lombalgie commune","RCP tramadol"],f:["pd_lombosciatique_grave","lombal"]});

L.push({id:"goutte",t:"Crise de goutte",m:"goutte arthrite microcristalline gros orteil colchicine acide urique",p:"a",c:"Rhumato",
 av:["Arthrite septique : fièvre, porte d'entrée, prothèse = ponction avant tout antibiotique (fiche pd_arthrite_septique)","Chondrocalcinose, érysipèle du pied, fracture, TVP","Créatinine (dose de colchicine) et interactions (macrolide, azolés, ciclosporine = CI)"],
 ns:["Suspicion d'arthrite septique","DFG < 30 avec AINS et colchicine impossibles"],
 v:[{n:"Colchicine",rx:["Colchicine 1 mg : le 1er jour, 1 comprimé dès que possible puis un demi-comprimé 1 heure plus tard ; à partir du 2e jour, un demi-comprimé 2 à 3 fois par jour jusqu'à la fin de la crise ; insuffisance rénale modérée : dose réduite selon le médecin","Diminuer ou arrêter la colchicine dès l'apparition d'une diarrhée",PA,"Glace sur l'articulation 15 minutes plusieurs fois par jour, repos de l'articulation"]},
  {n:"Corticoïde (colchicine CI)",rx:["Prednisolone 20 mg : 1 comprimé et demi (30 mg) le matin pendant 5 jours",PA,"Glace sur l'articulation 15 minutes plusieurs fois par jour, repos de l'articulation"]},
  {n:"AINS",rx:["Kétoprofène LP 100 mg : 1 comprimé matin et soir au milieu du repas pendant 5 jours",PA,"Glace sur l'articulation 15 minutes plusieurs fois par jour, repos de l'articulation"]}],
 po:["Colchicine : J1 1 mg puis 0,5 mg 1 h après (1,5 mg) ; ensuite 0,5 mg × 2 à 3/j ; réduire si DFG 30-50 ; CI si DFG < 30 ; CI avec macrolides (sauf spiramycine), pristinamycine, azolés, inhibiteurs de protéase, ciclosporine (RCP, SFR 2020)","Prednisone ou prednisolone : 30 à 35 mg/j pendant 3 à 5 jours (SFR 2020)","AINS : si pas de CI (rein, cœur, estomac, anticoagulant)","Ne pas arrêter un hypo-uricémiant en cours ; ne pas en débuter pendant la crise"],
 su:["Médecin traitant à 1-2 semaines : traitement de fond (objectif uricémie < 360 µmol/L), facteurs favorisants (alcool, diurétiques)"],
 rc:"fièvre, frissons, diarrhée importante sous colchicine, douleur qui ne baisse pas en 48 heures, articulation qui gonfle davantage",
 src:["SFR 2020 Recommandations pour la prise en charge de la goutte","RCP colchicine (interactions, insuffisance rénale)"],f:["pd_goutte","pd_arthrite_septique"]});
})();
(function(){
"use strict";
const {PA,PA3,IBU,TRAM,PEDPARA,PEDIBU,S_PARA,S_AINS,S_ATB,PO_PARA,PO_PEDPARA,PO_PEDIBU}=window.ORDO_C;const L=window.ORDO_L;
const TETA="Vaccination antitétanique : rappel dTP fait aux urgences si non à jour (noter la date du prochain rappel)";
const PO_TETA="Tétanos (HCSP 2013) : à jour = dernière dose < 20 ans avant 65 ans, < 10 ans après 65 ans ; plaie mineure non à jour : rappel dTP ; plaie majeure ou tétanigène non à jour : dTP + immunoglobulines 250 UI (fiche tetanos)";

/* ===================== PLAIES ET PEAU ===================== */
L.push({id:"plaie",t:"Plaie suturée",m:"plaie suture points fils agrafes ablation des fils soins infirmiers tétanos",p:"a",c:"Plaies-peau",
 av:["Exploration : tendon, nerf (sensibilité en aval), vaisseau, articulation, corps étranger (radio si verre ou métal)","Plaie de la main : examen de chaque tendon fléchisseur et extenseur ; doute = chirurgien de la main","Morsure, plaie souillée ou > 6-12 h : pas de fermeture primaire sauf visage (ordonnance « Morsure »)","Statut tétanique (fiche tetanos)"],
 ns:["Lésion tendineuse, nerveuse ou articulaire","Plaie délabrée nécessitant un bloc opératoire"],
 rx:["Soins infirmiers à domicile : nettoyage au sérum physiologique et pansement sec tous les 2 jours","Ablation des fils par l'infirmière : visage à J5, cuir chevelu à J7-J10, membres et tronc à J10-J14, en regard d'une articulation à J14",PA,TETA,"Pas de bain prolongé avant l'ablation des fils ; douche possible après 48 heures"],
 po:[PO_PARA,PO_TETA,"Pas d'antibiotique pour une plaie simple suturée (HAS 2019)"],
 su:["IDE à domicile tous les 2 jours","Médecin traitant si signes d'infection"],
 rc:"rougeur qui s'étend, chaleur, gonflement, pus, fièvre, désunion de la plaie, perte de sensibilité ou de mobilité d'un doigt",
 at:"Selon la localisation et le poste",
 src:[S_PARA,"HCSP 2013 Prévention du tétanos","HAS 2019 Infections cutanées bactériennes courantes"],f:["plaie","tetanos","ch_g_suture_avancee"]});

L.push({id:"plaie_e",t:"Plaie suturée de l'enfant",m:"plaie enfant suture colle points fils pédiatrie",p:"e",c:"Plaies-peau",
 av:["Exploration comme chez l'adulte ; plaie de la main ou du visage complexe = chirurgien","Morsure de chien (visage de l'enfant) : ordonnance « Morsure de l'enfant »","Vaccination (carnet de santé) : DTP à jour selon le calendrier vaccinal","Mécanisme incohérent : penser maltraitance (fiche pd_maltraitance)"],
 ns:["Lésion profonde, tendineuse ou nerveuse","Suspicion de maltraitance"],
 rx:["Soins infirmiers à domicile : nettoyage au sérum physiologique et pansement sec tous les 2 jours","Ablation des fils par l'infirmière : visage à J5, cuir chevelu à J7-J10, membres et tronc à J10","Colle cutanée : ne rien appliquer dessus, elle tombe seule en 5 à 10 jours",PEDPARA],
 po:[PO_PEDPARA,"Vaccination : vérifier le carnet ; enfant non vacciné = avis (immunoglobulines selon la plaie)"],
 su:["IDE ou médecin traitant pour l'ablation des fils"],
 rc:"rougeur qui s'étend, gonflement, pus, fièvre, plaie qui s'ouvre",
 src:[S_PARA,"HCSP 2013 Prévention du tétanos"],f:["plaie","tetanos"]});

L.push({id:"morsure",t:"Morsure (adulte)",m:"morsure chien chat animal pasteurellose antibioprophylaxie rage amoxicilline acide clavulanique",p:"a",c:"Plaies-peau",
 av:["Antibioprophylaxie si : morsure de chat, main, visage, plaie profonde ou articulaire, immunodépression, asplénie, diabète (HAS 2019)","Rage : animal inconnu, errant, importé, chauve-souris = centre antirabique le jour même","Atteinte tendineuse ou articulaire de la main : chirurgien de la main","Tétanos (fiche tetanos)"],
 ns:["Plaie délabrée ou atteinte de la main à explorer au bloc","Signes d'infection déjà présents avec lymphangite ou fièvre"],
 rx:["Amoxicilline-acide clavulanique 1 g/125 mg : 1 comprimé 3 fois par jour au début des repas pendant 7 jours","Soins infirmiers à domicile : nettoyage et pansement tous les jours",PA,TETA],
 po:["Amoxicilline-acide clavulanique : 1 g/125 mg × 3/j (50 mg/kg/j d'amoxicilline, acide clavulanique ≤ 375 mg/j), 7 jours (HAS 2019, synthèse HAS 2024)","Allergie aux pénicillines : avis spécialisé (HAS 2019) ; en pratique doxycycline 100 mg × 2/j 7 jours (hors grossesse)",PO_TETA,"Rage : vaccination selon le centre antirabique (avis le jour même)"],
 su:["Réévaluation de la plaie à 48 heures (médecin traitant)","Chien : certificat de morsure ; déclaration de la morsure en mairie par le propriétaire et 3 visites vétérinaires (J0, J7, J15)"],
 rc:"rougeur qui s'étend, gonflement, fièvre, douleur qui augmente, difficulté à bouger les doigts, traînée rouge sur le bras",
 at:"Selon la localisation ; certificat médical initial descriptif si demandé",
 src:["HAS 2019 Infections cutanées bactériennes courantes (morsures)","Code rural L211-14-2 et R223-35 (déclaration et surveillance vétérinaire)","Institut Pasteur, centres antirabiques"],f:["morsure","tetanos"]});

L.push({id:"morsure_e",t:"Morsure de l'enfant",m:"morsure enfant chien chat antibioprophylaxie amoxicilline acide clavulanique pédiatrie",p:"e",c:"Plaies-peau",
 av:["Visage et cuir chevelu fréquents chez l'enfant : plaies profondes, avis chirurgical si délabrement","Mêmes indications d'antibioprophylaxie que l'adulte (chat, main, visage, plaie profonde)","Rage : animal inconnu ou importé = centre antirabique","Carnet de vaccination (DTP)"],
 ns:["Plaie délabrée du visage","Atteinte de la main à explorer","Nouveau-né de moins d'1 mois : avis (pas de donnée pour l'amoxicilline-acide clavulanique, RCP)"],
 rx:[{d:"amoxclav",kgj:50,n:3,mx:3000,j:7,si:"au début des repas"},"Soins infirmiers à domicile : nettoyage et pansement tous les jours",PEDPARA],
 po:["Amoxicilline-acide clavulanique : 50 mg/kg/j d'amoxicilline en 3 prises, max 3 g/j d'amoxicilline (acide clavulanique ≤ 375 mg/j), 7 jours : dose et durée de la fiche HAS 2019 morsures (source primaire) ; le 80 mg/kg/j des DHBNN de l'enfant (HAS 2021-2025) n'est pas retenu pour la morsure","Volume en mL avec une seringue graduée en mL : la seringue graduée en kg de la suspension nourrisson correspond à 80 mg/kg/j en 3 prises et ne convient pas à cette dose","Allergie aux bêta-lactamines : avis (cotrimoxazole avant 6 ans, clindamycine après 6 ans : schémas HAS DHBNN, couverture de Pasteurella à discuter)",PO_PEDPARA],
 su:["Réévaluation à 48 heures","Certificat de morsure ; déclaration en mairie par le propriétaire du chien et surveillance vétérinaire J0, J7, J15"],
 rc:"rougeur qui s'étend, gonflement, fièvre, douleur qui augmente, pus",
 src:["HAS 2019 Infections cutanées bactériennes courantes : morsures, amoxicilline-acide clavulanique 50 mg/kg/j d'amoxicilline, 7 jours (Info-antibio SPILF n° 85, avril 2019)",S_ATB+" : dermohypodermites de l'enfant (pour comparaison)","RCP amoxicilline-acide clavulanique 100 mg/12,5 mg par mL"],f:["morsure","tetanos"]});

L.push({id:"brul",t:"Brûlure superficielle",m:"brûlure premier degré deuxième degré superficiel pansement interface tulle",p:"a",c:"Plaies-peau",
 av:["Surface (paume + doigts = 1 %) et profondeur : 2e degré profond ou 3e degré = avis centre des brûlés","Centre des brûlés : > 10 % (5 % enfant), visage, mains, pieds, périnée, plis, circulaire, électrique, chimique, inhalation","Statut tétanique","Maltraitance chez l'enfant (brûlure en chaussette, cigarette)"],
 ns:["Critères d'avis ou de transfert en centre des brûlés","Douleur non contrôlée par voie orale"],
 rx:["Soins infirmiers à domicile : nettoyage au sérum physiologique, interface grasse non adhérente et compresses, 1 jour sur 2",PA,TETA,"Protection solaire de la zone (vêtement ou écran total) pendant 1 an"],
 po:[PO_PARA,"Pas de sulfadiazine argentique sur une brûlure superficielle propre (retarde la cicatrisation, masque l'évaluation)","Phlyctènes : excision ou percement selon le protocole local",PO_TETA],
 su:["IDE 1 jour sur 2 ; consultation à J7-J10 : une brûlure non cicatrisée à J10-J14 est profonde = avis centre des brûlés"],
 rc:"fièvre, écoulement purulent, odeur, rougeur qui s'étend autour, douleur qui augmente, cicatrisation qui ne progresse pas à 10 jours",
 src:[S_PARA,"SFB (Société francophone de brûlologie) : brûlures, soins locaux","HCSP 2013 tétanos"],f:["brulure","tr_brulure_grave","tetanos"]});

L.push({id:"abces",t:"Abcès drainé, panaris",m:"abcès panaris furoncle incision drainage méchage antibiotique clindamycine",p:"a",c:"Plaies-peau",
 av:["Panaris collecté ou phlegmon des gaines (doigt en crochet, douleur à l'extension) : chirurgien de la main en urgence","Dermohypodermite étendue, sepsis : hospitalisation","Abcès récidivants : SARM, diabète ; abcès périnéal ou de la marge anale : chirurgien"],
 ns:["Phlegmon des gaines, panaris profond","Sepsis","Abcès nécessitant un drainage au bloc"],
 v:[{n:"Drainé, sans antibiotique",rx:["Soins infirmiers à domicile : lavage au sérum physiologique, méchage si cavité, pansement tous les jours jusqu'à cicatrisation",PA]},
  {n:"Avec antibiotique",rx:["Clindamycine 300 mg : 2 gélules 3 fois par jour pendant 5 jours (2 gélules 4 fois par jour si poids > 100 kg)","Soins infirmiers à domicile : lavage au sérum physiologique, méchage si cavité, pansement tous les jours jusqu'à cicatrisation",PA]}],
 po:["Abcès drainé : pas d'antibiotique systématique (HAS 2019)","Antibiotique si : dermohypodermite autour, immunodépression, abcès > 5 cm, échec du drainage, terrain à risque (prothèse valvulaire) ; clindamycine 600 mg × 3/j (× 4/j si > 100 kg) ou pristinamycine 1 g × 3/j, 5 jours (HAS 2019)","Clindamycine : diarrhée à C. difficile ; pristinamycine : alternative","Prélèvement du pus pour culture si antibiotique"],
 su:["IDE tous les jours ; médecin traitant à 48-72 h","Panaris : chirurgien de la main si pas d'amélioration à 48 h"],
 rc:"fièvre, rougeur qui s'étend, traînée rouge, doigt qui gonfle ou qui ne s'étend plus, pus qui se reforme",
 src:["HAS 2019 Infections cutanées bactériennes courantes (abcès, furoncle)",S_PARA],f:["abces","ch_g_abces"]});

L.push({id:"erysip",t:"Érysipèle",m:"érysipèle dermohypodermite bactérienne non nécrosante jambe rouge cellulite amoxicilline",p:"a",c:"Plaies-peau",
 av:["Signes de nécrose : douleur disproportionnée, taches livides, crépitation, hypoesthésie, extension rapide = chirurgien (fiche ih_dermohypo_necro)","TVP associée ou alternative (écho-doppler si doute)","Critères d'hospitalisation HAS : gravité, comorbidité décompensée, IMC > 40, > 75 ans polypathologique, inobservance","Entourer la rougeur au feutre avec l'heure"],
 ns:["Signe de nécrose ou sepsis","Critère d'hospitalisation HAS","Aggravation après 48 h d'antibiotique bien pris"],
 v:[{n:"Amoxicilline (au poids)",rx:[{d:"amoxerys",j:7},"Paracétamol 1 g : 1 comprimé toutes les 6 heures si douleur ou fièvre, sans dépasser 4 g par jour","Repos jambe surélevée ; rougeur délimitée au stylo","Traitement de la porte d'entrée (intertrigo entre les orteils, plaie)","Réévaluation par le médecin traitant à 72 heures"]},
  {n:"Allergie aux pénicillines",rx:["Pristinamycine 500 mg : 2 comprimés 3 fois par jour au cours du repas pendant 7 jours","Paracétamol 1 g : 1 comprimé toutes les 6 heures si douleur ou fièvre, sans dépasser 4 g par jour","Repos jambe surélevée ; rougeur délimitée au stylo","Traitement de la porte d'entrée (intertrigo entre les orteils, plaie)","Réévaluation par le médecin traitant à 72 heures"]}],
 po:["Amoxicilline : 50 mg/kg/j en 3 prises, max 6 g/j, 7 jours ; ici arrondie à 500 mg par prise, entre 1 et 2 g (HAS 2019)","Allergie : pristinamycine 1 g × 3/j ou clindamycine 600 mg × 3/j (× 4/j si > 100 kg), 7 jours","Plaie chronique ou ulcère : céfalexine 1 à 2 g × 3/j (fiche ih_erysipele)","Pas d'AINS ni de corticoïde (formes nécrosantes)","Contention veineuse dès que la douleur le permet ; HBPM préventive seulement selon le risque thromboembolique"],
 su:["Médecin traitant à 72 heures : la rougeur peut encore s'étendre un peu les 24 premières heures","Prévention des récidives si ≥ 2 épisodes par an (fiche ih_erysipele)"],
 rc:"rougeur qui dépasse le trait, fièvre persistante à 72 heures, bulles noires ou violacées, douleur très intense, malaise",
 src:["HAS 2019 Infections cutanées bactériennes : signes de gravité et traitement",S_PARA],f:["ih_erysipele","ih_dermohypo_necro"]});

L.push({id:"zona",t:"Zona (moins de 72 h)",m:"zona herpès zoster valaciclovir douleur post-zostérienne",p:"a",c:"Plaies-peau",
 av:["Indication de l'antiviral : > 50 ans, zona ophtalmique, douleurs intenses, immunodéprimé (IV si sévère), début < 72 h","Zona ophtalmique : atteinte de la pointe du nez, œil rouge, baisse de vision = ophtalmologue (fiche pd_zona_grave)","Immunodéprimé, zona disséminé, signes neurologiques : hospitalisation, aciclovir IV","Douleur pré-éruptive thoracique : ECG si doute","Sujet âgé : DFG avant de prescrire (valaciclovir non adapté = confusion, hallucinations)"],
 ns:["Immunodépression avec forme étendue","Atteinte oculaire avec baisse de vision","Signes méningés ou neurologiques"],
 v:[{n:"DFG ≥ 50",rx:["Valaciclovir 1 g : 1 comprimé 3 fois par jour pendant 7 jours",PA,"Toilette à l'eau et au savon doux, ne pas appliquer de crème, de talc ni de pommade sur les lésions"]},
  {n:"DFG 30-49",rx:["Valaciclovir 1 g : 1 comprimé matin et soir pendant 7 jours",PA,"Toilette à l'eau et au savon doux, ne pas appliquer de crème, de talc ni de pommade sur les lésions"]},
  {n:"DFG 10-29",rx:["Valaciclovir 1 g : 1 comprimé par jour pendant 7 jours",PA,"Toilette à l'eau et au savon doux, ne pas appliquer de crème, de talc ni de pommade sur les lésions"]}],
 po:["Valaciclovir 1 g × 3/j, 7 jours ; DFG 30-49 : 1 g × 2/j ; 10-29 : 1 g × 1/j ; < 10 : 500 mg × 1/j (RCP)","Alternatives : famciclovir 500 mg × 3/j 7 jours ; aciclovir 800 mg × 5/j 7 jours","Douleur intense : palier 2 ; douleur neuropathique persistante = médecin traitant (gabapentinoïde, amitriptyline)","Éviter le contact avec femme enceinte non immunisée, nouveau-né et immunodéprimé jusqu'aux croûtes"],
 su:["Médecin traitant à 7 jours ; ophtalmologue si atteinte de la branche ophtalmique","Vaccination contre le zona à discuter à distance (≥ 65 ans, immunodéprimé)"],
 rc:"atteinte de l'œil (œil rouge, douleur, baisse de vision), fièvre, extension des lésions à tout le corps, maux de tête importants, confusion",
 src:["RCP valaciclovir (adaptation rénale)","Fiche pd_zona_grave de l'appli",S_PARA],f:["pd_zona_grave"]});

L.push({id:"varic",t:"Varicelle de l'enfant",m:"varicelle enfant boutons prurit antihistaminique pas d'ibuprofène",p:"e",c:"Plaies-peau",
 av:["Surinfection cutanée (placard rouge douloureux, fièvre secondaire) : risque de dermohypodermite à streptocoque, surtout sous AINS","Pneumopathie, troubles neurologiques (cérébellite, encéphalite), purpura","Terrain : nourrisson < 1 an, immunodéprimé, dermatite atopique sévère = avis (aciclovir)","Contage chez une femme enceinte ou un immunodéprimé de l'entourage"],
 ns:["Enfant immunodéprimé","Surinfection cutanée profonde, fièvre élevée persistante","Signes neurologiques ou respiratoires"],
 rx:[PEDPARA,{age:{"1-5":"Desloratadine 0,5 mg/mL solution buvable : 2,5 mL (1,25 mg) 1 fois par jour pendant 5 jours si démangeaisons","6-11":"Desloratadine 0,5 mg/mL solution buvable : 5 mL (2,5 mg) 1 fois par jour pendant 5 jours si démangeaisons","12+":"Desloratadine 5 mg : 1 comprimé par jour pendant 5 jours si démangeaisons"},noT:"Pas d'antihistaminique avant 1 an (RCP) : contre les démangeaisons, ongles coupés courts et bain tiède",lbl:"Choisir l'âge de l'enfant (antihistaminique selon l'âge, RCP)"},"Ne jamais donner d'ibuprofène ni d'aspirine pendant la varicelle","Douche ou bain tiède quotidien au savon doux, ongles coupés courts","Ne pas appliquer de talc, de crème ni de pommade sur les boutons"],
 po:[PO_PEDPARA,"AINS (ibuprofène) et aspirine : CONTRE-INDIQUÉS pendant la varicelle (infections graves de la peau, syndrome de Reye) (ANSM)","Desloratadine : 1-5 ans 1,25 mg/j ; 6-11 ans 2,5 mg/j ; ≥ 12 ans 5 mg/j ; pas avant 1 an (RCP)","Aciclovir : non systématique chez l'enfant immunocompétent ; avis si terrain à risque","Éviction de collectivité non obligatoire (HCSP), mais conseillée à la phase aiguë"],
 su:["Médecin traitant si fièvre au-delà de 4 jours ou nouvelle poussée de fièvre"],
 rc:"fièvre qui réapparaît ou persiste plus de 4 jours, bouton qui devient rouge, chaud, gonflé et douloureux, difficultés à respirer, somnolence, troubles de l'équilibre, taches violacées",
 src:["ANSM : AINS contre-indiqués dans la varicelle","RCP desloratadine solution buvable 0,5 mg/mL","HCSP 2012 Survenue de maladies infectieuses en collectivité"],f:["pd_fievre_enfant"]});

L.push({id:"gale",t:"Gale",m:"gale sarcoptes prurit ivermectine perméthrine traitement entourage linge",p:"ae",c:"Plaies-peau",
 av:["Gale profuse ou croûteuse (sujet âgé, immunodéprimé, institution) : avis dermatologique, traitement combiné et renforcé","Surinfection (impétiginisation) : antibiotique","Prurit sans lésion typique : autre cause (eczéma, médicament, cholestase)","Grossesse et enfant < 15 kg : pas d'ivermectine, perméthrine"],
 ns:["Gale croûteuse avec terrain fragile","Surinfection étendue avec fièvre","Nourrisson de moins de 2 mois : avis spécialisé (perméthrine non évaluée)"],
 v:[{n:"Ivermectine (≥ 15 kg)",rx:[{wb:[[15,25,"Ivermectine 3 mg : 1 comprimé en une prise à jeun (2 heures avant ou après un repas), écrasé dans un peu d'eau avant 6 ans, à renouveler 7 à 14 jours plus tard"],[25,36,"Ivermectine 3 mg : 2 comprimés en une prise à jeun (2 heures avant ou après un repas), à renouveler 7 à 14 jours plus tard"],[36,51,"Ivermectine 3 mg : 3 comprimés en une prise à jeun (2 heures avant ou après un repas), à renouveler 7 à 14 jours plus tard"],[51,66,"Ivermectine 3 mg : 4 comprimés en une prise à jeun (2 heures avant ou après un repas), à renouveler 7 à 14 jours plus tard"],[66,80,"Ivermectine 3 mg : 5 comprimés en une prise à jeun (2 heures avant ou après un repas), à renouveler 7 à 14 jours plus tard"],[80,251,"Ivermectine 3 mg : 6 comprimés en une prise à jeun (2 heures avant ou après un repas), à renouveler 7 à 14 jours plus tard"]],none:"Ivermectine non recommandée sous 15 kg : prendre la variante perméthrine",lbl:"Saisir le poids réel (dose d'ivermectine au poids)"},"Traiter en même temps toutes les personnes vivant sous le même toit et les partenaires","Linge, draps et serviettes des 3 derniers jours lavés à 60 °C ou enfermés dans un sac plastique 72 heures (ou 4 heures au congélateur)"]},
  {n:"Perméthrine adulte (grossesse)",rx:["Perméthrine 5 % crème : 1 tube de 30 g en fine couche sur tout le corps sauf le visage, laisser au moins 8 heures (la nuit) puis rincer ; 2e application 7 jours plus tard","Traiter en même temps toutes les personnes vivant sous le même toit et les partenaires","Linge, draps et serviettes des 3 derniers jours lavés à 60 °C ou enfermés dans un sac plastique 72 heures (ou 4 heures au congélateur)"]},
  {n:"Perméthrine enfant (< 15 kg)",rx:[{age:{"<1":"Perméthrine 5 % crème, à partir de 2 mois seulement : 3,75 g (environ une noisette) en fine couche sur tout le corps, y compris paumes, plantes, cou, visage, oreilles et cuir chevelu, sans toucher le tour de la bouche ni les yeux ; laisser au moins 8 heures puis rincer ; 2e application 7 jours plus tard ; mettre des gants ou des moufles pour qu'il ne lèche pas ses mains","1-5":"Perméthrine 5 % crème : 7,5 g (environ deux noisettes) en fine couche sur tout le corps, y compris paumes, plantes, cou, visage, oreilles et cuir chevelu, sans toucher le tour de la bouche ni les yeux ; laisser au moins 8 heures puis rincer ; 2e application 7 jours plus tard","6-11":"Perméthrine 5 % crème : 15 g (un demi-tube de 30 g) en fine couche sur tout le corps, sans toucher le tour de la bouche ni les yeux ; laisser au moins 8 heures puis rincer ; 2e application 7 jours plus tard","12+":"Perméthrine 5 % crème : 30 g (1 tube) en fine couche sur tout le corps ; laisser au moins 8 heures puis rincer ; 2e application 7 jours plus tard"},lbl:"Choisir l'âge (quantité de perméthrine, RCP)"},"Traiter en même temps toutes les personnes vivant sous le même toit et les partenaires","Linge, draps et serviettes des 3 derniers jours lavés à 60 °C ou enfermés dans un sac plastique 72 heures (ou 4 heures au congélateur)"]}],
 po:["Ivermectine : 200 µg/kg en dose unique à jeun ; tranches de poids du RCP (15-24 kg 1 cp, 25-35 kg 2, 36-50 kg 3, 51-65 kg 4, 66-79 kg 5, ≥ 80 kg 6) ; non recommandée < 15 kg et pendant la grossesse (RCP)","2e dose à J7-J14 (ivermectine non ovicide) : HCSP 2012, SFD ; le RCP (2026) ne la prévoit qu'en cas de nouvelles lésions ou de parasitologie positive vers J14","Perméthrine 5 % : 2 mois-1 an 3,75 g ; 1-5 ans 7,5 g ; 6-12 ans 15 g ; > 12 ans 30 g ; ≥ 8 h ; 2e application à J7-J14 ; avant 2 mois : avis dermato-pédiatrique ; utilisable pendant la grossesse (RCP Topiscab, HCSP)","Prurit post-scabieux possible 2 à 4 semaines : ce n'est pas un échec"],
 su:["Médecin traitant à 4 semaines si prurit persistant ou nouvelles lésions","Collectivité : éviction jusqu'à 3 jours après le traitement (HCSP)"],
 rc:"fièvre, boutons qui suppurent ou croûtes jaunâtres qui s'étendent, démangeaisons qui augmentent après 4 semaines",
 at:"Certificat d'éviction de collectivité : 3 jours après le traitement",
 src:["HCSP 9 novembre 2012 Avis relatif à la conduite à tenir devant un cas de gale","RCP ivermectine 3 mg (posologie au poids, < 15 kg)","RCP Topiscab (perméthrine 5 % crème), quantités par âge, BDPM 2026"],f:[]});

L.push({id:"poux",t:"Pédiculose du cuir chevelu",m:"poux pédiculose lentes diméticone peigne",p:"ae",c:"Plaies-peau",
 av:["Lentes seules sans poux vivants : pas de traitement","Surinfection du cuir chevelu (impétigo, adénopathies)","Pédiculose du pubis : IST, dépister les autres IST"],
 ns:[],
 rx:["Diméticone 4 % lotion : appliquer sur cheveux secs, laisser agir le temps indiqué par le fabricant puis laver ; renouveler 7 à 10 jours plus tard","Peigner les cheveux mouillés au peigne fin tous les 3 jours pendant 2 semaines","Examiner toute la famille et ne traiter que les personnes porteuses de poux vivants","Linge, bonnets, taies d'oreiller lavés à 60 °C ou enfermés 48 heures dans un sac"],
 po:["Diméticone : action physique, pas de résistance ; enfant dès 6 mois selon le produit (RCP/notice)","Malathion ou perméthrine : résistances fréquentes","Pas de traitement préventif"],
 su:["Contrôle par les parents à J7 et J14"],
 rc:"croûtes jaunes ou plaies du cuir chevelu, fièvre, ganglions gonflés et douloureux du cou",
 src:["HCSP 2012 Maladies infectieuses en collectivité (pédiculose)","Notices diméticone 4 %"],f:[]});

L.push({id:"lyme",t:"Érythème migrant (Lyme)",m:"Lyme borréliose érythème migrant tique doxycycline",p:"ag",c:"Plaies-peau",
 av:["Érythème migrant : macule rouge qui s'étend > 5 cm en quelques jours, centrifuge, sur une piqûre de tique (3 à 30 jours)","Diagnostic clinique : pas de sérologie au stade d'érythème migrant (HAS 2025)","Réaction locale immédiate à la piqûre (< 48 h, < 5 cm) : ce n'est pas un érythème migrant","Signes neurologiques (paralysie faciale, méningoradiculite), articulaires, cardiaques (BAV) : forme disséminée = avis"],
 ns:["Forme disséminée avec BAV ou atteinte neurologique"],
 v:[{n:"Doxycycline (hors grossesse)",rx:["Doxycycline 100 mg : 1 comprimé matin et soir au milieu du repas, avec un grand verre d'eau, pas en position couchée, pendant 10 jours (14 jours si plusieurs érythèmes migrants)","Éviter l'exposition au soleil pendant le traitement"]},
  {n:"Amoxicilline (grossesse, allaitement)",rx:["Amoxicilline 1 g : 1 comprimé 3 fois par jour (toutes les 8 heures) pendant 14 jours"]}],
 po:["Doxycycline : 200 mg/j en 2 prises, 10 jours si EM isolé, 14 jours si EM multiples (HAS 2025, 1re intention)","Amoxicilline : 50 mg/kg/j en 3 prises, max 4 g/j (adulte 1 g × 3/j), 14 jours (HAS 2025, 2e intention)","Azithromycine : 1 000 mg J1 puis 500 mg/j, 5 jours (3e intention)","Grossesse et allaitement : la fiche HAS 2025 autorise la doxycycline (« dont femme enceinte et allaitante ») ; le RCP Doxy (2024) la contre-indique à partir du 2e trimestre et déconseille l'allaitement : l'appli retient l'amoxicilline 1 g × 3/j 14 jours, 2e intention de la même fiche HAS","Doxycycline : photosensibilisation, œsophagite"],
 su:["Médecin traitant à la fin du traitement","Pas de sérologie de contrôle"],
 rc:"paralysie du visage, maux de tête avec raideur de nuque, douleurs dans un bras ou une jambe, malaise ou palpitations, douleur et gonflement d'une articulation",
 src:["HAS février 2025 Fiche pratique : antibiothérapie recommandée dans la borréliose de Lyme","RCP doxycycline"],f:["ih_erysipele"]});

L.push({id:"lyme_e",t:"Érythème migrant de l'enfant (Lyme)",m:"Lyme enfant érythème migrant tique amoxicilline",p:"e",c:"Plaies-peau",
 av:["Diagnostic clinique, pas de sérologie au stade d'érythème migrant","Paralysie faciale chez l'enfant en zone d'endémie : penser Lyme (forme disséminée = avis)","Réaction locale immédiate à la piqûre : pas un érythème migrant"],
 ns:["Forme disséminée (neurologique, cardiaque)"],
 rx:[{d:"amox",kgj:50,n:3,mx:3000,j:14}],
 po:["HAS 2025 : doxycycline en 1re intention y compris avant 8 ans (4 mg/kg/j en 2 prises, max 200 mg/j) ; si < 20 kg, amoxicilline suspension privilégiée","Doxycycline enfant non calculée ici (pas de forme pédiatrique adaptée à l'arrondi) : prescrire en mg si choisie","Amoxicilline : 50 mg/kg/j en 3 prises, max 4 g/j (ici plafonnée à 1 g par prise), 14 jours (HAS 2025)","Azithromycine : 20 mg/kg/j en 1 prise, max 500 mg, 5 jours (3e intention)"],
 su:["Médecin traitant à la fin du traitement"],
 rc:"paralysie du visage, maux de tête avec raideur de nuque, boiterie ou articulation gonflée, malaise",
 src:["HAS février 2025 Fiche pratique : antibiothérapie recommandée dans la borréliose de Lyme","RCP amoxicilline suspension"],f:[]});

L.push({id:"hymeno",t:"Piqûre d'hyménoptère : réaction locale",m:"piqûre guêpe abeille frelon hyménoptère réaction locale antihistaminique",p:"a",c:"Allergo",
 av:["Signes généraux = anaphylaxie : adrénaline IM (fiche ana), ordonnance « Sortie après anaphylaxie »","Piqûre de la bouche ou de la gorge : risque d'obstruction, surveillance","Piqûres multiples (> 20 à 50) : toxicité directe (hémolyse, rhabdomyolyse) (fiche nm_envenimation)","Réaction locale étendue (> 10 cm, > 24 h) : pas de risque accru d'anaphylaxie mais traitement symptomatique plus long"],
 ns:["Tout signe général (urticaire diffuse, dyspnée, malaise, vomissements)","Piqûre oropharyngée avec gonflement","Piqûres multiples"],
 rx:["Desloratadine 5 mg : 1 comprimé par jour pendant 5 jours","Bétaméthasone 0,05 % crème : 1 application matin et soir sur la zone gonflée pendant 5 jours",PA,"Glace sur la piqûre 15 minutes plusieurs fois par jour ; retirer le dard d'abeille en grattant, sans pincer"],
 po:["Antihistaminique H1 de 2e génération : desloratadine 5 mg/j ou cétirizine 10 mg/j (RCP)","Dermocorticoïde court pour la réaction locale","Réaction locale étendue : corticoïde oral court à discuter au cas par cas (avis senior)","Statut tétanique à vérifier"],
 su:["Consultation d'allergologie seulement après une réaction générale (désensibilisation possible)"],
 rc:"gonflement du visage, des lèvres ou de la gorge, difficultés à respirer ou à avaler, malaise, urticaire sur tout le corps : appeler le 15",
 src:["SFA (Société française d'allergologie) : allergie aux venins d'hyménoptères","RCP desloratadine, bétaméthasone crème"],f:["nm_envenimation","ana"]});

/* ===================== URO-NÉPHRO ===================== */
L.push({id:"cn",t:"Colique néphrétique",m:"colique néphrétique lithiase calcul rein douleur lombaire AINS kétoprofène",p:"a",c:"Uro",
 av:["Colique néphrétique compliquée = urgence urologique : fièvre (PNA obstructive, fiche ch_pna_obstructive), anurie, rein unique, insuffisance rénale, douleur non calmée","Femme : grossesse (β-hCG), GEU","> 50 ans ou douleur atypique : dissection ou rupture d'anévrisme aortique, infarctus rénal","Échographie ou scanner low-dose selon le protocole"],
 ns:["Fièvre ou frissons","Anurie, rein unique, insuffisance rénale aiguë","Douleur résistante au traitement bien conduit","Grossesse (avis)"],
 rx:["Kétoprofène LP 100 mg : 1 comprimé matin et soir au milieu du repas, 5 jours de traitement au total en comptant le kétoprofène reçu aux urgences","Paracétamol 1 g : 1 comprimé toutes les 6 heures si douleur, sans dépasser 4 g par jour, pendant 7 jours","Boire normalement, sans se forcer : ni restriction ni excès de boisson","Tamiser les urines et conserver le calcul pour analyse","Échographie rénale et vésicale (ou scanner low-dose) à 48 heures si non faite aux urgences","Consultation urologique si calcul non expulsé à 4 semaines"],
 po:["AINS en 1re intention si DFG normal, pas de grossesse, pas d'ulcère (AFU) : kétoprofène IV 100 à 300 mg/j, 48 h maximum, puis relais oral 100 mg × 2/j, 5 jours au total (RCP kétoprofène, fiche cn)",PO_PARA,"Boire normalement : ni restriction hydrique ni hyperhydratation (AFU, fiche cn)","Alpha-bloquant (tamsulosine) pour un calcul distal 5-10 mm : hors AMM en France, avis urologue","Grossesse : paracétamol ± opioïde, AINS CI ≥ 24 SA"],
 su:["Imagerie à 48 h si non faite ; résultat de l'analyse du calcul au médecin traitant","Urologue si calcul > 6 mm, non expulsé à 4 semaines, ou récidives","Bilan métabolique de lithiase par le médecin traitant après un 2e épisode"],
 rc:"fièvre ou frissons, douleur non calmée par le traitement, vomissements empêchant la prise des médicaments, absence d'urines",
 at:"Quelques jours selon la douleur",
 src:["AFU 2022 Recommandations colique néphrétique et lithiase","SFMU-AFU 2008 Conférence de consensus colique néphrétique (réactualisation)"],f:["cn","ch_pna_obstructive"]});

L.push({id:"cyst",t:"Cystite aiguë simple",m:"cystite simple femme infection urinaire brûlures mictionnelles fosfomycine pivmécillinam",p:"a",c:"Uro",
 av:["Simple = femme sans facteur de risque de complication (pas de grossesse, d'anomalie urologique, d'insuffisance rénale sévère, d'immunodépression grave, âge < 65 ans ou < 75 ans sans fragilité)","Fièvre, douleur lombaire : PNA","Bandelette urinaire négative (leucocytes et nitrites) : chercher une autre cause (vaginite, IST, urétrite)","Homme : jamais de cystite simple (ordonnance « IU masculine »)"],
 ns:["Fièvre, frissons, douleur lombaire","Vomissements"],
 v:[{n:"1re intention",rx:["Fosfomycine-trométamol 3 g : 1 sachet en prise unique, à distance des repas (2 à 3 heures), de préférence le soir au coucher vessie vide","Boire abondamment"]},
  {n:"2e intention",rx:["Pivmécillinam 200 mg : 2 comprimés matin et soir pendant 3 jours","Boire abondamment"]}],
 po:["Fosfomycine-trométamol 3 g dose unique (1re intention) ; pivmécillinam 400 mg × 2/j 3 jours (2e intention) (HAS 2021-2025)","Pas d'ECBU pour une cystite simple (bandelette suffit)","Fluoroquinolones et nitrofurantoïne : pas en 1re intention dans la cystite simple"],
 su:["Pas de contrôle si guérison","ECBU si échec ou récidive précoce (< 3 mois)"],
 rc:"fièvre, douleur dans le dos (lombaire), sang dans les urines qui persiste, symptômes au-delà de 3 jours, vomissements",
 src:[S_ATB+" : cystite aiguë simple de la femme","SPILF 2017-2018 Infections urinaires communautaires de l'adulte"],f:["pna"]});

L.push({id:"cyst_r",t:"Cystite à risque de complication",m:"cystite à risque de complication femme âgée insuffisance rénale anomalie urologique nitrofurantoïne ECBU",p:"a",c:"Uro",
 av:["Facteurs de risque : anomalie de l'arbre urinaire, insuffisance rénale sévère, immunodépression grave, sujet > 65 ans fragile ou > 75 ans","Homme : ordonnance « IU masculine » (variante cystite de l'homme)","Grossesse : ordonnance « Cystite de la grossesse »","Fièvre ou douleur lombaire : PNA à risque de complication (10 jours)"],
 ns:["Fièvre, sepsis","Rétention, obstacle"],
 v:[{n:"Différable : ECBU d'abord",rx:["ECBU avant tout antibiotique","Antibiotique selon l'antibiogramme, par ordre de préférence : amoxicilline, pivmécillinam, nitrofurantoïne, fosfomycine-trométamol, triméthoprime","Boire abondamment"]},
  {n:"Non différable",rx:["ECBU avant de commencer l'antibiotique","Nitrofurantoïne 50 mg : 2 gélules 3 fois par jour au milieu du repas pendant 7 jours","Boire abondamment","Adapter l'antibiotique au résultat de l'ECBU à 48 heures"]},
  {n:"Non différable, nitrofurantoïne CI",rx:["ECBU avant de commencer l'antibiotique","Fosfomycine-trométamol 3 g : 1 sachet à J1, J3 et J5, à distance des repas","Boire abondamment","Adapter l'antibiotique au résultat de l'ECBU à 48 heures"]}],
 po:["Nitrofurantoïne : 100 mg × 3/j, 7 jours ; CONTRE-INDIQUÉE si DFG < 45 mL/min ; jamais en traitement prolongé ou répété (atteintes hépatiques et pulmonaires, ANSM 2012)","Fosfomycine-trométamol 3 g J1-J3-J5 : alternative","Durées si adapté : amoxicilline 7 j, pivmécillinam 7 j, nitrofurantoïne 7 j, fosfomycine J1-J3-J5, triméthoprime 5 j (HAS, SPILF)","Schéma confirmé : SPILF 2017 actualisé en mai 2018 (Info-antibio n° 81 : non différable = nitrofurantoïne ou fosfomycine-trométamol J1-J3-J5 ; fluoroquinolones et céfixime non recommandées) et synthèse HAS août 2024"],
 su:["Résultat de l'ECBU à 48 heures pour adapter","Médecin traitant si récidive : bilan urologique"],
 rc:"fièvre, douleur dans le dos, vomissements, sang dans les urines qui persiste, symptômes au-delà de 3 jours",
 src:[S_ATB+" : cystite à risque de complication","SPILF 2017-2018 Infections urinaires communautaires","ANSM 2012 Nitrofurantoïne : restriction d'utilisation"],f:["pna"]});

L.push({id:"cyst_g",t:"Cystite de la grossesse",m:"cystite grossesse enceinte infection urinaire gravidique bactériurie fosfomycine",p:"g",c:"Uro",
 av:["Toujours un ECBU (avant traitement) chez la femme enceinte","Fièvre, douleur lombaire : PNA gravidique = hospitalisation","Contractions, perte de liquide : menace d'accouchement prématuré"],
 ns:["Fièvre ou douleur lombaire (PNA gravidique)","Contractions"],
 v:[{n:"1re intention",rx:["ECBU avant l'antibiotique","Fosfomycine-trométamol 3 g : 1 sachet en prise unique, à distance des repas, le soir au coucher vessie vide","Adapter au résultat de l'ECBU à 48 heures","ECBU de contrôle 8 à 10 jours après la fin du traitement, puis tous les mois jusqu'à l'accouchement"]},
  {n:"2e intention",rx:["ECBU avant l'antibiotique","Pivmécillinam 200 mg : 2 comprimés matin et soir pendant 7 jours","Adapter au résultat de l'ECBU à 48 heures","ECBU de contrôle 8 à 10 jours après la fin du traitement, puis tous les mois jusqu'à l'accouchement"]}],
 po:["Probabiliste : fosfomycine-trométamol 3 g dose unique (1re intention), pivmécillinam 400 mg × 2/j 7 jours (2e intention) (HAS 2021-2025, femme enceinte)","Selon l'antibiogramme : amoxicilline 7 j de préférence","Fluoroquinolones : à éviter ; triméthoprime : éviter au 1er trimestre"],
 su:["ECBU à 48 h, puis 8 à 10 jours après la fin du traitement, puis mensuel","Sage-femme ou obstétricien du suivi"],
 rc:"fièvre, frissons, douleur dans le dos, contractions, perte de liquide ou de sang, bébé qui bouge moins",
 src:[S_ATB+" : femme enceinte, colonisation urinaire et cystite","SPILF 2015-2018 Infections urinaires au cours de la grossesse"],f:["pna"]});

L.push({id:"pna",t:"Pyélonéphrite aiguë simple",m:"PNA pyélonéphrite femme fièvre infection urinaire ciprofloxacine ceftriaxone",p:"a",c:"Uro",
 av:["Signes de gravité (sepsis, choc) ou obstacle (échographie si hyperalgique ou doute) : hospitalisation (fiche pna)","Grossesse : hospitalisation","Fluoroquinolone reçue dans les 6 mois : pas de fluoroquinolone en probabiliste","Homme : IU masculine, 14 jours"],
 ns:["Sepsis, vomissements","Obstacle sur les voies urinaires","Grossesse, terrain fragile, conditions sociales"],
 v:[{n:"Fluoroquinolone",rx:["Ciprofloxacine 500 mg : 1 comprimé matin et soir pendant 7 jours (adapter à l'antibiogramme)","Paracétamol 1 g : 1 comprimé toutes les 6 heures si fièvre ou douleur, sans dépasser 4 g par jour","Boire 1,5 à 2 litres par jour","Résultat de l'ECBU à récupérer à 48 heures pour adapter l'antibiotique"]},
  {n:"Ceftriaxone puis relais",rx:["Ceftriaxone 1 g : 1 injection IM ou IV par jour par une infirmière jusqu'au résultat de l'antibiogramme, puis relais oral adapté (durée totale 7 jours si bêta-lactamine injectable ou fluoroquinolone, 10 jours sinon)","Soins infirmiers à domicile : injection quotidienne, dimanches et jours fériés compris","Paracétamol 1 g : 1 comprimé toutes les 6 heures si fièvre ou douleur, sans dépasser 4 g par jour","Boire 1,5 à 2 litres par jour","Résultat de l'ECBU à récupérer à 48 heures pour adapter l'antibiotique"]}],
 po:["Ciprofloxacine 500 mg × 2/j ou lévofloxacine 500 mg × 1/j, 7 jours ; ou ceftriaxone 1 g/j IM-IV ; relais selon l'antibiogramme (amoxicilline de préférence si sensible) (fiche pna, HAS 2021-2025)","Fluoroquinolones : tendinopathie (sujet âgé, corticoïdes), allongement du QT, photosensibilité, CI grossesse ; ANSM 2019 restriction d'usage","Durées : 7 jours si fluoroquinolone ou bêta-lactamine injectable, 10 jours sinon","Fluoroquinolone sous AVK : INR à 3-4 jours"],
 su:["ECBU à 48 h : adapter","Médecin traitant à 72 h si fièvre persistante (imagerie)","Pas d'ECBU de contrôle si évolution favorable"],
 rc:"fièvre persistante après 72 heures, frissons, vomissements, douleur lombaire intense, malaise",
 src:[S_ATB+" : pyélonéphrite aiguë","SPILF 2017-2018 Infections urinaires communautaires","ANSM 2019 Fluoroquinolones"],f:["pna","ch_pna_obstructive"]});

L.push({id:"ium",t:"Infection urinaire masculine (prostatite, cystite de l'homme)",m:"infection urinaire homme prostatite cystite de l'homme fièvre IU masculine ciprofloxacine fosfomycine 14 jours SPILF",p:"a",c:"Uro",
 av:["Rétention aiguë d'urine (globe, bladder scan) : sondage sus-pubien de préférence","Signes de gravité, abcès prostatique, obstacle : échographie < 24 h et hospitalisation (fiche ch_prostatite)","Urétrite (sujet jeune, écoulement) : IST","Gangrène de Fournier : douleur périnéale intense"],
 ns:["Sepsis, rétention, suspicion d'abcès","Terrain fragile ou échec","Fluoroquinolone récente et voie orale impossible"],
 v:[{n:"Prostatite ou IU fébrile",rx:["ECBU avant l'antibiotique (fait aux urgences)","Ciprofloxacine 500 mg : 1 comprimé matin et soir pendant 14 jours (adapter à l'antibiogramme)","Paracétamol 1 g : 1 comprimé toutes les 6 heures si fièvre ou douleur, sans dépasser 4 g par jour","Boire 1,5 à 2 litres par jour","Résultat de l'ECBU à récupérer à 48 heures pour adapter l'antibiotique"]},
  {n:"Cystite de l'homme (sans fièvre)",rx:["ECBU avant l'antibiotique (fait aux urgences)","Fosfomycine-trométamol 3 g : 1 sachet à J1, J3 et J5, à distance des repas","Boire 1,5 à 2 litres par jour","Résultat de l'ECBU à récupérer à 48 heures pour adapter l'antibiotique"]}],
 po:["Probabiliste ambulatoire (SPILF 2025-2026, version provisoire, fiche ch_prostatite) : ciprofloxacine 500 mg × 2/j ou lévofloxacine 500 mg/j si pas de fluoroquinolone dans les 6 mois ; sinon ceftriaxone puis relais","Relais selon l'antibiogramme : fluoroquinolone ou cotrimoxazole (bonne diffusion prostatique)","Durée : prostatite 14 jours ; pyélonéphrite de l'homme 7 jours si bêta-lactamine injectable, fluoroquinolone ou cotrimoxazole, 10 jours sinon (SPILF 2025-2026)","Cystite de l'homme (sans fièvre ni douleur lombaire ni signe prostatique) : fosfomycine-trométamol 3 g J1-J3-J5 en 1re intention ; 2e intention nitrofurantoïne 100 mg × 3/j 7 j (sauf DFG < 45) ou pivmécillinam 400 mg × 3/j 7 j ; selon l'antibiogramme : amoxicilline 1 g × 3/j, triméthoprime 300 mg/j, 7 jours (SPILF 2025)","Fluoroquinolone sous AVK : INR à 3-4 jours","Pas de PSA en aigu ; pas de massage prostatique"],
 su:["ECBU à 48 h","Médecin traitant à la fin du traitement ; urologue si récidive, rétention ou anomalie (échographie à distance)"],
 rc:"fièvre persistante après 72 heures, impossibilité d'uriner, frissons, douleur intense du bas-ventre ou du périnée, malaise",
 src:["SPILF 2025 Infections urinaires masculines (webinaire SOBEPIT-CMIT-SPILF 2025 ; version provisoire 2026 citée dans la fiche ch_prostatite)","ANSM 2019 Fluoroquinolones"],f:["ch_prostatite","ch_retention"]});
})();
(function(){
"use strict";
const {PA,PA3,IBU,PEDPARA,PEDIBU,S_PARA,S_ATB,PO_PARA,PO_PEDPARA,PO_PEDIBU}=window.ORDO_C;const L=window.ORDO_L;

/* ===================== PNEUMO ===================== */
L.push({id:"pneumo",t:"Pneumopathie communautaire de l'adulte",m:"PAC pneumonie pneumopathie amoxicilline pristinamycine infection pulmonaire",p:"a",c:"Pneumo",
 av:["CRB-65 = 0 et pas d'autre critère d'hospitalisation (hypoxémie, comorbidité décompensée, isolement, vomissements)","Embolie pulmonaire, insuffisance cardiaque, cancer bronchique (fumeur), tuberculose (toux > 3 semaines, sueurs, amaigrissement)","Légionellose (antigénurie) si forme sévère ou contexte","Grippe ou COVID en période épidémique : antiviral selon le terrain"],
 ns:["CRB-65 ≥ 1 ou CURB-65 ≥ 2","SpO2 < 92 % ou besoin d'oxygène","Comorbidité décompensée, isolement, impossibilité de suivi"],
 v:[{n:"Sans comorbidité",rx:["Amoxicilline 1 g : 1 comprimé 3 fois par jour. Durée : 5 jours ; le médecin qui vous revoit pourra l'arrêter dès le 3e jour si vous êtes guéri, sans jamais dépasser 7 jours",PA,"Réévaluation par le médecin traitant à 48-72 heures (2 à 3 jours)","Radiographie thoracique de contrôle à 6-8 semaines si fumeur ou plus de 50 ans"]},
  {n:"Avec comorbidités",rx:["Amoxicilline-acide clavulanique 1 g/125 mg : 1 comprimé 3 fois par jour au début des repas. Durée : 5 jours ; le médecin qui vous revoit pourra l'arrêter dès le 3e jour si vous êtes guéri, sans jamais dépasser 7 jours",PA,"Réévaluation par le médecin traitant à 48-72 heures (2 à 3 jours)","Radiographie thoracique de contrôle à 6-8 semaines si fumeur ou plus de 50 ans"]},
  {n:"Allergie aux pénicillines",rx:["Pristinamycine 500 mg : 2 comprimés 3 fois par jour au cours du repas. Durée : 5 jours ; le médecin qui vous revoit pourra l'arrêter dès le 3e jour si vous êtes guéri, sans jamais dépasser 7 jours",PA,"Réévaluation par le médecin traitant à 48-72 heures (2 à 3 jours)","Radiographie thoracique de contrôle à 6-8 semaines si fumeur ou plus de 50 ans"]}],
 po:["HAS 2025 : sans comorbidité amoxicilline 1 g × 3/j ; allergie : pristinamycine 1 g × 3/j ; comorbidités, antibiotique dans le mois ou hospitalisation dans les 6 mois : amoxicilline-acide clavulanique 1 g/125 mg × 3/j","Durée 7 jours maximum ; arrêt à 5 voire 3 jours si critères de stabilité (apyrexie, PAS ≥ 90, FC ≤ 100, FR ≤ 24, SpO2 ≥ 90 %) (HAS 2025, SPILF-GPIP 2022)","Échec à 72 h sous amoxicilline : macrolide (clarithromycine 500 mg × 2/j) ou hospitalisation","Lévofloxacine : dernier recours, jamais si fluoroquinolone dans les 3 mois","Adapter à la fonction rénale (sauf 1re dose)"],
 su:["Médecin traitant à 48-72 h : stabilité, durée de l'antibiotique","Radiographie à 6-8 semaines si fumeur ou > 50 ans","Vaccinations grippe, COVID, pneumocoque à proposer"],
 rc:"essoufflement croissant, fièvre persistante à 72 heures, douleur thoracique, confusion, malaise, crachats de sang",
 at:"Souvent 5 à 7 jours selon l'évolution et le poste",
 src:["HAS 2025 Choix et durées d'antibiothérapie : PAC de l'adulte en ambulatoire (correctif patch.js repris)","SPILF-SPLF 2025 PAC","SPILF-GPIP 2022 Durées de traitement des PAC"],f:["pneumo","s:curb"]});

L.push({id:"pneumo_e",t:"Pneumopathie de l'enfant",m:"PAC enfant pneumonie pédiatrie amoxicilline clarithromycine mycoplasme",p:"e",c:"Pneumo",
 av:["Signes de gravité : SpO2 < 92 %, signes de lutte, geignement, apnées, refus de boire, enfant < 6 mois, drépanocytose","Épanchement pleural (matité, douleur) : échographie","Corps étranger inhalé (syndrome de pénétration)","Bronchiolite du nourrisson : pas d'antibiotique (ordonnance « Bronchiolite »)"],
 ns:["SpO2 < 92 %, détresse respiratoire, déshydratation","Âge < 6 mois, terrain à risque","Épanchement pleural"],
 v:[{n:"Pneumocoque (amoxicilline)",rx:[{d:"amox",kgj:80,n:2,mx:3000,j:5},PEDPARA]},
  {n:"Atypique (≥ 3 ans) ou échec (clarithromycine)",rx:[{d:"clari",kgj:15,n:2,mx:1000,j:5},PEDPARA]}],
 po:["Amoxicilline : 80 à 100 mg/kg/j en 2 prises, max 3 g/j, 5 jours (HAS 2025 ; appli : 80 mg/kg/j)","Allergie, rupture ou intolérance : ceftriaxone 50 mg/kg/j IM-IV en 1 injection, max 2 g/j, 5 jours","Échec à 48-72 h ou atypique : clarithromycine 15 mg/kg/j en 2 prises, max 1 g/j, 5 jours (HAS 2025)","Clarithromycine : PAC atypique au-delà de 3 ans (RCP) ; avant 3 ans, mycoplasme rare : réévaluer le diagnostic ; pas de donnée avant 6 mois",PO_PEDPARA],
 su:["Médecin traitant ou pédiatre à 48-72 h (fièvre, respiration)","Pas de radio de contrôle si guérison"],
 rc:"respiration rapide ou difficile, lèvres bleues, enfant qui boit moins de la moitié, somnolence, fièvre persistante au-delà de 48 à 72 heures de traitement",
 src:["HAS 2025 Choix et durées d'antibiothérapie : PAC de l'enfant (80-100 mg/kg/j, max 3 g/j, 5 j)","RCP amoxicilline, clarithromycine suspension"],f:["pd_detresse_resp","pd_fievre_enfant"]});

L.push({id:"bpcoo",t:"Exacerbation de BPCO",m:"BPCO exacerbation bronchite chronique amoxicilline acide clavulanique prednisolone",p:"a",c:"Pneumo",
 av:["Signes de gravité (fiche bpco) : acidose, somnolence, FR > 25, SpO2 < 88 % malgré O2","Diagnostics associés : pneumonie, EP, insuffisance cardiaque, pneumothorax, SCA","BPCO sévère sous O2 à domicile ou isolement : hospitalisation plus facile"],
 ns:["Signe de gravité, acidose respiratoire","Échec d'un traitement ambulatoire bien conduit","Comorbidité décompensée, isolement"],
 v:[{n:"Purulente, sans facteur de risque",rx:["Amoxicilline 1 g : 1 comprimé 3 fois par jour pendant 5 jours","Salbutamol 100 µg/dose, aérosol doseur avec chambre d'inhalation : 2 bouffées si gêne, jusqu'à 4 fois par jour","Kinésithérapie respiratoire de désencombrement : 10 séances"]},
  {n:"Purulente, avec facteur de risque",rx:["Amoxicilline-acide clavulanique 1 g/125 mg : 1 comprimé 3 fois par jour au début des repas pendant 5 jours","Salbutamol 100 µg/dose, aérosol doseur avec chambre d'inhalation : 2 bouffées si gêne, jusqu'à 4 fois par jour","Kinésithérapie respiratoire de désencombrement : 10 séances"]},
  {n:"Sans purulence",rx:["Salbutamol 100 µg/dose, aérosol doseur avec chambre d'inhalation : 2 bouffées si gêne, jusqu'à 4 fois par jour"]},
  {n:"Avec corticoïde (au cas par cas)",rx:["Prednisolone 20 mg : 2 comprimés le matin pendant 5 jours, sans diminution progressive","Salbutamol 100 µg/dose, aérosol doseur avec chambre d'inhalation : 2 bouffées si gêne, jusqu'à 4 fois par jour"]}],
 po:["Antibiotique seulement si expectoration purulente : amoxicilline 1 g × 3/j 5 jours ; amoxicilline-acide clavulanique 1 g × 3/j 5 jours si facteur de risque d'échec ou de complication (VEMS < 50 %, ≥ 2 exacerbations par an, cardiopathie, oxygénothérapie) ; allergie : pristinamycine 1 g × 3/j (HAS 2024, SPLF)","Corticoïde oral : pas systématique en ambulatoire (SPLF, fiche bpco) ; au cas par cas (dyspnée importante, réponse insuffisante aux bronchodilatateurs, éosinophiles ≥ 300/mm³) : prednisolone 30 à 40 mg/j 5 jours sans décroissance (SPLF, GOLD 2025) ; la variante « Avec corticoïde » s'ajoute à l'antibiotique si purulence","Bronchodilatateur de courte durée à la demande ; poursuivre le traitement de fond"],
 su:["Médecin traitant sous 7 jours ; pneumologue sous 1 à 3 mois (traitement de fond, réhabilitation)","Arrêt du tabac : 3989 Tabac info service ; vaccinations"],
 rc:"essoufflement croissant, somnolence, confusion, fièvre persistante, lèvres bleues, jambes qui gonflent",
 src:["HAS août 2024 Choix et durées d'antibiothérapie (synthèse) : exacerbation de BPCO","SPLF 2017 Prise en charge des exacerbations de BPCO","GOLD 2025 Exacerbations"],f:["bpco"]});

L.push({id:"asthme",t:"Sortie après crise d'asthme (adulte)",m:"asthme crise sortie budésonide formotérol SMART corticoïde inhalé prednisolone GINA",p:"a",c:"Pneumo",
 av:["Critères de sortie : DEP ≥ 70 % de la théorique, SpO2 > 94 % en air, plus besoin de nébulisation depuis 1 h (fiche aag)","Antécédent d'asthme quasi fatal, intubation, hospitalisations répétées : hospitalisation plus facile","Anaphylaxie (urticaire, contexte allergique) : adrénaline","Pneumothorax si douleur latérale brutale"],
 ns:["DEP < 70 % après traitement","Asthme aigu grave, antécédent d'asthme quasi fatal","Isolement, mauvaise compréhension du traitement"],
 rx:["Prednisolone 20 mg : 2 comprimés le matin pendant 5 jours","Budésonide/formotérol 200/6 µg : 1 inhalation matin et soir, et 1 inhalation supplémentaire si gêne (maximum 12 inhalations par jour)","Débitmètre de pointe : mesurer matin et soir et noter","Plan d'action écrit remis"],
 po:["GINA 2026 : corticoïde inhalé-formotérol en traitement de fond et de secours (MART/SMART) ; jamais de bronchodilatateur de courte durée seul","Prednisolone 40 à 50 mg/j 5 à 7 jours (GINA)","Technique d'inhalation vérifiée avant la sortie","Alternative si SMART impossible : corticoïde inhalé à dose moyenne + salbutamol à la demande"],
 su:["Médecin traitant sous 1 semaine ; pneumologue à 1 mois","Éviction des facteurs déclenchants, arrêt du tabac, vaccination grippe"],
 rc:"gêne non soulagée par les inhalations, difficulté à parler, lèvres bleues, besoin d'inhalations répétées (plus de 12 par jour), somnolence",
 at:"Quelques jours selon l'évolution",
 src:["GINA 2026 Global strategy for asthma","SFMU-SRLF 2018 Asthme aigu grave (RFE)"],f:["aag"]});

L.push({id:"asthme_e",t:"Sortie après crise d'asthme (enfant)",m:"asthme enfant crise sortie salbutamol chambre d'inhalation prednisolone pédiatrie",p:"e",c:"Pneumo",
 av:["Critères de sortie : pas de signe de gravité, stable ≥ 1 h après le dernier salbutamol, PRAM ≤ 3 (fiche pd_detresse_resp)","Corps étranger inhalé, pneumonie, anaphylaxie","Terrain : asthme aigu grave antérieur, réanimation, mauvaise observance"],
 ns:["Signe de gravité persistant, SpO2 < 95 % (6-12 ans)","Besoin de salbutamol plus souvent que toutes les 4 heures","Antécédent d'asthme aigu grave, contexte social difficile"],
 rx:["Salbutamol 100 µg/dose, aérosol doseur avec chambre d'inhalation (masque avant 4 à 6 ans) : 2 à 4 bouffées 4 fois par jour pendant 7 jours, puis à la demande",{wb:[[10,20.01,"Prednisolone 20 mg comprimé orodispersible : 1 comprimé le matin pendant 3 jours"],[20.01,101,"Prednisolone 20 mg comprimé orodispersible : 2 comprimés le matin pendant 3 jours"]],none:"Moins de 10 kg : sifflements viraux ou bronchiolite du nourrisson, pas de corticoïde (HAS 2019) ; asthme du nourrisson confirmé : prednisolone 1 à 2 mg/kg/j sur avis pédiatrique",lbl:"Saisir le poids réel (prednisolone : 20 mg si ≤ 20 kg, 40 mg au-delà)"},"Chambre d'inhalation adaptée à l'âge : 1","Plan d'action écrit remis"],
 po:["Salbutamol : 2 à 4 bouffées 4 fois par jour pendant au moins 7 jours (fiche pd_detresse_resp, SP2A)","Prednisolone : 20 mg/j si ≤ 20 kg, 40 mg/j si > 20 kg, 3 jours (PAP SFP 2025, validé SP2A, enfant 6-12 ans) ; sous 10 kg l'appli ne propose pas de dose (20 mg dépasserait 2 mg/kg)","Traitement de fond (corticoïde inhalé) à discuter selon la fréquence des crises","Technique d'inhalation montrée aux parents"],
 su:["Médecin traitant ou pédiatre sous 7 jours","Pneumopédiatre si crise sévère ou asthme non contrôlé"],
 rc:"respiration rapide ou difficile, creux entre les côtes, difficulté à parler ou à boire, lèvres bleues, salbutamol nécessaire plus souvent que toutes les 4 heures, somnolence",
 src:["Pas à Pas en Pédiatrie (SFP) 2025 Crise d'asthme 6-12 ans (validé SP2A, GFRUP)","GINA 2026"],f:["pd_detresse_resp"]});

L.push({id:"bronchio",t:"Bronchiolite : sortie",m:"bronchiolite nourrisson VRS désobstruction lavage de nez fractionnement",p:"e",c:"Pneumo",
 av:["Forme grave ou modérée (HAS 2019, fiche pd_detresse_resp) : FR ≥ 60, SpO2 ≤ 92 %, signes de lutte, alimentation < 50 %, apnées","Terrain à risque : âge < 2 mois corrigé, prématurité < 36 SA, cardiopathie, maladie pulmonaire chronique, contexte social difficile","Fièvre élevée : pneumonie, otite, infection urinaire"],
 ns:["Forme modérée ou grave","Âge < 2 mois ou terrain à risque","Alimentation < 50 % sur 3 prises","Parents en difficulté pour surveiller"],
 rx:["Lavage de nez au sérum physiologique : avant chaque repas et au coucher","Fractionner les repas : petites quantités plus souvent",PEDPARA,"Couchage sur le dos, à plat, sans surélévation ni cale-bébé ; pas de tabac au domicile ni dans la voiture"],
 po:["Aucun médicament recommandé : ni salbutamol, ni corticoïde, ni antibiotique, ni sérum salé hypertonique, ni kinésithérapie de routine (HAS 2019)",PO_PEDPARA,"Nirsévimab (Beyfortus) : prévention, pas traitement"],
 su:["Médecin traitant ou pédiatre sous 24 à 48 heures (aggravation fréquente au 2e-3e jour)"],
 rc:"respiration rapide ou difficile, creux entre les côtes, pauses respiratoires ou lèvres bleues (appeler le 15), bébé qui boit moins de la moitié de ses biberons, couches sèches, somnolence, fièvre chez un bébé de moins de 3 mois",
 src:["HAS 2019 Prise en charge du 1er épisode de bronchiolite aiguë chez le nourrisson de moins de 12 mois"],f:["pd_detresse_resp"]});

L.push({id:"laryng",t:"Laryngite de l'enfant : sortie",m:"laryngite croup toux aboyante dexaméthasone stridor sortie",p:"e",c:"Pneumo",
 av:["Épiglottite (fièvre élevée, bave, position assise penchée en avant) : ne pas examiner la gorge, appel anesthésiste","Corps étranger, anaphylaxie, trachéite bactérienne si pas de réponse au traitement","Sortie après adrénaline nébulisée : surveillance d'au moins 2 h (modérée) à 4 h (sévère)"],
 ns:["Stridor au repos persistant","Moins de 2 à 4 h après une nébulisation d'adrénaline","Récidive rapide, enfant < 6 mois, contexte social"],
 rx:["Dexaméthasone : dose unique déjà administrée aux urgences, pas de corticoïde à poursuivre",PEDPARA,"Atmosphère calme, ne pas allonger l'enfant à plat s'il est gêné"],
 po:["Dexaméthasone 0,15 mg/kg PO dose unique aux urgences (jusqu'à 0,6 mg/kg selon MSF, max 16 mg) (fiche pd_detresse_resp)","Humidification de l'air : sans preuve d'efficacité",PO_PEDPARA],
 su:["Médecin traitant si toux persistante au-delà de 7 jours"],
 rc:"bruit à l'inspiration au repos, creux au-dessus du sternum, respiration difficile, bave, enfant qui ne peut plus avaler, lèvres bleues, somnolence : appeler le 15",
 src:["Pas à Pas en Pédiatrie (SFP) 2026 Laryngite aiguë","MSF Guides cliniques : laryngotrachéite"],f:["pd_detresse_resp","pd_dyspnee_laryngee"]});

/* ===================== ORL ===================== */
L.push({id:"angine",t:"Angine streptococcique de l'adulte (TDR positif)",m:"angine streptocoque TDR TROD scarlatine amoxicilline gorge",p:"a",c:"ORL-Opht",
 av:["TDR systématique dès 15 ans si score de McIsaac ≥ 2 ; TDR négatif = pas d'antibiotique","Phlegmon périamygdalien : trismus, voix étouffée, luette déviée = ORL","Mononucléose (asthénie, adénopathies, splénomégalie) : pas d'amoxicilline (éruption)","Épiglottite chez l'adulte : dysphagie intense, hypersialorrhée, gorge peu inflammatoire"],
 ns:["Trismus, impossibilité d'avaler la salive","Gonflement du cou, dyspnée"],
 v:[{n:"Amoxicilline",rx:["Amoxicilline 1 g : 1 comprimé matin et soir pendant 6 jours",PA]},
  {n:"Allergie (sans CI aux céphalosporines)",rx:["Cefpodoxime 100 mg : 1 comprimé matin et soir au cours du repas pendant 5 jours",PA]},
  {n:"CI aux bêta-lactamines",rx:["Clarithromycine 250 mg : 1 comprimé matin et soir pendant 5 jours",PA]}],
 po:["Amoxicilline 1 g × 2/j, 6 jours (HAS 2021-2025)","Allergie aux pénicillines sans CI aux céphalosporines : cefpodoxime 100 mg × 2/j 5 jours ; CI aux bêta-lactamines : clarithromycine 250 mg × 2/j 5 jours (HAS)","Pas d'AINS ni de corticoïde (complications suppurées)",PO_PARA],
 su:["Pas de contrôle si guérison","Médecin traitant si pas d'amélioration à 72 h"],
 rc:"difficulté à avaler la salive, à ouvrir la bouche, gonflement du cou, gêne respiratoire, fièvre persistante au-delà de 3 jours",
 src:[S_ATB+" : angine aiguë de l'adulte"],f:[]});

L.push({id:"angine_e",t:"Angine ou scarlatine de l'enfant (TDR positif)",m:"angine enfant scarlatine streptocoque TDR amoxicilline pédiatrie",p:"e",c:"ORL-Opht",
 av:["TDR à partir de 3 ans (avant 3 ans : angine virale, pas de TDR)","Phlegmon périamygdalien, abcès rétropharyngé (torticolis fébrile) : ORL","Scarlatine : même traitement, éviction jusqu'à 24 h d'antibiotique","Kawasaki si fièvre ≥ 5 jours avec yeux rouges, lèvres fissurées"],
 ns:["Trismus, torticolis, hypersialorrhée","Déshydratation, refus de boire","Âge < 3 ans : angine virale, pas de TDR ni d'antibiotique (HAS)"],
 v:[{n:"Amoxicilline",rx:[{d:"amox",kgj:50,n:2,mx:2000,j:6},PEDPARA]},
  {n:"Allergie (sans CI aux céphalosporines)",rx:[{d:"cefpo",kgj:8,n:2,mx:200,j:5,si:"au cours du repas"},PEDPARA]},
  {n:"CI aux bêta-lactamines",rx:[{d:"clari",kgj:15,n:2,mx:500,j:5},PEDPARA]}],
 po:["Amoxicilline 50 mg/kg/j en 2 prises, max 2 g/j, 6 jours (HAS 2021-2025, ≥ 3 ans)","Allergie : cefpodoxime 8 mg/kg/j en 2 prises, max 200 mg/j, 5 jours ; CI aux bêta-lactamines : clarithromycine 15 mg/kg/j en 2 prises, max 500 mg/j, 5 jours (HAS)",PO_PEDPARA,"Pas d'AINS (complications suppurées)"],
 su:["Pas de contrôle si guérison ; médecin traitant si fièvre au-delà de 3 jours de traitement"],
 rc:"difficulté à avaler la salive, à ouvrir la bouche, cou raide ou gonflé, gêne respiratoire, fièvre au-delà de 3 jours de traitement",
 at:"Éviction de collectivité : jusqu'à 24 heures d'antibiotique (HCSP)",
 src:[S_ATB+" : angine aiguë de l'enfant (mise à jour 13/05/2025)"],f:["pd_fievre_enfant"]});

L.push({id:"oma_e",t:"Otite moyenne aiguë purulente de l'enfant",m:"otite OMA enfant amoxicilline tympan bombé otalgie",p:"e",c:"ORL-Opht",
 av:["Diagnostic otoscopique : tympan bombé, opaque ou otorrhée ; otite congestive ou séreuse = pas d'antibiotique","Mastoïdite : décollement du pavillon, tuméfaction rétro-auriculaire = urgence","Méningite : raideur, somnolence, purpura","< 3 mois : avis spécialisé"],
 ns:["Mastoïdite, signes méningés","Âge < 3 mois"],
 v:[{n:"< 2 ans (10 jours)",rx:[{d:"amox",kgj:80,n:2,mx:3000,j:10,minW:5,minWt:"Moins de 3 mois (ou < 5 kg) : avis spécialisé, pas d'ordonnance type (HAS 2024)"},PEDPARA]},
  {n:"≥ 2 ans symptômes importants (5 jours)",rx:[{d:"amox",kgj:80,n:2,mx:3000,j:5,minW:5,minWt:"Moins de 3 mois (ou < 5 kg) : avis spécialisé, pas d'ordonnance type (HAS 2024)"},PEDPARA]},
  {n:"Otite-conjonctivite",rx:[{d:"amoxclav",kgj:80,n:3,mx:3000,j:5,minW:5,minWt:"Moins de 3 mois (ou < 5 kg) : avis spécialisé, pas d'ordonnance type (HAS 2024)",post:" (10 jours avant 2 ans)"},PEDPARA]},
  {n:"Allergie (cefpodoxime)",rx:[{d:"cefpo",kgj:8,n:2,mx:400,j:5,minW:5,minWt:"Moins de 3 mois (ou < 5 kg) : avis spécialisé, pas d'ordonnance type (HAS 2024)",post:" (10 jours avant 2 ans)"},PEDPARA]},
  {n:"≥ 2 ans symptômes modérés",rx:[PEDPARA,"Pas d'antibiotique d'emblée : réévaluation par le médecin à 48-72 heures si la fièvre ou la douleur persistent"]}],
 po:["Amoxicilline 80 mg/kg/j en 2 prises, max 3 g/j : 10 jours avant 2 ans ; 5 jours après 2 ans (10 jours si otorrhée ou récidive) (HAS, mise à jour 14/05/2025)","Otite-conjonctivite : amoxicilline-acide clavulanique 80 mg/kg/j en 3 prises, max 3 g/j (RCP et seringue graduée en kg ; la fiche HAS indique 2 prises : même dose journalière)","Moins de 3 mois : avis spécialisé, pas d'ordonnance type (HAS)","Allergie : cefpodoxime 8 mg/kg/j en 2 prises, max 400 mg/j ; CI aux bêta-lactamines : cotrimoxazole 30/6 mg/kg/j en 2 prises (HAS)","≥ 2 ans peu symptomatique : abstention et réévaluation à 48-72 h",PO_PEDPARA,PO_PEDIBU],
 su:["Médecin traitant à 48-72 h si pas d'amélioration","Pas de contrôle systématique du tympan si guérison (sauf < 2 ans ou otite récidivante)"],
 rc:"fièvre persistante après 48 à 72 heures d'antibiotique, gonflement ou rougeur derrière l'oreille, oreille décollée, raideur de nuque, enfant somnolent ou très irritable",
 src:[S_ATB+" : otite moyenne aiguë purulente de l'enfant (mise à jour 14/05/2025)"],f:["pd_fievre_enfant"]});

L.push({id:"sinus",t:"Sinusite maxillaire aiguë de l'adulte",m:"sinusite maxillaire rhinosinusite amoxicilline douleur sous-orbitaire",p:"a",c:"ORL-Opht",
 av:["Antibiotique si au moins 2 des 3 critères : douleur sous-orbitaire persistante ≥ 48 h malgré un traitement symptomatique ; douleur unilatérale, pulsatile, augmentée en se penchant ; rhinorrhée purulente croissante (HAS)","Sinusite frontale, ethmoïdale ou sphénoïdale : avis ORL, risque de complication","Complication : signes méningés, œdème palpébral, exophtalmie, trouble oculomoteur = hospitalisation","Rhinopharyngite virale (< 10 jours, bilatérale) : pas d'antibiotique"],
 ns:["Complication orbitaire ou neuroméningée","Sinusite frontale, ethmoïdale ou sphénoïdale compliquée"],
 v:[{n:"Amoxicilline",rx:["Amoxicilline 1 g : 1 comprimé 3 fois par jour pendant 7 jours",PA,"Lavage du nez au sérum physiologique plusieurs fois par jour"]},
  {n:"Origine dentaire ou échec",rx:["Amoxicilline-acide clavulanique 1 g/125 mg : 1 comprimé 3 fois par jour au début des repas pendant 7 jours",PA,"Lavage du nez au sérum physiologique plusieurs fois par jour"]},
  {n:"Allergie (céphalosporine)",rx:["Cefpodoxime 100 mg : 2 comprimés matin et soir au cours du repas pendant 5 jours",PA,"Lavage du nez au sérum physiologique plusieurs fois par jour"]},
  {n:"CI aux bêta-lactamines",rx:["Pristinamycine 500 mg : 2 comprimés matin et soir au cours du repas pendant 4 jours",PA,"Lavage du nez au sérum physiologique plusieurs fois par jour"]}],
 po:["Amoxicilline 3 g/j en 3 prises, 7 jours ; échec ou origine dentaire : amoxicilline-acide clavulanique 3 g/j en 3 prises, 7 jours (HAS 2021)","Allergie : cefpodoxime 400 mg/j en 2 prises ou céfuroxime-axétil 500 mg × 2/j, 5 jours ; CI aux bêta-lactamines : pristinamycine 2 g/j, 4 jours (HAS)","Pas de vasoconstricteur oral (pseudoéphédrine : AVC, ANSM) ; pas d'AINS ni de corticoïde systématique"],
 su:["Médecin traitant si pas d'amélioration à 72 h ; ORL si récidive"],
 rc:"gonflement ou rougeur autour de l'œil, vision double ou baisse de vision, maux de tête intenses, raideur de nuque, fièvre élevée persistante",
 src:[S_ATB+" : sinusite de l'adulte (27/08/2021)","ANSM 2023 Vasoconstricteurs oraux : risque d'AVC"],f:[]});

L.push({id:"epist",t:"Épistaxis : sortie",m:"épistaxis saignement de nez mèche méchage vaseline",p:"a",c:"ORL-Opht",
 av:["Gravité : pâleur, tachycardie, saignement postérieur, anticoagulant (INR), HTA, troubles de l'hémostase (fiche pd_epistaxis_grave)","Récidivante unilatérale avec obstruction : tumeur (ORL)","Hypertension : la contrôler, mais elle est souvent réactionnelle"],
 ns:["Saignement non contrôlé, tamponnement postérieur","Anémie mal tolérée, INR suprathérapeutique","Personne âgée isolée avec mèche"],
 rx:["Ablation de la mèche à 48 heures par une infirmière, un médecin ou l'ORL (si mèche non résorbable)","Pommade grasse nasale (vaseline) : 1 application dans chaque narine matin et soir pendant 7 jours","Pas de mouchage fort, pas d'effort ni de bain chaud pendant 48 heures",PA,"Pas d'aspirine ni d'anti-inflammatoire (sauf traitement prescrit par votre médecin)"],
 po:[PO_PARA,"Ne pas arrêter un anticoagulant ou un antiagrégant sans avis (contrôle de l'INR sous AVK)","Mèche > 48 h : antibiotique non systématique"],
 su:["Ablation de la mèche à 48 h","ORL si récidives ou saignement unilatéral répété","Médecin traitant : pression artérielle, INR"],
 rc:"saignement qui reprend et ne s'arrête pas après 10 minutes de compression, saignement dans la gorge, malaise, pâleur, fièvre avec la mèche",
 src:["SFORL 2016 Prise en charge des épistaxis de l'adulte",S_PARA],f:["epist","pd_epistaxis_grave"]});

/* ===================== OPHTALMO ===================== */
L.push({id:"conj",t:"Conjonctivite bactérienne",m:"conjonctivite œil rouge collyre azithromycine sécrétions purulentes",p:"ae",c:"ORL-Opht",
 av:["Œil rouge douloureux avec baisse de vision : kératite, uvéite, glaucome aigu = ophtalmologue le jour même (fiche pd_oeil_rouge)","Porteur de lentilles : kératite amibienne ou à pyocyanique, pas de collyre en aveugle, ophtalmologue","Nouveau-né : conjonctivite à chlamydia ou gonocoque = avis","Conjonctivite virale (larmoiement, contage, adénopathie prétragienne) : pas d'antibiotique"],
 ns:["Baisse de vision, douleur importante, photophobie","Nouveau-né","Porteur de lentilles avec ulcère"],
 rx:["Lavage des yeux au sérum physiologique 3 à 4 fois par jour","Azithromycine 1,5 % collyre : 1 goutte matin et soir dans l'œil atteint pendant 3 jours","Hygiène des mains, linge de toilette personnel","Lentilles de contact : ne pas les porter pendant le traitement"],
 po:["Azithromycine collyre : 1 goutte × 2/j, 3 jours, adulte et enfant (RCP)","Alternative : rifamycine collyre","Collyre corticoïde : jamais sans examen ophtalmologique","Antibiotique seulement si sécrétions purulentes ou facteur de gravité"],
 su:["Médecin traitant ou ophtalmologue si pas d'amélioration à 3 jours"],
 rc:"baisse de la vision, douleur de l'œil qui augmente, gêne à la lumière, gonflement de la paupière avec fièvre, pas d'amélioration en 3 jours",
 src:["RCP azithromycine 1,5 % collyre","SFO (Société française d'ophtalmologie) : conjonctivites","Fiche pd_oeil_rouge"],f:["pd_oeil_rouge"]});

L.push({id:"ceo",t:"Corps étranger ou ulcération de la cornée",m:"corps étranger cornéen ulcère abrasion cornée fluorescéine meulage",p:"a",c:"ORL-Opht",
 av:["Plaie perforante du globe (projection à haute vitesse, meulage, marteau) : pupille déformée, Seidel = ophtalmologue, scanner orbitaire (fiche pd_traumatisme_oeil)","Porteur de lentilles : ulcère à pyocyanique = ophtalmologue le jour même","Brûlure chimique : lavage abondant d'abord (fiche pd_brulure_oeil)","Corps étranger sous-palpébral : éversion de la paupière"],
 ns:["Suspicion de plaie perforante","Ulcère sur lentille, infiltrat blanc","Baisse de vision persistante"],
 rx:["Rifamycine collyre : 2 gouttes 4 fois par jour dans l'œil atteint pendant 7 jours","Vitamine A pommade ophtalmique : 1 application dans l'œil atteint le soir pendant 7 jours",PA,"Pas de lentilles de contact jusqu'à guérison complète"],
 po:["JAMAIS de collyre anesthésiant prescrit en sortie (retarde la cicatrisation, ulcère grave)","Collyre antibiotique en prévention de la surinfection (RCP rifamycine : 1 à 2 gouttes 4 à 6 fois par jour)","Occlusion non nécessaire","Porteur de lentilles : couverture du pyocyanique (fluoroquinolone collyre) sur avis ophtalmologique"],
 su:["Ophtalmologue sous 24 à 48 h si cercle de rouille résiduel, ulcère étendu ou douleur persistante"],
 rc:"baisse de la vision, douleur qui augmente après 24 heures, sécrétions, tache blanche sur l'œil, gêne à la lumière qui persiste",
 src:["SFO : corps étrangers cornéens","RCP rifamycine collyre, vitamine A pommade ophtalmique","Fiche oeil de l'appli"],f:["oeil","pd_traumatisme_oeil"]});

L.push({id:"kuv",t:"Kératite aux ultraviolets (soudure, neige)",m:"kératite UV ophtalmie des neiges coup d'arc soudeur photokératite",p:"a",c:"ORL-Opht",
 av:["Contexte d'exposition 6 à 12 h avant (soudure à l'arc, ski sans lunettes, lampe UV)","Kératite ponctuée bilatérale à la fluorescéine ; corps étranger associé à éliminer","Baisse de vision persistante ou unilatérale : autre cause"],
 ns:["Baisse de vision importante ou persistante","Ulcération unilatérale profonde"],
 rx:["Vitamine A pommade ophtalmique : 1 application dans chaque œil 3 fois par jour pendant 3 jours",PA,"Repos dans une pièce peu éclairée, lunettes de soleil","Protection oculaire adaptée lors des prochaines expositions (masque de soudure, lunettes filtrantes)"],
 po:["JAMAIS de collyre anesthésiant en sortie","Guérison en 24 à 48 h en règle","Antibiotique collyre non systématique"],
 su:["Ophtalmologue si pas d'amélioration à 48 h","Médecine du travail si accident professionnel (déclaration d'accident du travail)"],
 rc:"baisse de la vision, douleur qui persiste après 48 heures, sécrétions purulentes",
 at:"1 à 2 jours ; certificat d'accident du travail si exposition professionnelle",
 src:["SFO : kératites","RCP vitamine A pommade ophtalmique"],f:["oeil"]});

/* ===================== GASTRO ===================== */
L.push({id:"gea",t:"Gastro-entérite aiguë de l'adulte",m:"gastro-entérite diarrhée vomissements GEA réhydratation racécadotril",p:"a",c:"Gastro",
 av:["Déshydratation (sujet âgé), insuffisance rénale aiguë, hypokaliémie","Sang dans les selles, fièvre élevée : coproculture ; retour de voyage, antibiotique récent (C. difficile)","Douleur abdominale localisée : appendicite, ischémie mésentérique (sujet âgé, FA), occlusion","Vomissements isolés : SCA inférieur, acidocétose, HTIC, grossesse, intoxication (CO, champignons)"],
 ns:["Déshydratation ne cédant pas à la voie orale","Insuffisance rénale aiguë, troubles ioniques","Syndrome dysentérique avec fièvre et terrain fragile"],
 rx:["Soluté de réhydratation orale ou boissons salées et sucrées à volonté, par petites quantités fréquentes","Racécadotril 100 mg : 1 gélule 3 fois par jour pendant 3 jours maximum","Métopimazine 7,5 mg : 1 comprimé jusqu'à 3 fois par jour si nausées, pendant 3 jours",PA,"Lavage des mains fréquent, toilettes nettoyées à l'eau de Javel diluée"],
 po:["Racécadotril : 100 mg × 3/j, 7 jours au plus (RCP) ; lopéramide : à éviter si fièvre ou sang dans les selles","Métopimazine : antiémétique (RCP) ; métoclopramide 10 mg max 3/j 5 jours (ANSM 2014)","Antibiotique : seulement si syndrome dysentérique sévère ou terrain à risque, après coproculture (azithromycine selon avis)","Suspendre metformine, diurétiques, IEC/ARA2, AINS si déshydratation (consigne au patient)"],
 su:["Médecin traitant si diarrhée au-delà de 3 à 5 jours ou fièvre persistante"],
 rc:"impossibilité de boire, sang dans les selles, fièvre élevée, malaise, urines rares ou foncées, douleur du ventre qui augmente",
 at:"1 à 3 jours ; travail en restauration ou en soins : éviction jusqu'à guérison",
 src:["SNFGE : gastro-entérite aiguë de l'adulte","RCP racécadotril, métopimazine ; ANSM 2014 métoclopramide"],f:["gastronephro_ira"]});

L.push({id:"gea_e",t:"Gastro-entérite de l'enfant : réhydratation",m:"gastro-entérite enfant diarrhée vomissements SRO soluté de réhydratation orale déshydratation racécadotril",p:"e",c:"Gastro",
 av:["Déshydratation : perte de poids, pli cutané, yeux creux, muqueuses sèches, TRC > 2 s (fiche pd_deshydratation)","Vomissements bilieux, abdomen distendu : occlusion, volvulus = chirurgien","Sang dans les selles, pâleur, oligurie : SHU (NFS, créatinine)","Glycémie capillaire chez tout enfant abattu ; invagination (crises de pleurs), acidocétose, méningite"],
 ns:["Déshydratation > 5 % ou échec de la réhydratation orale aux urgences","Âge < 6 mois avec vomissements répétés","Vomissements bilieux, sang dans les selles","Parents en difficulté pour réhydrater"],
 rx:["Soluté de réhydratation orale (1 sachet dans 200 mL d'eau faiblement minéralisée) : à volonté, par petites quantités très fréquentes (une cuillère à café toutes les 1 à 2 minutes en cas de vomissements), puis augmenter",{kml:10,cap:250,tpl:"En plus, après chaque selle liquide : environ % mL de soluté de réhydratation orale",lbl:"Saisir le poids réel (volume après chaque selle : 10 mL/kg)"},{kml:2,cap:100,tpl:"Après chaque vomissement : environ % mL de soluté de réhydratation orale, à la petite cuillère",lbl:"Saisir le poids réel (volume après chaque vomissement : 2 mL/kg)"},{wb:[[3,9,"Racécadotril 10 mg nourrisson (à partir de 1 mois) : 1 sachet 3 fois par jour au début des repas, jusqu'à 2 selles normales, sans dépasser 7 jours"],[9,13,"Racécadotril 10 mg nourrisson : 2 sachets 3 fois par jour au début des repas, jusqu'à 2 selles normales, sans dépasser 7 jours"],[13,27,"Racécadotril 30 mg enfant : 1 sachet 3 fois par jour au début des repas, jusqu'à 2 selles normales, sans dépasser 7 jours"],[27,101,"Racécadotril 30 mg enfant : 2 sachets 3 fois par jour au début des repas, jusqu'à 2 selles normales, sans dépasser 7 jours"]],lbl:"Saisir le poids réel (racécadotril par tranche de poids, RCP)"},"Reprise de l'alimentation habituelle dès que possible, sans régime strict ; allaitement poursuivi",PEDPARA],
 po:["SRO : base du traitement ; environ 10 mL/kg après chaque selle liquide (ESPGHAN 2014), plafonné ici à 250 mL","Racécadotril : 1,5 mg/kg par prise, 3 prises/j ; < 9 kg 1 sachet de 10 mg, 9-13 kg 2 sachets de 10 mg, 13-27 kg 1 sachet de 30 mg, > 27 kg 2 sachets de 30 mg ; dès 1 mois ; 7 jours max (RCP) ; adjuvant facultatif","Antiémétiques : pas de dompéridone ni de métoclopramide chez l'enfant (ANSM) ; ondansétron hors AMM en ville","Lopéramide : non recommandé chez l'enfant (ESPGHAN 2014), contre-indiqué avant 2 ans (RCP) ; pas d'antibiotique sauf avis","SRO après vomissement : environ 2 mL/kg (ESPGHAN 2014), plafonné ici à 100 mL",PO_PEDPARA,"Ibuprofène à éviter si déshydratation"],
 su:["Médecin traitant ou pédiatre à 24-48 h si nourrisson ou diarrhée persistante","Pesée de contrôle si déshydratation initiale"],
 rc:"refus de boire ou vomissements incessants, somnolence, couches sèches ou urines rares, sang dans les selles, vomissements verts, fièvre élevée chez un bébé de moins de 3 mois, perte de poids",
 src:["ESPGHAN-ESPID 2014 Gastro-entérite aiguë de l'enfant","RCP racécadotril 10 mg et 30 mg (tranches de poids)","Fiche pd_deshydratation"],f:["pd_deshydratation"]});

L.push({id:"constip",t:"Constipation de l'adulte",m:"constipation macrogol laxatif fécalome",p:"ag",c:"Gastro",
 av:["Occlusion : arrêt des matières et des gaz, vomissements, distension = imagerie (fiche ch_occlusion)","Fécalome du sujet âgé (toucher rectal), rétention urinaire associée","Changement récent du transit après 50 ans, rectorragies, anémie : coloscopie","Causes médicamenteuses (opioïdes, anticholinergiques, fer, calcium) et métaboliques (hypercalcémie, hypothyroïdie)"],
 ns:["Syndrome occlusif","Fécalome non évacué"],
 rx:["Macrogol 4000 10 g : 1 à 2 sachets par jour le matin, à adapter pour obtenir des selles molles, pendant 2 semaines","Boire 1,5 litre par jour, fibres alimentaires, activité physique"],
 po:["Macrogol 10 à 20 g/j (RCP), effet en 24 à 48 h ; utilisable pendant la grossesse et l'allaitement (CRAT)","Fécalome : lavement (sodium phosphate ou macrogol per os à forte dose sur avis)","Éviter les laxatifs stimulants au long cours"],
 su:["Médecin traitant si constipation persistante ou signe d'alarme"],
 rc:"arrêt complet des selles et des gaz, vomissements, ventre gonflé et douloureux, sang dans les selles, fièvre",
 src:["SNFGE 2017 Constipation chronique de l'adulte","RCP macrogol 4000"],f:["ch_occlusion"]});

L.push({id:"rgo",t:"RGO, gastrite, dyspepsie",m:"reflux gastro-œsophagien RGO brûlures d'estomac gastrite épigastralgie IPP oméprazole",p:"a",c:"Gastro",
 av:["Douleur épigastrique = SCA jusqu'à preuve du contraire (ECG, troponine selon le terrain)","Pancréatite (lipase), cholécystite, ulcère perforé (défense), AAA","Signes d'alarme : âge > 50 ans au début des symptômes, amaigrissement, dysphagie, anémie, hémorragie digestive, vomissements répétés = endoscopie","AINS, aspirine, alcool, tabac"],
 ns:["Hémorragie digestive (méléna, hématémèse)","Douleur non expliquée, ECG ou troponine anormaux"],
 rx:["Oméprazole 20 mg : 1 gélule le matin à jeun 30 minutes avant le petit-déjeuner pendant 4 semaines","Alginate de sodium et bicarbonate, suspension buvable en sachet : 1 sachet après les 3 repas et au coucher si brûlures, pendant 2 semaines","Éviter les repas copieux le soir, l'alcool, le tabac et les anti-inflammatoires ; surélever la tête du lit"],
 po:["Oméprazole 20 mg/j 4 semaines (RCP RGO) ; ésoméprazole 20 mg ou pantoprazole 40 mg équivalents","IPP : interactions (clopidogrel avec oméprazole, méthotrexate) ; pas de prescription prolongée sans réévaluation","Alginates : utilisables pendant la grossesse"],
 su:["Médecin traitant à 4 semaines ; gastroscopie si signe d'alarme ou âge > 50 ans au début des symptômes","Recherche d'Helicobacter pylori selon le médecin traitant"],
 rc:"vomissements de sang, selles noires, douleur thoracique, douleur du ventre intense, difficulté à avaler, malaise",
 src:["SNFGE : RGO et dyspepsie","HAS 2022 Bon usage des IPP","RCP oméprazole"],f:["scanst","ch_pancreatite","hdh"]});

L.push({id:"hemo",t:"Crise hémorroïdaire, thrombose externe",m:"hémorroïdes crise hémorroïdaire thrombose hémorroïdaire externe proctologie",p:"ag",c:"Gastro",
 av:["Abcès de la marge anale (fièvre, douleur pulsatile, induration) : chirurgien","Fissure anale (douleur à la défécation, saignement en fin de selle)","Rectorragies : ne pas tout attribuer aux hémorroïdes après 50 ans (coloscopie)","Thrombose volumineuse très douloureuse < 72 h : incision ou excision possible (chirurgien)"],
 ns:["Abcès, fièvre","Thrombose hyperalgique à inciser au bloc","Rectorragie abondante ou anémie"],
 v:[{n:"Hors grossesse",rx:["Macrogol 4000 10 g : 1 à 2 sachets par jour le matin pendant 2 semaines pour obtenir des selles molles","Ibuprofène 400 mg : 1 comprimé 3 fois par jour au milieu du repas pendant 5 jours",PA,"Crème rectale anesthésique à la lidocaïne : 1 application 2 à 3 fois par jour et après chaque selle pendant 7 jours","Bains de siège tièdes, éviter de forcer à la selle"]},
  {n:"Grossesse ou AINS CI",rx:["Macrogol 4000 10 g : 1 à 2 sachets par jour le matin pendant 2 semaines pour obtenir des selles molles",PA,"Crème rectale anesthésique à la lidocaïne : 1 application 2 à 3 fois par jour et après chaque selle pendant 7 jours","Bains de siège tièdes, éviter de forcer à la selle"]}],
 po:["Régulateur du transit en 1re intention ; AINS courts dans la thrombose externe si pas de CI (SNFCP 2016)","AINS contre-indiqués à partir de 24 SA","Veinotoniques : faible niveau de preuve"],
 su:["Médecin traitant ou proctologue à 1-2 semaines si persistance","Coloscopie si rectorragies après 50 ans ou signe d'alarme"],
 rc:"fièvre, douleur qui augmente malgré le traitement, saignement abondant, impossibilité d'aller à la selle ou d'uriner",
 src:["SNFCP 2016 Recommandations de pratique clinique : maladie hémorroïdaire",S_PARA],f:["ch_hd_basse"]});

L.push({id:"colhep",t:"Colique hépatique (lithiase vésiculaire non compliquée)",m:"colique hépatique lithiase vésiculaire calcul vésicule biliaire douleur hypochondre droit phloroglucinol",p:"a",c:"Gastro",
 av:["Colique hépatique = douleur < 6 h, sans fièvre, bilan hépatique et lipase normaux, Murphy négatif après la crise","Cholécystite (fièvre, Murphy, échographie), angiocholite (triade de Charcot), pancréatite biliaire (lipase)","SCA inférieur (ECG), ulcère, pyélonéphrite droite"],
 ns:["Fièvre, Murphy positif, paroi vésiculaire épaissie","Bilan hépatique perturbé, lipase élevée","Douleur > 6 h ou persistante"],
 rx:["Phloroglucinol 80 mg lyophilisat oral : 2 lyophilisats à laisser fondre sous la langue au moment de la douleur, à renouveler si besoin, sans dépasser 6 par jour",PA,"Kétoprofène LP 100 mg : 1 comprimé matin et soir au milieu du repas pendant 3 jours si pas de contre-indication","Échographie abdominale (vésicule et voies biliaires) si non faite aux urgences","Consultation de chirurgie digestive pour discuter une cholécystectomie"],
 po:["AINS efficaces dans la colique biliaire (et réduisent le risque de cholécystite) si pas de CI","Phloroglucinol : max 6 lyophilisats/j (RCP)","Opioïdes si besoin : tramadol","Repas moins gras ; pas de régime strict prouvé"],
 su:["Chirurgien digestif sous quelques semaines : cholécystectomie recommandée après une colique hépatique symptomatique","Médecin traitant avec le résultat de l'échographie"],
 rc:"fièvre ou frissons, jaunisse (yeux jaunes), urines foncées, douleur qui dure plus de 6 heures ou qui revient, vomissements",
 src:["SFCD-SNFGE : lithiase biliaire","HAS 2007 Lithiase biliaire : quand opérer","RCP phloroglucinol"],f:["ch_cholecystite","ch_cholangite","ch_pancreatite"]});
})();
(function(){
"use strict";
const {PA,PA3,IBU,PEDPARA,PEDIBU,S_PARA,S_ATB,PO_PARA,PO_PEDPARA,PO_PEDIBU}=window.ORDO_C;const L=window.ORDO_L;

/* ===================== NEURO ===================== */
L.push({id:"migr",t:"Crise migraineuse",m:"migraine céphalée crise AINS triptan sumatriptan métoclopramide",p:"a",c:"Neuro",
 av:["Céphalée inhabituelle = drapeaux rouges (fiche nm_cephalee_grave) : brutale en coup de tonnerre, fièvre, déficit, confusion, > 50 ans, grossesse ou post-partum, cancer, immunodépression","Aura atypique ou prolongée (> 1 h), déficit moteur : AVC, AIT","HSA, thrombophlébite cérébrale, dissection, SVCR, intoxication au CO","Migraineux connu : « comme d'habitude » ? sinon même démarche"],
 ns:["Drapeau rouge non exploré","Céphalée non soulagée malgré le traitement aux urgences","État de mal migraineux (> 72 h)"],
 v:[{n:"AINS + antiémétique",rx:["Ibuprofène 400 mg : 1 comprimé dès le début de la crise, à renouveler 8 heures plus tard si besoin, sans dépasser 3 comprimés par jour","Métoclopramide 10 mg : 1 comprimé si nausées, jusqu'à 3 fois par jour, pendant 5 jours au plus","Repos au calme et dans l'obscurité, hydratation"]},
  {n:"Triptan (échec des AINS)",rx:["Sumatriptan 50 mg : 1 comprimé dès le début de la céphalée ; 2e comprimé possible si la céphalée revient, au moins 2 heures après le premier, sans dépasser 6 comprimés par 24 heures ; pas de 2e comprimé si le 1er n'a pas soulagé","Ibuprofène 400 mg : 1 comprimé dès le début de la crise, à renouveler 8 heures plus tard si besoin, sans dépasser 3 comprimés par jour","Métoclopramide 10 mg : 1 comprimé si nausées, jusqu'à 3 fois par jour, pendant 5 jours au plus"]},
  {n:"AINS contre-indiqués",rx:["Paracétamol 1 g : 1 comprimé dès le début de la crise, à renouveler 6 heures plus tard si besoin, sans dépasser 4 g par jour","Métoclopramide 10 mg : 1 comprimé si nausées, jusqu'à 3 fois par jour, pendant 5 jours au plus","Repos au calme et dans l'obscurité, hydratation"]}],
 po:["1re intention : AINS (ibuprofène 400 mg, kétoprofène 100 mg, naproxène 500 mg) ou aspirine 900 mg + métoclopramide (SFEMC 2021, fiche nm_cephalee_grave)","Sumatriptan : 50 à 100 mg, max 300 mg/24 h (RCP) ; CI : coronaropathie, AVC/AIT, artériopathie, HTA non contrôlée, association à l'ergotamine ; non recommandé > 65 ans","Métoclopramide : 10 mg max 3/j, 5 jours max ; syndrome extrapyramidal (ANSM 2014)","Pas d'opioïde (abus médicamenteux, rebond) ; limiter les traitements de crise à < 8-10 jours par mois"],
 su:["Médecin traitant ou neurologue : agenda des crises, traitement de fond si ≥ 4 crises par mois ou retentissement"],
 rc:"maux de tête brutaux et violents, différents de d'habitude, fièvre, raideur de nuque, faiblesse ou engourdissement d'un côté, troubles de la parole ou de la vision qui durent, confusion",
 at:"1 jour en général",
 src:["SFEMC 2021 Recommandations migraine de l'adulte","RCP sumatriptan ; ANSM 2014 métoclopramide"],f:["nm_cephalee_grave","hsa"]});

L.push({id:"ceph_t",t:"Céphalée de tension",m:"céphalée de tension mal de tête stress paracétamol",p:"a",c:"Neuro",
 av:["Drapeaux rouges (fiche nm_cephalee_grave) ; intoxication au CO (plusieurs personnes du foyer)","Abus médicamenteux : antalgiques ≥ 15 jours par mois (paracétamol, AINS) ou ≥ 10 jours (triptans, opioïdes)","Glaucome aigu (œil rouge, vision floue), sinusite, Horton (> 50 ans, VS, artère temporale)"],
 ns:["Drapeau rouge non exploré"],
 rx:["Paracétamol 1 g : 1 comprimé si céphalée, à renouveler 6 heures plus tard si besoin, sans dépasser 3 g par jour, au plus 2 à 3 jours par semaine","Ibuprofène 400 mg : 1 comprimé si le paracétamol ne suffit pas, sans dépasser 3 comprimés par jour, au plus 2 à 3 jours par semaine"],
 po:["Paracétamol ou AINS ponctuels ; limiter la fréquence (céphalée par abus médicamenteux)","Traitement de fond (amitriptyline) : médecin traitant si céphalée chronique","Pas d'opioïde, pas de benzodiazépine"],
 su:["Médecin traitant : agenda des céphalées, facteurs (sommeil, stress, posture)"],
 rc:"maux de tête brutaux ou très différents de d'habitude, fièvre, raideur de nuque, faiblesse d'un côté, troubles de la vue ou de la parole, plusieurs personnes du foyer avec maux de tête (monoxyde de carbone)",
 src:["SFEMC : céphalée de tension","International Headache Society ICHD-3"],f:["nm_cephalee_grave","nm_tox_co"]});

L.push({id:"vppb",t:"Vertige périphérique (VPPB, névrite vestibulaire)",m:"vertige VPPB névrite vestibulaire Dix-Hallpike manœuvre HINTS",p:"a",c:"Neuro",
 av:["HINTS central ou un seul signe central = AVC (fiche nm_vertige) : il ne s'applique qu'au syndrome vestibulaire aigu avec nystagmus","Déficit, dysarthrie, diplopie, ataxie, céphalée ou cervicalgie brutale (dissection), impossibilité de marcher","Malaise non vestibulaire (sensation d'ébriété, hypotension, trouble du rythme, hypoglycémie)","Surdité brutale associée : ORL en urgence"],
 ns:["Doute sur une cause centrale","Marche impossible","Vomissements incoercibles"],
 v:[{n:"VPPB (manœuvre faite)",rx:["Pas de traitement médicamenteux du vertige nécessaire après la manœuvre","Métopimazine 7,5 mg : 1 comprimé si nausées, jusqu'à 3 fois par jour, pendant 2 jours","Se lever et bouger normalement ; pas de port de minerve"]},
  {n:"Névrite vestibulaire",rx:["Métopimazine 7,5 mg : 1 comprimé si nausées ou vertige, jusqu'à 3 fois par jour, pendant 3 jours au plus","Kinésithérapie vestibulaire : 10 séances de rééducation vestibulaire, à débuter dès que possible","Se lever et marcher le plus tôt possible, même si le vertige persiste un peu"]}],
 po:["VPPB : manœuvre libératoire (Epley pour le canal postérieur), pas de médicament (bétahistine, acétylleucine : pas d'efficacité démontrée)","Névrite : antiémétique ou antivertigineux le moins longtemps possible (≤ 3 jours : retarde la compensation) ; rééducation précoce ; corticoïdes discutés, sans consensus","Pas de benzodiazépine prolongée"],
 su:["Médecin traitant ou ORL à 1-2 semaines si vertige persistant ou récidivant","Kinésithérapeute vestibulaire pour les récidives de VPPB"],
 rc:"faiblesse ou engourdissement d'un côté, troubles de la parole, vision double, impossibilité de marcher, maux de tête ou douleur du cou brutaux, baisse brutale de l'audition",
 src:["SFORL 2017 VPPB","Fiche nm_vertige (HINTS)"],f:["nm_vertige","avc"]});

L.push({id:"pfp",t:"Paralysie faciale périphérique a frigore",m:"paralysie faciale Bell a frigore prednisolone protection oculaire",p:"a",c:"Neuro",
 av:["Central ou périphérique : front respecté = central = filière AVC (fiche neuropsy_pfp)","Ramsay Hunt (vésicules du conduit auditif) : antiviral associé","Lyme (zone d'endémie, piqûre de tique), otite, parotide, traumatisme, bilatérale (Guillain-Barré, sarcoïdose)","Diabète : surveiller la glycémie sous corticoïdes"],
 ns:["Doute sur une cause centrale","Paralysie bilatérale ou autres nerfs crâniens atteints"],
 rx:[{wb:[[40,45,"Prednisolone 20 mg : 2 comprimés le matin (40 mg) pendant 10 jours"],[45,55,"Prednisolone 20 mg : 2 comprimés et demi le matin (50 mg) pendant 10 jours"],[55,251,"Prednisolone 20 mg : 3 comprimés le matin (60 mg) pendant 10 jours"]],lbl:"Saisir le poids réel (prednisolone 1 mg/kg/j, max 60 mg)"},"Larmes artificielles ou gel ophtalmique sans conservateur : 1 goutte toutes les 2 heures dans la journée","Gel ophtalmique et occlusion de la paupière la nuit par pansement adhésif (sans contact avec la cornée), pendant toute la durée de la fermeture incomplète de l'œil","Contrôle de la glycémie si diabétique"],
 po:["Prednisolone 1 mg/kg/j (max 60 mg) 7 à 10 jours, dans les 72 h (fiche neuropsy_pfp) ; forme sévère : 2 mg/kg/j sur avis senior","Valaciclovir 1 g × 3/j 7 jours seulement si Ramsay Hunt ou forme sévère vue < 72 h, toujours avec le corticoïde","Protection oculaire pour tous"],
 su:["Consultation ORL ou neurologique à 1 mois ; IRM si forme atypique ou absence de récupération à 3 mois","Kinésithérapie faciale si récupération lente"],
 rc:"faiblesse d'un bras ou d'une jambe, trouble de la parole, œil rouge ou douloureux, baisse de vision, atteinte de l'autre côté du visage, fièvre, vésicules dans l'oreille",
 src:["Fiche neuropsy_pfp de l'appli","AAO-HNS 2013 Clinical practice guideline: Bell's palsy"],f:["neuropsy_pfp"]});

/* ===================== CARDIO-VASCULAIRE ===================== */
const APX="Apixaban 5 mg : 2 comprimés matin et soir pendant 7 jours, puis 1 comprimé matin et soir";
L.push({id:"tvpo",t:"TVP proximale ambulatoire",m:"TVP thrombose veineuse profonde phlébite proximale apixaban rivaroxaban AOD",p:"a",c:"Cardio-vasc",
 av:["Signes d'embolie pulmonaire (dyspnée, douleur thoracique, tachycardie, syncope) : ordonnance « EP à bas risque » ou hospitalisation","Contre-indication aux AOD : grossesse, allaitement, DFG < 30 (apixaban : prudence 15-29), syndrome des antiphospholipides, interactions (inducteurs ou inhibiteurs puissants du CYP3A4/P-gp), cancer digestif ou urologique actif (avis)","Risque hémorragique, chute, thrombopénie, poids < 50 kg ou > 120 kg","Phlegmatia, TVP iliocave étendue : avis vasculaire"],
 ns:["Phlegmatia cerulea, TVP iliocave","Saignement actif ou risque hémorragique élevé","Insuffisance rénale sévère, impossibilité de suivi"],
 v:[{n:"Apixaban",rx:[APX+" pendant au moins 3 mois","Bas de contention veineuse classe 3 (20-36 mmHg) si gêne, dès que la douleur le permet","Consultation médecin traitant à 1 semaine","Consultation de médecine vasculaire à 3 mois (durée du traitement)"]},
  {n:"Rivaroxaban",rx:["Rivaroxaban 15 mg : 1 comprimé matin et soir au cours du repas pendant 21 jours, puis rivaroxaban 20 mg : 1 comprimé par jour au cours du repas pendant au moins 3 mois","Bas de contention veineuse classe 3 (20-36 mmHg) si gêne, dès que la douleur le permet","Consultation médecin traitant à 1 semaine","Consultation de médecine vasculaire à 3 mois (durée du traitement)"]}],
 po:["Apixaban 10 mg × 2/j 7 jours puis 5 mg × 2/j ; rivaroxaban 15 mg × 2/j 21 jours puis 20 mg/j au repas (RCP, fiche tvp)","Durée : 3 mois si facteur déclenchant transitoire majeur ; ≥ 6 mois et discussion au long cours si non provoquée ou cancer","AOD CI : grossesse, allaitement, valve mécanique, SAPL triple positif ; prudence DFG 15-29 ; interactions : rifampicine, carbamazépine, antirétroviraux boostés, azolés","HBPM si grossesse, cancer (avis), DFG < 30 ou AOD impossible","Pas d'AINS ni d'aspirine associés sauf indication"],
 su:["Médecin traitant à 1 semaine : tolérance, observance, NFS-créatinine","Médecine vasculaire à 3 mois : durée, bilan étiologique (cancer selon l'examen, thrombophilie non systématique)"],
 rc:"essoufflement, douleur thoracique, malaise, crachats de sang, saignement important, selles noires, urines rouges, maux de tête brutaux",
 src:["SPLF-SFMV-SFC 2019 Recommandations de bonne pratique : prise en charge de la MTEV","RCP apixaban, rivaroxaban"],f:["tvp","s:wellstvp"]});

L.push({id:"tvpd",t:"TVP distale (sous-poplitée) symptomatique",m:"TVP distale surale musculaire sous-poplitée mollet anticoagulation 6 semaines",p:"a",c:"Cardio-vasc",
 av:["Écho-doppler : TVP distale (tibiales, fibulaires, musculaires) sans extension poplitée","Facteur de risque d'extension : cancer, antécédent de MTEV, thrombus étendu, symptômes importants","Kyste poplité rompu, hématome musculaire, déchirure (tennis leg)"],
 ns:["Extension proximale (ordonnance TVP proximale)","Risque hémorragique élevé"],
 rx:[APX+" pour une durée totale de 6 semaines","Bas de contention veineuse classe 3 (20-36 mmHg) si gêne","Consultation médecin traitant à 1 semaine"],
 po:["TVP distale symptomatique : anticoagulation à dose curative 6 semaines (recommandations françaises 2019)","Même schéma d'AOD que la TVP proximale ; mêmes CI","Alternative si risque hémorragique : surveillance par écho-doppler à 7 jours (avis)"],
 su:["Médecin traitant à 1 semaine","Écho-doppler de contrôle si aggravation des symptômes"],
 rc:"essoufflement, douleur thoracique, malaise, crachats de sang, saignement, jambe qui gonfle davantage",
 src:["SPLF-SFMV-SFC 2019 Prise en charge de la MTEV (TVP distale)","RCP apixaban"],f:["tvp"]});

L.push({id:"ep",t:"Embolie pulmonaire à bas risque : sortie",m:"embolie pulmonaire EP ambulatoire HESTIA sPESI apixaban sortie",p:"a",c:"Cardio-vasc",
 av:["Sortie seulement si sPESI = 0 ou critères HESTIA tous négatifs : stable (PAS ≥ 100, FC < 110), SpO2 ≥ 90 % en air, pas de douleur nécessitant des opioïdes IV, pas de saignement, DFG ≥ 30, pas de grossesse, pas d'insuffisance hépatique, pas de raison sociale","VD dilaté ou troponine élevée = risque intermédiaire : hospitalisation","Contre-indications aux AOD (comme pour la TVP)"],
 ns:["sPESI ≥ 1 ou un critère HESTIA positif","Dysfonction du VD ou troponine élevée","Isolement, impossibilité de suivi"],
 rx:[APX+" pendant au moins 3 mois","Consultation médecin traitant à 1 semaine","Consultation de pneumologie ou de médecine vasculaire à 3 mois (durée du traitement, essoufflement résiduel)"],
 po:["Apixaban 10 mg × 2/j 7 jours puis 5 mg × 2/j ; ou rivaroxaban 15 mg × 2/j 21 jours puis 20 mg/j (RCP, fiche ep)","Durée ≥ 3 mois ; au long cours si EP non provoquée (avis spécialisé)","HBPM si grossesse ou cancer (avis)"],
 su:["Médecin traitant à 1 semaine","Pneumologue ou médecin vasculaire à 3 mois ; échographie cardiaque si dyspnée persistante (HTP thromboembolique)"],
 rc:"essoufflement qui augmente, douleur thoracique, malaise ou perte de connaissance, crachats de sang, saignement important, selles noires",
 src:["ESC 2019 Embolie pulmonaire (HESTIA, sPESI)","SPLF-SFMV-SFC 2019 MTEV","RCP apixaban"],f:["ep","s:wellsep","s:geneve"]});

L.push({id:"fa",t:"FA de découverte récente : sortie",m:"fibrillation atriale FA ACFA anticoagulation apixaban bisoprolol contrôle fréquence CHA2DS2-VA",p:"a",c:"Cardio-vasc",
 av:["Cause à traiter : sepsis, EP, hyperthyroïdie, hypokaliémie, alcool, SCA, insuffisance cardiaque (fiche fa)","Instabilité, insuffisance cardiaque, pré-excitation (WPW), FC non contrôlée : hospitalisation","CHA2DS2-VA (onglet Scores) ≥ 2 : anticoagulation recommandée ; = 1 : à discuter ; HAS-BLED pour le risque hémorragique","Valve mécanique ou rétrécissement mitral : AVK, pas d'AOD"],
 ns:["Instabilité, insuffisance cardiaque, SCA","FC de repos > 110/min malgré le traitement","Pré-excitation, syncope"],
 v:[{n:"Apixaban 5 mg + bisoprolol",rx:["Apixaban 5 mg : 1 comprimé matin et soir, au long cours","Bisoprolol 2,5 mg : 1 comprimé le matin (objectif : fréquence cardiaque de repos < 110/min)","Consultation de cardiologie dans les 2 à 4 semaines avec échocardiographie","Bilan sanguin : NFS, créatinine, TSH, kaliémie si non faits aux urgences"]},
  {n:"Apixaban 2,5 mg (2 critères ou DFG 15-29)",rx:["Apixaban 2,5 mg : 1 comprimé matin et soir, au long cours","Bisoprolol 2,5 mg : 1 comprimé le matin (objectif : fréquence cardiaque de repos < 110/min)","Consultation de cardiologie dans les 2 à 4 semaines avec échocardiographie","Bilan sanguin : NFS, créatinine, TSH, kaliémie si non faits aux urgences"]},
  {n:"Sans anticoagulant (CHA2DS2-VA 0)",rx:["Bisoprolol 2,5 mg : 1 comprimé le matin (objectif : fréquence cardiaque de repos < 110/min)","Consultation de cardiologie dans les 2 à 4 semaines avec échocardiographie","Bilan sanguin : NFS, créatinine, TSH, kaliémie si non faits aux urgences"]}],
 po:["Apixaban FA : 5 mg × 2/j ; 2,5 mg × 2/j si au moins 2 critères parmi âge ≥ 80 ans, poids ≤ 60 kg, créatinine ≥ 133 µmol/L, ou si DFG 15-29 (RCP)","Rivaroxaban FA : 20 mg/j au repas (15 mg si DFG 15-49)","ESC 2024 : CHA2DS2-VA ≥ 2 anticoagulation recommandée, = 1 à considérer ; cardioversion programmée : anticoagulation ≥ 3 semaines avant et 4 semaines après","Bisoprolol : débuter à 1,25-2,5 mg et titrer ; CI : BAV 2-3 sans pacemaker, bradycardie < 50, asthme sévère, insuffisance cardiaque décompensée ; utilisation dans la FA conforme à l'ESC (indication hors libellé exact de certains RCP)","Diltiazem ou vérapamil si bêtabloquant CI et FEVG > 40 %"],
 su:["Cardiologue sous 2 à 4 semaines : échocardiographie, stratégie rythme ou fréquence","Médecin traitant à 1 semaine : FC, tolérance, créatinine"],
 rc:"palpitations rapides qui ne cèdent pas, malaise ou perte de connaissance, essoufflement, douleur thoracique, faiblesse ou engourdissement d'un côté, troubles de la parole, saignement important",
 src:["ESC 2024 Fibrillation atriale (CHA2DS2-VA)","RCP apixaban (critères de réduction de dose), bisoprolol","Fiche fa de l'appli"],f:["fa","s:cha","s:hasbled"]});

L.push({id:"hta",t:"Poussée hypertensive sans urgence",m:"HTA hypertension poussée hypertensive automesure amlodipine sans souffrance d'organe",p:"a",c:"Cardio-vasc",
 av:["Souffrance d'organe = urgence hypertensive (fiche cardio_hta) : douleur thoracique, OAP, déficit, confusion, céphalée intense, troubles visuels, insuffisance rénale, grossesse (pré-éclampsie)","Facteur déclenchant : douleur, anxiété, globe, sevrage, arrêt du traitement, AINS, vasoconstricteurs, cocaïne","Mesure contrôlée au repos, brassard adapté, aux 2 bras"],
 ns:["Toute souffrance d'organe","Grossesse ou post-partum avec PA ≥ 160/110 ou signes de pré-éclampsie"],
 v:[{n:"Sans traitement nouveau",rx:["Automesure tensionnelle pendant 3 jours avant la consultation : 3 mesures le matin et 3 le soir, assis, au calme, noter les chiffres","Consultation médecin traitant dans les 7 jours avec le relevé","Poursuivre le traitement habituel sans l'arrêter"]},
  {n:"PA ≥ 180/110 persistante, non traitée",rx:["Amlodipine 5 mg : 1 comprimé par jour","Automesure tensionnelle pendant 3 jours avant la consultation : 3 mesures le matin et 3 le soir, assis, au calme, noter les chiffres","Consultation médecin traitant dans les 7 jours avec le relevé"]}],
 po:["Pas de baisse rapide de la PA sans souffrance d'organe ; pas de nifédipine sublinguale (fiche cardio_hta)","PA sévère asymptomatique persistante : instaurer ou intensifier un traitement oral et revoir sous quelques jours (ESC 2024) ; amlodipine 5 mg/j (œdèmes des chevilles) ; IEC/ARA2 à éviter sans créatinine et kaliémie","Rechercher une cause médicamenteuse (AINS, corticoïdes, vasoconstricteurs nasaux)","Amlodipine : baisse progressive par voie orale et suivi rapproché, conforme au document ESC Council on Hypertension 2019 et à Manolis et al., Eur J Intern Med 2024 (pas de reco SFMU chiffrée)"],
 su:["Médecin traitant sous 7 jours : relevé d'automesure, bilan (créatinine, kaliémie, bandelette, ECG)","MAPA si doute"],
 rc:"maux de tête intenses, troubles de la vue, douleur thoracique, essoufflement, faiblesse ou engourdissement d'un côté, troubles de la parole, confusion",
 src:["ESC 2024 Hypertension artérielle","SFHTA : automesure (règle des 3)","Fiche cardio_hta"],f:["cardio_hta"]});

L.push({id:"hypog",t:"Hypoglycémie traitée : sortie (diabétique sous insuline)",m:"hypoglycémie insuline resucrage glucagon diabète sortie",p:"a",c:"Cardio-vasc",
 av:["Sulfamide hypoglycémiant ou glinide : risque de récidive prolongée = hospitalisation (≥ 24 h) (fiche hypog)","Insuline lente en excès, intoxication volontaire, cause non expliquée, insuffisance rénale ou hépatique","Alcool, dénutrition : thiamine, surveillance","Patient seul la nuit"],
 ns:["Sulfamide ou glinide","Insuline lente en surdosage, intoxication volontaire","Récidive aux urgences, cause non trouvée","Patient seul sans possibilité de surveillance"],
 rx:["Glucagon 1 mg, kit d'injection (ou glucagon nasal 3 mg) : 1 dose en cas d'hypoglycémie avec malaise ou perte de connaissance, par l'entourage, puis appeler le 15","Glycémies capillaires avant chaque repas, au coucher et en cas de malaise pendant 72 heures","Resucrage en cas de glycémie < 0,70 g/L : 15 g de sucre (3 morceaux ou 1 verre de jus de fruit), contrôle à 15 minutes, puis collation","Consultation médecin traitant ou diabétologue sous 7 jours pour adapter les doses d'insuline","Pas de conduite automobile tant que l'équilibre n'est pas vérifié"],
 po:["Glucagon : 1 mg IM/SC (0,5 mg si < 25 kg) ou nasal 3 mg (RCP)","Adapter la dose d'insuline en cause (souvent − 10 à 20 %) avec le diabétologue","Hypoglycémies répétées non ressenties : capteur de glucose en continu (diabétologue)"],
 su:["Diabétologue ou médecin traitant sous 7 jours avec le carnet de glycémies","Courrier au médecin traitant : cause, dose d'insuline"],
 rc:"nouveau malaise, sueurs, tremblements ou confusion non corrigés par le sucre, glycémie basse qui revient, perte de connaissance (l'entourage injecte le glucagon et appelle le 15)",
 src:["SFD 2023 Hypoglycémie du patient diabétique","RCP glucagon","Fiche hypog"],f:["hypog"]});

/* ===================== ALLERGO ===================== */
L.push({id:"anaph",t:"Sortie après anaphylaxie (adulte)",m:"anaphylaxie choc anaphylactique adrénaline stylo auto-injectable Anapen Jext EpiPen allergologue éviction",p:"a",c:"Allergo",
 av:["Surveillance ≥ 6 h après résolution, 12-24 h si atteinte respiratoire ou cardiovasculaire sévère, réaction biphasique, asthme (fiche ana)","Tryptase prélevée (dans les 2 h puis à distance)","Angioedème bradykinique (IEC, sans urticaire) : pas d'adrénaline efficace, autre traitement (fiche pd_angioedeme)","Bêtabloquant ou IEC : risque de forme sévère"],
 ns:["Surveillance minimale non atteinte","Symptômes persistants ou réaction biphasique","Asthme sévère instable"],
 rx:["Adrénaline auto-injectable 0,3 mg (Anapen, EpiPen ou Jext) : 2 stylos ; en cas de gêne respiratoire, gonflement de la gorge, malaise ou vomissements répétés après contact avec l'allergène : injecter dans le muscle de la cuisse, même à travers les vêtements, appeler le 15, s'allonger (assis si gêne respiratoire) ; 2e stylo 5 à 15 minutes plus tard si pas d'amélioration","Desloratadine 5 mg : 1 comprimé par jour pendant 3 jours","Consultation allergologique à programmer","Éviction de l'allergène suspecté"],
 po:["Adrénaline auto-injectable : 0,3 mg au-delà de 30 kg ; 2 stylos sur soi, 2e injection 5 à 15 min après si pas d'amélioration (RCP Jext, Anapen, EpiPen)","Éducation : quand et comment injecter, stylo factice ; vérifier la date de péremption","Corticoïdes et antihistaminiques : 2e ligne, ne préviennent pas la réaction biphasique","Bêtabloquant : à discuter avec le cardiologue"],
 su:["Allergologue sous 4 à 6 semaines (tests, désensibilisation si venin)","Médecin traitant : ordonnance de renouvellement des stylos, plan d'action écrit"],
 rc:"gonflement du visage ou de la gorge, gêne respiratoire, malaise : injecter l'adrénaline et appeler le 15",
 src:["SFMU-SFA 2016 Anaphylaxie (RFE)","EAACI 2021 Anaphylaxis guidelines","RCP Jext, Anapen, EpiPen (0,3 mg > 30 kg)"],f:["ana"]});

L.push({id:"anaph_e",t:"Sortie après anaphylaxie (enfant)",m:"anaphylaxie enfant allergie alimentaire adrénaline stylo 0,15 mg PAI",p:"e",c:"Allergo",
 av:["Même surveillance que l'adulte (≥ 6 h, plus si respiratoire)","Asthme associé : facteur de gravité","Allergie alimentaire : liste écrite des aliments à éviter, PAI à l'école"],
 ns:["Surveillance non atteinte, symptômes persistants","Poids < 15 kg sans avis allergopédiatrique"],
 rx:[{wb:[[15,30,"Adrénaline auto-injectable 0,15 mg (Anapen, EpiPen ou Jext) : 2 stylos ; en cas de gêne respiratoire, gonflement de la gorge, malaise ou vomissements répétés après contact avec l'allergène : injecter dans le muscle de la cuisse, même à travers les vêtements, appeler le 15, allonger l'enfant (assis s'il respire mal) ; 2e stylo 5 à 15 minutes plus tard si pas d'amélioration"],[30,101,"Adrénaline auto-injectable 0,3 mg (Anapen, EpiPen ou Jext) : 2 stylos ; en cas de gêne respiratoire, gonflement de la gorge, malaise ou vomissements répétés après contact avec l'allergène : injecter dans le muscle de la cuisse, même à travers les vêtements, appeler le 15, allonger l'enfant (assis s'il respire mal) ; 2e stylo 5 à 15 minutes plus tard si pas d'amélioration"]],none:"Moins de 15 kg : pas de stylo selon le RCP ; stylo 0,15 mg hors AMM possible dès 7,5 kg (EAACI 2021) : avis allergopédiatrique avant la sortie",lbl:"Saisir le poids réel (stylo 0,15 mg de 15 à 30 kg, 0,3 mg à partir de 30 kg : RCP)"},{age:{"1-5":"Desloratadine 0,5 mg/mL solution buvable : 2,5 mL (1,25 mg) 1 fois par jour pendant 3 jours","6-11":"Desloratadine 0,5 mg/mL solution buvable : 5 mL (2,5 mg) 1 fois par jour pendant 3 jours","12+":"Desloratadine 5 mg : 1 comprimé par jour pendant 3 jours"},lbl:"Choisir l'âge de l'enfant (antihistaminique selon l'âge, RCP)"},"Consultation d'allergologie pédiatrique à programmer","Éviction de l'allergène suspecté ; projet d'accueil individualisé (PAI) à l'école"],
 po:["Stylo : 0,15 mg de 15 à 30 kg, 0,3 mg à partir de 30 kg (RCP Jext, EpiPen, Anapen : choix prudent retenu par défaut) ; l'EAACI 2021 propose 0,15 mg de 7,5 à 25 kg et 0,3 mg au-delà de 25 kg (hors AMM de 7,5 à 15 kg et de 25 à 30 kg, à noter dans le dossier) ; 2 stylos, 2e injection 5 à 15 min après si pas d'amélioration","Desloratadine : 1-5 ans 1,25 mg/j ; 6-11 ans 2,5 mg/j ; ≥ 12 ans 5 mg/j (RCP)","Éducation des parents et de l'école, stylo factice"],
 su:["Allergopédiatre sous 4 à 6 semaines","Médecin traitant : PAI, renouvellement des stylos selon le poids"],
 rc:"gonflement du visage ou de la gorge, gêne respiratoire, toux qui ne s'arrête pas, malaise, vomissements répétés : injecter l'adrénaline et appeler le 15",
 src:["RCP Jext, EpiPen, Anapen 150 et 300 µg (15-30 kg / ≥ 30 kg)","EAACI 2021 Anaphylaxis","SFMU-SFA 2016 Anaphylaxie"],f:["ana"]});

L.push({id:"urtic",t:"Urticaire aiguë (adulte)",m:"urticaire plaques démangeaisons allergie antihistaminique desloratadine",p:"a",c:"Allergo",
 av:["Anaphylaxie : atteinte respiratoire, digestive ou tensionnelle = adrénaline IM (fiche ana)","Angioedème sans urticaire sous IEC : bradykinique (fiche pd_angioedeme)","Vascularite urticarienne (lésions > 24 h, purpuriques), toxidermie grave (muqueuses, bulles, fièvre : fiche pd_lyell_dress)","Médicament suspect à arrêter (AINS, antibiotique)"],
 ns:["Signe d'anaphylaxie","Angioedème de la langue ou du larynx","Atteinte muqueuse ou bulleuse"],
 rx:["Desloratadine 5 mg : 1 comprimé par jour pendant 7 jours","Arrêt du médicament suspecté, noté comme allergie probable jusqu'à l'avis allergologique"],
 po:["Antihistaminique H1 de 2e génération à la dose de l'AMM (desloratadine 5 mg/j, cétirizine 10 mg/j) ; augmentation jusqu'à 4 fois la dose : hors AMM, sur avis (urticaire chronique)","Corticoïdes oraux : pas systématiques (fiche pd_urticaire)","Pas d'antihistaminique sédatif chez le conducteur ou le sujet âgé"],
 su:["Médecin traitant si urticaire > 6 semaines (chronique)","Allergologue si médicament ou aliment suspecté"],
 rc:"gonflement des lèvres, de la langue ou de la gorge, difficulté à respirer ou à avaler, voix modifiée, malaise : appeler le 15",
 src:["SFD Urticaire","Fiche pd_urticaire","RCP desloratadine"],f:["pd_urticaire","ana"]});

L.push({id:"urtic_e",t:"Urticaire aiguë de l'enfant",m:"urticaire enfant allergie antihistaminique desloratadine sirop solution buvable",p:"e",c:"Allergo",
 av:["Anaphylaxie (fiche ana) ; maladie sérique-like après amoxicilline (fièvre, arthralgies, plaques violacées)","Érythème polymorphe (cocardes fixes), vascularite, purpura : autre démarche","Cause virale très fréquente chez l'enfant"],
 ns:["Signe d'anaphylaxie","Purpura, fièvre élevée avec atteinte de l'état général"],
 rx:[{age:{"1-5":"Desloratadine 0,5 mg/mL solution buvable : 2,5 mL (1,25 mg) 1 fois par jour pendant 7 jours","6-11":"Desloratadine 0,5 mg/mL solution buvable : 5 mL (2,5 mg) 1 fois par jour pendant 7 jours","12+":"Desloratadine 5 mg : 1 comprimé par jour pendant 7 jours"},no:"Avant 1 an : pas d'antihistaminique sans avis pédiatrique",lbl:"Choisir l'âge de l'enfant (antihistaminique selon l'âge, RCP)"}],
 po:["Desloratadine : 1-5 ans 1,25 mg/j ; 6-11 ans 2,5 mg/j ; ≥ 12 ans 5 mg/j ; pas avant 1 an (RCP)","Alternative : cétirizine dès 2 ans (2-5 ans 2,5 mg × 2/j ; 6-11 ans 5 mg × 2/j) (RCP)","Pas de corticoïde systématique"],
 su:["Médecin traitant si urticaire > 6 semaines ; allergologue si aliment ou médicament suspect"],
 rc:"gonflement des lèvres ou de la langue, difficulté à respirer ou à avaler, toux persistante, vomissements, malaise : appeler le 15",
 src:["RCP desloratadine 0,5 mg/mL, cétirizine","Fiche pd_urticaire"],f:["pd_urticaire"]});

/* ===================== GYNÉCO-OBSTÉTRIQUE ===================== */
L.push({id:"ceu",t:"Contraception d'urgence",m:"contraception d'urgence pilule du lendemain lévonorgestrel ulipristal ellaOne norlevo",p:"a",c:"Gynéco",
 av:["Délai depuis le rapport : lévonorgestrel ≤ 72 h, ulipristal ≤ 120 h ; DIU au cuivre ≤ 5 jours (le plus efficace)","Agression sexuelle : prise en charge spécifique (fiche ml_agression_sexuelle), TPE (ordonnance AES)","Grossesse déjà en cours (retard de règles) : β-hCG","IMC > 30 ou poids > 85 kg : lévonorgestrel moins efficace, préférer ulipristal ou DIU ; inducteurs enzymatiques : DIU ou lévonorgestrel 3 mg"],
 ns:[],
 v:[{n:"Ulipristal (≤ 120 h)",rx:["Ulipristal acétate 30 mg : 1 comprimé le plus tôt possible","Préservatif jusqu'aux règles suivantes ; reprendre la contraception hormonale habituelle 5 jours après l'ulipristal, pas avant","Test de grossesse si retard de règles de plus de 5 à 7 jours"]},
  {n:"Lévonorgestrel (≤ 72 h)",rx:["Lévonorgestrel 1,5 mg : 1 comprimé le plus tôt possible","Préservatif jusqu'aux règles suivantes ; poursuivre la contraception habituelle","Test de grossesse si retard de règles de plus de 5 à 7 jours"]}],
 po:["Ulipristal 30 mg jusqu'à 120 h ; lévonorgestrel 1,5 mg jusqu'à 72 h (efficacité décroissante avec le délai) (HAS 2013-2021)","Vomissement dans les 3 h : reprendre une dose","Ulipristal : efficacité réduite si progestatif pris dans les 7 jours avant ou les 5 jours après","Gratuite en pharmacie sans ordonnance pour toutes (depuis 2023)","Dépistage IST (Chlamydia) à proposer"],
 su:["Médecin traitant, sage-femme, centre de santé sexuelle : contraception au long cours, dépistage des IST"],
 rc:"douleur du bas-ventre, saignement inhabituel, malaise, retard de règles",
 src:["HAS 2013 (actualisée 2021) Contraception d'urgence","RCP ulipristal 30 mg, lévonorgestrel 1,5 mg"],f:["ml_agression_sexuelle","ih_aes"]});

L.push({id:"myco",t:"Mycose vaginale (candidose vulvo-vaginale)",m:"mycose vaginale candidose vulvovaginite pertes prurit éconazole fluconazole",p:"ag",c:"Gynéco",
 av:["Pertes blanches épaisses, prurit, brûlures ; pas de fièvre ni de douleur pelvienne","Infection génitale haute : fièvre, douleur pelvienne, douleur à la mobilisation utérine (fiche gy_igh)","IST (trichomonas, chlamydia, gonocoque) : pertes malodorantes, partenaire symptomatique","Vaginose bactérienne : odeur de poisson, pertes grises"],
 ns:["Fièvre ou douleur pelvienne"],
 v:[{n:"Local (grossesse possible)",rx:["Éconazole 150 mg ovule à libération prolongée : 1 ovule au coucher, au fond du vagin, en dose unique","Éconazole 1 % crème : 1 application matin et soir sur la vulve pendant 7 jours","Toilette à l'eau ou au savon doux, pas de toilette vaginale"]},
  {n:"Oral (hors grossesse)",rx:["Fluconazole 150 mg : 1 gélule en dose unique","Toilette à l'eau ou au savon doux, pas de toilette vaginale"]}],
 po:["Azolé local (éconazole ovule LP 150 mg en dose unique) : 1re intention, utilisable pendant la grossesse","Fluconazole 150 mg dose unique : à éviter pendant la grossesse (préférer l'azolé local, RCP, CRAT) ; interactions (AVK, médicaments allongeant le QT)","Traitement du partenaire seulement s'il est symptomatique","Récidives (≥ 4 par an) : gynécologue"],
 su:["Médecin traitant, gynécologue ou sage-femme si récidive ou échec à 7 jours"],
 rc:"fièvre, douleur du bas-ventre, pertes malodorantes ou saignement, absence d'amélioration en 7 jours",
 src:["CNGOF : vulvovaginites","RCP éconazole ovule LP, fluconazole","CRAT : antifongiques locaux pendant la grossesse"],f:["gy_igh"]});

L.push({id:"nvg",t:"Nausées et vomissements de la grossesse",m:"nausées vomissements grossesse hyperémèse doxylamine pyridoxine Cariban métoclopramide",p:"g",c:"Gynéco",
 av:["Hyperémèse gravidique : perte de poids ≥ 5 %, déshydratation, cétonurie, troubles ioniques = hospitalisation","Autres causes : GEA, PNA, appendicite, pancréatite, cholécystite, grossesse molaire ou multiple (échographie)","Après 16 SA ou début tardif : chercher une autre cause ; 3e trimestre : stéatose aiguë gravidique, HELLP"],
 ns:["Déshydratation, intolérance alimentaire totale","Perte de poids ≥ 5 %, cétonurie, troubles ioniques","Douleur abdominale, fièvre"],
 rx:["Doxylamine 10 mg/pyridoxine 10 mg : 2 gélules au coucher les 2 premiers jours ; si les nausées persistent, 1 gélule le matin et 2 au coucher à partir du 3e jour, puis si besoin 1 le matin, 1 l'après-midi et 2 au coucher à partir du 4e jour (4 gélules par jour au maximum) ; tous les jours, pas à la demande, à jeun, avalées entières, sans arrêt brutal","Métoclopramide 10 mg : 1 comprimé si vomissements, jusqu'à 3 fois par jour, pendant 5 jours au plus","Fractionner les repas, petites quantités, éviter les odeurs déclenchantes ; boire par petites gorgées","Suspendre les vitamines contenant du fer si elles aggravent les nausées"],
 po:["Doxylamine/pyridoxine (Cariban) : 2 gélules au coucher J1-J2, 3 gélules J3, 4 gélules max à partir de J4 ; tous les jours (pas à la demande) ; décroissance progressive à l'arrêt ; CI : IMAO, inhibiteurs puissants du CYP450, porphyrie (RCP)","Métoclopramide : compatible avec la grossesse ; max 30 mg/j, 5 jours (ANSM 2014, CRAT)","Ondansétron : 2e intention, plutôt après le 1er trimestre (CRAT)","Somnolence : pas de conduite si gêne"],
 su:["Sage-femme, médecin traitant ou obstétricien sous 7 jours : poids, cétonurie","Échographie de datation si non faite"],
 rc:"vomissements empêchant de boire ou de garder les médicaments, urines rares ou foncées, perte de poids, malaise, douleur du ventre, fièvre, saignement",
 src:["RCP Cariban (doxylamine 10 mg/pyridoxine 10 mg), base de données publique des médicaments, mise à jour 2026","CNGOF 2022 Nausées et vomissements gravidiques","CRAT : antiémétiques pendant la grossesse"],f:["ch_metrorragies_grossesse"]});

L.push({id:"aes",t:"AES ou exposition sexuelle : TPE",m:"AES accident d'exposition au sang piqûre exposition sexuelle TPE traitement post-exposition VIH CeGIDD",p:"a",c:"Infectio",
 av:["Indication du TPE selon le type d'exposition et le statut de la personne source (fiche ih_aes) : à débuter idéalement < 4 h, au plus tard 48 h","Statut de la personne source : sérologies VIH (test rapide), VHB, VHC avec accord","Exposé : sérologies VIH, VHB, VHC, créatinine, β-hCG ; vaccination VHB","Exposition sexuelle : contraception d'urgence, dépistage des IST ; agression : fiche ml_agression_sexuelle"],
 ns:[],
 rx:["Ténofovir disoproxil 245 mg/lamivudine 300 mg/doravirine 100 mg : 1 comprimé par jour, au même moment de la journée ; kit remis pour 3 à 5 jours (durée totale 30 jours, renouvellement par le référent)","Consultation chez le référent VIH-AES ou au CeGIDD dans les 3 à 5 jours (renouvellement, tolérance, résultats)","Préservatif pour tous les rapports jusqu'au résultat des sérologies de contrôle","Sérologies de contrôle : VIH 10 semaines après une exposition sexuelle (12 semaines après une exposition au sang ou s'il existe un risque d'hépatite ; 4 semaines si le traitement est suivi d'une PrEP), VHB et VHC selon le référent"],
 po:["Schéma préférentiel (HAS 2024, fiche ih_aes) : TDF/3TC/DOR 245/300/100 mg 1 cp/j 30 jours ; alternatives : TDF/FTC + dolutégravir 50 mg ou raltégravir 1 200 mg ; grossesse/allaitement : TDF/FTC + DTG ou RAL","Insuffisance rénale : BIC/FTC/TAF si DFG 30-50 ; DTG 50 mg + DOR 100 mg si DFG < 30","VHB : vaccination si non immunisé ; immunoglobulines seulement si source Ag HBs+ virémique et exposé non vacciné","AES professionnel : déclaration d'accident du travail sous 24 h et médecine du travail"],
 su:["Référent VIH-AES ou CeGIDD sous 3 à 5 jours","Sérologies de contrôle selon le référent ; PrEP à proposer si expositions répétées"],
 rc:"fièvre, éruption sur la peau, jaunisse, douleur du ventre, vomissements empêchant de prendre le traitement, oubli de plusieurs prises",
 at:"Déclaration d'accident du travail si AES professionnel ; certificat médical initial",
 src:["HAS 2024 Prise en charge des expositions au VIH, VHB, VHC (TPE 30 jours)","Fiche ih_aes de l'appli"],f:["ih_aes","ml_agression_sexuelle"]});

L.push({id:"ist",t:"Urétrite ou cervicite (IST)",m:"urétrite cervicite IST gonocoque chlamydia écoulement ceftriaxone doxycycline",p:"a",c:"Infectio",
 av:["Écoulement urétral, brûlures, cervicite purulente ; dépistage par PCR (TAAN) gonocoque et chlamydia avant traitement","Orchi-épididymite, infection génitale haute (fièvre, douleur pelvienne : fiche gy_igh), arthrite gonococcique","Proposer aussi VIH, syphilis, VHB, VHC ; TPE si exposition < 48 h à risque"],
 ns:["Infection génitale haute fébrile, abcès tubo-ovarien","Gonococcie disséminée"],
 rx:["Ceftriaxone 1 g : 1 injection intramusculaire en dose unique (faite aux urgences)","Doxycycline 100 mg : 1 comprimé matin et soir au milieu du repas pendant 7 jours, avec un grand verre d'eau, pas en position couchée","Préservatif ou abstinence pendant 7 jours après la fin du traitement et jusqu'au traitement des partenaires","Dépistage et traitement des partenaires des 6 derniers mois (2 dernières semaines en cas d'urétrite masculine symptomatique)","Consultation au CeGIDD ou chez le médecin traitant pour les résultats et le dépistage complet (VIH, syphilis, hépatites)"],
 po:["Gonocoque : ceftriaxone 1 g IM dose unique (HAS 2025)","Chlamydia : doxycycline 100 mg × 2/j 7 jours ; associée d'emblée si risque de perdu de vue (HAS 2025) ; grossesse : azithromycine 1 g dose unique (doxycycline CI)","Allergie à la ceftriaxone : avis (gentamicine IM ou azithromycine selon le spécialiste)","Doxycycline : photosensibilisation, œsophagite"],
 su:["CeGIDD ou médecin traitant à 7 jours : résultats PCR, sérologies","Contrôle PCR à 3-6 mois (réinfections fréquentes)"],
 rc:"fièvre, douleur du bas-ventre ou des testicules, douleur d'une articulation, éruption sur la peau, écoulement qui persiste après le traitement",
 src:["HAS avril 2025 Prise en charge des personnes infectées par Neisseria gonorrhoeae (ceftriaxone 1 g IM)","CNS-HAS 2025 Traitement des infections à Chlamydia trachomatis"],f:["gy_igh","ih_aes"]});

/* ===================== PSY-ADDICTO ===================== */
L.push({id:"sevr",t:"Sevrage d'alcool ambulatoire",m:"sevrage alcool alcoolique diazépam thiamine vitamine B1 Cushman addictologie",p:"a",c:"Psy-addicto",
 av:["Score de Cushman < 7, pas d'antécédent de delirium tremens ni de crise convulsive de sevrage, entourage présent (fiche nm_sevrage_alcool)","Complications à éliminer : hépatite alcoolique, pancréatite, hypoglycémie, troubles ioniques, TC, Gayet-Wernicke (confusion, ataxie, oculomotricité)","Polyconsommation (benzodiazépines, opioïdes), idées suicidaires","Insuffisance hépatique ou sujet âgé : oxazépam plutôt que diazépam"],
 ns:["Cushman ≥ 7, antécédent de delirium tremens ou de convulsions de sevrage","Isolement, comorbidité sévère, idées suicidaires","Gayet-Wernicke suspecté (thiamine IV)"],
 rx:["Diazépam 10 mg : jours 1 et 2 : 1 comprimé matin, midi, soir et coucher ; jour 3 : 1 comprimé matin, midi et soir ; jour 4 : 1 comprimé matin et soir ; jour 5 : 1 comprimé le soir, puis arrêt (1 boîte, non renouvelable)","Thiamine (vitamine B1) 250 mg : 2 comprimés par jour pendant 3 semaines","Boire 2 litres d'eau par jour, pas d'alcool","Pas de conduite automobile pendant le traitement","Rester à domicile, accompagné, les 2 premiers jours","Consultation d'addictologie ou CSAPA dans la semaine ; médecin traitant à 48-72 heures"],
 po:["Diazépam : schéma dégressif 5 jours, à adapter au score de Cushman (fiche nm_sevrage_alcool ; Revue du Praticien 2021) ; prescription courte et non renouvelable","Sujet âgé, insuffisance hépatique : oxazépam (demi-vie courte), doses réduites","Thiamine : 500 mg/j 1 à 3 semaines (SFA 2015 ; Revue du Praticien 2021) ; IV si risque de Gayet-Wernicke","Pas d'association à d'autres sédatifs ni à l'alcool (dépression respiratoire)"],
 su:["Médecin traitant à 48-72 h (tremblements, Cushman)","Addictologue ou CSAPA dans la semaine ; Alcool Info Service 0 980 980 930"],
 rc:"tremblements importants, sueurs, agitation, hallucinations, convulsion, confusion, fièvre, idées noires (3114) : appeler le 15",
 at:"Selon la situation, souvent 5 à 7 jours pendant le sevrage",
 src:["SFA 2015 Mésusage de l'alcool : dépistage, diagnostic et traitement","La Revue du Praticien 2021 Sevrage d'alcool : ordonnance de 1re intention (diazépam 10 mg, vitamine B1 500 mg/j)","Fiche nm_sevrage_alcool"],f:["nm_sevrage_alcool","nm_alcoolisation"]});

L.push({id:"panique",t:"Anxiété aiguë, attaque de panique",m:"anxiété attaque de panique angoisse hydroxyzine crise d'angoisse spasmophilie",p:"a",c:"Psy-addicto",
 av:["Cause organique éliminée selon le terrain (fiche neuropsy_panique) : SCA, EP, trouble du rythme, hypoglycémie, hyperthyroïdie, asthme, sevrage, intoxication","Idées suicidaires, syndrome dépressif, consommation d'alcool ou de toxiques","Première crise après 45 ans ou symptômes atypiques : prudence","Hydroxyzine et QT : ECG si hypokaliémie, bradycardie, cardiopathie ou médicament allongeant le QT (citalopram, escitalopram, méthadone, macrolides, antiarythmiques, antipsychotiques)"],
 ns:["Idées suicidaires avec projet, crise suicidaire (fiche nm_suicidaire)","Cause organique non éliminée"],
 rx:["Hydroxyzine 25 mg : 1 comprimé si anxiété, jusqu'à 4 fois par jour, sans dépasser 4 comprimés par jour (2 comprimés par jour au maximum après 65 ans), pendant 7 jours","Techniques de respiration lente (inspirer 4 secondes, expirer 6 secondes) en cas de crise","Consultation médecin traitant dans la semaine ; centre médico-psychologique (CMP) ou psychologue si crises répétées"],
 po:["Hydroxyzine : adulte max 100 mg/j ; sujet âgé max 50 mg/j ; CI : QT long congénital, facteurs de risque d'allongement du QT, porphyrie, glaucome à angle fermé, adénome prostatique (ANSM 2015)","Pas de benzodiazépine prolongée à la sortie (dépendance) : laisser le médecin traitant décider (fiche neuropsy_panique)","Traitement de fond (ISRS, TCC) par le médecin traitant si trouble panique"],
 su:["Médecin traitant sous 7 jours","CMP, psychologue (dispositif Mon soutien psy)"],
 rc:"douleur thoracique qui dure, essoufflement, malaise ou perte de connaissance, palpitations prolongées, idées noires (3114, numéro national de prévention du suicide)",
 src:["ANSM 2015 Hydroxyzine : restriction (QT)","SFMU 2021 Agitation et anxiété aux urgences","Fiche neuropsy_panique"],f:["neuropsy_panique","nm_suicidaire"]});

L.push({id:"insom",t:"Insomnie aiguë (réactionnelle)",m:"insomnie sommeil hypnotique zopiclone somnifère",p:"a",c:"Psy-addicto",
 av:["Insomnie symptôme : dépression, anxiété, douleur, dyspnée nocturne, reflux, apnées du sommeil, sevrage, excitants","Sujet âgé : risque de chute et de confusion sous hypnotique","Insuffisance respiratoire, apnées du sommeil, myasthénie, insuffisance hépatique sévère : CI aux hypnotiques","Idées suicidaires"],
 ns:["Idées suicidaires","Confusion"],
 rx:["Zopiclone 7,5 mg : 1 comprimé au coucher, seulement si besoin, pendant 7 jours au plus (un demi-comprimé après 65 ans)","Règles du sommeil : horaires réguliers, pas d'écran ni d'excitant le soir, se lever si pas endormi après 20 minutes"],
 po:["Zopiclone : 7,5 mg (3,75 mg chez le sujet âgé, l'insuffisant hépatique ou respiratoire) ; durée la plus courte, max 4 semaines (RCP, HAS)","Pas d'alcool ; pas de conduite le lendemain si somnolence","Zolpidem : ordonnance sécurisée obligatoire","Thérapie cognitive et comportementale de l'insomnie en 1re intention au long cours (HAS 2017)"],
 su:["Médecin traitant si insomnie > 1 mois ou cause à traiter"],
 rc:"somnolence importante dans la journée, chute, confusion, idées noires (3114)",
 src:["HAS 2017 Prise en charge du patient adulte se plaignant d'insomnie en médecine générale","RCP zopiclone"],f:[]});

/* ===================== PÉDIATRIE : FIÈVRE ===================== */
L.push({id:"fievre_e",t:"Fièvre de l'enfant (> 3 mois) sans signe de gravité",m:"fièvre enfant nourrisson paracétamol ibuprofène pédiatrie température",p:"e",c:"Infectio",
 av:["Signes de gravité (fiche pd_fievre_enfant) : comportement anormal, geignement, marbrures, TRC > 3 s, purpura, fontanelle bombée, raideur","< 3 mois : autre démarche (fiche pd_fievre_nourrisson)","Bandelette urinaire si fièvre sans foyer chez le petit enfant ; Kawasaki si fièvre ≥ 5 jours","Drépanocytose, immunodépression, asplénie : avis senior systématique"],
 ns:["Signe de gravité","Âge < 3 mois","Terrain à risque, déshydratation, parents en difficulté"],
 v:[{n:"Paracétamol",rx:[{d:"para",si:"si fièvre mal tolérée ou douleur"},"Faire boire souvent, ne pas trop couvrir l'enfant","Bain frais et enveloppements : déconseillés"]},
  {n:"Ibuprofène (si paracétamol ne convient pas)",rx:[{d:"ibu",si:"si fièvre mal tolérée ou douleur"},"Faire boire souvent, ne pas trop couvrir l'enfant","Pas d'ibuprofène en cas de varicelle, de déshydratation ou de vomissements importants"]}],
 po:[PO_PEDPARA,PO_PEDIBU,"Traiter l'inconfort, pas le chiffre ; une seule molécule les 24 premières heures, pas d'alternance systématique (HAS 2016)","Aspirine : déconseillée chez l'enfant (syndrome de Reye)"],
 su:["Médecin traitant ou pédiatre si fièvre au-delà de 48 à 72 heures"],
 rc:"taches rouges ou violacées sur la peau qui ne s'effacent pas quand on appuie dessus ou convulsion (appeler le 15), enfant difficile à réveiller ou qui ne joue plus du tout, gémissements, respiration rapide ou difficile, refus de boire, couches sèches, fièvre chez un bébé de moins de 3 mois, fièvre au-delà de 48 à 72 heures malgré le traitement",
 src:["HAS 2016 Fiche mémo : prise en charge de la fièvre chez l'enfant","Fiche pd_fievre_enfant"],f:["pd_fievre_enfant","pd_purpura_enfant"]});
})();
(function(){"use strict";const L=window.ORDO_L||[];delete window.ORDO_L;delete window.ORDO_C;
/* Interactions transverses ajoutées à la posologie (non copiées) : AINS (lithium, méthotrexate) et clarithromycine (RCP, thésaurus ANSM) */
const PO_AINSX="AINS et interactions : lithium = association déconseillée ; méthotrexate > 20 mg/semaine = contre-indiqué ; prudence sous anticoagulant et avec IEC/ARA2 + diurétique (RCP, thésaurus ANSM des interactions)";
const PO_CLARX="Clarithromycine : contre-indiquée avec colchicine, simvastatine, ergotés, ticagrélor, dompéridone et médicaments allongeant le QT ; majore l'effet des AVK (INR) et l'exposition aux AOD (RCP clarithromycine)";
const rxs=e=>(e.v&&e.v.length?e.v:[{rx:e.rx||[]}]).flatMap(v=>v.rx).map(x=>typeof x=="string"?x:x&&x.d?x.d:"").join(" ");
L.forEach(e=>{const r=rxs(e),p=e.po.join(" ");if(/a/.test(e.p)&&/Ibuprofène \d|Kétoprofène|Naproxène/.test(r)&&!/lithium/i.test(p))e.po.push(PO_AINSX);if(/Clarithromycine|clari/.test(r)&&!/simvastatine/.test(p))e.po.push(PO_CLARX)});
window.ORDO={MAJ:"26/12/2026",L,E:window.ORDO_ENGINE,CATS:[...new Set(L.map(e=>e.c))]};})();
