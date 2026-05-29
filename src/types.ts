export interface Comment {
  id: string;
  recipeId: string;
  author: string;
  text: string;
  rating: number; // 1-5
  createdAt: string;
  approved: boolean;
}

export interface RecipeContent {
  recipeName: string;
  description: string;
  ingredients: string[];
  steps: string[];
}

export interface Recipe {
  id: string;
  stateName: string; // e.g. "Punjab"
  isVeg: boolean;
  thumbnailUrl: string; // Direct url or Google Drive thumbnail / link
  defaultLanguage: string; // e.g. "English" or "Hindi"
  content: {
    [lang: string]: RecipeContent; // Translation mapping. e.g. "English", "Hindi"
  };
  ratings: number[]; // Array of ratings 1-5
  status: 'draft' | 'published' | 'rejected';
  createdAt: string;
}

export interface AppThemeConfig {
  primaryColor: string; // Tailwind color name or hex
  secondaryColor: string; // Tailwind color name or hex
  fontPreset: 'sans' | 'serif' | 'mono';
  layoutStyle: 'modern' | 'minimal' | 'material'; // Different UI frames
}

export interface TranslationRequest {
  recipeId: string;
  targetLanguage: string;
}

export interface AdmobPlacements {
  homeHeader: boolean;
  recipeDetailsBottom: boolean;
  betweenSearchResults: boolean;
  sidebarBanner: boolean;
  archivePostBottom: boolean;
  insideRecipeContent: boolean;
}

export interface GoogleSheetsConfig {
  sheetsEnabled: boolean;
  spreadsheetId: string;
  sheetName: string;
  webAppUrl: string;
}

export interface AdmobConfig {
  admobEnabled: boolean;
  appId: string;
  bannerAdUnitId: string;
  interstitialAdUnitId: string;
  nativeAdUnitId: string;
  rewardedAdUnitId: string;
  placements: AdmobPlacements;
  impressionsCount: number;
  earningsEstimated: number;
  ecpm: number;
  requestsCount: number;
  adminPin: string;
  sheetsConfig?: GoogleSheetsConfig;
}
