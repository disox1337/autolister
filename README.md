# 🎮 Brainrot Broker

> Outil de gestion et listing automatique de brainrots Roblox sur Eldorado

---

## 📋 Table des matières

1. [Comment ça marche](#-comment-ça-marche)
2. [Guide d'utilisation](#-guide-dutilisation)
3. [Script Lua Roblox](#-script-lua-roblox)
4. [Configuration Eldorado](#-configuration-eldorado)
5. [Installation locale](#-installation-locale)
6. [Structure du projet](#-structure-du-projet)

---

## 🔄 Comment ça marche

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   ROBLOX        │     │   SITE WEB      │     │   ELDORADO      │
│   Script Lua    │────▶│   Brainrot      │────▶│   Listing       │
│   (récupère     │     │   Broker        │     │   automatique   │
│   tes brainrots)│     │   (compare prix)│     │   (20 min)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### Flux complet :

1. **Dans Roblox** : Tu exécutes le script Lua → Il récupère tous tes brainrots (nom, mutations, GPS)
2. **Copier-coller** : Le script génère du JSON → Tu le copies
3. **Sur le site** : Tu colles les données → Import automatique
4. **Recherche Eldorado** : Le site cherche les mêmes brainrots sur Eldorado
5. **Comparaison** : Il trouve le prix le moins cher et te suggère 5% de moins
6. **Screenshot** : Tu ajoutes une capture d'écran de chaque brainrot
7. **Listing** : Tu cliques "Lister" → Offre créée avec 20 min de delivery

---

## 📖 Guide d'utilisation

### Étape 1 : Récupérer le script Lua

1. Va sur le site Brainrot Broker
2. Clique sur **"Script Lua"** en haut à droite
3. Clique **"Copier le script"**

### Étape 2 : Exécuter dans Roblox

1. Ouvre ton exécuteur Roblox (Synapse, Script-Ware, etc.)
2. Colle le script
3. Lance-le dans le jeu Brainrot Clicker
4. Le JSON de tes brainrots apparaît dans la console
5. Copie le JSON (ou il est auto-copié dans le presse-papiers)

### Étape 3 : Importer sur le site

1. Va dans l'onglet **"Importer"**
2. Colle le JSON dans le terminal
3. Clique **"Importer"**
4. Tes brainrots apparaissent dans "Mes Brainrots"

### Étape 4 : Rechercher les prix Eldorado

1. Clique **"Rechercher Tous"** pour scanner tous tes brainrots
2. Ou clique **"Rechercher"** sur une carte individuelle
3. Le site trouve les offres similaires et calcule un prix compétitif

### Étape 5 : Ajouter les screenshots

1. Clique sur la zone image d'une carte OU sur le menu → "Ajouter Screenshot"
2. Glisse ton image ou clique pour sélectionner
3. Clique **"Uploader"**

### Étape 6 : Configurer Eldorado (pour le listing)

1. Clique sur **"Configurer Eldorado"** en haut
2. Récupère tes cookies (voir section suivante)
3. Colle-les et clique **"Sauvegarder"**

### Étape 7 : Lister sur Eldorado

1. Une fois que tu as : ✅ Screenshot ✅ Prix ✅ Cookies Eldorado
2. Clique **"Lister"** sur la carte
3. Confirme le prix
4. L'offre est créée avec 20 minutes de delivery time !

---

## 🎯 Script Lua Roblox

### Script complet :

```lua
-- Brainrot Broker - Script Lua pour Roblox
-- Copiez ce script dans votre executeur Roblox

local HttpService = game:GetService("HttpService")

local function getBrainrots()
    local brainrots = {}
    local player = game.Players.LocalPlayer
    
    -- Chercher le dossier des brainrots (ajustez selon le jeu)
    local brainrotFolder = player:FindFirstChild("Brainrots") 
        or player:FindFirstChild("Data") 
        or player:FindFirstChild("Inventory")
    
    if brainrotFolder then
        for _, brainrot in pairs(brainrotFolder:GetChildren()) do
            local data = {
                name = brainrot.Name,
                mutations = {},
                gps = 0
            }
            
            -- Recuperer les mutations
            local mutationsFolder = brainrot:FindFirstChild("Mutations")
            if mutationsFolder then
                for _, mutation in pairs(mutationsFolder:GetChildren()) do
                    table.insert(data.mutations, {
                        name = mutation.Name,
                        value = mutation.Value or ""
                    })
                end
            end
            
            -- Recuperer le GPS
            local gpsValue = brainrot:FindFirstChild("GPS") 
                or brainrot:FindFirstChild("GenerationPerSecond")
            if gpsValue then
                data.gps = tonumber(gpsValue.Value) or 0
            end
            
            table.insert(brainrots, data)
        end
    end
    
    return brainrots
end

-- Executer
local brainrots = getBrainrots()
local jsonData = HttpService:JSONEncode(brainrots)

print("========== BRAINROT DATA ==========")
print(jsonData)
print("====================================")

if setclipboard then
    setclipboard(jsonData)
    print("Donnees copiees dans le presse-papiers!")
end
```

### Format de sortie :

```json
[
  {
    "name": "Sigma Brainrot",
    "mutations": [
      {"name": "Speed", "value": "2x"},
      {"name": "Luck", "value": ""}
    ],
    "gps": 150.5
  },
  {
    "name": "Ohio Brainrot",
    "mutations": [
      {"name": "Power", "value": "5x"}
    ],
    "gps": 89.2
  }
]
```

### ⚠️ Note importante

Le script doit être adapté à la structure réelle du jeu Brainrot Clicker. Les chemins (`player.Brainrots`, `brainrot.Mutations`, etc.) peuvent varier selon le jeu.

---

## 🔐 Configuration Eldorado

### Comment récupérer tes cookies :

1. **Connecte-toi sur eldorado.gg**
2. **Ouvre les DevTools** : Appuie sur `F12`
3. **Va dans Application** → **Cookies** → **eldorado.gg**
4. **Copie les cookies** au format : `nom=valeur; nom2=valeur2`

### Cookies importants à copier :

- `session`
- `auth_token` ou `jwt`
- `cf_clearance` (Cloudflare)
- Tous les autres cookies de session

### Exemple de format :

```
session=abc123xyz; auth_token=eyJhbGc...; cf_clearance=xyz789
```

---

## 💻 Installation locale

### Prérequis

- Python 3.11+
- Node.js 18+
- MongoDB

### Backend (FastAPI)

```bash
cd backend

# Créer environnement virtuel
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou: venv\Scripts\activate  # Windows

# Installer dépendances
pip install -r requirements.txt

# Configurer .env
cp .env.example .env
# Éditer .env avec tes valeurs

# Lancer le serveur
uvicorn server:app --reload --port 8001
```

### Frontend (React)

```bash
cd frontend

# Installer dépendances
yarn install

# Configurer .env
# REACT_APP_BACKEND_URL=http://localhost:8001

# Lancer le dev server
yarn start
```

### Variables d'environnement

**Backend (.env)** :
```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=brainrot_broker
CORS_ORIGINS=http://localhost:3000
```

**Frontend (.env)** :
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## 📁 Structure du projet

```
brainrot-broker/
├── backend/
│   ├── server.py           # API FastAPI principale
│   ├── requirements.txt    # Dépendances Python
│   ├── .env               # Configuration
│   └── uploads/           # Screenshots uploadés
│
├── frontend/
│   ├── src/
│   │   ├── App.js         # Application React
│   │   ├── App.css        # Styles composants
│   │   ├── index.css      # Styles globaux (Tailwind)
│   │   └── components/
│   │       └── ui/        # Composants Shadcn UI
│   ├── package.json       # Dépendances Node
│   └── .env              # Configuration frontend
│
└── README.md              # Cette documentation
```

---

## 🛠️ API Endpoints

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/health` | Vérifier si l'API fonctionne |
| POST | `/api/brainrots/import` | Importer des brainrots (JSON) |
| GET | `/api/brainrots` | Liste tous les brainrots |
| DELETE | `/api/brainrots/{id}` | Supprimer un brainrot |
| POST | `/api/brainrots/{id}/search-eldorado` | Rechercher sur Eldorado |
| POST | `/api/brainrots/{id}/screenshot` | Uploader un screenshot |
| PUT | `/api/brainrots/{id}/price` | Modifier le prix |
| POST | `/api/brainrots/{id}/list-eldorado` | Lister sur Eldorado |
| GET | `/api/lua-script` | Obtenir le script Lua |
| POST | `/api/eldorado/save-cookies` | Sauvegarder cookies |
| GET | `/api/eldorado/settings` | État connexion Eldorado |
| DELETE | `/api/eldorado/cookies` | Supprimer cookies |

---

## ❓ FAQ

### Le listing automatique ne fonctionne pas ?

L'API Eldorado n'est pas documentée publiquement. Si le listing automatique échoue, le système te donne toutes les infos pour lister manuellement.

### Comment adapter le script Lua à mon jeu ?

Utilise l'explorateur de Roblox (Dex Explorer) pour voir la structure exacte des données du joueur, puis modifie les chemins dans le script.

### Mes cookies expirent ?

Les cookies Eldorado expirent après un certain temps. Reconnecte-toi sur Eldorado et recopie les nouveaux cookies.

---

## 📞 Support

Pour toute question, modifie le code selon tes besoins ou contacte le développeur.

---

**Made with 💜 by Brainrot Broker**
