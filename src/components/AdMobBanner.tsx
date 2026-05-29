import React, { useState, useEffect } from "react";
import { AdmobConfig } from "../types";
import { Sparkles, ExternalLink, ShieldCheck } from "lucide-react";

interface AdMobBannerProps {
  placementKey: 'homeHeader' | 'recipeDetailsBottom' | 'betweenSearchResults' | 'sidebarBanner' | 'archivePostBottom' | 'insideRecipeContent';
  admobConfig: AdmobConfig;
  type?: 'banner' | 'medium_rectangle' | 'native';
  onAdInteraction?: () => void;
}

export default function AdMobBanner({
  placementKey,
  admobConfig,
  type = 'banner',
  onAdInteraction
}: AdMobBannerProps) {
  const [hasInteracted, setHasInteracted] = useState(false);

  // If AdMob is disabled globally or specifically toggled off for this placement, hide it
  if (!admobConfig.admobEnabled || !admobConfig.placements[placementKey]) {
    return null;
  }

  // Pre-seed some thematic Indian cooking ads for visual magic
  const MOCK_ADS = [
    {
      title: "MDH Kashmiri Chilly Powder",
      body: "Give your curries a premium rich red color and mild heat. 15% discount today!",
      cta: "Shop on Amazon",
      brand: "MDH Spices Ltd"
    },
    {
      title: "Prestige Svachh Pressure Cookers",
      body: "Deep lid design containing spillage. Keep your Indian kitchen absolutely neat.",
      cta: "Explore Models",
      brand: "Prestige Home Appliances"
    },
    {
      title: "Tata Sampann Pure Chana Dal",
      body: "Unpolished premium lentils directly from the harvest. High protein & fiber.",
      cta: "Buy Near Me",
      brand: "Tata Sampann Foods"
    }
  ];

  // Pick ad based on hash of placementKey or index
  let adIndex = 0;
  if (placementKey === "recipeDetailsBottom" || placementKey === "insideRecipeContent") {
    adIndex = 1;
  } else if (placementKey === "betweenSearchResults" || placementKey === "sidebarBanner") {
    adIndex = 2;
  }
  const activeAd = MOCK_ADS[adIndex];

  const handleAdClick = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
      if (onAdInteraction) {
        onAdInteraction();
      }
      // Toast message
      alert(`[AdMob Simulation] Ad clicked!\nRegistered 1 click request. Ad Unit: ${
        type === 'banner' ? admobConfig.bannerAdUnitId : admobConfig.nativeAdUnitId
      }\nEstimated Rs. 4.50 added to your Ad Manager Balance!`);
      setTimeout(() => setHasInteracted(false), 3000);
    }
  };

  return (
    <div 
      id={`admob-placement-${placementKey}`}
      className="bg-gray-50 border border-gray-200 rounded-2xl p-3 relative overflow-hidden my-3 transition-all hover:bg-slate-100/50 group"
    >
      {/* Top badges */}
      <div className="flex items-center justify-between text-[8px] text-gray-400 font-bold tracking-wider uppercase mb-2">
        <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
          ⚡ AD BY GOOGLE AD MANAGER
        </span>
        <span className="font-mono text-gray-400">
          AdUnit: {type === 'banner' ? admobConfig.bannerAdUnitId.slice(0, 20) + "..." : admobConfig.nativeAdUnitId.slice(0, 20) + "..."}
        </span>
      </div>

      {/* Ad visual layout according to style parameter type */}
      {type === 'banner' ? (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-gray-200/80 rounded-xl p-3">
          <div className="space-y-0.5">
            <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-black uppercase tracking-widest inline-block mb-1">
              {activeAd.brand}
            </span>
            <h4 className="text-xs font-bold text-gray-900 group-hover:text-primary transition-all">
              {activeAd.title}
            </h4>
            <p className="text-[10px] text-gray-500 line-clamp-1">
              {activeAd.body}
            </p>
          </div>
          <button
            onClick={handleAdClick}
            className="bg-amber-500 hover:bg-amber-600 active:scale-[0.97] text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 shrink-0 self-start sm:self-auto cursor-pointer shadow-xs"
          >
            {activeAd.cta}
            <ExternalLink size={10} />
          </button>
        </div>
      ) : (
        <div className="bg-white border border-gray-200/80 rounded-xl p-4.5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black text-xs shrink-0 select-none">
              🇮🇳 ADS
            </div>
            <div className="space-y-1">
              <span className="text-[8.5px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider">
                {activeAd.brand}
              </span>
              <h4 className="text-xs font-extrabold text-gray-900 tracking-tight leading-tight">
                {activeAd.title}
              </h4>
              <p className="text-[10.5px] text-gray-500 leading-normal">
                {activeAd.body}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 pt-1 justify-between flex-wrap">
            <span className="text-[9px] text-gray-400 font-medium flex items-center gap-0.5">
              <ShieldCheck size={11} className="text-emerald-500" /> Secure Ad Publisher
            </span>
            <button
              onClick={handleAdClick}
              className="bg-primary hover:bg-primary-dark active:scale-[0.97] text-white text-[10px] font-bold px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {activeAd.cta}
              <ExternalLink size={10} />
            </button>
          </div>
        </div>
      )}

      {/* Interactive tester info */}
      <div className="mt-2 pt-1.5 border-t border-gray-100 flex items-center justify-between text-[9px] text-gray-400">
        <span>Click to preview live click interaction flow</span>
        <button
          onClick={handleAdClick}
          className="text-primary font-bold hover:underline"
        >
          [Simulate Ad Click]
        </button>
      </div>

    </div>
  );
}
