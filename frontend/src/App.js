import React, { useState, useEffect, useCallback } from "react";
import "@/App.css";
import { Toaster, toast } from "sonner";
import axios from "axios";
import { 
  Upload, 
  Search, 
  Trash2, 
  DollarSign, 
  Image as ImageIcon,
  Terminal,
  Zap,
  Package,
  TrendingDown,
  CheckCircle,
  Clock,
  Tag,
  Copy,
  Download,
  RefreshCw,
  X,
  ExternalLink,
  ChevronDown,
  Settings,
  Cookie,
  ShoppingCart,
  LogOut,
  Check,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Stats Card Component
const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="stat-card" data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}>
    <div className="flex items-center gap-3 mb-2">
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
    <div className="stat-value font-heading">{value}</div>
    <div className="stat-label">{label}</div>
  </div>
);

// Brainrot Card Component
const BrainrotCard = ({ brainrot, onSearch, onUpload, onDelete, onPriceUpdate, onList, isSearching, isListing, eldoradoConnected }) => {
  const [price, setPrice] = useState(brainrot.suggested_price || '');
  const [showPriceInput, setShowPriceInput] = useState(false);
  const [listPrice, setListPrice] = useState(brainrot.suggested_price || '');
  const [showListDialog, setShowListDialog] = useState(false);

  const handlePriceSubmit = async () => {
    if (price && !isNaN(parseFloat(price))) {
      await onPriceUpdate(brainrot.id, parseFloat(price));
      setShowPriceInput(false);
    }
  };

  const handleList = async () => {
    if (listPrice && !isNaN(parseFloat(listPrice))) {
      await onList(brainrot.id, parseFloat(listPrice));
      setShowListDialog(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: "badge-pending",
      ready: "badge-ready",
      listed: "badge-listed"
    };
    const labels = {
      pending: "En attente",
      ready: "Prêt",
      listed: "Listé"
    };
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${styles[status] || styles.pending}`}>
        {labels[status] || "En attente"}
      </span>
    );
  };

  const canList = brainrot.screenshot_url && brainrot.suggested_price && eldoradoConnected;

  return (
    <div className="brainrot-card" data-testid={`brainrot-card-${brainrot.id}`}>
      {/* Screenshot Section */}
      <div className="screenshot-container">
        {brainrot.screenshot_url ? (
          <img 
            src={`${BACKEND_URL}${brainrot.screenshot_url}`} 
            alt={brainrot.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div 
            className="screenshot-placeholder"
            onClick={() => onUpload(brainrot.id)}
            data-testid={`upload-btn-${brainrot.id}`}
          >
            <ImageIcon className="w-10 h-10 mb-2" />
            <span className="text-sm">Ajouter Screenshot</span>
          </div>
        )}
        <div className="absolute top-3 right-3">
          {getStatusBadge(brainrot.status)}
        </div>
      </div>

      {/* Content Section */}
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-heading font-bold text-zinc-100">{brainrot.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span className="text-sm font-mono text-zinc-400">{brainrot.gps.toFixed(1)} GPS</span>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`menu-btn-${brainrot.id}`}>
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
              <DropdownMenuItem 
                onClick={() => onUpload(brainrot.id)}
                className="text-zinc-300 hover:text-white hover:bg-zinc-800"
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                {brainrot.screenshot_url ? "Changer Screenshot" : "Ajouter Screenshot"}
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(brainrot.id)}
                className="text-rose-400 hover:text-rose-300 hover:bg-zinc-800"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mutations */}
        <div className="flex flex-wrap gap-2 mb-4">
          {brainrot.mutations && brainrot.mutations.length > 0 ? (
            brainrot.mutations.map((mut, idx) => (
              <span key={idx} className="mutation-tag">
                <Tag className="w-3 h-3" />
                {mut.name}{mut.value ? `: ${mut.value}` : ''}
              </span>
            ))
          ) : (
            <span className="text-sm text-zinc-500">Aucune mutation</span>
          )}
        </div>

        <Separator className="bg-zinc-800 my-4" />

        {/* Price Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Prix Eldorado min</span>
            <span className="font-mono text-sm text-zinc-500">
              {brainrot.eldorado_min_price 
                ? `$${brainrot.eldorado_min_price.toFixed(2)}` 
                : "—"}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Prix suggéré</span>
            {showPriceInput ? (
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-24 h-8 text-sm font-mono bg-zinc-900 border-zinc-700"
                  placeholder="0.00"
                  data-testid={`price-input-${brainrot.id}`}
                />
                <Button 
                  size="sm" 
                  onClick={handlePriceSubmit}
                  className="h-8 px-2"
                  data-testid={`price-submit-${brainrot.id}`}
                >
                  <CheckCircle className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost"
                  onClick={() => setShowPriceInput(false)}
                  className="h-8 px-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <button 
                onClick={() => setShowPriceInput(true)}
                className="font-mono text-lg price-green font-bold hover:underline"
                data-testid={`price-edit-${brainrot.id}`}
              >
                {brainrot.suggested_price 
                  ? `$${brainrot.suggested_price.toFixed(2)}` 
                  : "Définir"}
              </button>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <Button
            onClick={() => onSearch(brainrot.id)}
            disabled={isSearching}
            variant="outline"
            className="flex-1 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
            data-testid={`search-btn-${brainrot.id}`}
          >
            {isSearching ? (
              <div className="loading-spinner mr-2" />
            ) : (
              <Search className="w-4 h-4 mr-2" />
            )}
            Rechercher
          </Button>
          
          <Dialog open={showListDialog} onOpenChange={setShowListDialog}>
            <DialogTrigger asChild>
              <Button
                disabled={!canList || brainrot.status === 'listed'}
                className="flex-1 btn-primary-glow"
                data-testid={`list-btn-${brainrot.id}`}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {brainrot.status === 'listed' ? 'Listé' : 'Lister'}
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-zinc-950 border-zinc-800">
              <DialogHeader>
                <DialogTitle className="font-heading">Lister sur Eldorado</DialogTitle>
                <DialogDescription className="text-zinc-400">
                  Créer une offre pour {brainrot.name}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Prix de vente ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={listPrice}
                    onChange={(e) => setListPrice(e.target.value)}
                    className="bg-zinc-900 border-zinc-700 font-mono"
                    placeholder={brainrot.suggested_price?.toFixed(2) || "0.00"}
                    data-testid={`list-price-input-${brainrot.id}`}
                  />
                </div>
                <div className="p-3 bg-zinc-900/50 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <Clock className="w-4 h-4" />
                    <span>Delivery Time: <span className="text-emerald-400 font-mono">20 minutes</span></span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowListDialog(false)}
                    className="flex-1 border-zinc-700"
                  >
                    Annuler
                  </Button>
                  <Button 
                    onClick={handleList}
                    disabled={!listPrice || isListing}
                    className="flex-1 btn-primary-glow"
                    data-testid={`list-confirm-btn-${brainrot.id}`}
                  >
                    {isListing ? <div className="loading-spinner mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                    Confirmer
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Missing requirements notice */}
        {!canList && brainrot.status !== 'listed' && (
          <div className="mt-3 p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <div className="flex items-start gap-2 text-xs text-amber-400">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                {!brainrot.screenshot_url && "Screenshot requis. "}
                {!brainrot.suggested_price && "Prix requis. "}
                {!eldoradoConnected && "Cookies Eldorado requis."}
              </span>
            </div>
          </div>
        )}

        {/* Eldorado Results Preview */}
        {brainrot.eldorado_results && brainrot.eldorado_results.length > 0 && (
          <div className="mt-4 p-3 bg-zinc-900/50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-zinc-500 uppercase tracking-wide">
                {brainrot.eldorado_results.length} offres trouvées
              </span>
              {brainrot.eldorado_results[0]?.simulated && (
                <span className="text-xs text-amber-500">Données simulées</span>
              )}
            </div>
            <div className="space-y-1">
              {brainrot.eldorado_results.slice(0, 3).map((result, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-400">{result.seller}</span>
                  <span className="font-mono text-zinc-300">${result.price.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Eldorado Settings Dialog
const EldoradoSettingsDialog = ({ settings, onSave, onDisconnect, isOpen, onOpenChange }) => {
  const [cookies, setCookies] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!cookies.trim()) return;
    setSaving(true);
    await onSave(cookies);
    setSaving(false);
    setCookies('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-950 border-zinc-800 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading flex items-center gap-2">
            <Cookie className="w-5 h-5 text-fuchsia-400" />
            Configuration Eldorado
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Entrez vos cookies Eldorado pour activer le listage automatique
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 mt-4">
          {/* Current Status */}
          <div className={`p-4 rounded-lg border ${settings.is_connected ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-zinc-900/50 border-zinc-800'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${settings.is_connected ? 'bg-emerald-500' : 'bg-zinc-600'}`} />
                <div>
                  <p className={`font-medium ${settings.is_connected ? 'text-emerald-400' : 'text-zinc-400'}`}>
                    {settings.is_connected ? 'Connecté' : 'Non connecté'}
                  </p>
                  {settings.username && (
                    <p className="text-sm text-zinc-500">{settings.username}</p>
                  )}
                </div>
              </div>
              {settings.has_cookies && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDisconnect}
                  className="text-rose-400 hover:text-rose-300"
                  data-testid="disconnect-eldorado-btn"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Déconnecter
                </Button>
              )}
            </div>
          </div>

          {/* Cookie Input */}
          <div className="space-y-3">
            <Label className="text-zinc-300">Cookies Eldorado</Label>
            <Textarea
              value={cookies}
              onChange={(e) => setCookies(e.target.value)}
              placeholder="Collez vos cookies ici (depuis les DevTools du navigateur)"
              className="bg-zinc-900 border-zinc-700 font-mono text-sm h-32"
              data-testid="eldorado-cookies-input"
            />
            <p className="text-xs text-zinc-500">
              Pour obtenir vos cookies: Ouvrez Eldorado → F12 → Application → Cookies → Copiez tout
            </p>
          </div>

          {/* Instructions */}
          <Alert className="bg-zinc-900/50 border-zinc-800">
            <AlertCircle className="h-4 w-4 text-amber-400" />
            <AlertTitle className="text-zinc-300">Comment récupérer vos cookies</AlertTitle>
            <AlertDescription className="text-zinc-500 text-sm space-y-2">
              <ol className="list-decimal list-inside space-y-1 mt-2">
                <li>Connectez-vous sur eldorado.gg</li>
                <li>Appuyez sur F12 (DevTools)</li>
                <li>Allez dans Application → Cookies</li>
                <li>Copiez tous les cookies au format: nom=valeur; nom2=valeur2</li>
              </ol>
            </AlertDescription>
          </Alert>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="border-zinc-700">
              Fermer
            </Button>
            <Button
              onClick={handleSave}
              disabled={!cookies.trim() || saving}
              className="btn-primary-glow"
              data-testid="save-cookies-btn"
            >
              {saving ? <div className="loading-spinner mr-2" /> : <Check className="w-4 h-4 mr-2" />}
              Sauvegarder
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Import Terminal Component
const ImportTerminal = ({ onImport, isImporting }) => {
  const [rawData, setRawData] = useState('');

  const handleImport = () => {
    if (rawData.trim()) {
      onImport(rawData);
    }
  };

  const exampleData = `[{"name": "Sigma Brainrot", "mutations": [{"name": "Speed", "value": "2x"}, {"name": "Luck"}], "gps": 150.5}]`;

  return (
    <div className="import-terminal" data-testid="import-terminal">
      <div className="terminal-header">
        <div className="terminal-dot bg-rose-500"></div>
        <div className="terminal-dot bg-yellow-500"></div>
        <div className="terminal-dot bg-emerald-500"></div>
        <span className="ml-3 text-sm font-mono text-zinc-400">brainrot_import.json</span>
      </div>
      <div className="terminal-body">
        <textarea
          value={rawData}
          onChange={(e) => setRawData(e.target.value)}
          placeholder={`Collez les données JSON de vos brainrots ici...\n\nExemple:\n${exampleData}`}
          data-testid="import-textarea"
        />
      </div>
      <div className="flex items-center justify-between p-4 border-t border-zinc-800/50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setRawData(exampleData)}
          className="text-zinc-400 border-zinc-700 hover:bg-zinc-800"
        >
          <Copy className="w-4 h-4 mr-2" />
          Exemple
        </Button>
        <Button
          onClick={handleImport}
          disabled={!rawData.trim() || isImporting}
          className="btn-primary-glow"
          data-testid="import-submit-btn"
        >
          {isImporting ? (
            <div className="loading-spinner mr-2" />
          ) : (
            <Upload className="w-4 h-4 mr-2" />
          )}
          Importer
        </Button>
      </div>
    </div>
  );
};

// Lua Script Dialog
const LuaScriptDialog = () => {
  const [script, setScript] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchScript = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/lua-script`);
      setScript(response.data.script);
    } catch (error) {
      toast.error("Erreur lors du chargement du script");
    }
    setLoading(false);
  };

  const copyScript = () => {
    navigator.clipboard.writeText(script);
    toast.success("Script copié !");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="border-fuchsia-500/30 text-fuchsia-400 hover:bg-fuchsia-500/10"
          onClick={fetchScript}
          data-testid="lua-script-btn"
        >
          <Download className="w-4 h-4 mr-2" />
          Script Lua
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl bg-zinc-950 border-zinc-800">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Script Lua pour Roblox</DialogTitle>
        </DialogHeader>
        <div className="mt-4">
          <p className="text-sm text-zinc-400 mb-4">
            Copiez ce script dans votre exécuteur Roblox pour récupérer vos brainrots.
          </p>
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="loading-spinner" />
            </div>
          ) : (
            <>
              <pre className="p-4 bg-zinc-900 rounded-lg overflow-auto max-h-96 text-sm font-mono text-emerald-400">
                {script}
              </pre>
              <div className="flex justify-end mt-4">
                <Button onClick={copyScript} className="btn-primary-glow" data-testid="copy-script-btn">
                  <Copy className="w-4 h-4 mr-2" />
                  Copier le script
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Screenshot Upload Dialog
const ScreenshotUploadDialog = ({ brainrotId, isOpen, onClose, onUpload }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type.startsWith('image/')) {
      setFile(droppedFile);
      setPreview(URL.createObjectURL(droppedFile));
    }
  };

  const handleUpload = async () => {
    if (!file || !brainrotId) return;
    
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      await axios.post(`${API}/brainrots/${brainrotId}/screenshot`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success("Screenshot uploadé !");
      onUpload();
      onClose();
    } catch (error) {
      toast.error("Erreur lors de l'upload");
    }
    setUploading(false);
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-zinc-950 border-zinc-800">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Ajouter un Screenshot</DialogTitle>
        </DialogHeader>
        <div className="mt-4">
          <div
            className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input').click()}
            data-testid="upload-zone"
          >
            {preview ? (
              <img src={preview} alt="Preview" className="max-h-48 rounded-lg" />
            ) : (
              <>
                <Upload className="w-12 h-12 text-zinc-500 mb-4" />
                <p className="text-zinc-400">Glissez une image ou cliquez pour sélectionner</p>
                <p className="text-sm text-zinc-500 mt-2">PNG, JPG, WEBP</p>
              </>
            )}
          </div>
          <input
            id="file-input"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            data-testid="file-input"
          />
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={onClose} className="border-zinc-700">
              Annuler
            </Button>
            <Button 
              onClick={handleUpload} 
              disabled={!file || uploading}
              className="btn-primary-glow"
              data-testid="upload-submit-btn"
            >
              {uploading ? <div className="loading-spinner mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
              Uploader
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Main App
function App() {
  const [brainrots, setBrainrots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [searchingId, setSearchingId] = useState(null);
  const [listingId, setListingId] = useState(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedBrainrotId, setSelectedBrainrotId] = useState(null);
  const [eldoradoSettings, setEldoradoSettings] = useState({ is_connected: false, has_cookies: false });
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);

  // Fetch brainrots
  const fetchBrainrots = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/brainrots`);
      setBrainrots(response.data);
    } catch (error) {
      console.error("Error fetching brainrots:", error);
    }
    setLoading(false);
  }, []);

  // Fetch Eldorado settings
  const fetchEldoradoSettings = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/eldorado/settings`);
      setEldoradoSettings(response.data);
    } catch (error) {
      console.error("Error fetching Eldorado settings:", error);
    }
  }, []);

  useEffect(() => {
    fetchBrainrots();
    fetchEldoradoSettings();
  }, [fetchBrainrots, fetchEldoradoSettings]);

  // Import brainrots
  const handleImport = async (rawData) => {
    setIsImporting(true);
    try {
      const response = await axios.post(`${API}/brainrots/import`, { raw_data: rawData });
      toast.success(`${response.data.imported_count} brainrot(s) importé(s) !`);
      fetchBrainrots();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur lors de l'import");
    }
    setIsImporting(false);
  };

  // Search Eldorado
  const handleSearch = async (brainrotId) => {
    setSearchingId(brainrotId);
    try {
      const response = await axios.post(`${API}/brainrots/${brainrotId}/search-eldorado`);
      if (response.data.success) {
        toast.success(`${response.data.listings?.length || 0} offres trouvées !`);
        fetchBrainrots();
      } else {
        toast.error("Aucune offre trouvée");
      }
    } catch (error) {
      toast.error("Erreur lors de la recherche");
    }
    setSearchingId(null);
  };

  // Search all Eldorado
  const handleSearchAll = async () => {
    setSearchingId('all');
    try {
      const response = await axios.post(`${API}/brainrots/search-all-eldorado`);
      toast.success(`Recherche terminée pour ${response.data.results?.length || 0} brainrot(s)`);
      fetchBrainrots();
    } catch (error) {
      toast.error("Erreur lors de la recherche");
    }
    setSearchingId(null);
  };

  // List on Eldorado
  const handleList = async (brainrotId, price) => {
    setListingId(brainrotId);
    try {
      const response = await axios.post(`${API}/brainrots/${brainrotId}/list-eldorado`, {
        brainrot_id: brainrotId,
        price: price,
        delivery_time: 20
      });
      
      if (response.data.success) {
        toast.success(response.data.message);
        fetchBrainrots();
      } else {
        // Show manual listing data
        if (response.data.manual_data) {
          toast.info(response.data.message, {
            description: "Copiez les infos et listez manuellement",
            duration: 10000
          });
        } else {
          toast.error(response.data.message || "Erreur lors du listage");
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur lors du listage");
    }
    setListingId(null);
  };

  // Delete brainrot
  const handleDelete = async (brainrotId) => {
    try {
      await axios.delete(`${API}/brainrots/${brainrotId}`);
      toast.success("Brainrot supprimé");
      fetchBrainrots();
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    }
  };

  // Delete all
  const handleDeleteAll = async () => {
    try {
      await axios.delete(`${API}/brainrots`);
      toast.success("Tous les brainrots supprimés");
      fetchBrainrots();
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    }
  };

  // Update price
  const handlePriceUpdate = async (brainrotId, price) => {
    try {
      await axios.put(`${API}/brainrots/${brainrotId}/price`, { price });
      toast.success("Prix mis à jour");
      fetchBrainrots();
    } catch (error) {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  // Open upload dialog
  const handleOpenUpload = (brainrotId) => {
    setSelectedBrainrotId(brainrotId);
    setUploadDialogOpen(true);
  };

  // Save Eldorado cookies
  const handleSaveEldoradoCookies = async (cookies) => {
    try {
      const response = await axios.post(`${API}/eldorado/save-cookies`, { cookies });
      toast.success(response.data.message);
      fetchEldoradoSettings();
      if (response.data.is_connected) {
        setSettingsDialogOpen(false);
      }
    } catch (error) {
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  // Disconnect Eldorado
  const handleDisconnectEldorado = async () => {
    try {
      await axios.delete(`${API}/eldorado/cookies`);
      toast.success("Déconnecté d'Eldorado");
      fetchEldoradoSettings();
    } catch (error) {
      toast.error("Erreur");
    }
  };

  // Stats
  const stats = {
    total: brainrots.length,
    ready: brainrots.filter(b => b.status === 'ready').length,
    pending: brainrots.filter(b => b.status === 'pending').length,
    listed: brainrots.filter(b => b.status === 'listed').length,
    totalValue: brainrots.reduce((sum, b) => sum + (b.suggested_price || 0), 0)
  };

  return (
    <TooltipProvider>
      <div className="app-container bg-pattern min-h-screen">
        <Toaster position="top-right" richColors theme="dark" />
        
        {/* Header */}
        <header className="app-header">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center">
                  <Package className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-heading font-bold text-white">Brainrot Broker</h1>
                  <p className="text-xs text-zinc-500">Gestion & Pricing Eldorado</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <LuaScriptDialog />
                
                {/* Eldorado Connection Status */}
                <Button
                  onClick={() => setSettingsDialogOpen(true)}
                  variant="outline"
                  className={`${eldoradoSettings.is_connected 
                    ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10' 
                    : 'border-amber-500/30 text-amber-400 hover:bg-amber-500/10'}`}
                  data-testid="eldorado-settings-btn"
                >
                  <Cookie className="w-4 h-4 mr-2" />
                  {eldoradoSettings.is_connected ? 'Eldorado Connecté' : 'Configurer Eldorado'}
                </Button>

                <Button
                  onClick={handleSearchAll}
                  disabled={searchingId === 'all' || brainrots.length === 0}
                  variant="outline"
                  className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                  data-testid="search-all-btn"
                >
                  {searchingId === 'all' ? (
                    <div className="loading-spinner mr-2" />
                  ) : (
                    <Search className="w-4 h-4 mr-2" />
                  )}
                  Rechercher Tous
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="main-content">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <StatCard 
              icon={Package} 
              label="Total Brainrots" 
              value={stats.total}
              color="bg-fuchsia-500/10 text-fuchsia-400"
            />
            <StatCard 
              icon={CheckCircle} 
              label="Prêts à lister" 
              value={stats.ready}
              color="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard 
              icon={Clock} 
              label="En attente" 
              value={stats.pending}
              color="bg-amber-500/10 text-amber-400"
            />
            <StatCard 
              icon={ShoppingCart} 
              label="Listés" 
              value={stats.listed}
              color="bg-cyan-500/10 text-cyan-400"
            />
            <StatCard 
              icon={DollarSign} 
              label="Valeur totale" 
              value={`$${stats.totalValue.toFixed(2)}`}
              color="bg-yellow-500/10 text-yellow-400"
            />
          </div>

          {/* Tabs */}
          <Tabs defaultValue="brainrots" className="space-y-6">
            <TabsList className="bg-zinc-900/50 border border-zinc-800">
              <TabsTrigger value="brainrots" className="data-[state=active]:bg-fuchsia-500/20 data-[state=active]:text-fuchsia-400">
                <Package className="w-4 h-4 mr-2" />
                Mes Brainrots
              </TabsTrigger>
              <TabsTrigger value="import" className="data-[state=active]:bg-fuchsia-500/20 data-[state=active]:text-fuchsia-400">
                <Terminal className="w-4 h-4 mr-2" />
                Importer
              </TabsTrigger>
            </TabsList>

            {/* Brainrots Tab */}
            <TabsContent value="brainrots" data-testid="brainrots-tab">
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="brainrot-card">
                      <div className="skeleton h-40" />
                      <div className="p-5 space-y-4">
                        <div className="skeleton h-6 w-3/4 rounded" />
                        <div className="skeleton h-4 w-1/2 rounded" />
                        <div className="skeleton h-10 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : brainrots.length === 0 ? (
                <div className="empty-state glass-card">
                  <Package className="empty-state-icon" />
                  <h3 className="text-xl font-heading font-bold text-zinc-300 mb-2">
                    Aucun brainrot
                  </h3>
                  <p className="text-zinc-500 mb-6 max-w-md">
                    Importez vos brainrots depuis Roblox en utilisant le script Lua, 
                    puis collez les données dans l'onglet "Importer".
                  </p>
                  <LuaScriptDialog />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-zinc-500">
                      {brainrots.length} brainrot(s)
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDeleteAll}
                      className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                      data-testid="delete-all-btn"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Tout supprimer
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {brainrots.map(brainrot => (
                      <BrainrotCard
                        key={brainrot.id}
                        brainrot={brainrot}
                        onSearch={handleSearch}
                        onUpload={handleOpenUpload}
                        onDelete={handleDelete}
                        onPriceUpdate={handlePriceUpdate}
                        onList={handleList}
                        isSearching={searchingId === brainrot.id}
                        isListing={listingId === brainrot.id}
                        eldoradoConnected={eldoradoSettings.has_cookies}
                      />
                    ))}
                  </div>
                </>
              )}
            </TabsContent>

            {/* Import Tab */}
            <TabsContent value="import" data-testid="import-tab">
              <Card className="glass-card border-zinc-800/50">
                <CardHeader>
                  <CardTitle className="font-heading flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-fuchsia-400" />
                    Importer des Brainrots
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-zinc-400 mb-6">
                    Collez les données JSON générées par le script Lua. 
                    Format supporté: JSON ou format texte (nom|mutations|gps).
                  </p>
                  <ImportTerminal onImport={handleImport} isImporting={isImporting} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>

        {/* Screenshot Upload Dialog */}
        <ScreenshotUploadDialog
          brainrotId={selectedBrainrotId}
          isOpen={uploadDialogOpen}
          onClose={() => setUploadDialogOpen(false)}
          onUpload={fetchBrainrots}
        />

        {/* Eldorado Settings Dialog */}
        <EldoradoSettingsDialog
          settings={eldoradoSettings}
          onSave={handleSaveEldoradoCookies}
          onDisconnect={handleDisconnectEldorado}
          isOpen={settingsDialogOpen}
          onOpenChange={setSettingsDialogOpen}
        />
      </div>
    </TooltipProvider>
  );
}

export default App;
