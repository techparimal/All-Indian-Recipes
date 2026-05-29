import React, { useState, useEffect } from "react";
import { Recipe, AppThemeConfig, Comment, AdmobConfig } from "./types";
import AdminPanel from "./components/AdminPanel";
import RecipeDetailModal from "./components/RecipeDetailModal";
import AddRecipeModal from "./components/AddRecipeModal";
import AdMobBanner from "./components/AdMobBanner";
import { Search, Heart, ShieldAlert, Award, AlignLeft, BookOpen, Star, Sparkles, AlertTriangle, Soup, UtensilsCrossed, Settings, Compass } from "lucide-react";

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [theme, setTheme] = useState<AppThemeConfig>({
    primaryColor: "indigo",
    secondaryColor: "rose",
    fontPreset: "sans",
    layoutStyle: "modern"
  });

  // Dedicated AdMob Settings State
  const [admobConfig, setAdmobConfig] = useState<AdmobConfig>({
    admobEnabled: true,
    appId: "ca-app-pub-3940256099942544~3347511713",
    bannerAdUnitId: "ca-app-pub-3940256099942544/6300978111",
    interstitialAdUnitId: "ca-app-pub-3940256099942544/1033173712",
    nativeAdUnitId: "ca-app-pub-3940256099942544/2247696110",
    rewardedAdUnitId: "ca-app-pub-3940256099942544/5224354917",
    placements: {
      homeHeader: true,
      recipeDetailsBottom: true,
      betweenSearchResults: true,
      sidebarBanner: false
    },
    impressionsCount: 2470,
    earningsEstimated: 12.85,
    ecpm: 5.20,
    requestsCount: 3120,
    adminPin: "7788"
  });

  // Filters
  const [selectedState, setSelectedState] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);
  
  // Favorites list localStorage persistence
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem("recipe_favorites");
    return saved ? JSON.parse(saved) : [];
  });

  // Admin and modal controls
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [recipeToEdit, setRecipeToEdit] = useState<Recipe | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Connection/error state
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Sync favorites with localStorage
  useEffect(() => {
    localStorage.setItem("recipe_favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Fetch initial recipes, comments, and theme setting configuration on mount
  const fetchData = async () => {
    setLoading(true);
    try {
      // Load current theme configuration
      const themeRes = await fetch("/api/theme");
      if (themeRes.ok) {
        const themeData = await themeRes.json();
        setTheme(themeData);
        applyThemeVariables(themeData);
      }

      // Load current AdMob settings
      const admobRes = await fetch("/api/admob");
      if (admobRes.ok) {
        setAdmobConfig(await admobRes.json());
      }

      // Load all recipes (we query admin=true to see both draft submissions and published items)
      const recipesRes = await fetch("/api/recipes?admin=true");
      if (recipesRes.ok) {
        setRecipes(await recipesRes.json());
      }

      // Load all comments
      const commentsRes = await fetch("/api/comments?admin=true");
      if (commentsRes.ok) {
        setComments(await commentsRes.json());
      }
      
      setLoadError(null);
    } catch (err) {
      console.error("Error fetching application data:", err);
      setLoadError("Server is connecting... Click refresh below to sync recipes.");
    } finally {
      setLoading(false);
    }
  };

  // Real-time synchronization worker polling back of standard users
  const silentSyncData = async () => {
    try {
      const rRes = await fetch("/api/recipes?admin=true");
      if (rRes.ok) {
        const latestRecipes = await rRes.json();
        setRecipes((prev) => {
          if (JSON.stringify(latestRecipes) !== JSON.stringify(prev)) {
            return latestRecipes;
          }
          return prev;
        });
      }

      const cRes = await fetch("/api/comments?admin=true");
      if (cRes.ok) {
        const latestComments = await cRes.json();
        setComments((prev) => {
          if (JSON.stringify(latestComments) !== JSON.stringify(prev)) {
            return latestComments;
          }
          return prev;
        });
      }

      const admobRes = await fetch("/api/admob");
      if (admobRes.ok) {
        const latestAdmob = await admobRes.json();
        setAdmobConfig((prev) => {
          if (JSON.stringify(latestAdmob) !== JSON.stringify(prev)) {
            return latestAdmob;
          }
          return prev;
        });
      }
    } catch (err) {
      console.warn("Silent synchronization network offline.");
    }
  };

  useEffect(() => {
    fetchData();

    // Secure authentic real-time sync with database every 5 seconds to support instantaneous updates for all users
    const pollingCycle = setInterval(() => {
      silentSyncData();
    }, 5000);

    return () => clearInterval(pollingCycle);
  }, []);

  // Set standard HTML body CSS property variables on configuration change
  const applyThemeVariables = (conf: AppThemeConfig) => {
    const root = document.documentElement;
    
    // Mapping keys to real high-fidelity color presets
    const colorsMap: { [key: string]: { main: string, dark: string } } = {
      indigo: { main: "#4f46e5", dark: "#3730a3" },
      orange: { main: "#ea580c", dark: "#c2410c" },
      emerald: { main: "#059669", dark: "#047857" },
      rose: { main: "#e11d48", dark: "#be123c" },
      slate: { main: "#475569", dark: "#334155" }
    };

    const secondaryMap: { [key: string]: string } = {
      rose: "#db2777",
      yellow: "#eab308",
      emerald: "#059669",
      violet: "#7c3aed"
    };

    const activePrimary = colorsMap[conf.primaryColor] || colorsMap.indigo;
    const activeSec = secondaryMap[conf.secondaryColor] || secondaryMap.rose;

    root.style.setProperty("--primary-color", activePrimary.main);
    root.style.setProperty("--primary-dark", activePrimary.dark);
    root.style.setProperty("--secondary-color", activeSec);

    // Apply font variables based on preset
    const fontsMap = {
      sans: '"Inter", system-ui, -apple-system, sans-serif',
      serif: '"Playfair Display", Georgia, "Times New Roman", serif',
      mono: '"JetBrains Mono", Menlo, Monaco, Consolas, monospace'
    };
    root.style.fontFamily = fontsMap[conf.fontPreset] || fontsMap.sans;
  };

  // Convert Google Drive Url Helper for card previews
  const getDrivePreviewUrl = (url: string) => {
    if (!url) return "";
    const regExp = /(?:https?:\/\/)?(?:drive\.google\.com\/file\/d\/|open\?id=)([^/\s?&]+)/;
    const match = url.match(regExp);
    if (match && match[1]) {
      return `https://docs.google.com/uc?export=view&id=${match[1]}`;
    }
    return url;
  };

  // Administrative handlers
  const handleUpdateAdmobConfig = async (cfg: Partial<AdmobConfig>) => {
    try {
      const res = await fetch("/api/admob", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg)
      });
      if (res.ok) {
        const data = await res.json();
        setAdmobConfig(data.admob);
      } else {
        const err = await res.json();
        throw new Error(err.error || "Failed to update AdMob variables");
      }
    } catch (err) {
      console.error("AdMob Config update failed:", err);
      throw err;
    }
  };

  const handleAdInteractionSimulated = async () => {
    try {
      const current = admobConfig;
      const revisedEarnings = Number((current.earningsEstimated + 0.15).toFixed(2));
      const revisedImpressions = current.impressionsCount + 1;
      const revisedRequests = current.requestsCount + 1;

      await handleUpdateAdmobConfig({
        earningsEstimated: revisedEarnings,
        impressionsCount: revisedImpressions,
        requestsCount: revisedRequests
      });
    } catch (err) {
      console.error("Simulating click earnings increment failed:", err);
    }
  };

  const handleUpdateTheme = async (newTheme: AppThemeConfig) => {
    setTheme(newTheme);
    applyThemeVariables(newTheme);
    try {
      await fetch("/api/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTheme)
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveRecipe = async (id: string) => {
    try {
      const res = await fetch(`/api/recipes/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "published" })
      });
      if (res.ok) {
        // refresh
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectRecipe = async (id: string) => {
    try {
      const res = await fetch(`/api/recipes/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteRecipe = async (id: string) => {
    try {
      const res = await fetch(`/api/recipes/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTriggerEdit = (recipe: Recipe) => {
    setRecipeToEdit(recipe);
    setIsAddModalOpen(true);
  };

  const handleSaveRecipe = async (recipePayload: Partial<Recipe>) => {
    try {
      const isEdit = !!recipePayload.id;
      const url = isEdit ? `/api/recipes/${recipePayload.id}` : "/api/recipes";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipePayload)
      });

      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        throw new Error(err.error || "Failed to submit recipe content.");
      }
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const handleApproveComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/comments/${commentId}/approve`, {
        method: "POST"
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // User engagement actions
  const handleRateRecipe = async (recipeId: string, rating: number) => {
    try {
      const res = await fetch(`/api/recipes/${recipeId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating })
      });
      if (res.ok) {
        const updated = await res.json();
        setRecipes(prev => prev.map(r => r.id === recipeId ? { ...r, ratings: updated.ratings } : r));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (recipeId: string, author: string, text: string, rating: number) => {
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId, author, text, rating })
      });
      if (res.ok) {
        const data = await res.json();
        setComments(prev => [...prev, data.comment]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFavorite = (id: string) => {
    if (favorites.includes(id)) {
      setFavorites(favorites.filter(fav => fav !== id));
    } else {
      setFavorites([...favorites, id]);
    }
  };

  // Filter recipes
  const publicRecipes = recipes.filter(r => r.status === 'published');
  
  const filteredRecipes = publicRecipes.filter((r) => {
    const engContent = r.content[r.defaultLanguage] || Object.values(r.content)[0];
    
    // State Filter match
    if (selectedState && r.stateName !== selectedState) return false;

    // Search Query match
    if (searchQuery) {
      const matchName = engContent.recipeName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchDesc = engContent.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchState = r.stateName.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchName && !matchDesc && !matchState) return false;
    }

    // Veg / Non-Veg filter toggle match
    if (vegFilter === 'veg' && !r.isVeg) return false;
    if (vegFilter === 'non-veg' && r.isVeg) return false;

    // Bookmarked Favorites match
    if (showFavoritesOnly && !favorites.includes(r.id)) return false;

    return true;
  });

  const availableStates: string[] = publicRecipes
    .map((r) => r.stateName)
    .filter((value, index, self) => self.indexOf(value) === index);

  return (
    <div className={`min-h-screen pb-16 flex flex-col font-${theme.fontPreset} transition-all`}>
      
      {/* Dynamic Header Frame styled with generous negative space & theme selectors */}
      <header className="bg-white border-b border-gray-100 py-6 px-6 md:px-12 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 text-primary p-3 rounded-2xl">
              <Soup size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-950 tracking-tight flex items-center gap-2">
                All Indian Recipes
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">Explore authentic regional cuisines with dynamic AI translation and secure admin management</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Discreet top-right empty context holder for structure preservation */}
          </div>
        </div>
      </header>

      {/* 1. Placement in Homepage Header below title (Standard banner) */}
      <div className="max-w-4xl mx-auto px-6 md:px-12 mt-4 select-none">
        <AdMobBanner 
          placementKey="homeHeader" 
          admobConfig={admobConfig} 
          type="banner"
          onAdInteraction={handleAdInteractionSimulated}
        />
      </div>

      {/* Main Container Deck */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-12 py-8 space-y-8">
        
        {/* Loading of Offline-Warning bar */}
        {loadError && (
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-800 animate-pulse">
            <span className="text-xs font-semibold flex items-center gap-2">
              <AlertTriangle size={16} />
              {loadError}
            </span>
            <button
              onClick={fetchData}
              className="text-[11px] font-bold uppercase tracking-wider bg-white px-3 py-1.5 rounded-xl shadow-xs border border-amber-350 hover:bg-amber-100/50 self-start sm:self-auto shrink-0"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Admin Dashboard segment if mode toggled active */}
        {isAdminMode && (
          <div className="animate-fade-in">
            <AdminPanel
              recipes={recipes}
              comments={comments}
              theme={theme}
              onUpdateTheme={handleUpdateTheme}
              onApproveRecipe={handleApproveRecipe}
              onRejectRecipe={handleRejectRecipe}
              onDeleteRecipe={handleDeleteRecipe}
              onEditRecipe={handleTriggerEdit}
              onApproveComment={handleApproveComment}
              onRejectComment={handleRejectComment}
              onTriggerAddModal={() => {
                setRecipeToEdit(null);
                setIsAddModalOpen(true);
              }}
              admobConfig={admobConfig}
              onUpdateAdmobConfig={handleUpdateAdmobConfig}
            />
          </div>
        )}

        {/* Layout with Centered Recipe section and horizontal filter options */}
        <div className="max-w-4xl mx-auto space-y-6 w-full">
          
          {/* Region / State Selection Pills Row */}
          <div className="space-y-2.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Filter by Regional State</span>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => setSelectedState("")}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0 transition-all border ${
                  selectedState === ""
                    ? "bg-primary text-white border-primary shadow-xs"
                    : "bg-white text-gray-650 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                }`}
              >
                All Regions 🗺️
              </button>
              {availableStates.map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedState(st)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0 transition-all border ${
                    selectedState === st
                      ? "bg-primary text-white border-primary shadow-xs"
                      : "bg-white text-gray-650 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                  }`}
                >
                  📍 {st}
                </button>
              ))}
            </div>
          </div>

          {/* Search, Filter Deck & Main Grid cards */}
          <div className="space-y-6">
            
            {/* Search inputs bar */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              
              {/* Keyword entry search */}
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  placeholder="Search recipe by name, ingredients, state..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs font-medium bg-white pl-10 pr-4 py-3 rounded-2xl border border-gray-200 outline-hidden focus:ring-2 focus:ring-primary/20 shadow-xs"
                />
              </div>

              {/* Favorites bookmark toggle filter */}
              <button
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                className={`flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl border text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                  showFavoritesOnly
                    ? 'bg-rose-50 border-rose-200 text-rose-700 font-bold ring-1 ring-rose-350 shadow-xs'
                    : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-600'
                }`}
              >
                <Heart size={14} fill={showFavoritesOnly ? "currentColor" : "none"} />
                My Favorites ({favorites.length})
              </button>
            </div>

            {/* 2. AdMob Search/Grid Native Placement */}
            <AdMobBanner 
              placementKey="betweenSearchResults" 
              admobConfig={admobConfig} 
              type="native"
              onAdInteraction={handleAdInteractionSimulated}
            />

            {/* Sticky Global Veg/Non-Veg Filter deck */}
            <div className="sticky top-2 z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-gray-100 p-2.5 flex items-center justify-between shadow-xs gap-4">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-2">Diet Filter</span>
              
              <div className="flex bg-gray-50 p-1 rounded-xl shrink-0">
                <button
                  onClick={() => setVegFilter('all')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    vegFilter === 'all'
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  All Dishes
                </button>
                <button
                  onClick={() => setVegFilter('veg')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    vegFilter === 'veg'
                      ? 'bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-500/10'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  🟢 Veg Only
                </button>
                <button
                  onClick={() => setVegFilter('non-veg')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    vegFilter === 'non-veg'
                      ? 'bg-white text-rose-750 text-rose-705 shadow-xs ring-1 ring-rose-500/10'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  🔴 Non-Veg
                </button>
              </div>
            </div>

            {/* Filtered Recipe Grid deck */}
            {loading ? (
              <div className="py-24 text-center text-gray-400 space-y-2">
                <div className="inline-block w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                <p className="text-xs font-medium">Baking dynamic Indian recipes catalog...</p>
              </div>
            ) : filteredRecipes.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-gray-150 space-y-4">
                <div className="text-4xl text-gray-300">🍽️</div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-gray-800">No recipes matched your filters</h4>
                  <p className="text-xs text-gray-505 text-gray-400 max-w-sm mx-auto">Try clearing your state selection, checking alternative search keywords or veg parameters.</p>
                </div>
                {(selectedState || searchQuery || vegFilter !== 'all' || showFavoritesOnly) && (
                  <button
                    onClick={() => {
                      setSelectedState("");
                      setSearchQuery("");
                      setVegFilter('all');
                      setShowFavoritesOnly(false);
                    }}
                    className="mt-2 text-xs text-primary font-bold hover:underline"
                  >
                    Reset All Active Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {filteredRecipes.map((rep) => {
                  const isFavorite = favorites.includes(rep.id);
                  const translationContent = rep.content[rep.defaultLanguage] || Object.values(rep.content)[0];
                  
                  // Compute average ratings
                  const rcRatings = rep.ratings || [5];
                  const avgRate = (rcRatings.reduce((a, b) => a + b, 0) / rcRatings.length).toFixed(1);

                  // Setup specific style classes matched to admin LayoutPreferences
                  const cardStyleClass = theme.layoutStyle === "minimal" 
                    ? "bg-white border border-gray-200 rounded-none shadow-none" 
                    : theme.layoutStyle === "material" 
                    ? "material-card material-shadow" 
                    : "bg-white border border-gray-100 rounded-3xl hover:border-gray-200 transition-all shadow-xs hover:shadow-md";

                  return (
                    <div key={rep.id} className="flex flex-col space-y-3.5 h-full justify-between">
                      <div
                        onClick={() => setActiveRecipe(rep)}
                        className={`${cardStyleClass} overflow-hidden cursor-pointer flex flex-col group h-full`}
                      >
                        {/* Card Thumbnail */}
                        <div className="relative h-44 bg-gray-100 overflow-hidden shrink-0">
                          <img
                            src={getDrivePreviewUrl(rep.thumbnailUrl)}
                            alt={translationContent?.recipeName}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=600';
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute top-3 left-3 flex gap-1.5 items-center">
                            <span className="bg-black/60 backdrop-blur-xs text-white text-[9.5px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                              📍 {rep.stateName}
                            </span>
                          </div>

                          {/* Favorite button wrapper inside card */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(rep.id);
                            }}
                            className={`absolute top-3 right-3 p-2 rounded-full cursor-pointer transition-all ${
                              isFavorite 
                                ? 'bg-rose-600 text-white shadow-sm' 
                                : 'bg-white/80 hover:bg-white text-gray-700'
                            }`}
                            title="Bookmark Favorite"
                          >
                            <Heart size={13} fill={isFavorite ? "currentColor" : "none"} />
                          </button>

                          <div className={`absolute bottom-3 right-3 text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs ${
                            rep.isVeg ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                          }`}>
                            {rep.isVeg ? 'VEG' : 'NON-VEG'}
                          </div>
                        </div>

                        {/* Card specifications container */}
                        <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                          <div className="space-y-1">
                            <h3 className="font-bold text-sm text-gray-900 group-hover:text-primary transition-colors line-clamp-1">
                              {translationContent?.recipeName}
                            </h3>
                            <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                              {translationContent?.description}
                            </p>
                          </div>

                          {/* Footer ratings and available flags */}
                          <div className="pt-2.5 border-t border-gray-50 flex items-center justify-between text-[11px] text-gray-500 font-medium">
                            <span className="flex items-center gap-1 text-amber-500">
                              <Star size={13} fill="currentColor" />
                              <span className="font-extrabold text-gray-800">{avgRate}</span>
                              <span className="text-[10px] text-gray-400 font-normal">({rcRatings.length} reviews)</span>
                            </span>

                            <span className="text-[10px] text-primary font-bold bg-primary/5 px-2.5 py-1 rounded-lg">
                              {Object.keys(rep.content).length} Languages
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Display Ad Placement: Under each specific archive card */}
                      {admobConfig && (
                        <div className="select-none pt-1">
                          <AdMobBanner 
                            placementKey="archivePostBottom" 
                            admobConfig={admobConfig} 
                            type="banner"
                            onAdInteraction={handleAdInteractionSimulated}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

          </div>

        </div>

      </main>

      {/* Main Single Recipe Detail Modal */}
      {activeRecipe && (
        <RecipeDetailModal
          recipe={activeRecipe}
          comments={comments}
          isFavorite={favorites.includes(activeRecipe.id)}
          onToggleFavorite={() => handleToggleFavorite(activeRecipe.id)}
          onClose={() => setActiveRecipe(null)}
          onAddComment={handleAddComment}
          onRateRecipe={handleRateRecipe}
          admobConfig={admobConfig}
          onAdInteraction={handleAdInteractionSimulated}
        />
      )}

      {/* Adding/Editing sub modal */}
      {isAddModalOpen && (
        <AddRecipeModal
          recipeToEdit={recipeToEdit}
          onClose={() => {
            setIsAddModalOpen(false);
            setRecipeToEdit(null);
          }}
          onSubmit={handleSaveRecipe}
        />
      )}

      {/* Discreet humble design footer featuring authorization link */}
      <footer className="w-full mt-12 py-8 bg-gray-50 border-t border-gray-150 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 All Indian Recipes. All rights reserved.</p>
          <button 
            type="button"
            onClick={() => setIsAdminMode(!isAdminMode)}
            className="text-gray-400 hover:text-gray-600 transition-colors duration-150 text-xs font-bold underline focus:outline-hidden focus:ring-0 cursor-pointer"
          >
            {isAdminMode ? "Exit" : "Login"}
          </button>
        </div>
      </footer>

    </div>
  );
}
