import json
S_RFE="RFE SFMU-SRLF 2018 Exacerbation sévère d'asthme — https://www.sfmu.org/upload/consensus/RFE_Exacerbation_Severe_d_asthme2018.pdf"
S_VID="Vidal Recos Asthme aigu grave (2022) — https://www.vidal.fr/recommandations/4033/asthme_aigu_grave/prise_en_charge"
S_GINA="GINA Summary Guide 2026 — https://ginasthma.org/wp-content/uploads/2026/07/GINA-Summary-Guide-2026-WEB-WMS.pdf"
S_BTS="BTS/SIGN 2024 Traitement de l'asthme aigu de l'adulte — https://rightdecisions.scot.nhs.uk/asthma-pathway-bts-nice-sign-sign-244/managing-acute-asthma/management-of-acute-asthma-in-adults/treatment-of-acute-asthma-in-adults"
S_SALB="RCP Salbumol Fort 5 mg/5 mL (BDPM) — https://base-donnees-publique.medicaments.gouv.fr/extrait.php?specid=63744069"
S_JOU="Jouneau et al. Prise en charge des exacerbations de BPCO, Presse Méd 2014 — https://pmc.ncbi.nlm.nih.gov/articles/PMC7118899"
S_SPLF16="Recommandations SPLF 2016 exacerbations de BPCO (synthèse) — https://www.lequotidiendupharmacien.fr/formation/specialites-medicales/les-nouvelles-recommandations-de-la-splf"
S_GOLD="GOLD 2025 Pocket Guide — https://goldcopd.org/wp-content/uploads/2024/11/Pocket-Guide-2025-v1.0-12Nov2024_WMV-Draft.pdf"
S_PNO="SPLF/SFMU/SRLF/SFAR/SFCTCV 2023 Pneumothorax spontané primaire (Ann Intensive Care) — https://link.springer.com/content/pdf/10.1186/s13613-023-01181-2.pdf"
S_PNO2="Pneumothorax : nouvelles recos SPLF (Rev Prat 2023) — https://www.larevuedupraticien.fr/article/pneumothorax-nouvelles-recos"
S_HEMO="Collège des enseignants de pneumologie, Item 205 Hémoptysie (2023) — https://cep.splf.fr/wp-content/uploads/2023/07/ITEM_205_HEMOPTYSIE-2023.pdf"
S_PLEU="BTS Guideline for pleural disease 2023 (Thorax) — https://thorax.bmj.com/content/78/11/1143.full.pdf"
S_EMER="Vidal : auto-injecteurs d'adrénaline, Emerade suspendu (2023) — https://www.vidal.fr/actualites/30231-auto-injecteurs-d-adrenaline-emerade-en-moins-des-tensions-en-plus.html"
REA="Toute réanimation qui débute = appel immédiat du senior / de la réa."
def F(id,t,blocks,lvl="base",c="Pneumo"):
    return {"id":id,"k":"patho","c":c,"t":t,"lvl":lvl,"b":[[a,"|".join(b)] for a,b in blocks]}

aag=F("aag","Asthme aigu grave de l'adulte",[
("En 1 phrase",["L'asthme aigu grave (AAG, ou exacerbation sévère d'asthme) est une crise qui ne cède pas au traitement habituel. Le danger est l'épuisement puis l'arrêt respiratoire. On traite tout de suite et on réévalue à 1 heure."]),
("Reconnaître",[
"Asthmatique connu : dyspnée sifflante, oppression, toux, crise qui dure ou s'aggrave malgré le salbutamol de ville",
"Gravité : parle par mots ou ne finit pas ses phrases, FR (fréquence respiratoire) > 30/min, FC (fréquence cardiaque) > 120/min, DEP (débit expiratoire de pointe) < 50 % de la valeur théorique ou du meilleur, SpO2 < 92 %",
"Menace vitale : silence auscultatoire, épuisement, troubles de conscience (somnolence, confusion), cyanose, bradypnée ou pauses, hypotension, PaCO2 normale ou élevée",
"Terrain à risque de crise mortelle : antécédent d'hospitalisation ou de ventilation pour asthme, corticothérapie orale récente, consommation de salbutamol importante ou croissante, âge > 70 ans"]),
("Diagnostics différentiels",[
"Anaphylaxie avec bronchospasme : exposition (aliment, piqûre, médicament), urticaire, hypotension : adrénaline IM d'abord (fiche ana)",
"OAP (œdème aigu du poumon) cardiogénique : âge, cardiopathie, crépitants, lignes B bilatérales à l'écho",
"Pneumothorax : douleur latéralisée, asymétrie auscultatoire, abolition du glissement pleural à l'écho (fiche pno)",
"Obstacle des voies aériennes supérieures (corps étranger, œdème laryngé, tumeur) : stridor inspiratoire, dysphonie (fiche pd_dyspnee_laryngee)",
"Embolie pulmonaire : facteurs de risque, peu de sibilants, tachycardie (fiche ep)",
"Exacerbation de BPCO (bronchopneumopathie chronique obstructive) : fumeur, dyspnée chronique, hypercapnie (fiche bpco)",
"Pneumonie : fièvre, foyer auscultatoire ou radiologique",
"Dysfonction des cordes vocales, hyperventilation : diagnostics d'élimination"]),
("Gravité / appeler",[REA,
"Réa immédiate : signes de menace vitale, PaCO2 ≥ 45 mmHg ou acidose, instabilité hémodynamique, DEP < 200 L/min, antécédent d'AAG en réanimation ou d'intubation",
"Senior : pas d'amélioration après 1 h de traitement bien conduit (un DEP amélioré de moins de 10 % est de mauvais pronostic)"]),
("Bilan",[
"DEP avant traitement puis à 30 min - 1 h (ne pas insister si détresse)",
"Scope, SpO2 continue",
"Gaz du sang si crise sévère ou non réponse au traitement initial : un gaz veineux suffit pour dépister (PCO2 veineuse < 45 mmHg = pas d'hypercapnie)",
"Radiographie thoracique seulement si doute diagnostique, non réponse, suspicion de pneumothorax ou de pneumonie",
"Kaliémie et glycémie (le salbutamol baisse le potassium) ; lactates si salbutamol IV"]),
("CAT immédiate",[
"1. Assis, O2 pour SpO2 94-98 %.",
"2. Salbutamol 5 mg nébulisé sous O2 6-8 L/min, toutes les 20 min la 1re heure, ou en nébulisation continue (préférée par la RFE française).",
"3. Ipratropium 0,5 mg ajouté à la 1re nébulisation (une dose unique semble aussi efficace que des doses répétées).",
"4. Corticoïde dans la 1re heure : 1 mg/kg d'équivalent méthylprednisolone, PO ou IV (IV si ne peut avaler), max 80 mg.",
"5. Réévaluer à 30 min - 1 h : parole, FR, SpO2, DEP.",
"6. Pas d'amélioration : appel réa. Après avis senior : sulfate de magnésium 2 g IV en 20 min, dose unique (non systématique). Salbutamol IV à la seringue électrique sous scope, en USI (unité de soins intensifs) ou réa, jamais en 1re intention.",
"7. Intubation si échec d'un traitement bien conduit, ou d'emblée si troubles de conscience ou bradypnée : séquence rapide, opérateur expérimenté (kétamine ou propofol + curare rapide), puis réglages de l'obstructif (fiche re_vm_bpco).",
"8. Doute d'anaphylaxie : adrénaline 0,5 mg IM avant tout."]),
("Doses",[
"Salbutamol nébulisé : 5 mg par nébulisation (dose fixe adulte), toutes les 20 min la 1re heure ; nébulisation continue possible à 5-10 mg/h",
"Ipratropium nébulisé : 0,5 mg (dose fixe adulte), puis toutes les 8 h si poursuivi",
"Méthylprednisolone IV ou prednisolone PO : 1 mg/kg, max 80 mg/j. Exemple 70 kg : 70 mg. Alternative : hydrocortisone 400 mg/j IV (100 mg toutes les 6 h)",
"Sulfate de magnésium IV : 2 g en 20 min, dose unique (dose fixe adulte, pas au poids ; BTS : 1,2 à 2 g). Ampoule à 15 % = 1,5 g/10 mL : 2 g = environ 13 mL, dilués dans 100 mL de NaCl 0,9 % selon protocole local",
"Salbutamol IV (Salbumol Fort 5 mg/5 mL) : 0,25 à 1,5 mg/h à la seringue électrique, adapté toutes les 10 min selon l'effet et la tolérance (pas de dose au poids chez l'adulte dans le RCP). Exemple : 5 mg dans 50 mL (0,1 mg/mL), 0,25 mg/h = 2,5 mL/h. Surveiller kaliémie, lactates, ECG"]),
("Ce que je dis à l'IDE",[
"« Assis, scope, SpO2 continue, O2 pour 94-98 %. »",
"« Aérosol salbutamol 5 mg + ipratropium 0,5 mg sous O2 6-8 L/min, salbutamol à refaire toutes les 20 min, DEP avant et après. »",
"« Méthylprednisolone 70 mg IV maintenant (ou prednisolone per os s'il avale). »",
"« Appelle-moi tout de suite s'il ne peut plus parler, s'endort, ne siffle plus ou si la SpO2 baisse. »"]),
("Pièges",[
"Thorax silencieux = gravité extrême, pas une amélioration",
"PaCO2 normale chez un asthmatique en crise = épuisement",
"Aucun sédatif ni anxiolytique hors intubation",
"Pas d'antibiotique systématique : seulement si pneumonie",
"Après intubation : ventiler lentement au ballon (auto-PEP, choc, pneumothorax)",
"Salbutamol IV à forte dose : hypokaliémie, tachycardie, acidose lactique (qui accélère la respiration et mime un échec)",
"Magnésium : ne pas répéter les doses (sécurité non établie)"]),
("Orientation",[
"Retour à domicile après environ 1 h si plus besoin de nébulisation, DEP ≥ 70 % de la théorique, SpO2 > 94 % en air, entourage favorable",
"Ordonnance de sortie : fiche o_asthme (corticoïde oral court, corticoïde inhalé, bronchodilatateur, plan d'action, débitmètre) ; revoir le médecin sous 1 semaine",
"Hospitalisation si réponse incomplète, terrain à risque ou isolement",
"Réanimation : critères du bloc Gravité"]),
("Sources",[S_RFE,S_VID,S_GINA,S_BTS,S_SALB])])

bpco=F("bpco","Exacerbation de BPCO",[
("En 1 phrase",["L'exacerbation de BPCO (bronchopneumopathie chronique obstructive) est une aggravation aiguë de la dyspnée, de la toux ou des crachats. Le danger : l'acidose hypercapnique (CO2 qui monte), qu'on traite par VNI (ventilation non invasive), et l'excès d'oxygène qui l'aggrave."]),
("Reconnaître",[
"BPCO connue ou fumeur : dyspnée qui augmente, toux, crachats plus abondants ou purulents",
"Gravité respiratoire : dyspnée de repos, cyanose, SpO2 < 90 %, tirage, muscles accessoires, respiration abdominale paradoxale, FR (fréquence respiratoire) > 25/min, toux inefficace",
"Hypercapnie : sueurs, HTA (hypertension artérielle), somnolence, confusion, astérixis",
"Gravité cardiovasculaire : FC > 110/min, troubles du rythme, hypotension, marbrures, œdèmes des membres inférieurs",
"Gaz du sang : pH < 7,35 et PaCO2 > 45 mmHg = acidose respiratoire ; PaO2 < 55 mmHg"]),
("Diagnostics différentiels",[
"Embolie pulmonaire : environ 1 hospitalisé sur 4 ; douleur thoracique, syncope, PaCO2 plus basse que d'habitude (fiche ep)",
"OAP (œdème aigu du poumon) et insuffisance cardiaque : orthopnée, crépitants, lignes B à l'écho, BNP (peptide natriurétique) (fiche oap)",
"Pneumothorax : douleur latéralisée, dégradation brutale, écho (fiche pno)",
"Pneumonie : fièvre > 38,5 °C, signes en foyer, opacité systématisée",
"SCA (syndrome coronarien aigu) ou trouble du rythme : ECG, troponine",
"Iatrogène : sédatifs, opioïdes, oxygène à fort débit",
"Asthme aigu grave chez un sujet jeune non fumeur (fiche aag)"]),
("Gravité / appeler",[REA,
"Réa / USI (unité de soins intensifs) : pH < 7,25, échec de VNI à 1-2 h, troubles de conscience, épuisement, instabilité hémodynamique",
"SpO2 < 88 % sous O2",
"IOT (intubation orotrachéale) : échec ou impossibilité de VNI, arrêt respiratoire, pauses avec coma, inhalation massive, encombrement majeur persistant, état de choc, arythmie ventriculaire"]),
("Bilan",[
"Gaz du sang artériel en notant le débit d'O2, à refaire 30 min - 1 h après tout réglage d'O2 ou de VNI",
"Radiographie thoracique, ECG",
"NFS, ionogramme, urée, créatinine ; BNP et troponine si doute cardiaque",
"ECBC (examen cytobactériologique des crachats) si crachats purulents, échec d'antibiotique ou BPCO sévère ; hémocultures si fièvre",
"Échographie pleuro-pulmonaire pour éliminer OAP, pneumothorax, épanchement ; angioscanner si suspicion d'embolie pulmonaire"]),
("CAT immédiate",[
"1. Demi-assis. O2 titré pour SpO2 88-92 % (lunettes ou masque Venturi), gaz du sang à 30 min.",
"2. Nébulisations à l'AIR (pas à l'O2) : salbutamol 5 mg + ipratropium 0,5 mg, à répéter selon la réponse. Garder les lunettes à O2 pendant l'aérosol.",
"3. pH < 7,35 et PaCO2 > 45 mmHg malgré le traitement : VNI (fiche re_vni), surveillance rapprochée, intubation à portée de main.",
"4. Corticoïde si hospitalisé : prednisolone 40 mg/j pendant 5 jours, arrêt sans décroissance (pas systématique en ambulatoire).",
"5. Antibiotique si crachats purulents (ou BPCO très sévère, ou VNI) : amoxicilline-acide clavulanique, 5 jours.",
"6. Thromboprophylaxie par HBPM (héparine de bas poids moléculaire) si hospitalisé, sauf contre-indication.",
"7. Kinésithérapie de drainage si encombrement.",
"8. Échec de VNI ou critères d'IOT : réa."]),
("Préhospitalier (sans gaz)",[
"VNI précoce si travail respiratoire élevé : tirage, muscles accessoires, respiration abdominale paradoxale, FR élevée",
"Signes d'hypercapnie : sueurs, HTA, somnolence, astérixis",
"Contre-indications de la VNI : besoin immédiat d'IOT, arrêt imminent, coma ne protégeant pas les voies aériennes (le coma hypercapnique n'est pas une contre-indication absolue : avis senior), vomissements ou encombrement majeur, instabilité, PNO (pneumothorax) non drainé"]),
("Doses",[
"Salbutamol nébulisé : 5 mg (dose fixe adulte), gaz vecteur air",
"Ipratropium nébulisé : 0,5 mg (dose fixe adulte)",
"Prednisolone PO : 40 mg/j (dose fixe, pas au poids ; environ 0,5 mg/kg à 70 kg) pendant 5 jours",
"Amoxicilline-acide clavulanique : 1 g/125 mg × 3/j PO (ou IV si voie orale impossible), 5 jours. Allergie : pristinamycine 1 g × 3/j",
"HBPM préventive : selon protocole local et fonction rénale"]),
("Ce que je dis à l'IDE",[
"« O2 aux lunettes pour 88-92 %, pas plus. Gaz du sang maintenant et dans 30 min. »",
"« Aérosols salbutamol 5 mg + ipratropium 0,5 mg à l'air médical, pas à l'oxygène. »",
"« Prépare la VNI. Appelle-moi s'il s'endort, transpire, devient confus, ou si la SpO2 descend sous 88 %. »"]),
("Pièges",[
"O2 à fort débit ou aérosols sous O2 : majoration de l'hypercapnie et coma",
"Somnolence = hypercapnie jusqu'à preuve du contraire : gaz du sang",
"VNI qui traîne : réévaluer à 1-2 h, ne pas retarder une intubation nécessaire",
"Rater une embolie pulmonaire, un pneumothorax, une insuffisance cardiaque",
"Sédatifs et antitussifs contre-indiqués ; théophylline et mucolytiques inutiles",
"BPCO hypercapnique chronique ventilée : ne pas viser une PaCO2 normale (alcalose)"]),
("Orientation",[
"Réa / USI : critères du bloc Gravité, toute VNI hors unité entraînée",
"Hospitalisation : signes de gravité, BPCO sévère ou sous O2 à domicile, comorbidités, échec du traitement de ville, isolement",
"Sortie : ordonnance o_bpcoo, réévaluation du traitement de fond, kinésithérapie, réhabilitation respiratoire, arrêt du tabac ; spirométrie à distance si la BPCO est révélée par l'exacerbation"]),
("Sources",[S_JOU,S_SPLF16,S_GOLD])])

pno=F("pno","Pneumothorax spontané",[
("En 1 phrase",["Le pneumothorax (PNO) est de l'air dans la plèvre. Primaire (sujet jeune sans maladie pulmonaire) et bien toléré : souvent une simple surveillance. Secondaire (BPCO, emphysème) : plus grave, drain. Compressif : choc, décompression immédiate."]),
("Reconnaître",[
"Douleur thoracique latérale brutale, dyspnée, toux sèche ; homme jeune, longiligne, fumeur (tabac, cannabis)",
"Murmure vésiculaire diminué, tympanisme du côté atteint",
"Compressif = détresse respiratoire ou instabilité hémodynamique : hypotension, turgescence jugulaire, désaturation, pressions d'insufflation qui montent chez le ventilé",
"Grand PNO : décollement sur toute la hauteur de la ligne axillaire ET ≥ 2 cm au niveau du hile sur la radio de face"]),
("Diagnostics différentiels",[
"SCA (syndrome coronarien aigu) : ECG, troponine",
"Embolie pulmonaire : facteurs de risque, tachycardie, poumon sec à l'écho",
"Dissection aortique : douleur migratrice, asymétrie tensionnelle",
"Bulle d'emphysème géante chez le BPCO : à ne pas drainer, scanner si doute",
"Péricardite : douleur positionnelle, ECG",
"Rupture de l'œsophage : douleur après vomissements, emphysème du médiastin, hydropneumothorax gauche",
"Pneumonie ou pleurésie : fièvre, matité"]),
("Gravité / appeler",[REA,
"PNO compressif : décompression avant toute imagerie, puis drain",
"Appel senior : PNO bilatéral, hémopneumothorax, PNO secondaire, patient ventilé, échec d'exsufflation",
"Chirurgien thoracique : hémopneumothorax, bilatéral, fuite d'air persistante"]),
("Bilan",[
"Radiographie thoracique de face en inspiration (pas de cliché en expiration)",
"Échographie : abolition du glissement pleural + lignes A, point poumon = certitude ; utile pour guider le geste et chercher un PNO résiduel. Sans signe de gravité, ne pas poser le diagnostic sur l'écho seule",
"Scanner thoracique faible dose si doute (bulle ou PNO, PNO secondaire)",
"Gaz du sang si PNO secondaire ; NFS et hémostase si drain"]),
("CAT immédiate",[
"1. Compressif : O2, décompression à l'aiguille au 2e espace intercostal sur la ligne médioclaviculaire ou au 4e espace sur la ligne axillaire moyenne (fiche tr_g_exsuff), puis drain immédiatement.",
"2. Primaire petit et bien toléré : surveillance, pas d'O2 systématique, pas de repos strict au lit. Sortie si stable cliniquement et radiologiquement à 4 h.",
"3. Primaire grand sans gravité : évacuer l'air, de préférence en ambulatoire. Exsufflation à l'aiguille sous anesthésie locale, par voie antérieure (2e ou 3e espace, en dehors de la ligne médioclaviculaire) ou axillaire, repérage écho avant le geste. Ou mini-drain ≤ 14 F avec valve unidirectionnelle.",
"4. Échec de l'exsufflation : drain de petit calibre ≤ 14 F (fiche drain) ou cathéter type Fuhrman relié à une valve de Heimlich.",
"5. Drainage passif d'abord (valve ou bocal sans aspiration). Aspiration -5 à -20 cmH2O seulement si le poumon ne se réexpand pas.",
"6. Secondaire (BPCO, emphysème) : drainage en 1re intention si la taille le permet, hospitalisation au moins 24 h.",
"7. Bilatéral ou hémopneumothorax : drain en urgence si gravité ou grand PNO, avis centre expert.",
"8. Antalgie multimodale pour tous ; anesthésie locale de la paroi avant tout geste."]),
("Doses",[
"Lidocaïne 1 % (10 mg/mL) en infiltration : max 3 mg/kg sans adrénaline. Exemple 70 kg : 210 mg = 21 mL",
"Paracétamol 1 g toutes les 6 h IV ou PO, max 4 g/j (adapter si < 50 kg)",
"Décompression : cathéter 14 G long de 8 cm de préférence chez l'adulte"]),
("Ce que je dis à l'IDE",[
"« Scope, SpO2, VVP (voie veineuse périphérique). Pas d'O2 s'il sature bien. »",
"« Prépare le kit d'exsufflation et la lidocaïne, j'amène l'écho. »",
"« S'il devient hypotendu ou désature d'un coup : tu m'appelles, je décomprime. »"]),
("Pièges",[
"Patient ventilé ou mis en VNI avec un PNO non drainé : risque de compression",
"Drainer une grosse bulle d'emphysème prise pour un PNO",
"Drain clampé ou coudé : récidive compressive",
"Œdème de réexpansion après évacuation rapide d'un PNO ancien",
"PNO cataménial ou chez une femme enceinte : avis spécialisé"]),
("Orientation",[
"Ambulatoire seulement si : stable après évacuation, consignes écrites 24 h/24 avec numéros (dont le 15), comprises, pas seul 24-48 h, structure de soins à moins de 1 h. Sortie la nuit possible",
"Contrôle échographique ou radiographique à 24-72 h, consultation de pneumologie après chaque épisode",
"Arrêt du tabac et du cannabis : proposer une aide",
"Avion : pas avant 2 semaines après la résolution. Plongée en bouteille contre-indiquée à vie. Pas de sport intense ou de contact avant résolution",
"Chirurgie (pleurodèse) discutée dès le 2e épisode, ou dès le 1er si hémopneumothorax, bilatéral, signes de gravité, fuite persistante, métier à risque (personnel navigant), grossesse"]),
("Sources",[S_PNO,S_PNO2])])

hemo=F("pneumo_hemoptysie","Hémoptysie grave",[
("En 1 phrase",["L'hémoptysie est du sang venant des voies aériennes sous la glotte, rejeté en toussant. Le danger n'est pas l'anémie mais l'asphyxie : les bronches contiennent environ 200 mL. Toute hémoptysie est une urgence, car elle peut récidiver massivement."]),
("Reconnaître",[
"Sang rouge vif, aéré, rejeté lors d'un effort de toux ; prodromes possibles : chaleur rétrosternale, chatouillement laryngé, goût métallique, angoisse",
"Estimer le volume : cuillère environ 10 mL, verre ou crachoir aux 3/4 environ 100 mL, bol aux 3/4 environ 500 mL",
"Causes principales : cancer bronchique, tuberculose (active ou séquelles), dilatation des bronches, aspergillome, embolie pulmonaire (souvent faible volume), pneumonie nécrosante, malformation artérioveineuse, hémorragie alvéolaire (OAP, rétrécissement mitral, vascularite, toxiques comme le crack), anticoagulants. Plus d'un tiers restent sans cause"]),
("Diagnostics différentiels",[
"Hématémèse : antécédents digestifs, effort de vomissement, débris alimentaires (attention : une hémoptysie avalée peut être revomie)",
"Épistaxis postérieure ou saignement pharyngo-laryngé : examen ORL",
"OAP (œdème aigu du poumon) avec crachats rosés mousseux : cardiopathie, crépitants",
"Hémorragie alvéolaire : opacités bilatérales, anémie, parfois atteinte rénale (vascularite)",
"Embolie pulmonaire : douleur, facteurs de risque, faible volume"]),
("Gravité / appeler",[REA,
"Grave si : volume ≥ 200 mL chez un sujet sain, ou volume même modéré chez un insuffisant respiratoire, ou retentissement respiratoire (désaturation, détresse), ou persistance malgré le traitement",
"Appeler tôt réa et radiologue interventionnel : l'embolisation des artères bronchiques est le traitement de 1re intention de l'hémoptysie menaçant la vie",
"Pas de radiologie interventionnelle sur place : transfert précoce vers un centre expert, via la régulation (15)"]),
("Bilan",[
"SpO2, PA, FC ; gaz du sang si désaturation",
"NFS, plaquettes, TP, INR, TCA, anti-Xa ou dosage spécifique de l'anticoagulant oral, groupe sanguin et RAI",
"ECG (avant tout vasoconstricteur)",
"Angioscanner thoracique (temps artériel aortique) = examen clé, à faire en premier, sans attendre la fibroscopie",
"Fibroscopie bronchique (pneumologue) : localise le saignement, traite parfois ; recherche de BK (bacille de Koch) si tuberculose possible"]),
("CAT immédiate",[
"1. Position : décubitus latéral COUCHÉ SUR LE CÔTÉ QUI SAIGNE si connu (protège le poumon sain), ou demi-assis.",
"2. O2 pour SpO2 > 90 %. Scope, 2 VVP de bon calibre, recueil du sang dans un récipient gradué.",
"3. Arrêter anticoagulants et antiagrégants, antagoniser si besoin (fiches dédiées).",
"4. Appel réa, radiologue interventionnel et pneumologue ; angioscanner dès que le patient est stable.",
"5. Hémoptysie massive avec asphyxie : intubation par un opérateur expérimenté, sonde de gros calibre ; idéalement double lumière, sinon intubation sélective du côté sain ou ballonnet bloquant la bronche qui saigne.",
"6. Vasoconstricteur IV (terlipressine, hors AMM) si grave et embolisation impossible ou retardée : décision du senior ou de la réa, après ECG ; contre-indiqué si maladie athéromateuse ; il gêne l'embolisation pendant environ 6 h.",
"7. Acide tranexamique IV ou nébulisé : possible, non systématique.",
"8. Traitement de la cause (ex. antituberculeux) ; chirurgie seulement à froid ou après échec de l'embolisation."]),
("Doses",[
"Acide tranexamique IV : 1 g en 10 min (dose adulte de l'appli, fiche m_31), adapter si insuffisance rénale",
"Terlipressine : dose fixée par la réa ou le protocole local (hors AMM dans cette indication)",
"Antagonisation des anticoagulants : voir fiches dédiées"]),
("Ce que je dis à l'IDE",[
"« Couche-le sur le côté qui saigne, O2 pour plus de 90 %, scope, deux voies veineuses. »",
"« NFS, hémostase, groupe et RAI, ECG. Garde tout ce qu'il crache dans un pot gradué. »",
"« Aspiration prête au lit. Si ça saigne à pleine bouche ou s'il désature, tu m'appelles et on appelle la réa. »"]),
("Pièges",[
"Sous-estimer une petite hémoptysie : elle peut annoncer une hémoptysie massive",
"Coucher le patient sur le côté sain : le sang inonde le bon poumon",
"Attendre la fibroscopie avant l'angioscanner",
"Terlipressine chez un coronarien ou un artéritique",
"BPCO qui crache du sang : la BPCO n'en est pas la cause, chercher un cancer"]),
("Orientation",[
"Hémoptysie grave : réanimation ou soins intensifs respiratoires, dans un centre avec radiologie interventionnelle",
"Hémoptysie de faible abondance : hospitalisation en pneumologie pour bilan (angioscanner, fibroscopie), le plus souvent"]),
("Sources",[S_HEMO])],lvl="avance")

ep=F("pneumo_epanchement","Épanchement pleural aux urgences",[
("En 1 phrase",["Un épanchement pleural est du liquide entre le poumon et la paroi. Il devient urgent s'il est mal toléré (abondant), infecté (pleurésie purulente : il faut drainer) ou sanglant (hémothorax). Bilatéral dans une insuffisance cardiaque : on traite le cœur, on ne ponctionne pas d'emblée."]),
("Reconnaître",[
"Dyspnée, douleur thoracique majorée par l'inspiration, toux sèche aux changements de position",
"Matité, abolition du murmure vésiculaire et des vibrations vocales",
"Échographie : image anéchogène au-dessus du diaphragme ; échos internes, cloisons ou aspect hétérogène = exsudat ou infection probable",
"Fièvre + pneumonie + épanchement = épanchement parapneumonique, voire empyème (pus)"]),
("Diagnostics différentiels",[
"Hémothorax : traumatisme, anticoagulant, dissection aortique rompue (épanchement gauche, choc)",
"Empyème : fièvre, sepsis, liquide trouble ou purulent",
"Rupture de l'œsophage : épanchement gauche après vomissements",
"Épanchement péricardique ou tamponnade : écho cardiaque",
"Condensation pulmonaire ou atélectasie sans liquide : écho",
"Ascite ou collection sous-diaphragmatique : écho abdominale",
"Embolie pulmonaire : petit épanchement, douleur, tachycardie"]),
("Gravité / appeler",[REA,
"Détresse respiratoire, épanchement massif avec déviation du médiastin du côté opposé",
"Sepsis avec épanchement, liquide purulent : drain et avis pneumologue",
"Hémothorax : chirurgien thoracique (fiche drain)",
"Patient sous anticoagulant ou avec troubles de l'hémostase : rapport bénéfice/risque de la ponction avec le senior"]),
("Bilan",[
"Échographie pleurale : abondance, cloisons, échogénicité, repérage",
"Radiographie thoracique",
"Sang : NFS, CRP, ionogramme, créatinine, protides et LDH (lactate déshydrogénase) sériques (pour comparer au liquide), hémostase ; hémocultures si fièvre",
"BNP ou NT-proBNP si une insuffisance cardiaque est possible",
"Liquide pleural : voir CAT et fiche re_g_pleurale"]),
("CAT immédiate",[
"1. Demi-assis, O2 si hypoxémie.",
"2. Bilatéral dans un contexte typique d'insuffisance cardiaque : traiter l'insuffisance cardiaque (fiche oap) sans ponction. Ponctionner si fièvre, douleur, asymétrie franche ou absence d'amélioration.",
"3. Unilatéral inexpliqué ou fébrile : ponction exploratrice TOUJOURS guidée par l'écho (fiche re_g_pleurale). Envoyer : pH sur seringue à gaz (sans héparine ni anesthésique), protides, LDH, glucose, bactériologie (tube sec + flacons d'hémoculture 5-10 mL chacun), cytologie 25-50 mL.",
"4. Mal toléré : ponction évacuatrice lente. Arrêter si toux, douleur thoracique, malaise ou désaturation ; volume maximal à fixer avec le senior.",
"5. Infection : pH ≤ 7,2, pus franc ou germe à l'examen direct = drain de petit calibre (≤ 14 F) + antibiotique. pH entre 7,2 et 7,4 : drain à discuter si LDH > 900 UI/L. Sans pH : glucose < 3,3 mmol/L = infection probable.",
"6. Hémothorax : drain de gros calibre (fiche drain), avis chirurgical.",
"7. Traiter la cause : pneumonie, insuffisance cardiaque, cancer (avis pneumologue)."]),
("Interpréter",[
"Critères de Light : EXSUDAT si au moins un : protides pleural/sérique > 0,5 ; LDH pleural/sérique > 0,6 ; LDH pleurale > 2/3 de la limite haute sérique",
"Transsudat : insuffisance cardiaque, cirrhose, hypoalbuminémie, syndrome néphrotique",
"Exsudat : infection, cancer, embolie pulmonaire, tuberculose, maladie inflammatoire"]),
("Doses",[
"Lidocaïne 1 % (10 mg/mL) pour l'anesthésie locale : max 3 mg/kg sans adrénaline. Exemple 70 kg : 210 mg = 21 mL",
"Antibiotique d'une infection pleurale : actif aussi sur les anaérobies, choix selon protocole local ou infectiologue"]),
("Ce que je dis à l'IDE",[
"« Je ponctionne sous écho : prépare le kit, la lidocaïne, une seringue à gaz pour le pH, tubes de biochimie, cytologie et deux flacons d'hémoculture. »",
"« Le pH part tout de suite au gaz du sang, il ne doit pas attendre. »",
"« Pendant l'évacuation : tu m'arrêtes s'il tousse, a mal, fait un malaise ou désature. »"]),
("Pièges",[
"pH faussé par la lidocaïne, l'héparine ou un retard d'analyse",
"Ponctionner sans écho ou trop bas : foie, rate",
"Évacuer trop vite ou trop : œdème de réexpansion",
"Ponctionner d'emblée un épanchement bilatéral d'insuffisance cardiaque typique",
"Oublier l'hémothorax chez un patient anticoagulé ou traumatisé"]),
("Orientation",[
"Infection pleurale drainée : hospitalisation (pneumologie ou réa selon la gravité)",
"Transsudat cardiaque : cardiologie ou médecine selon la tolérance",
"Suspicion de cancer bien toléré : avis pneumologue rapide pour la suite du bilan"]),
("Sources",[S_PLEU])])

ops=[]
for f,why in [(aag,"Fiche trop légère : réécriture complète au format (DD, gravité selon RFE SFMU-SRLF 2018, doses vérifiées, corticoïde max 80 mg, MgSO4 non systématique après avis senior, salbutamol IV selon RCP, critères de sortie)."),
 (bpco,"Fiche sans Reconnaître ni DD : réécriture complète (gravité selon SPLF, DD dont EP ~25 %, nébulisation à l'air, durées 5 j, thromboprophylaxie, orientation)."),
 (pno,"Fiche trop légère : réécriture selon les recommandations françaises 2023 (taille ≥ 2 cm au hile, abstention, exsufflation, drain ≤ 14 F, drainage passif, ambulatoire, avion, plongée)."),
 (hemo,"Fiche manquante : hémoptysie grave (risque d'asphyxie, embolisation artérielle bronchique)."),
 (ep,"Fiche manquante : épanchement pleural (seul le geste de ponction existait, sans conduite diagnostique ni critères de drainage).")]:
    ops.append({"op":"fiche","f":f,"why":why})

ops.append({"op":"rep","id":"ide_1","bloc":"Je te demande","old":"Demi-assis, SpO2 continue, O2 pour SpO2 > 94 % (88-92 % si BPCO)","new":"Demi-assis, SpO2 continue, O2 pour SpO2 94-98 % (88-92 % si BPCO ou risque d'hypercapnie)","why":"Borne haute pour éviter l'hyperoxie, cohérence avec la fiche aag (RFE 2018 : 94-98 %)."})
ops.append({"op":"fiche","f":{"id":"o_anaph","k":"ordo","c":"Allergo","t":"Sortie après anaphylaxie","mn":None,"rxf":None,
 "rx":"Adrénaline auto-injectable 0,3 mg (Anapen, EpiPen ou Jext) : 2 stylos, à injecter dans la cuisse en cas de récidive puis appeler le 15\nDesloratadine 5 mg : 1 comprimé par jour pendant 3 jours\nConsultation allergologique à programmer\nÉviction de l'allergène suspecté\n\nReconsulter en urgence si : gonflement du visage ou de la gorge, gêne respiratoire, malaise : injecter l'adrénaline et appeler le 15.","b":[]},
 "why":"Emerade : distribution suspendue depuis mai 2023, ne plus le prescrire (ANSM/Vidal) ; remplacé par EpiPen."})
json.dump(ops,open('/tmp/content/patch_pneumo.json','w'),ensure_ascii=False,indent=1)
print(len(ops))
