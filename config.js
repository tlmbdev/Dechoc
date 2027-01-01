/* Le Petit Déchoc — configuration du compte FACULTATIF (synchro de la progression de révision).
   © 2026 Dr Théodore Lombe — tous droits réservés.
   Tant que supabaseUrl OU supabaseAnonKey est vide : aucun bouton de compte, aucune requête réseau, appli identique.
   Pour activer : voir docs/SUPABASE.md, remplir les champs ci-dessous, puis bash tools/bump_version.sh (nouveau cache).
   supabaseUrl     : https://<ref>.supabase.co          (Project Settings › API › Project URL)
   supabaseAnonKey : clé « anon » / « publishable »      (publique par conception ; JAMAIS la clé service_role)
   contact         : adresse de contact RGPD affichée dans la page Confidentialité
   redirectUrl     : adresse où renvoie le lien du mail (par défaut l'appli publiée) */
window.PDL_CFG={supabaseUrl:"",supabaseAnonKey:"",contact:"",redirectUrl:"https://tlmbdev.github.io/Dechoc/"};
