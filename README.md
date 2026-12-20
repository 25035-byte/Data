# Recherche de données

Application Next.js pour explorer un fichier de données directement dans le navigateur :
importez un CSV ou un classeur Excel, puis recherchez, filtrez, triez et analysez chaque colonne.
Le fichier n'est jamais envoyé sur un serveur.

## Fonctionnalités

- Import CSV, TSV et Excel `.xlsx` (choix de la feuille si le classeur en a plusieurs), jusqu'à 50 Mo
- Détection automatique du séparateur (`,` `;` tabulation) et du type de chaque colonne : nombre, date ou texte
- Nombres au format français (`1 234,5`) ou anglais (`1,234.5`), dates `2025-03-14` ou `14/03/2025`
- Recherche dans toutes les colonnes, sans tenir compte des accents ni des majuscules, avec surlignage
- Filtres par colonne : intervalle pour les nombres et les dates, liste de valeurs ou « contient » pour le texte
- Tri par colonne, pagination (25, 50 ou 100 lignes)
- Répartition de chaque colonne dans l'en-tête du tableau, et détail dans le panneau latéral :
  remplies, vides, distinctes, moyenne, médiane, écart-type, coefficient de variation, histogramme, valeurs fréquentes
- Export CSV des lignes affichées
- Sur téléphone : affichage en fiches (une par ligne) ou en tableau, panneau des colonnes en tiroir
- Texte arabe affiché de droite à gauche automatiquement dans les cellules
- Jeu d'exemple fictif : contrôle qualité de 140 lots de comprimés de metformine 500 mg

## Démarrer

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

## Mise en ligne sur Vercel

Importer le dépôt dans Vercel : le framework Next.js est détecté automatiquement, aucune variable d'environnement n'est nécessaire.

## Structure

```
src/
  app/            page d'accueil, mise en page, styles globaux (jetons de couleur)
  components/     Welcome (import), Explorer (écran principal), DataTable, ColumnPanel, Charts, ui
  lib/
    data.ts       lecture des nombres et des dates, détection des types
    load.ts       lecture des fichiers CSV et Excel
    analyse.ts    recherche, filtres, tri, statistiques, export CSV
    sample.ts     jeu d'exemple
```

## Technologies

Next.js (App Router), React, TypeScript, Tailwind CSS, Papa Parse (CSV), read-excel-file (Excel), polices IBM Plex.
