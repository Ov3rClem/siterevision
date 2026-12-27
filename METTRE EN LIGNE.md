# Mettre le site en ligne avec la sauvegarde

Compte environ un quart d'heure, une seule fois. Les deux services ont une formule gratuite.

## 1. Créer la sauvegarde (Supabase)

1. Crée un compte sur https://supabase.com, puis un nouveau projet. Choisis une région en Europe.
2. Dans le menu, ouvre **SQL Editor**. Colle tout le contenu du fichier `outils/supabase.sql`, puis clique sur **Run**.
3. Dans les réglages du projet, trouve :
   - l'adresse du projet, du type `https://xxxx.supabase.co` ;
   - la clé **publishable**, qui commence par `sb_publishable_` (page API Keys).
4. Ouvre `sauvegarde.js` avec le Bloc-notes et colle ces deux valeurs entre les guillemets :

   ```
   url: 'https://xxxx.supabase.co',
   cle: 'sb_publishable_xxxx'
   ```

Ne colle jamais la clé « secret » ou « service_role » : elle donne accès à tout.

## 2. Mettre le site en ligne (GitHub Pages)

1. Crée un compte sur https://github.com, puis un nouveau dépôt (**New repository**), par exemple `revisions`. Avec un compte gratuit, il doit être **Public**.
2. Dans le dépôt vide, clique sur **uploading an existing file**.
3. Ouvre le dossier `Site final` sur ton PC, sélectionne **tout ce qu'il contient** (Ctrl + A) et fais-le glisser dans la page. Ne glisse pas le dossier lui-même : `index.html` doit se trouver à la racine du dépôt.
4. Attends la fin de l'envoi, puis clique sur **Commit changes**.
5. Va dans **Settings > Pages**. Sous **Branch**, choisis `main` et `/ (root)`, puis **Save**.
6. Au bout de quelques minutes, ton site est sur `https://ton-pseudo.github.io/revisions/`.

Pour changer un fichier plus tard, par exemple `sauvegarde.js` : **Add file > Upload files**, dépose le nouveau fichier, puis **Commit changes**. La mise à jour peut prendre une dizaine de minutes à apparaître.

## 3. Relier tes appareils

1. Sur le premier appareil, ouvre le site. En bas de la page Aujourd'hui, touche la ligne sur la progression, puis **Créer mon code**.
2. Touche **Copier le lien** et envoie-le-toi. Ouvre-le sur l'autre appareil, puis touche **Relier cet appareil**.
3. Note le code quelque part. Sans lui, tu ne peux pas retrouver ta progression sur un nouvel appareil.

Tu avais déjà avancé sur une autre version du site ? Avant de créer ton code, va dans **Ma sauvegarde > Copie de secours** : copie ta progression sur l'ancienne version, puis charge-la sur la nouvelle.

## Bon à savoir

- Supabase met en pause un projet gratuit resté environ une semaine sans activité. Tes données sont gardées : relance le projet depuis ton compte Supabase.
- Sans connexion, une page déjà ouverte continue d'enregistrer sur l'appareil. L'envoi se fait au retour du réseau.
- Les moteurs de recherche sont priés de ne pas afficher le site, mais toute personne qui a l'adresse peut l'ouvrir. Un dépôt public est aussi visible par tout le monde sur GitHub. Ta progression, elle, reste protégée par ton code.
