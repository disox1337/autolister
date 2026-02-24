# Brainrot Broker - PRD

## Problem Statement
Système pour gérer les brainrots Roblox avec:
1. Script Lua pour récupérer les données (nom, mutations, GPS)
2. Site web pour importer, rechercher sur Eldorado, comparer prix, uploader screenshots
3. Listage sur Eldorado avec cookies d'authentification et delivery time de 20 minutes

## User Personas
- Joueurs Roblox qui font du trading de brainrots sur Eldorado
- Utilisateurs cherchant à optimiser leur pricing vs concurrence

## Core Requirements (Static)
- Import brainrots via JSON (copier-coller depuis script Lua)
- Web scraping Eldorado pour comparaison de prix
- Prix suggéré automatiquement (5% moins cher que la concurrence)
- Upload de screenshots pour chaque brainrot
- Configuration cookies Eldorado pour authentification
- Listage avec delivery time 20 minutes

## What's Been Implemented (Jan 2026)
### Backend (FastAPI)
- Import brainrots POST /api/brainrots/import
- CRUD brainrots GET/DELETE /api/brainrots
- Recherche Eldorado POST /api/brainrots/{id}/search-eldorado
- Upload screenshot POST /api/brainrots/{id}/screenshot
- Gestion cookies Eldorado POST/GET/DELETE /api/eldorado/*
- Listage Eldorado POST /api/brainrots/{id}/list-eldorado
- Script Lua GET /api/lua-script

### Frontend (React + Shadcn UI)
- Dashboard avec 5 stats cards
- Terminal d'import style hacker
- Cartes brainrot avec mutations, GPS, prix
- Dialog configuration cookies Eldorado
- Dialog upload screenshot (drag & drop)
- Bouton Lister avec validation requirements
- Recherche individuelle et globale Eldorado

## Prioritized Backlog
### P0 (Done)
- ✅ Import/Export brainrots
- ✅ Recherche Eldorado (simulée)
- ✅ Configuration cookies
- ✅ Listage avec delivery 20 min

### P1 (À faire)
- Intégration réelle API Eldorado (nécessite reverse engineering)
- Notifications quand un brainrot est vendu

### P2 (Nice to have)
- Historique des ventes
- Analytics de prix
- Multi-compte Eldorado

## Next Tasks
1. Tester avec vrais cookies Eldorado pour affiner le listage
2. Améliorer parsing du script Lua selon structure réelle du jeu
