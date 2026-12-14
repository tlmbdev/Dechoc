/* Le Petit Déchoc — patients virtuels chronométrés (objectif < 10 min) */
window.CASES=(function(){
"use strict";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem("udp_"+k));if(v==null)return d;if(d!=null&&(Array.isArray(d)!==Array.isArray(v)||typeof v!==typeof d))return d;return v}catch(e){return d}},set(k,v){try{localStorage.setItem("udp_"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("udp_"+k)}catch(e){}}};
/* cas : kg poids fixé (aides calculées pour ce poids), niv niveau.
   étape : t texte, ecg id, x (dérivations droites/post), rr espacement en mm (FC = 1500/rr), echo {v,p,trace}, see rappel de lecture de l'image (affiché après réponse),
   q question, o options, a bonne réponse, fb explication, w pourquoi chaque autre option est fausse (même index que o),
   aide [libellé, clé] : "f:id" ouvre une fiche, "tab:ecg" bascule vers le module ECG */
const C=[
{id:"stinf",n:"Douleur thoracique · SMUR",lieu:"Préhospitalier",niv:"Interne",kg:85,pt:"Homme, 62 ans, fumeur. Douleur constrictive depuis 40 min, sueurs. PA 104/66, FC 52, SpO2 96 %, FR 18.",
 s:[{t:"Tu arrives au domicile avec l'IDE.",q:"Première action ?",
   o:["ECG 12 dérivations dans les 10 min, scope, VVP","Trinitrine sublinguale puis ECG si la douleur persiste","Aspirine 250 mg IV d'emblée, ECG pendant le transport","Morphine titrée, ECG une fois le patient soulagé"],a:0,
   w:["","Pas de dérivé nitré avant l'ECG : PA limite et FC 52 font craindre une atteinte du VD.","L'ECG ne se reporte pas : c'est lui qui choisit la filière (alerte salle de cathé ou non).","Soulager oui, mais l'ECG d'abord : le retarder retarde la reperfusion."],
   fb:"ECG < 10 min du premier contact : c'est lui qui décide de la filière. Pas de trinitrine avant l'ECG (et ici PA basse, bradycardie).",aide:["Fiche SCA ST+","f:scast"]},
  {t:"Voici l'ECG.",ecg:"inf",rr:29,q:"Lecture ?",
   o:["Sus-décalage inférieur (II, III, aVF) avec miroir en aVL","Péricardite : sus-décalage diffus concave sans miroir","Repolarisation précoce inférieure, variante normale","Sus-décalage latéral haut (I, aVL) avec miroir inférieur"],a:0,
   w:["","Le sus-décalage est limité à un territoire avec un miroir : ce n'est pas l'aspect diffus de la péricardite.","Une repolarisation précoce ne donne pas de miroir, et douleur + sueurs imposent de penser SCA.","Le sus-décalage est en II, III, aVF ; I et aVL sont en sous-décalage (c'est le miroir)."],
   see:"Lecture : sus-décalage ≥ 1 mm dans 2 dérivations contiguës (II, III, aVF), sous-décalage en miroir en aVL et I. ST+ III > II et miroir aVL > I : coronaire droite.",
   fb:"ST+ II-III-aVF avec miroir en aVL et I : infarctus inférieur. ST+ III > II et miroir aVL > I orientent vers la coronaire droite.",aide:["Module ECG › Territoires","tab:ecg"]},
  {t:"Tu complètes l'ECG.",q:"Quelles dérivations ajouter ?",
   o:["V3R-V4R et V7-V9","V7-V9 seulement : le VD se voit déjà en V1","Une bande de rythme longue en DII pour le BAV","Refaire le 12 dérivations à 15 min, rien d'autre"],a:0,
   w:["","V1 voit mal le VD : seules V3R-V4R montrent son extension.","La bande de rythme ne change pas la filière ; l'extension VD et basale, si.","Répéter l'ECG est utile mais ne remplace pas la recherche d'extension VD (V3R-V4R) et basale (V7-V9)."],
   fb:"Infarctus inférieur : chercher une extension au VD (V3R-V4R) et basale (V7-V9).",aide:["Module ECG › Territoires","tab:ecg"]},
  {t:"Dérivations droites et postérieures.",ecg:"vd",x:1,rr:29,q:"Conséquence pratique ?",
   o:["Pas de dérivés nitrés, remplissage prudent si hypotension","Furosémide 40 mg IV pour décharger le ventricule droit","Trinitrine IV au pousse-seringue pour lever un spasme coronaire","Bêtabloquant IV pour limiter la taille de l'infarctus"],a:0,
   w:["","Le VD infarci dépend de sa précharge : un diurétique effondre la PA.","Les nitrés baissent la précharge : hypotension sévère sur infarctus du VD.","Pas de bêtabloquant IV avec une PA basse et une FC à 52 (choc, BAV)."],
   see:"Lecture : sus-décalage en V3R-V4R (et V1) = extension au VD.",
   fb:"ST+ en V3R-V4R et V1 : extension au VD, précharge-dépendant. Nitrés et diurétiques peuvent effondrer la PA.",aide:["Fiche SCA ST+","f:scast"]},
  {t:"ECG transmis. La salle de cathétérisme la plus proche est à 45 min.",q:"Qui préviens-tu, pour quelle filière ?",
   o:["Régulateur SAMU : admission directe en salle de cathé, cardiologue interventionnel alerté","Régulateur SAMU : transfert vers les urgences du CH le plus proche pour troponine et avis cardiologique","Cardiologue de garde au téléphone, décision après la troponine du laboratoire","Personne pour l'instant : fibrinolyse sur place, puis transport vers le CH de secteur pour la coronarographie"],a:0,
   w:["","Passer par les urgences retarde la reperfusion : le ST+ va directement en salle de cathé.","La troponine n'a pas de place dans la décision d'un ST+ : l'ECG suffit.","Angioplastie faisable bien avant 120 min : pas de fibrinolyse ; et il faut toujours alerter la régulation."],
   fb:"Reperfusion urgente = appel immédiat : régulation et cardiologue interventionnel, admission directe en salle sans passer par les urgences.",aide:["Fiche SCA ST+","f:scast"]},
  {t:"Avant le départ.",q:"Traitement avant transfert ?",
   o:["Aspirine 75-250 mg IV + HNF 70-100 UI/kg IV, P2Y12 selon protocole","Ténectéplase selon le poids + énoxaparine, puis transfert pour coronarographie","Aspirine 250 mg IV seule, l'héparine sera faite en salle de cathétérisme","Aspirine + HNF 70-100 UI/kg + trinitrine IV pour la douleur résiduelle"],a:0,
   w:["","Fibrinolyse seulement si l'angioplastie ne peut pas être faite dans les 120 min.","L'anticoagulant fait partie du traitement initial du ST+, sans attendre la salle.","Infarctus du VD avec PA limite : pas de nitrés."],
   fb:"Délai < 120 min : angioplastie primaire. Aspirine + anticoagulant ; P2Y12 selon le protocole du centre. HNF pour 85 kg : 5 950 à 8 500 UI.",aide:["Doses SCA (85 kg)","f:scast"]},
  {t:"En route : PA 82/50, FC 48, patient conscient, poumons secs.",q:"Que fais-tu ?",
   o:["Remplissage 250-500 mL, réévaluer ; atropine 0,5 mg si bradycardie mal tolérée","Noradrénaline au PSE d'emblée pour une PAM ≥ 65, sans aucun remplissage préalable","Furosémide 40 mg IV, oxygène haut débit et position demi-assise","Remplissage de 2 L en débit libre, puis réévaluation seulement à l'arrivée en salle"],a:0,
   w:["","Le VD infarci est précharge-dépendant : d'abord un remplissage prudent, amine si échec.","Poumons secs et VD précharge-dépendant : le diurétique aggrave le choc.","Remplir par petits volumes réévalués : un VD trop distendu comprime le VG."],
   fb:"Hypotension de l'infarctus du VD : d'abord un remplissage prudent. Atropine 0,5 mg si bradycardie symptomatique. Préviens la régulation de l'aggravation.",aide:["Fiche SCA ST+","f:scast"]}]},
{id:"ep",n:"Choc et dyspnée · Déchoc",lieu:"Déchoc",niv:"Interne / senior",kg:70,pt:"Femme, 70 ans, prothèse totale de hanche il y a 10 jours. Malaise, dyspnée. PA 78/50, FC 124, SpO2 87 % sous 6 L, marbrures.",
 s:[{t:"Elle arrive au déchoc.",q:"Premières minutes ?",
   o:["Appel senior et réa, O2, scope, 2 VVP, bilan, échographie au lit (RUSH)","O2, scope, 2 VVP, bilan, angioscanner thoracique en urgence, avis réa après","O2, scope, 2 VVP, remplissage 1 L de cristalloïde en débit libre puis réévaluer","Intubation en séquence rapide d'emblée pour l'hypoxémie, puis échographie"],a:0,
   w:["","En choc, pas de transport au scanner avant stabilisation et avis réa ; l'écho au lit classe le choc.","Choc non classé : si le VD est dilaté, un remplissage massif l'aggrave. Écho d'abord.","Intuber un choc obstructif expose à l'arrêt (hypnotique + pression positive sur un VD défaillant) : décision réa, après préparation."],
   fb:"Choc = réanimation qui débute : appel senior/réa immédiat. Puis écho au lit pour classer le choc (pompe, réservoir, tuyaux).",aide:["Fiche RUSH","f:rush"]},
  {t:"Coupe apicale 4 cavités.",echo:{v:"a4c",p:1},q:"Que vois-tu ?",
   o:["VD dilaté (VD/VG > 1)","Épanchement péricardique circonférentiel","VG dilaté, FEVG effondrée","Cavités petites et hyperkinétiques"],a:0,
   w:["","Pas de liseré anéchogène autour du cœur.","Le VG est petit, comprimé : c'est le VD qui est grand.","Le VD est dilaté, pas collabé : ce n'est pas une hypovolémie."],
   see:"Lecture : comparer VD (à gauche de l'écran) et VG ; VD/VG > 1 = dilatation, septum repoussé vers le VG.",
   fb:"VD plus grand que le VG : cœur pulmonaire aigu. Dans ce contexte, embolie pulmonaire grave probable.",aide:["Fiche Cœur POCUS","f:coeur"]},
  {t:"Coupe de la VCI, avec le TM.",echo:{v:"vci",p:1,trace:true},q:"Interprétation ?",
   o:["VCI dilatée sans variation : POD élevée","VCI plate et collabée : hypovolémie","VCI normale, collapsus > 50 %","Ininterprétable tant qu'on n'a pas mesuré au TM"],a:0,
   w:["","La VCI est large et ne varie pas.","Le TM ne montre pas de variation respiratoire.","Le TM est affiché : une VCI large et fixe suffit à conclure en ventilation spontanée."],
   see:"Lecture : VCI > 2,1 cm sans collapsus inspiratoire = POD élevée (en ventilation spontanée).",
   fb:"VCI pléthorique : cohérente avec un choc obstructif. Remplissage limité (≤ 500 mL).",aide:["Fiche VCI","f:vci"]},
  {t:"Poumon antérieur droit.",echo:{v:"psd",p:0},q:"Profil pulmonaire ?",
   o:["Profil A avec glissement : ni OAP ni PNO","Lignes B multiples et diffuses : œdème pulmonaire","Abolition du glissement pleural : pneumothorax","Consolidation : pneumopathie"],a:0,
   w:["","On voit des lignes A horizontales, pas de lignes verticales.","Le glissement pleural est présent.","Pas d'aspect tissulaire (hépatisation)."],
   see:"Lecture : ligne pleurale qui glisse + lignes A horizontales = profil A. Profil A + TVP = EP (protocole BLUE).",
   fb:"Profil A + VD dilaté + contexte post-opératoire : EP grave (protocole BLUE : profil A + TVP = EP).",aide:["Fiche BLUE","f:blue"]},
  {t:"PA 72/45 malgré 500 mL, noradrénaline débutée. Écho veineuse : TVP fémorale gauche.",q:"Traitement de l'EP ?",
   o:["HNF IV (80 UI/kg puis 18 UI/kg/h) ; thrombolyse CI (chirurgie < 3 sem) : embolectomie ou cathéter","Altéplase 100 mg sur 2 h sans attendre le scanner, puis relais par HNF IV au pousse-seringue électrique","Altéplase demi-dose (50 mg sur 2 h) pour limiter le saignement opératoire, puis HNF","Énoxaparine 100 UI/kg SC, poursuite de la noradrénaline, angioscanner thoracique avant toute autre décision"],a:0,
   w:["","Chirurgie majeure < 3 semaines = contre-indication absolue à la thrombolyse (ESC 2019) : c'est le piège du cas.","La demi-dose n'est pas une façon validée de contourner une contre-indication ; la reperfusion mécanique l'est.","EP à haut risque : HNF IV (courte, réversible, compatible avec une reperfusion), et pas de scanner en choc."],
   fb:"EP à haut risque avec contre-indication absolue (hanche à J10) : HNF IV, pour 70 kg bolus 5 600 UI puis 1 260 UI/h ; reperfusion mécanique (embolectomie chirurgicale ou traitement par cathéter) décidée avec la réa et l'équipe spécialisée.",aide:["Fiche EP (CI, doses 70 kg)","f:ep"]},
  {t:"Pendant l'organisation du transfert, elle fait un arrêt cardiaque en AESP.",q:"Conduite ?",
   o:["RCP, adrénaline et altéplase 0,6 mg/kg en 15 min : la CI devient relative","RCP et choc électrique externe, à répéter toutes les 2 min de massage","RCP prolongée sans thrombolyse (CI absolue maintenue) en attendant l'embolectomie","Arrêt de la réanimation : EP massive en arrêt, sans thrombolyse possible"],a:0,
   w:["","AESP = rythme non choquable : pas de choc électrique.","En péril vital immédiat, une CI absolue peut devenir relative (ESC 2019) ; attendre une équipe chirurgicale pendant un arrêt n'est pas réaliste.","L'EP est une cause réversible d'arrêt : on traite la cause."],
   fb:"Arrêt sur EP : thrombolyse de sauvetage malgré la chirurgie récente. Pour 70 kg : 42 mg en 15 min (max 50 mg). Décision senior/réa, déjà présents.",aide:["Fiche EP (CI, doses 70 kg)","f:ep"]}]},
{id:"oap",n:"Dyspnée aiguë · Urgences",lieu:"Box de déchoc",niv:"Interne",kg:80,pt:"Homme, 78 ans, insuffisant cardiaque. Dyspnée brutale à 3 h du matin, orthopnée. PA 196/104, FC 112, SpO2 84 % à l'air, FR 32, crépitants bilatéraux.",
 s:[{t:"Patient assis, en sueurs.",q:"Premières minutes ?",
   o:["Assis, O2, scope, ECG 12 dérivations, puis VNI (CPAP) sans attendre","Allongé jambes surélevées, O2, scope, VVP et bilan biologique complet","Assis, O2 au masque, furosémide 80 mg IV, puis réévaluer à 1 heure","Assis, O2, ECG, radiographie thoracique au lit avant toute ventilation"],a:0,
   w:["","Allonger un OAP aggrave la dyspnée (retour veineux accru) : position assise.","OAP hypertensif : nitrés et VNI d'abord ; le diurétique n'agit pas le plus vite.","La radio ne doit pas retarder la VNI ; l'écho pulmonaire au lit est plus rapide."],
   fb:"OAP hypertensif : position assise, oxygène, ECG dès l'arrivée (SCA, FA rapide = déclencheurs) et VNI précoce.",aide:["Fiche OAP","f:oap"]},
  {t:"Poumon antérieur.",echo:{v:"psd",p:1},q:"Que vois-tu ?",
   o:["Lignes B multiples : syndrome interstitiel","Profil A : lignes horizontales et glissement","Absence de glissement : pneumothorax","Épanchement pleural de grande abondance"],a:0,
   w:["","Les lignes sont verticales, partent de la plèvre et effacent les lignes A.","Le glissement est présent.","Pas d'image anéchogène au-dessus du diaphragme."],
   see:"Lecture : ≥ 3 lignes B par champ, verticales, qui bougent avec la plèvre ; bilatérales et diffuses = profil B.",
   fb:"Lignes B bilatérales diffuses = OAP dans ce contexte (protocole BLUE : profil B).",aide:["Fiche BLUE","f:blue"]},
  {t:"PA toujours 190/100.",q:"Traitement prioritaire ?",
   o:["Isosorbide dinitrate 1-2 mg IV en bolus répétés + VNI","Furosémide 40 mg IV seul, nitrés si la PA ne baisse pas","Urapidil 25 mg IV en bolus pour baisser la PA de moitié","Bêtabloquant IV pour ralentir la FC sous 100/min"],a:0,
   w:["","Les nitrés agissent en minutes sur la pré- et la postcharge ; le furosémide vient ensuite.","Baisser la PA de moitié expose à l'hypoperfusion ; les nitrés sont le vasodilatateur de première intention.","Pas de bêtabloquant IV dans l'insuffisance cardiaque aiguë congestive."],
   fb:"PAS > 110 : nitrés en bolus, très efficaces. Furosémide ensuite (40 mg IV ou 1-2,5 fois la dose habituelle).",aide:["Fiche OAP (doses)","f:oap"]},
  {t:"ECG : tachycardie sinusale, pas de sus-décalage. Tu cherches le déclencheur.",q:"Lequel rechercher en priorité ?",
   o:["SCA, FA rapide, poussée hypertensive, infection, arrêt du traitement","Embolie pulmonaire : D-dimères puis angioscanner systématiques avant la VNI","Hyperthyroïdie : TSH en urgence avant tout traitement","Anémie : transfusion dès que Hb < 10 g/dL chez l'insuffisant cardiaque connu"],a:0,
   w:["","L'EP n'est pas le déclencheur habituel d'un OAP hypertensif, et rien ne doit retarder la VNI.","Cause rare : la TSH ne change rien au traitement immédiat.","Pas de seuil transfusionnel à 10 g/dL ; l'anémie se cherche sur la NFS, pas par principe."],
   fb:"Chercher SCA (ECG répétés, troponine), FA rapide, HTA, infection, mauvaise observance ou écart de régime.",aide:["Fiche OAP","f:oap"]},
  {t:"Après 30 min de CPAP : pH 7,26, PaCO2 62 mmHg. Patient fatigué, réveillé, coopérant.",q:"Conduite ?",
   o:["VNI à deux niveaux (AI + PEP), appel de la réa, gaz du sang rapprochés","Majorer la CPAP à 10 cmH2O et contrôler les gaz du sang dans 2 heures","Intubation en séquence rapide immédiate pour hypercapnie","Retirer la VNI et passer à l'oxygène nasal à haut débit"],a:0,
   w:["","La CPAP n'apporte pas d'aide inspiratoire : elle ne corrige pas l'hypoventilation.","Patient réveillé et coopérant : la VNI à deux niveaux reste possible ; intubation si aggravation ou troubles de conscience.","Retirer la ventilation sur une acidose respiratoire expose à l'aggravation."],
   fb:"Hypercapnie avec acidose sous CPAP : l'aide inspiratoire augmente la ventilation. Toute dégradation sous VNI = appel réa ; intubation si troubles de conscience ou échec.",aide:["Fiche OAP","f:oap"]}]},
{id:"trauma",n:"Traumatisé instable · Déchoc",lieu:"Déchoc",niv:"Interne",kg:75,pt:"Homme, 25 ans, accident de moto il y a 40 min. GCS 14, PA 84/52, FC 132, abdomen sensible, bassin stable.",
 s:[{t:"Arrivée au déchoc.",q:"En premier ?",
   o:["Alerte senior/réa, 2 VVP gros calibre, groupe RAI, eFAST au lit","Scanner corps entier immédiat, voies veineuses posées sur la table du scanner","2 VVP, remplissage de 2 L de cristalloïdes réchauffés puis radio du bassin","Collier, 2 VVP, antalgie et réévaluation clinique dans 30 min"],a:0,
   w:["","Instable : pas de scanner ; écho au déchoc d'abord.","Remplissage massif = dilution, hypothermie, coagulopathie ; hypotension permissive.","Choc hémorragique probable : on ne surveille pas, on agit."],
   fb:"Réanimation qui débute = appel immédiat (senior, réa, chirurgien). Abords, bilan transfusionnel et eFAST dans le même temps.",aide:["Fiche Polytraumatisé / choc hémorragique","f:choch"]},
  {t:"Fenêtre hépato-rénale.",echo:{v:"morison",p:1},q:"Interprétation ?",
   o:["Épanchement dans l'espace de Morison","Espace hépato-rénal libre","Hydronéphrose droite","Contusion hépatique isolée sans liquide"],a:0,
   w:["","Un liseré noir sépare le foie du rein.","Les cavités rénales ne sont pas dilatées ; le liquide est hors du rein.","On cherche du liquide libre, et il y en a."],
   see:"Lecture : liseré anéchogène (noir) entre foie et rein, regarder aussi la pointe du foie.",
   fb:"Liseré anéchogène entre foie et rein : hémopéritoine jusqu'à preuve du contraire.",aide:["Fiche eFAST","f:fast"]},
  {t:"eFAST positive, PA 80/50.",q:"Décision ?",
   o:["Bloc ou radiologie interventionnelle, sans scanner","Angioscanner corps entier d'abord pour guider le chirurgien","Surveillance et nouvelle eFAST dans 1 heure","Ponction-lavage péritonéale pour confirmer le sang"],a:0,
   w:["","Instable : le scanner retarde l'hémostase.","Instable avec eFAST positive : on n'attend pas.","L'eFAST a déjà répondu ; geste inutile et long."],
   fb:"Instable + eFAST positive = hémostase en urgence.",aide:["Fiche Polytraumatisé / choc hémorragique","f:choch"]},
  {t:"En attendant le bloc.",q:"Traitement ?",
   o:["Acide tranexamique 1 g en 10 min puis 1 g sur 8 h, transfusion, PAS 80-90","Acide tranexamique 2 g en bolus unique, 3 L de cristalloïdes réchauffés, PAS > 120","Noradrénaline seule pour une PAM ≥ 65, sans transfusion avant l'arrivée au bloc","Acide tranexamique 1 g en 10 min, cristalloïdes pour une PAS > 110"],a:0,
   w:["","Schéma recommandé : 1 g en 10 min puis 1 g sur 8 h ; 3 L de cristalloïdes diluent et refroidissent.","La noradrénaline s'ajoute si l'hypotension persiste malgré le remplissage, jamais à la place de la transfusion.","PAS > 110 vise le TC grave ; ici hypotension permissive (PAS 80-90), et la 2e dose d'acide tranexamique manque."],
   fb:"Damage control : acide tranexamique < 3 h (1 g en 10 min puis 1 g sur 8 h), transfusion précoce, hypotension permissive PAS 80-90 sans TC grave (PAM ≥ 80 si TC grave), noradrénaline si hypotension persistante.",aide:["Fiche Polytraumatisé / choc hémorragique","f:choch"]},
  {t:"Le protocole de transfusion massive est déclenché.",q:"Comment transfuses-tu ?",
   o:["CGR + plasma (PFC:CGR 1:2 à 1:1), fibrinogène si ≤ 1,5 g/L, calcium ionisé","CGR seuls jusqu'à Hb 10 g/dL, plasma seulement si le TP s'effondre au bilan","Plasma seul en premier pour la coagulopathie, CGR si Hb < 7 g/dL","CGR et plaquettes d'emblée, fibrinogène inutile avant 6 unités"],a:0,
   w:["","Plasma précoce avec les CGR ; cible Hb 7-9 g/dL.","Les CGR transportent l'O2 : plasma et CGR ensemble, pas l'un puis l'autre.","Fibrinogène si ≤ 1,5 g/L dès les premiers bilans ; plaquettes si < 50 G/L."],
   fb:"Plasma précoce (ratio 1:2 à 1:1), fibrinogène si ≤ 1,5 g/L, Ca ionisé > 0,9 mmol/L, Hb cible 7-9 g/dL, réchauffement (RFE SFAR).",aide:["Fiche Polytraumatisé / choc hémorragique","f:choch"]}]},
{id:"dissec",n:"Douleur thoracique piège · Urgences",lieu:"Box de déchoc",niv:"Senior",kg:65,pt:"Femme, 58 ans, hypertendue. Douleur thoracique brutale irradiant dans le dos depuis 1 h. PA 168/92, FC 88, SpO2 97 %.",
 s:[{t:"ECG fait par l'IDE à l'arrivée.",ecg:"inf",rr:17,q:"Avant de donner aspirine et héparine ?",
   o:["PA aux deux bras, pouls, souffle d'IA, déficit neuro : penser dissection","Rien de plus : ST+ inférieur typique, aspirine et HNF tout de suite, alerte cathé","Troponine hs à H0 pour confirmer l'infarctus avant de traiter","V3R-V4R seulement, puis aspirine et HNF sans délai"],a:0,
   w:["","Douleur brutale dorsale chez une hypertendue : une dissection peut mimer un ST+ inférieur (coronaire droite disséquée). L'antithrombotique peut la tuer.","La troponine ne sert pas à décider d'un ST+, et ne distingue pas la dissection.","Utile, mais le dépistage clinique de la dissection passe avant tout antithrombotique."],
   see:"Lecture : sus-décalage inférieur avec miroir en aVL. Il peut être secondaire à une dissection qui atteint la coronaire droite.",
   fb:"La dissection de type A peut atteindre l'ostium de la coronaire droite et donner un ST+ inférieur. Examen ciblé avant tout antithrombotique.",aide:["Fiche Dissection aortique","f:dissec"]},
  {t:"PA bras droit 168/92, bras gauche 124/70. Souffle diastolique au foyer aortique.",q:"Hypothèse et décision ?",
   o:["Dissection probable : aucun antithrombotique, écho au lit et angioscanner aortique","SCA ST+ compliqué d'insuffisance aortique : aspirine, HNF et transfert en salle de cathé","Asymétrie banale chez l'hypertendue : aspirine seule et coronarographie en urgence","Embolie pulmonaire : HNF IV et angioscanner thoracique"],a:0,
   w:["","Souffle d'IA + asymétrie > 20 mmHg + douleur dorsale = dissection jusqu'à preuve du contraire.","Une asymétrie > 20 mmHg avec douleur thoracique est très évocatrice de dissection.","Asymétrie et souffle d'IA n'évoquent pas une EP ; l'HNF serait dangereuse."],
   fb:"Dissection aortique probable : appel senior, pas d'aspirine ni d'héparine ni de fibrinolyse. Écho au lit puis angioscanner aortique.",aide:["Fiche Dissection aortique","f:dissec"]},
  {t:"Écho au lit, parasternale grand axe.",echo:{v:"psga",p:1},q:"Que vois-tu ?",
   o:["Épanchement péricardique","VD dilaté, septum paradoxal","FEVG effondrée, VG dilaté","Cœur normal, pas d'épanchement"],a:0,
   w:["","Le VD n'est pas dilaté en grand axe.","Le VG se contracte.","Il y a un liseré anéchogène dans le péricarde."],
   see:"Lecture : liseré noir en avant de l'aorte descendante = péricardique (un épanchement pleural passe en arrière).",
   fb:"Épanchement péricardique + suspicion de dissection = type A compliquée jusqu'à preuve du contraire : extrême urgence chirurgicale.",aide:["Fiche Cœur POCUS","f:coeur"]},
  {t:"Angioscanner : dissection de type A (aorte ascendante). PA 170/95, FC 92, douleur 8/10.",q:"Conduite ?",
   o:["Chirurgie cardiaque en urgence ; morphine, bêtabloquant IV (FC ≈ 60) puis PAS 100-120","Angioplastie de la coronaire droite d'abord, puis chirurgie de l'aorte ascendante à distance","Nicardipine IVSE seule pour une PAS < 120, puis hospitalisation en USIC cardiologique","Aspirine 250 mg IV et HNF, puis transfert en chirurgie cardiaque"],a:0,
   w:["","Type A = remplacement de l'aorte ascendante en urgence ; la coronarographie retarde la chirurgie.","Vasodilatateur sans bêtabloquant d'abord : tachycardie réflexe ; et le type A va au bloc, pas en USIC.","Aucun antithrombotique dans une dissection."],
   fb:"Type A : chirurgie en urgence. Bêtabloquant d'abord (FC ≈ 60), puis vasodilatateur si la PAS reste > 120. Appel du chirurgien cardiaque et de la réa.",aide:["Fiche Dissection aortique","f:dissec"]}]}
];
let root,cur=null,timer=null;
const CSS=`<style>.cz{display:grid;gap:10px}.cz .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px}.cz .czh{display:flex;justify-content:space-between;align-items:center;gap:8px;position:sticky;top:var(--czt,0px);z-index:4;box-shadow:0 2px 6px rgba(0,0,0,.12)}.cz .clock{font-variant-numeric:tabular-nums;font-weight:800;font-size:20px}.cz .clock.late{color:var(--red)}
.cz .pt{background:var(--bg);border-radius:10px;padding:8px 10px;font-size:14px}.cz .kg{display:inline-block;margin-top:4px;font-weight:700;color:var(--teal)}.cz .opts{display:grid;gap:6px;margin-top:8px}.cz .opts button{min-height:46px;text-align:left;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);cursor:pointer;font-size:15px}
.cz .opts button.good{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 16%,transparent)}.cz .opts button.bad{border-color:var(--red);background:color-mix(in srgb,var(--red) 14%,transparent)}
.cz .fb{margin-top:8px;padding:10px;border-radius:10px;background:var(--bg);font-size:15px}.cz .fb ul{margin:6px 0 0;padding-left:18px}.cz .fb li{margin:3px 0}.cz .see{margin-top:8px;padding:8px 10px;border-left:3px solid var(--teal);background:var(--bg);border-radius:0 10px 10px 0;font-size:14px}
.cz .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.cz .bt button{min-height:44px;border-radius:12px;border:0;padding:0 14px;font-weight:700;cursor:pointer;background:var(--red);color:#fff}.cz .bt button.alt{background:var(--card);color:var(--ink);border:1px solid var(--line)}
.cz .it{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;min-height:56px;cursor:pointer}.cz .it small{display:block;color:var(--mut)}
.cz .bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden}.cz .bar i{display:block;height:100%;background:var(--red)}
.cz .dl{display:grid;gap:6px;margin:8px 0}.cz .dl div{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:6px;font-size:14px;border-top:1px solid var(--line);padding-top:6px}.cz .dl .tm{font-variant-numeric:tabular-nums;color:var(--mut)}.cz .dl .lnk{border:0;background:none;color:var(--teal);font-weight:600;padding:2px 0;cursor:pointer;font-size:14px;text-align:left}</style>`;
const mmss=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;
/* poids du cas : #w mis au poids du patient pendant le cas, restauré ensuite */
const wEl=()=>document.getElementById("w");
function putW(v){const w=wEl();if(!w)return;if(w.value!==v){w.value=v;w.dispatchEvent(new Event("input",{bubbles:true}))}}
function setCaseW(kg){const w=wEl();if(!w)return;if(store.get("caseWsave",null)==null)store.set("caseWsave",w.value);putW(String(kg))}
function restoreW(){const s=store.get("caseWsave",null);if(s==null)return;store.del("caseWsave");putW(String(s))}
function aideBtn(a,cls="alt",pre="Aide : "){if(!a)return"";return a[1]=="tab:ecg"?`<button class="${cls}" data-go="ecg">${pre}${esc(a[0])} ›</button>`:`<button class="${cls}" data-o="${esc(a[1])}">${pre}${esc(a[0])}</button>`}
function list(){const best=store.get("casest",{});return CSS+`<div class="cz"><div class="card"><b>Patients virtuels</b><p class="hint" style="margin:4px 0 0">Gère le patient en suivant les étapes. Objectif : moins de 10 minutes, sans erreur. Le bouton « Aide » ouvre la fiche utile, calculée au poids du patient.</p></div>
 ${C.map(c=>{const b=best[c.id];return `<button class="it" data-cs="${c.id}"><span style="flex:1"><b>${esc(c.n)}</b><small>${esc(c.lieu)} · ${c.s.length} étapes · niveau ${esc(c.niv)}${b?` · meilleur : ${mmss(b.t)}, ${b.ok}/${b.n}`:""}</small></span>›</button>`}).join("")}</div>`}
function stepView(){const c=cur.c,i=cur.i,s=c.s[i],el=(Date.now()-cur.t0)/1000,ans=cur.ans!=null;
 const why=ans?cur.ord.filter(k=>k!=s.a&&s.w&&s.w[k]).map(k=>`<li><b>${esc(s.o[k])}</b> : ${esc(s.w[k])}</li>`).join(""):"";
 return CSS+`<div class="cz"><div class="card czh"><span><b>${esc(c.n)}</b><br><small class="hint">Étape ${i+1}/${c.s.length} · ${cur.ok} ✓ · ${c.kg} kg</small></span><span class="clock${el>600?" late":""}" id="clk">${mmss(el)}</span></div>
 <div class="bar"><i style="width:${i/c.s.length*100}%"></i></div>
 <div class="card"><div class="pt">${esc(c.pt)}<br><span class="kg">Poids : ${c.kg} kg</span> <small class="hint">(doses des fiches d'aide calculées pour ce poids)</small></div><p>${esc(s.t)}</p>${s.ecg?`<div id="czecg">${window.ECG?ECG.tracing(s.ecg,{x:s.x,rr:s.rr}):""}</div>`:""}${s.echo?`<div id="czecho"></div>`:""}
 ${ans&&s.see?`<div class="see">${esc(s.see)}</div>`:""}
 <b>${esc(s.q)}</b><div class="opts">${cur.ord.map(k=>`<button data-ca="${k}" ${ans?"disabled":""} class="${ans?(k==s.a?"good":k==cur.ans?"bad":""):""}">${esc(s.o[k])}</button>`).join("")}</div>
 ${ans?`<div class="fb"><b>${cur.ans==s.a?"Juste.":"Non."}</b> ${esc(s.fb)}${why?`<div style="margin-top:8px"><b>Pourquoi les autres réponses sont fausses</b><ul>${why}</ul></div>`:""}</div>`:""}
 <div class="bt">${ans?`<button data-cn>${i+1<c.s.length?"Étape suivante":"Débrief"}</button>`:""}${aideBtn(s.aide)}<button class="alt" data-cq>${cur.cq?"Confirmer l'abandon ?":"Abandonner"}</button></div></div></div>`}
function debrief(){const c=cur.c,el=cur.tend,ok=cur.ok,n=c.s.length;
 if(!cur.saved){cur.saved=1;const best=store.get("casest",{}),b=best[c.id];if(!b||ok>b.ok||(ok==b.ok&&el<b.t)){best[c.id]={t:Math.round(el),ok,n};store.set("casest",best)}
  const log=store.get("caselog",[]);log.push({c:c.id,t:Math.round(el),ok,n,d:Date.now()});store.set("caselog",log.slice(-50))}
 const rev=[];c.s.forEach((s,i)=>{if(!cur.log[i]&&s.aide&&!rev.some(a=>a[1]==s.aide[1]))rev.push(s.aide)});
 const slow=c.s.map((_,i)=>cur.tm[i]||0).reduce((m,t,i,a)=>t>a[m]?i:m,0);
 return CSS+`<div class="cz"><div class="card"><b>Débrief · ${esc(c.n)}</b><p style="font-size:20px;margin:8px 0"><b>${mmss(el)}</b> · ${ok}/${n} bonnes décisions</p>
 <p>${el<=600&&ok==n?"Patient géré en moins de 10 min sans erreur : objectif atteint.":el>600?"Plus de 10 min : refais le cas en t'appuyant sur les fiches d'aide.":"Relis les explications des étapes ratées et les fiches ci-dessous, puis refais le cas."}</p>
 <div class="dl">${c.s.map((s,i)=>`<div><span>${cur.log[i]?"✓":"✗"}</span><span>${esc(s.q)} → <b>${esc(s.o[s.a])}</b>${!cur.log[i]&&s.aide?`<br>${aideBtn(s.aide,"lnk","Revoir : ")}`:""}</span><span class="tm">${mmss(cur.tm[i]||0)}${i==slow&&n>1?" ⏱":""}</span></div>`).join("")}</div>
 <p class="hint" style="font-size:13px">Temps par étape (⏱ = la plus longue).</p>
 ${rev.length?`<b>À revoir</b><div class="bt">${rev.map(a=>aideBtn(a,"alt","")).join("")}</div>`:""}
 <div class="bt"><button data-cs="${c.id}">Refaire</button><button class="alt" data-cl>Autres cas</button></div></div></div>`}
function pause(){if(cur&&!cur.done&&!cur.pz)cur.pz=Date.now();restoreW()}
function resume(){if(cur&&cur.pz){const d=Date.now()-cur.pz;cur.t0+=d;cur.ts+=d;cur.pz=null}}
function draw(){clearInterval(timer);const top=document.querySelector(".top");if(root&&top)root.style.setProperty("--czt",top.offsetHeight+"px");
 if(!cur){restoreW();root.innerHTML=list();return}if(cur.done){restoreW();root.innerHTML=debrief();return}
 resume();setCaseW(cur.c.kg);root.innerHTML=stepView();const s=cur.c.s[cur.i];
 if(s.echo&&window.SIM){const e=root.querySelector("#czecho");SIM.mount(e,{fixed:Object.assign({},s.echo,cur.ans!=null?{lab:true}:{})})}
 timer=setInterval(()=>{const k=root&&root.querySelector("#clk");if(!k||!document.body.contains(k)){clearInterval(timer);pause();return}const el=(Date.now()-cur.t0)/1000;k.textContent=mmss(el);k.classList.toggle("late",el>600)},1000)}
function start(id){const c=C.find(x=>x.id==id);const n=Date.now();cur={c,i:0,ok:0,ans:null,t0:n,ts:n,tm:[],log:[],done:false};shuffle();draw();scrollTo(0,0)}
function shuffle(){const s=cur.c.s[cur.i];const o=s.o.map((_,k)=>k);for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}cur.ord=o}
function mount(el){root=el;draw();el.onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.cs){start(b.dataset.cs)}else if(b.hasAttribute("data-cl")){cur=null;draw()}
 else if(b.hasAttribute("data-cq")){if(cur&&cur.cq){cur=null;draw()}else if(cur){cur.cq=1;b.textContent="Confirmer l'abandon ?";clearTimeout(cur.cqt);cur.cqt=setTimeout(()=>{if(cur&&cur.cq){cur.cq=0;if(document.body.contains(b))b.textContent="Abandonner"}},4000)}}
 else if(b.dataset.ca!=null&&cur&&cur.ans==null){const k=+b.dataset.ca,s=cur.c.s[cur.i];cur.ans=k;cur.cq=0;cur.tm[cur.i]=(Date.now()-cur.ts)/1000;cur.log[cur.i]=k==s.a;if(k==s.a)cur.ok++;draw()}
 else if(b.hasAttribute("data-cn")){cur.i++;cur.ans=null;cur.cq=0;cur.ts=Date.now();if(cur.i>=cur.c.s.length){cur.done=true;cur.tend=(Date.now()-cur.t0)/1000}else shuffle();draw();scrollTo(0,0)}}}
return{mount,C}})();
