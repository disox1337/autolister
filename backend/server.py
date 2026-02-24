from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import httpx
from bs4 import BeautifulSoup
import json
import base64
import aiofiles
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# Eldorado config
ELDORADO_BASE_URL = "https://www.eldorado.gg"
ELDORADO_DELIVERY_TIME = 20  # minutes

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Mount static files for uploads
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# ==================== MODELS ====================

class Mutation(BaseModel):
    name: str
    value: Optional[str] = None

class Brainrot(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    mutations: List[Mutation] = []
    gps: float = 0.0  # Generation per second
    screenshot_url: Optional[str] = None
    suggested_price: Optional[float] = None
    eldorado_min_price: Optional[float] = None
    eldorado_results: List[dict] = []
    status: str = "pending"  # pending, ready, listed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BrainrotCreate(BaseModel):
    name: str
    mutations: List[Mutation] = []
    gps: float = 0.0

class BrainrotImport(BaseModel):
    raw_data: str

class EldoradoSearchRequest(BaseModel):
    brainrot_id: str

class PriceUpdateRequest(BaseModel):
    price: float

class EldoradoCredentials(BaseModel):
    cookies: str  # Cookie string from browser

class ListingRequest(BaseModel):
    brainrot_id: str
    price: float
    delivery_time: int = 20  # minutes

class EldoradoSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = "eldorado_settings"
    cookies: Optional[str] = None
    is_connected: bool = False
    username: Optional[str] = None
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== ELDORADO SCRAPING ====================

async def scrape_eldorado(brainrot_name: str, mutations: List[Mutation]) -> dict:
    """
    Scrape Eldorado for brainrot listings with similar mutations.
    Returns mock data for now as Eldorado requires authentication.
    """
    # Note: Real scraping would require handling Eldorado's authentication
    # and dynamic content. For now, we simulate realistic results.
    
    try:
        # Build search URL (Eldorado's structure)
        base_url = "https://www.eldorado.gg"
        search_term = brainrot_name.lower().replace(" ", "-")
        
        # Attempt to fetch (will likely fail without proper auth)
        async with httpx.AsyncClient(timeout=10.0) as client:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }
            
            try:
                # Try to search Eldorado
                response = await client.get(
                    f"{base_url}/roblox/brainrot-clicker/items?search={search_term}",
                    headers=headers,
                    follow_redirects=True
                )
                
                if response.status_code == 200:
                    soup = BeautifulSoup(response.text, 'lxml')
                    
                    # Parse listings (structure may vary)
                    listings = []
                    items = soup.select('.offer-card, .listing-item, [data-offer]')
                    
                    for item in items[:10]:
                        price_elem = item.select_one('.price, [data-price]')
                        seller_elem = item.select_one('.seller-name, .username')
                        
                        if price_elem:
                            price_text = price_elem.get_text(strip=True)
                            price = float(re.sub(r'[^\d.]', '', price_text) or 0)
                            
                            listings.append({
                                "seller": seller_elem.get_text(strip=True) if seller_elem else "Unknown",
                                "price": price,
                                "mutations": [m.name for m in mutations],
                                "url": base_url
                            })
                    
                    if listings:
                        min_price = min(l["price"] for l in listings)
                        return {
                            "success": True,
                            "listings": listings,
                            "min_price": min_price,
                            "suggested_price": round(min_price * 0.95, 2)  # 5% moins cher
                        }
            except Exception as e:
                logging.warning(f"Eldorado fetch failed: {e}")
        
        # Fallback: Generate simulated market data
        # This helps test the UI while real scraping is being developed
        import random
        
        base_price = 5.0 + (len(mutations) * 2.5)
        
        simulated_listings = []
        for i in range(random.randint(3, 8)):
            price_variance = random.uniform(0.8, 1.3)
            price = round(base_price * price_variance, 2)
            
            simulated_listings.append({
                "seller": f"Seller_{random.randint(1000, 9999)}",
                "price": price,
                "mutations": [m.name for m in mutations],
                "url": f"{base_url}/offer/{uuid.uuid4().hex[:8]}",
                "simulated": True
            })
        
        simulated_listings.sort(key=lambda x: x["price"])
        min_price = simulated_listings[0]["price"] if simulated_listings else base_price
        
        return {
            "success": True,
            "listings": simulated_listings,
            "min_price": min_price,
            "suggested_price": round(min_price * 0.95, 2),
            "note": "Données simulées - Eldorado nécessite une authentification"
        }
        
    except Exception as e:
        logging.error(f"Scraping error: {e}")
        return {
            "success": False,
            "error": str(e),
            "listings": [],
            "min_price": None,
            "suggested_price": None
        }

def parse_lua_data(raw_data: str) -> List[dict]:
    """
    Parse the data exported from the Lua script.
    Expected format (JSON array):
    [{"name": "BrainrotName", "mutations": [{"name": "Speed", "value": "10"}], "gps": 150.5}]
    """
    try:
        # Try JSON format first
        data = json.loads(raw_data)
        if isinstance(data, list):
            return data
        elif isinstance(data, dict):
            return [data]
    except json.JSONDecodeError:
        pass
    
    # Try line-by-line format: name|mutation1,mutation2|gps
    brainrots = []
    lines = raw_data.strip().split('\n')
    
    for line in lines:
        line = line.strip()
        if not line or line.startswith('#'):
            continue
            
        parts = line.split('|')
        if len(parts) >= 1:
            name = parts[0].strip()
            mutations = []
            gps = 0.0
            
            if len(parts) >= 2 and parts[1].strip():
                mutation_strs = parts[1].split(',')
                for m in mutation_strs:
                    m = m.strip()
                    if ':' in m:
                        m_name, m_val = m.split(':', 1)
                        mutations.append({"name": m_name.strip(), "value": m_val.strip()})
                    else:
                        mutations.append({"name": m, "value": None})
            
            if len(parts) >= 3:
                try:
                    gps = float(parts[2].strip())
                except ValueError:
                    pass
            
            brainrots.append({
                "name": name,
                "mutations": mutations,
                "gps": gps
            })
    
    return brainrots

# ==================== API ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Brainrot Broker API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Brainrot CRUD
@api_router.post("/brainrots/import", response_model=dict)
async def import_brainrots(data: BrainrotImport):
    """Import brainrots from Lua script output"""
    parsed = parse_lua_data(data.raw_data)
    
    if not parsed:
        raise HTTPException(status_code=400, detail="Format de données invalide")
    
    imported = []
    for item in parsed:
        mutations = [Mutation(**m) if isinstance(m, dict) else Mutation(name=str(m)) 
                     for m in item.get("mutations", [])]
        
        brainrot = Brainrot(
            name=item.get("name", "Unknown"),
            mutations=mutations,
            gps=float(item.get("gps", 0)),
            status="pending"
        )
        
        doc = brainrot.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['mutations'] = [m.model_dump() for m in brainrot.mutations]
        
        await db.brainrots.insert_one(doc)
        imported.append(brainrot.id)
    
    return {"success": True, "imported_count": len(imported), "ids": imported}

@api_router.get("/brainrots", response_model=List[dict])
async def get_brainrots():
    """Get all brainrots"""
    brainrots = await db.brainrots.find({}, {"_id": 0}).to_list(1000)
    return brainrots

@api_router.get("/brainrots/{brainrot_id}", response_model=dict)
async def get_brainrot(brainrot_id: str):
    """Get a specific brainrot"""
    brainrot = await db.brainrots.find_one({"id": brainrot_id}, {"_id": 0})
    if not brainrot:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    return brainrot

@api_router.delete("/brainrots/{brainrot_id}")
async def delete_brainrot(brainrot_id: str):
    """Delete a brainrot"""
    result = await db.brainrots.delete_one({"id": brainrot_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    return {"success": True}

@api_router.delete("/brainrots")
async def delete_all_brainrots():
    """Delete all brainrots"""
    result = await db.brainrots.delete_many({})
    return {"success": True, "deleted_count": result.deleted_count}

# Eldorado Scraping
@api_router.post("/brainrots/{brainrot_id}/search-eldorado")
async def search_eldorado(brainrot_id: str):
    """Search Eldorado for similar brainrots"""
    brainrot = await db.brainrots.find_one({"id": brainrot_id}, {"_id": 0})
    if not brainrot:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    
    mutations = [Mutation(**m) for m in brainrot.get("mutations", [])]
    results = await scrape_eldorado(brainrot["name"], mutations)
    
    # Update brainrot with results
    update_data = {
        "eldorado_results": results.get("listings", []),
        "eldorado_min_price": results.get("min_price"),
        "suggested_price": results.get("suggested_price")
    }
    
    await db.brainrots.update_one(
        {"id": brainrot_id},
        {"$set": update_data}
    )
    
    return results

@api_router.post("/brainrots/search-all-eldorado")
async def search_all_eldorado():
    """Search Eldorado for all brainrots"""
    brainrots = await db.brainrots.find({}, {"_id": 0}).to_list(1000)
    
    results = []
    for br in brainrots:
        mutations = [Mutation(**m) for m in br.get("mutations", [])]
        search_result = await scrape_eldorado(br["name"], mutations)
        
        update_data = {
            "eldorado_results": search_result.get("listings", []),
            "eldorado_min_price": search_result.get("min_price"),
            "suggested_price": search_result.get("suggested_price")
        }
        
        await db.brainrots.update_one(
            {"id": br["id"]},
            {"$set": update_data}
        )
        
        results.append({
            "brainrot_id": br["id"],
            "name": br["name"],
            **search_result
        })
    
    return {"success": True, "results": results}

# Screenshot Upload
@api_router.post("/brainrots/{brainrot_id}/screenshot")
async def upload_screenshot(brainrot_id: str, file: UploadFile = File(...)):
    """Upload a screenshot for a brainrot"""
    brainrot = await db.brainrots.find_one({"id": brainrot_id}, {"_id": 0})
    if not brainrot:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    
    # Validate file type
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Le fichier doit être une image")
    
    # Save file
    ext = file.filename.split('.')[-1] if '.' in file.filename else 'png'
    filename = f"{brainrot_id}.{ext}"
    filepath = UPLOADS_DIR / filename
    
    async with aiofiles.open(filepath, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Update brainrot
    screenshot_url = f"/uploads/{filename}"
    await db.brainrots.update_one(
        {"id": brainrot_id},
        {"$set": {"screenshot_url": screenshot_url, "status": "ready"}}
    )
    
    return {"success": True, "screenshot_url": screenshot_url}

# Price Management
@api_router.put("/brainrots/{brainrot_id}/price")
async def update_price(brainrot_id: str, data: PriceUpdateRequest):
    """Update the suggested price for a brainrot"""
    result = await db.brainrots.update_one(
        {"id": brainrot_id},
        {"$set": {"suggested_price": data.price}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    
    return {"success": True}

# Status Management
@api_router.put("/brainrots/{brainrot_id}/status")
async def update_status(brainrot_id: str, status: str):
    """Update the status of a brainrot"""
    if status not in ["pending", "ready", "listed"]:
        raise HTTPException(status_code=400, detail="Statut invalide")
    
    result = await db.brainrots.update_one(
        {"id": brainrot_id},
        {"$set": {"status": status}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    
    return {"success": True}

# ==================== ELDORADO AUTH & LISTING ====================

@api_router.post("/eldorado/save-cookies")
async def save_eldorado_cookies(credentials: EldoradoCredentials):
    """Save Eldorado cookies for authentication"""
    try:
        # Test cookies by making a request to Eldorado
        async with httpx.AsyncClient(timeout=15.0) as client:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Cookie": credentials.cookies
            }
            
            # Try to access account page to verify cookies
            response = await client.get(
                f"{ELDORADO_BASE_URL}/account/settings",
                headers=headers,
                follow_redirects=True
            )
            
            is_connected = False
            username = None
            
            if response.status_code == 200:
                soup = BeautifulSoup(response.text, 'lxml')
                # Try to find username indicator
                user_elem = soup.select_one('.username, .user-name, [data-username], .profile-name')
                if user_elem:
                    username = user_elem.get_text(strip=True)
                    is_connected = True
                elif "login" not in response.url.path.lower() and "sign" not in response.url.path.lower():
                    is_connected = True
                    username = "Connecté"
        
        # Save to database
        settings = {
            "id": "eldorado_settings",
            "cookies": credentials.cookies,
            "is_connected": is_connected,
            "username": username,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.settings.update_one(
            {"id": "eldorado_settings"},
            {"$set": settings},
            upsert=True
        )
        
        return {
            "success": True,
            "is_connected": is_connected,
            "username": username,
            "message": "Cookies sauvegardés" + (" - Connexion vérifiée!" if is_connected else " - Vérification impossible, essayez de lister")
        }
        
    except Exception as e:
        logging.error(f"Error saving cookies: {e}")
        # Save cookies anyway
        settings = {
            "id": "eldorado_settings",
            "cookies": credentials.cookies,
            "is_connected": False,
            "username": None,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        await db.settings.update_one(
            {"id": "eldorado_settings"},
            {"$set": settings},
            upsert=True
        )
        return {
            "success": True,
            "is_connected": False,
            "message": "Cookies sauvegardés (vérification échouée)"
        }

@api_router.get("/eldorado/settings")
async def get_eldorado_settings():
    """Get current Eldorado settings"""
    settings = await db.settings.find_one({"id": "eldorado_settings"}, {"_id": 0})
    if not settings:
        return {
            "is_connected": False,
            "username": None,
            "has_cookies": False
        }
    return {
        "is_connected": settings.get("is_connected", False),
        "username": settings.get("username"),
        "has_cookies": bool(settings.get("cookies"))
    }

@api_router.delete("/eldorado/cookies")
async def delete_eldorado_cookies():
    """Delete saved Eldorado cookies"""
    await db.settings.delete_one({"id": "eldorado_settings"})
    return {"success": True}

@api_router.post("/brainrots/{brainrot_id}/list-eldorado")
async def list_on_eldorado(brainrot_id: str, listing: ListingRequest):
    """Create a listing on Eldorado for a brainrot"""
    # Get brainrot
    brainrot = await db.brainrots.find_one({"id": brainrot_id}, {"_id": 0})
    if not brainrot:
        raise HTTPException(status_code=404, detail="Brainrot non trouvé")
    
    # Check if screenshot exists
    if not brainrot.get("screenshot_url"):
        raise HTTPException(status_code=400, detail="Screenshot requis pour lister")
    
    # Get Eldorado cookies
    settings = await db.settings.find_one({"id": "eldorado_settings"}, {"_id": 0})
    if not settings or not settings.get("cookies"):
        raise HTTPException(status_code=400, detail="Cookies Eldorado non configurés")
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Cookie": settings["cookies"],
                "Content-Type": "application/x-www-form-urlencoded",
                "Origin": ELDORADO_BASE_URL,
                "Referer": f"{ELDORADO_BASE_URL}/sell"
            }
            
            # Build mutation string
            mutations_str = ", ".join([
                f"{m['name']}{': ' + m['value'] if m.get('value') else ''}" 
                for m in brainrot.get("mutations", [])
            ])
            
            # Listing title and description
            title = f"{brainrot['name']} - {brainrot['gps']:.1f} GPS"
            description = f"""Brainrot: {brainrot['name']}
GPS: {brainrot['gps']:.1f}
Mutations: {mutations_str if mutations_str else 'Aucune'}

Livraison rapide en {listing.delivery_time} minutes!"""

            # Note: The actual Eldorado listing API structure may vary
            # This is a template that would need to be adapted based on their actual form
            listing_data = {
                "title": title,
                "description": description,
                "price": listing.price,
                "delivery_time": listing.delivery_time,
                "game": "roblox",
                "category": "brainrot-clicker",
                "type": "items"
            }
            
            # Try to submit to Eldorado
            # Note: Actual endpoint would need to be discovered from their site
            response = await client.post(
                f"{ELDORADO_BASE_URL}/api/offers/create",
                headers=headers,
                data=listing_data,
                follow_redirects=True
            )
            
            if response.status_code in [200, 201]:
                # Update brainrot status
                await db.brainrots.update_one(
                    {"id": brainrot_id},
                    {"$set": {
                        "status": "listed",
                        "listed_price": listing.price,
                        "listed_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                return {
                    "success": True,
                    "message": f"Listé sur Eldorado à ${listing.price:.2f}",
                    "delivery_time": listing.delivery_time
                }
            else:
                # Eldorado might require different approach (form submission, CSRF token, etc.)
                logging.warning(f"Eldorado response: {response.status_code}")
                
                # Fallback: Save listing intent locally
                await db.brainrots.update_one(
                    {"id": brainrot_id},
                    {"$set": {
                        "listing_pending": True,
                        "listing_price": listing.price,
                        "listing_delivery_time": listing.delivery_time
                    }}
                )
                
                return {
                    "success": False,
                    "message": "Listage automatique non disponible - Eldorado nécessite une soumission manuelle",
                    "manual_data": {
                        "title": title,
                        "description": description,
                        "price": listing.price,
                        "delivery_time": listing.delivery_time
                    }
                }
                
    except Exception as e:
        logging.error(f"Listing error: {e}")
        return {
            "success": False,
            "error": str(e),
            "message": "Erreur lors du listage - vérifiez vos cookies"
        }

# Lua Script Generator
@api_router.get("/lua-script")
async def get_lua_script():
    """Get the Lua script for Roblox"""
    script = '''-- Brainrot Broker - Script Lua pour Roblox
-- Copiez ce script dans votre executeur Roblox

local HttpService = game:GetService("HttpService")

-- Fonction pour recuperer les brainrots
local function getBrainrots()
    local brainrots = {}
    
    -- Adaptez cette partie selon la structure du jeu Brainrot Clicker
    local player = game.Players.LocalPlayer
    
    -- Chercher le dossier des brainrots (ajustez le chemin)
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
            
            -- Recuperer le GPS (Generation Par Seconde)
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

-- Fonction principale
local function main()
    local brainrots = getBrainrots()
    
    -- Convertir en JSON
    local jsonData = HttpService:JSONEncode(brainrots)
    
    -- Afficher dans la console pour copier
    print("========== BRAINROT DATA ==========")
    print(jsonData)
    print("====================================")
    
    -- Copier dans le presse-papiers (si supporte)
    if setclipboard then
        setclipboard(jsonData)
        print("Donnees copiees dans le presse-papiers!")
    else
        print("Copiez manuellement le JSON ci-dessus")
    end
    
    return jsonData
end

-- Executer
main()
'''
    return {"script": script}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
