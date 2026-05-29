import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Set up paths
const RECIPES_FILE = path.join(process.cwd(), "recipes.json");
const COMMENTS_FILE = path.join(process.cwd(), "comments.json");
const THEME_FILE = path.join(process.cwd(), "theme.json");
const ADMOB_FILE = path.join(process.cwd(), "admob.json");

const DEFAULT_ADMOB = {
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
    sidebarBanner: false,
    archivePostBottom: false,
    insideRecipeContent: false
  },
  impressionsCount: 2470,
  earningsEstimated: 12.85,
  ecpm: 5.20,
  requestsCount: 3120,
  adminPin: "7788",
  sheetsConfig: {
    sheetsEnabled: false,
    spreadsheetId: "",
    sheetName: "Recipes",
    webAppUrl: ""
  }
};

// Google Sheets Synchronizer
async function syncRecipeToGoogleSheets(recipe: any, sheetsConfig: any) {
  if (!sheetsConfig || !sheetsConfig.sheetsEnabled || !sheetsConfig.webAppUrl) {
    return;
  }
  
  try {
    const content = recipe.content[recipe.defaultLanguage] || Object.values(recipe.content)[0];
    const payload = {
      action: "syncRecipe",
      spreadsheetId: sheetsConfig.spreadsheetId,
      sheetName: sheetsConfig.sheetName,
      recipeId: recipe.id,
      stateName: recipe.stateName,
      isVeg: recipe.isVeg ? "Veg" : "Non-Veg",
      recipeName: content?.recipeName || "",
      description: content?.description || "",
      ingredients: JSON.stringify(content?.ingredients || []),
      steps: JSON.stringify(content?.steps || []),
      status: recipe.status,
      timestamp: new Date().toISOString()
    };

    console.log(`Sending Google Sheets synchronizer payload to WebApp: ${sheetsConfig.webAppUrl}`);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    
    const res = await fetch(sheetsConfig.webAppUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    if (!res.ok) {
      console.warn(`Google Sheet synchronizer returned status ${res.status}`);
    } else {
      console.log(`Google Sheets synchronized recipe successfully: ${recipe.id}`);
    }
  } catch (err: any) {
    console.warn("Google Sheets synchronization is pending network setup or valid WebApp deployment URL:", err.message);
  }
}

// Dynamic Lazy Initialization of Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

// Initial Seed Recipes (Authentic, comprehensive, across diverse states)
const SEED_RECIPES = [
  {
    id: "punjab-butter-chicken",
    stateName: "Punjab",
    isVeg: false,
    thumbnailUrl: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&q=80&w=600",
    defaultLanguage: "English",
    ratings: [5, 5, 4, 5],
    status: "published",
    createdAt: new Date().toISOString(),
    content: {
      English: {
        recipeName: "Amritsari Butter Chicken",
        description: "A rich, creamy, and mildly spicy tomato gravy clinging to juicy charred tandoori chicken pieces. A staple of Punjabi celebration culture.",
        ingredients: [
          "800g Chicken thighs, boneless, cut into bite-sized pieces",
          "1 cup Yogurt",
          "2 tbsp Ginger-Garlic paste",
          "2 tbsp Kashmiri Red Chili powder",
          "1 tbsp Garam Masala",
          "Juice of 1 lemon",
          "4 tbsp Butter",
          "1 cup Tomato puree",
          "1 cup Heavy cream",
          "1 tbsp Kasuri Methi (dried fenugreek leaves)",
          "Salt to taste"
        ],
        steps: [
          "Marinate chicken with yogurt, lemon juice, half of ginger-garlic paste, red chili powder, salt, and garam masala for at least 2 hours.",
          "Grill or pan-fry the marinated chicken pieces until charred and cooked through. Keep aside.",
          "Melt butter in a large pan, add remaining ginger-garlic paste and sauté for a minute until aromatic.",
          "Add tomato puree, remaining chili powder, and cook until butter starts separating on the edges.",
          "Pour in heavy cream, crush kasuri methi in your hands and sprinkle it over the simmering sauce.",
          "Add the cooked chicken pieces into the creamy gravy, season with salt, and simmer on low heat for 10 minutes.",
          "Serve piping hot garnished with a dollop of butter or fresh cream alongside Naan or Roti."
        ]
      }
    }
  },
  {
    id: "karnataka-masala-dosa",
    stateName: "Karnataka",
    isVeg: true,
    thumbnailUrl: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=80&w=600",
    defaultLanguage: "English",
    ratings: [5, 5, 5, 4, 5],
    status: "published",
    createdAt: new Date().toISOString(),
    content: {
      English: {
        recipeName: "Mylari Masala Dosa",
        description: "Thin, crispy golden-brown savory crepes made from fermented rice and lentil batter, filled with a spiced, fluffy potato mash.",
        ingredients: [
          "2 cups Sona Masuri Rice (for batter)",
          "1/2 cup Urad Dal (split black gram)",
          "1 tbsp Chana Dal (bengal gram)",
          "1/2 tsp Fenugreek seeds",
          "4 Medium Potatoes, boiled and mashed coarsely",
          "1 large Onion, finely sliced",
          "2 Green chilies, chopped",
          "1/2 tsp Mustard seeds",
          "10 Curry leaves",
          "1/2 tsp Turmeric powder",
          "Ghee or Oil for frying",
          "Salt to taste"
        ],
        steps: [
          "Soak rice, urad dal, chana dal, and fenugreek seeds in water for 5 hours. Grind into a silky-smooth bubbly batter, add salt, and ferment overnight (8-10 hours).",
          "To make potato filling (Alloo Palya): Heat oil in a pan, add mustard seeds, green chilies, curry leaves, and sliced onions. Sauté until translucent.",
          "Add turmeric powder and mashed potatoes. Mix thoroughly, sprinkle some water, cover and steam for 3 minutes. Finish with fresh coriander.",
          "Heat a heavy-duty iron tawa (flat pan), wipe with a moist cloth. Pour a ladle of fermented batter and swirl quickly from inside out to make a thin disc.",
          "Drizzle ghee generously around the edges and center. Cook on high heat until the bottom is a deep crispy golden-brown.",
          "Place a spoonful of spiced potato filling in the center, fold the dosa over, and serve hot immediately with coconut chutney and sambar."
        ]
      }
    }
  },
  {
    id: "bengal-fish-curry",
    stateName: "West Bengal",
    isVeg: false,
    thumbnailUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&q=80&w=600",
    defaultLanguage: "English",
    ratings: [5, 4, 5],
    status: "published",
    createdAt: new Date().toISOString(),
    content: {
      English: {
        recipeName: "Shorshe Maach (Mustard Fish Curry)",
        description: "A traditional Bengali delicacy. Tender Rohu or Katla fish steaks simmered in a sharp, pungent, stone-ground mustard paste gravy with green slit chilies.",
        ingredients: [
          "4 pieces of Rohu or Katla fish steaks",
          "3 tbsp Yellow & Black mustard seeds (soaked for 15 mins)",
          "4 Green chilies, slit",
          "1/2 tsp Kalo Jeere (nigella seeds)",
          "1/2 tsp Turmeric powder",
          "4 tbsp Mustard oil (essential for authentic flavor)",
          "Water as needed",
          "Salt to taste",
          "Fresh coriander for garnish"
        ],
        steps: [
          "Grind soaked mustard seeds with 1 green chili, a pinch of salt, and a splash of water into a rich, fine paste.",
          "Rub fish steaks with turmeric and salt. Clean and fry them in hot mustard oil for 2-3 minutes on each side until partially golden. Remove and keep aside.",
          "In the remaining oil, temper with nigella seeds and green slit chilies until they splutter.",
          "Lower the heat, add turmeric powder and the mustard paste diluted with a cup of water so it doesn't curdle or turn bitter from high heat.",
          "Bring the curry to a gentle simmer, slide in the fried fish pieces, season with salt, and cover. Cook on medium heat for 6-8 minutes.",
          "Drizzle with 1 teaspoon of raw mustard oil on top just before finishing to enhance the spicy notes. Serve hot with steamed rice."
        ]
      }
    }
  },
  {
    id: "gujarat-dhokla",
    stateName: "Gujarat",
    isVeg: true,
    thumbnailUrl: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?auto=format&fit=crop&q=80&w=600",
    defaultLanguage: "English",
    ratings: [4, 5, 4, 4],
    status: "published",
    createdAt: new Date().toISOString(),
    content: {
      English: {
        recipeName: "Khaman Dhokla",
        description: "A soft, fluffy, spongy steamed snack made from gram flour (besan), tempered with mustard seeds, curry leaves, and green chilies.",
        ingredients: [
          "1.5 cups Gram Flour (Besan)",
          "1 tbsp Semolina (Rava)",
          "1/2 tsp Turmeric powder",
          "1 tsp Lemon juice",
          "1 tbsp Sugar",
          "1 tsp Fruit Salt (Eno) or Sodium Bicarbonate",
          "1 tsp Mustard seeds",
          "8 Curry leaves",
          "2 Green chilies, slit vertically",
          "2 tbsp Grated fresh coconut",
          "Finely chopped cilantro"
        ],
        steps: [
          "Combine besan, semolina, sugar, salt, turmeric powder, lemon juice, and water in a bowl to make a smooth, lump-free pancake-like pouring batter.",
          "Grease a steamer round steel pan with oil. Just before pouring the batter, add Eno fruit salt and stir briskly in one direction until batter doubles in volume.",
          "Quickly transfer the foamy batter into the greased round tin and steam inside a sealed pot for 15 minutes on medium-high heat.",
          "Let the dhokla sit for 3 minutes, then demold and cut into neat, fluffy squares.",
          "For tempering: Heat oil, add mustard seeds, green chilies, and curry leaves. Add 1/2 cup water and 1 tablespoon sugar, and bring to a boil.",
          "Drizzle the hot sweet-sour liquid evenly over the steamed dhokla squares. Garnish beautifully with grated young coconut and coriander leaves."
        ]
      }
    }
  },
  {
    id: "rajasthan-dal-baati",
    stateName: "Rajasthan",
    isVeg: true,
    thumbnailUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&q=80&w=600", // backup
    defaultLanguage: "English",
    ratings: [5, 5, 5, 5],
    status: "published",
    createdAt: new Date().toISOString(),
    content: {
      English: {
        recipeName: "Dal Baati Churma",
        description: "Hard wheat flour breads (Baatis) baked over charcoal embers, soaked in pure ghee, served alongside a spicy mix of five lentils (Panchmel Dal) and sweet crumbled cake (Churma).",
        ingredients: [
          "2 cups Whole wheat flour (coarse)",
          "1/2 cup Ghee (clarified butter)",
          "1/2 cup Milk",
          "1/2 cup Mixed lentils (Toor, Chana, Urad, Moong, Masoor)",
          "1 tsp Mustard seeds & Cumin seeds",
          "1 pinch Asafoetida (Hing)",
          "1 tbsp Ginger-Green chili paste",
          "1 tsp Garam Masala",
          "Sugar & powdered cardamom (for Churma)"
        ],
        steps: [
          "Make stiff dough with whole wheat flour, ghee, salt, and water. Shape into round balls (Baatis).",
          "Bake Baatis in a traditional clay oven or preheated oven at 180°C for 35-40 minutes until golden, cracking, and crunchy.",
          "Cook the five mixed lentils in a pressure cooker with water, turmeric, and salt until completely soft.",
          "Prepare tempering: Heat ghee in a pan, add cumin, mustard seeds, hing, ginger-chili paste, and spices. Pour hot tempering into the simmered dal.",
          "For Churma: Crush 2 fresh hot baked baatis into powder, mix with powdered sugar, cardomom powder, and generous hot melted ghee.",
          "Lightly break baatis in the middle, submerge them fully in hot ghee for 1-2 minutes, then serve with spicy mixed Panchmel Dal and Churma."
        ]
      }
    }
  },
  {
    id: "maharashtra-vada-pav",
    stateName: "Maharashtra",
    isVeg: true,
    thumbnailUrl: "https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&q=80&w=600",
    defaultLanguage: "English",
    ratings: [5, 4, 5, 5, 4],
    status: "published",
    createdAt: new Date().toISOString(),
    content: {
      English: {
        recipeName: "Mumbai Vada Pav",
        description: "The ultimate Indian street food: a spiced potato dumpling batter-fried in chickpea flour, sandwiched in a soft fluffy Bun (Pav) smeared with hot garlic-chili dry chutney.",
        ingredients: [
          "3 Large potatoes, boiled and mashed",
          "1 cup Besan (chickpea flour)",
          "2 tsp Garlic, Ginger, and Green Chili crushed paste",
          "1/2 tsp Turmeric powder",
          "1 tsp Mustard seeds & Curry leaves",
          "6 Soft Pavs (buns)",
          "Oil for deep frying",
          "10 Garlic cloves and 4 tbsp dry red Kashmiri chilies (for dry chutney)"
        ],
        steps: [
          "Prepare potato filling: Heat oil, splutter mustard seeds and curry leaves. Add ginger-garlic-chili paste, turmeric, salt, and mashed potato. Mix and form balls.",
          "Whisk besan with a pinch of turmeric, salt, baking soda, and water into a smooth coating batter (thick cream consistency).",
          "Dip potato balls in the besan batter, coat evenly, and deep-fry in smoking hot oil until bright golden in color.",
          "Make garlic chutney: Dry roast dry garlic, red chilies, and coconut shards with salt, then grind coarse.",
          "Slice a Pav roll half-way. Slather sweet green mint-chutney and fiery dry red garlic chutney inside.",
          "Squeeze the hot golden potato dumpling (Vada) in the middle, and serve alongside a fried green chili sprinkled with salt."
        ]
      }
    }
  }
];

// Seed Comments and Reviews
const SEED_COMMENTS = [
  {
    id: "comment-1",
    recipeId: "punjab-butter-chicken",
    author: "Rohan Sharma",
    text: "This recipe is incredibly authentic! The addition of Kasuri Methi at the end brings a beautiful aroma that mimics upscale dhaba style. Loved it!",
    rating: 5,
    createdAt: new Date().toISOString(),
    approved: true
  },
  {
    id: "comment-2",
    recipeId: "karnataka-masala-dosa",
    author: "Deepika Rao",
    text: "The fermentation timing is the secret. Mine fermented nicely and developed that beautiful golden sour crisp. 10/10 recommendation!",
    rating: 5,
    createdAt: new Date().toISOString(),
    approved: true
  },
  {
    id: "comment-3",
    recipeId: "maharashtra-vada-pav",
    author: "Aditya K.",
    text: "Needs more of the dry garlic chutney, but the potato vada is extremely tasty. Very Mumbai style!",
    rating: 4,
    createdAt: new Date().toISOString(),
    approved: true
  }
];

// Seed Admin Settings / Theming
const DEFAULT_THEME = {
  primaryColor: "indigo", // orange, indigo, emerald, rose, slate
  secondaryColor: "rose",
  fontPreset: "sans", // sans, serif, mono
  layoutStyle: "modern" // modern, minimal, material
};

// Helper functions for JSON database operations
const readData = (filePath: string, defaultData: any) => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
    return defaultData;
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error reading ${filePath}, resetting:`, err);
    return defaultData;
  }
};

const writeData = (filePath: string, data: any) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// API Endpoints for Recipes & Customization
app.get("/api/recipes", (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  // User only sees published, admin sees everything. Handled in query.
  const isAdmin = req.query.admin === "true";
  if (isAdmin) {
    res.json(recipes);
  } else {
    res.json(recipes.filter((r: any) => r.status === "published"));
  }
});

// Create new recipe Submission (Can be public submission or admin creation)
app.post("/api/recipes", (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  const newRecipe = {
    id: req.body.id || `recipe-${Date.now()}`,
    stateName: req.body.stateName || "Punjab",
    isVeg: req.body.isVeg !== undefined ? req.body.isVeg : true,
    thumbnailUrl: req.body.thumbnailUrl || "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=600",
    defaultLanguage: req.body.defaultLanguage || "English",
    ratings: req.body.ratings || [5],
    status: req.body.status || "draft", // draft, published
    createdAt: new Date().toISOString(),
    content: req.body.content || {
      English: {
        recipeName: req.body.recipeName || "New Recipe",
        description: req.body.description || "A very delicious recipe.",
        ingredients: req.body.ingredients || [],
        steps: req.body.steps || []
      }
    }
  };

  recipes.push(newRecipe);
  writeData(RECIPES_FILE, recipes);

  // Sync with Google Sheets if enabled & published
  const admob = readData(ADMOB_FILE, DEFAULT_ADMOB);
  if (newRecipe.status === "published" && admob.sheetsConfig) {
    syncRecipeToGoogleSheets(newRecipe, admob.sheetsConfig);
  }

  res.json({ message: "Recipe submitted successfully!", recipe: newRecipe });
});

// Update standard recipe details
app.put("/api/recipes/:id", (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  const index = recipes.findIndex((r: any) => r.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "Recipe not found" });
  }

  // Merge changes safely
  recipes[index] = {
    ...recipes[index],
    stateName: req.body.stateName || recipes[index].stateName,
    isVeg: req.body.isVeg !== undefined ? req.body.isVeg : recipes[index].isVeg,
    thumbnailUrl: req.body.thumbnailUrl || recipes[index].thumbnailUrl,
    status: req.body.status || recipes[index].status,
    content: req.body.content || recipes[index].content
  };

  writeData(RECIPES_FILE, recipes);

  // Sync changed item with Google Sheets if enabled
  const admobConfig = readData(ADMOB_FILE, DEFAULT_ADMOB);
  if (recipes[index].status === "published" && admobConfig.sheetsConfig) {
    syncRecipeToGoogleSheets(recipes[index], admobConfig.sheetsConfig);
  }

  res.json({ message: "Recipe updated successfully!", recipe: recipes[index] });
});

// Approve/Reject Submissions
app.post("/api/recipes/:id/status", (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  const { status } = req.body; // 'published' | 'rejected' | 'draft'
  const index = recipes.findIndex((r: any) => r.id === req.params.id);
  if (index === -1) {
    return res.status(4445).json({ error: "Recipe not found" });
  }

  recipes[index].status = status;
  writeData(RECIPES_FILE, recipes);

  // Sync on approval update
  const adminAdmob = readData(ADMOB_FILE, DEFAULT_ADMOB);
  if (status === "published" && adminAdmob.sheetsConfig) {
    syncRecipeToGoogleSheets(recipes[index], adminAdmob.sheetsConfig);
  }

  res.json({ message: `Recipe status set to ${status}`, recipe: recipes[index] });
});

// Delete Recipe
app.delete("/api/recipes/:id", (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  const filtered = recipes.filter((r: any) => r.id !== req.params.id);
  writeData(RECIPES_FILE, filtered);
  res.json({ message: "Recipe deleted successfully!" });
});

// Post a score rating (1-5 stars)
app.post("/api/recipes/:id/review", (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  const { rating } = req.body;
  const index = recipes.findIndex((r: any) => r.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "Recipe not found" });
  }

  if (rating >= 1 && rating <= 5) {
    recipes[index].ratings = recipes[index].ratings || [];
    recipes[index].ratings.push(rating);
    writeData(RECIPES_FILE, recipes);
    res.json({ message: "Rating updated!", ratings: recipes[index].ratings });
  } else {
    res.status(400).json({ error: "Invalid rating value" });
  }
});

// Fetch comments
app.get("/api/comments", (req, res) => {
  const comments = readData(COMMENTS_FILE, SEED_COMMENTS);
  const isAdmin = req.query.admin === "true";
  
  if (isAdmin) {
    res.json(comments);
  } else {
    // Users only see approved comments
    res.json(comments.filter((c: any) => c.approved === true));
  }
});

// Submit a User Comment (starts in draft/unapproved for safety workflow)
app.post("/api/comments", (req, res) => {
  const comments = readData(COMMENTS_FILE, SEED_COMMENTS);
  const newComment = {
    id: `comment-${Date.now()}`,
    recipeId: req.body.recipeId,
    author: req.body.author || "Anonymous Foodie",
    text: req.body.text,
    rating: req.body.rating || 5,
    createdAt: new Date().toISOString(),
    approved: false // Mandatory workflow: requires admin approval
  };

  comments.push(newComment);
  writeData(COMMENTS_FILE, comments);
  res.json({ message: "Comment sent. Will show once approved by admin!", comment: newComment });
});

// Admin Approve Comment
app.post("/api/comments/:commentId/approve", (req, res) => {
  const comments = readData(COMMENTS_FILE, SEED_COMMENTS);
  const index = comments.findIndex((c: any) => c.id === req.params.commentId);
  if (index === -1) {
    return res.status(404).json({ error: "Comment not found" });
  }
  comments[index].approved = true;
  writeData(COMMENTS_FILE, comments);
  res.json({ message: "Comment approved!", comment: comments[index] });
});

// Admin Reject/Delete Comment
app.delete("/api/comments/:commentId", (req, res) => {
  const comments = readData(COMMENTS_FILE, SEED_COMMENTS);
  const filtered = comments.filter((c: any) => c.id !== req.params.commentId);
  writeData(COMMENTS_FILE, filtered);
  res.json({ message: "Comment removed successfully" });
});

// Theme customizers
app.get("/api/theme", (req, res) => {
  const theme = readData(THEME_FILE, DEFAULT_THEME);
  res.json(theme);
});

app.post("/api/theme", (req, res) => {
  const updatedTheme = {
    primaryColor: req.body.primaryColor || "indigo",
    secondaryColor: req.body.secondaryColor || "rose",
    fontPreset: req.body.fontPreset || "sans",
    layoutStyle: req.body.layoutStyle || "modern"
  };
  writeData(THEME_FILE, updatedTheme);
  res.json({ message: "Theme saved successfully", theme: updatedTheme });
});

// AdMob and Admin Settings Customizer Endpoints 
app.get("/api/admob", (req, res) => {
  const admob = readData(ADMOB_FILE, DEFAULT_ADMOB);
  res.json(admob);
});

app.post("/api/admob", (req, res) => {
  const current = readData(ADMOB_FILE, DEFAULT_ADMOB);
  const updatedAdmob = {
    ...current,
    admobEnabled: req.body.admobEnabled !== undefined ? req.body.admobEnabled : current.admobEnabled,
    appId: req.body.appId || current.appId,
    bannerAdUnitId: req.body.bannerAdUnitId || current.bannerAdUnitId,
    interstitialAdUnitId: req.body.interstitialAdUnitId || current.interstitialAdUnitId,
    nativeAdUnitId: req.body.nativeAdUnitId || current.nativeAdUnitId,
    rewardedAdUnitId: req.body.rewardedAdUnitId || current.rewardedAdUnitId,
    placements: req.body.placements || current.placements,
    earningsEstimated: req.body.earningsEstimated !== undefined ? Number(req.body.earningsEstimated) : current.earningsEstimated,
    impressionsCount: req.body.impressionsCount !== undefined ? Number(req.body.impressionsCount) : current.impressionsCount,
    requestsCount: req.body.requestsCount !== undefined ? Number(req.body.requestsCount) : current.requestsCount,
    ecpm: req.body.ecpm !== undefined ? Number(req.body.ecpm) : current.ecpm,
    adminPin: req.body.adminPin || current.adminPin,
    sheetsConfig: req.body.sheetsConfig || current.sheetsConfig
  };
  writeData(ADMOB_FILE, updatedAdmob);
  res.json({ message: "AdMob configuration persisted successfully", admob: updatedAdmob });
});

app.post("/api/admin/verify", (req, res) => {
  const config = readData(ADMOB_FILE, DEFAULT_ADMOB);
  const { pin } = req.body;
  if (pin === config.adminPin) {
    res.json({ success: true, message: "Authentication successful!" });
  } else {
    res.status(401).json({ success: false, error: "Incorrect Admin Security PIN Code." });
  }
});

// Manual Sheets publication sync triggering
app.post("/api/sheets/sync", async (req, res) => {
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  const admob = readData(ADMOB_FILE, DEFAULT_ADMOB);
  const sheetsConfig = admob.sheetsConfig;
  
  if (!sheetsConfig || !sheetsConfig.sheetsEnabled || !sheetsConfig.webAppUrl) {
    return res.status(400).json({ error: "Google Sheets Sync is disabled or Apps Script webAppUrl is missing. Set it up in Admin System Settings panel." });
  }

  const published = recipes.filter((r: any) => r.status === "published");
  let listSynced = 0;
  
  try {
    for (const r of published) {
      await syncRecipeToGoogleSheets(r, sheetsConfig);
      listSynced++;
    }
    res.json({ message: `Successfully initialized synchronized queues for ${listSynced} published recipe posts!`, count: listSynced });
  } catch (err: any) {
    res.status(500).json({ error: "Sync processing failed: " + err.message });
  }
});

// Robust wrapper for Gemini generateContent to handle high demand (503), rate limits, or transient API errors with active fallback
async function generateContentWithFallback(ai: GoogleGenAI, params: { model: string; contents: any; config?: any }) {
  try {
    return await ai.models.generateContent(params);
  } catch (error: any) {
    const errMsg = String(error?.message || error || "");
    console.warn(`Primary model '${params.model}' failed with error: ${errMsg}. Attempting seamless fallback to 'gemini-3.1-flash-lite' to guarantee uptime...`);
    
    if (params.model !== "gemini-3.1-flash-lite") {
      const fallbackParams = {
        ...params,
        model: "gemini-3.1-flash-lite"
      };
      return await ai.models.generateContent(fallbackParams);
    }
    
    throw error;
  }
}

// Live Recipe Interactive Chat Assistant
app.post("/api/chat", async (req, res) => {
  const { recipeName, stateName, message, history } = req.body;
  const ai = getGeminiClient();
  
  if (!ai) {
    return res.json({
      text: `নমস্কার! বর্তমানে GEMINI_API_KEY কনফিগার করা নেই। তাই আমি আপনার ডেমো প্লেগ্রাউন্ড মোডে কথা বলছি। আমি দেখতে পাচ্ছি আপনি "${recipeName}" রেসিপিটি দেখছেন। এই রেসিপি নিয়ে যেকোনো সাহায্য পেতে কিংবা উপাদান ও রান্নার শব্দের অর্থ জানতে Admin Panel অথবা Settings > Secrets-এ আসল Gemini এপিআই কী সেট করুন।`
    });
  }

  try {
    const promptInstructions = `You are a warm, helpful, and highly skilled culinary expert assistant helping a home cook understand an authentic Indian recipe: "${recipeName}" from the state/region "${stateName}".
The user is viewing this recipe and might have trouble understanding specific regional words, cooking terms, ingredients (e.g., Hing, Asafoetida, Kasuri Methi, Kashmiri chili), or might want to find substitutions for ingredients.
Provide highly relevant, clear, and very brief culinary explanations.
Always explain with extra respect. If the user asks in Bengali or seems close to it, respond in clear Bengali with delightful kitchen tips. Keep answers concise (under 3-4 lines if possible) for a perfect chat overlay experience.`;

    const chatContents = [];
    if (history && Array.isArray(history)) {
      for (const h of history) {
        chatContents.push({
          role: h.sender === 'bot' ? 'model' : 'user',
          parts: [{ text: h.text }]
        });
      }
    }
    // Append the recent incoming request
    chatContents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await generateContentWithFallback(ai, {
      model: "gemini-3.5-flash",
      contents: chatContents,
      config: {
        systemInstruction: promptInstructions,
        temperature: 0.7
      }
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini Chatbot Endpoint error:", err);
    res.status(500).json({ error: "Gemini Chat processing issue: " + err.message });
  }
});

// Language pairing configuration mapping English name to standard ISO-639-1 language code
const LANGUAGE_MAPPING: { [key: string]: string } = {
  "English": "en",
  "Bengali": "bn",
  "Hindi": "hi",
  "Tamil": "ta",
  "Telugu": "te",
  "Marathi": "mr",
  "Gujarati": "gu",
  "Punjabi": "pa",
  "Malayalam": "ml",
  "Kannada": "kn",
  "Odia": "or",
  "Assamese": "as",
  "Sanskrit": "sa"
};

// Fast and robust Google Translate API wrapper using public Google endpoint
async function translateText(text: string, toLangCode: string): Promise<string> {
  if (!text || !text.trim()) return "";
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${toLangCode}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Translate API Error ${res.status}: ${res.statusText}`);
  }
  const data = await res.json() as any;
  if (!data || !data[0]) {
    throw new Error("Invalid translation response structure");
  }
  let translation = "";
  for (const segment of data[0]) {
    if (segment && segment[0]) {
      translation += segment[0];
    }
  }
  return translation;
}

// Translate arrays of strings using combined newline or parallel element updates 
async function translateArray(arr: string[], toLangCode: string): Promise<string[]> {
  if (!arr || arr.length === 0) return [];
  try {
    // Attempt fast combined request to preserve rate-limits
    const joined = arr.join("\n");
    const translatedJoined = await translateText(joined, toLangCode);
    const splitLines = translatedJoined.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    
    // Check if the output element count matches exactly
    if (splitLines.length === arr.length) {
      return splitLines;
    }
    console.warn(`Translation batch mismatch: requested ${arr.length} but received ${splitLines.length}. Translating individually.`);
  } catch (e) {
    console.warn("Batch translation error occurred, falling back to individual parallel translator:", e);
  }

  // Safe parallel map fallback
  return Promise.all(arr.map(item => translateText(item, toLangCode)));
}

// Multilingual recipe translation utilizing Google Translate with seamless Gemini backup
app.post("/api/translate", async (req, res) => {
  const { recipeId, targetLanguage } = req.body;
  const recipes = readData(RECIPES_FILE, SEED_RECIPES);
  
  const recipeIndex = recipes.findIndex((r: any) => r.id === recipeId);
  if (recipeIndex === -1) {
    return res.status(404).json({ error: "Recipe not found." });
  }

  const recipe = recipes[recipeIndex];

  // If already translated, return instantly
  if (recipe.content[targetLanguage]) {
    return res.json({
      success: true,
      cached: true,
      content: recipe.content[targetLanguage]
    });
  }

  const englishContent = recipe.content[recipe.defaultLanguage] || Object.values(recipe.content)[0];
  const targetCode = LANGUAGE_MAPPING[targetLanguage] || "en";

  // Attempt FAST + FREE Google Translate Integration First
  try {
    console.log(`Translating recipe '${recipe.id}' to '${targetLanguage}' (${targetCode}) using Google Translate...`);
    const [translatedName, translatedDesc, translatedIngredients, translatedSteps] = await Promise.all([
      translateText(englishContent.recipeName, targetCode),
      translateText(englishContent.description, targetCode),
      translateArray(englishContent.ingredients, targetCode),
      translateArray(englishContent.steps, targetCode)
    ]);

    const parsedTranslation = {
      recipeName: translatedName,
      description: translatedDesc,
      ingredients: translatedIngredients,
      steps: translatedSteps
    };

    // Cache inside database
    recipe.content[targetLanguage] = parsedTranslation;
    writeData(RECIPES_FILE, recipes);

    console.log(`Google Translate success for recipe '${recipe.id}' into ${targetLanguage}`);
    return res.json({
      success: true,
      cached: false,
      method: "Google Translate",
      content: parsedTranslation
    });
  } catch (googleTranslateError: any) {
    console.warn("Google Translate failed, falling back to Gemini content generator:", googleTranslateError);
  }

  // Gemini AI Fallback
  const ai = getGeminiClient();
  if (!ai) {
    console.warn("Neither Google Translate nor Gemini client is available. Returning simple mock translation.");
    
    const mockContent = {
      recipeName: `[${targetLanguage}] ${englishContent.recipeName}`,
      description: `[Translated description to ${targetLanguage}]: ${englishContent.description}`,
      ingredients: englishContent.ingredients.map(i => `[${targetLanguage}] ${i}`),
      steps: englishContent.steps.map((s, idx) => `[Step ${idx + 1} - ${targetLanguage}]: ${s}`)
    };

    recipe.content[targetLanguage] = mockContent;
    writeData(RECIPES_FILE, recipes);
    
    return res.json({
      success: true,
      cached: false,
      warning: "Completed via Mock Fallback due to error state.",
      content: mockContent
    });
  }

  try {
    const promptText = `You are an expert culinary translator. Translate the following authentic Indian cooking recipe perfectly into the selected regional Indian language: "${targetLanguage}". Ensure food names and culinary terms are natural and appealing.

Recipe Name: "${englishContent.recipeName}"
Brief Description: "${englishContent.description}"
Ingredients: ${JSON.stringify(englishContent.ingredients)}
Cooking steps: ${JSON.stringify(englishContent.steps)}

Respond ONLY with a valid JSON object matching this schema:
{
  "recipeName": "translated name as string",
  "description": "translated description as string",
  "ingredients": ["translated ingredient 1", "translated ingredient 2", ...],
  "steps": ["translated step 1", "translated step 2", ...]
}`;

    const response = await generateContentWithFallback(ai, {
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recipeName: { type: Type.STRING },
            description: { type: Type.STRING },
            ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["recipeName", "description", "ingredients", "steps"]
        }
      }
    });

    const translatedText = response.text;
    if (!translatedText) {
      throw new Error("Empty translation returned from Gemini");
    }

    const parsedTranslation = JSON.parse(translatedText.trim());
    
    // Cache inside databases
    recipe.content[targetLanguage] = parsedTranslation;
    writeData(RECIPES_FILE, recipes);

    res.json({
      success: true,
      cached: false,
      method: "Gemini Fallback",
      content: parsedTranslation
    });
  } catch (err: any) {
    console.error("Gemini Translation Fallback Failure: ", err);
    res.status(500).json({ error: "Failed to translate using both Google Translate and Gemini: " + err.message });
  }
});

// Vite Setup for Asset Flow & Client SPA routing
async function initFullStackServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched successfully on port ${PORT}`);
  });
}

initFullStackServer();
