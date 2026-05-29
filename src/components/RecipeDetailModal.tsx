import React, { useState, useEffect } from "react";
import { Recipe, Comment, RecipeContent, AdmobConfig } from "../types";
import { X, Star, Heart, MapPin, Globe, Sparkles, Send, Loader2 } from "lucide-react";
import AdMobBanner from "./AdMobBanner";

interface RecipeDetailModalProps {
  recipe: Recipe;
  comments: Comment[];
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onClose: () => void;
  onAddComment: (recipeId: string, author: string, text: string, rating: number) => Promise<void>;
  onRateRecipe: (recipeId: string, rating: number) => Promise<void>;
  admobConfig?: AdmobConfig;
  onAdInteraction?: () => void;
}

export default function RecipeDetailModal({
  recipe,
  comments,
  isFavorite,
  onToggleFavorite,
  onClose,
  onAddComment,
  onRateRecipe,
  admobConfig,
  onAdInteraction
}: RecipeDetailModalProps) {
  const [selectedLang, setSelectedLang] = useState<string>("English");
  const [translating, setTranslating] = useState<boolean>(false);
  const [transError, setTransError] = useState<string | null>(null);
  const [recipeContent, setRecipeContent] = useState<RecipeContent | null>(null);

  // Comments state
  const [authorName, setAuthorName] = useState<string>("");
  const [commentValue, setCommentValue] = useState<string>("");
  const [userRating, setUserRating] = useState<number>(5);
  const [commentFeedback, setCommentFeedback] = useState<string | null>(null);
  const [isSubmittingComment, setIsSubmittingComment] = useState<boolean>(false);

  // Rating input state
  const [ratingFeedback, setRatingFeedback] = useState<string | null>(null);

  // Kitchen AI chatbot Companion states
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'bot'; text: string }[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isTyping, setIsTyping] = useState<boolean>(false);

  useEffect(() => {
    if (recipeContent) {
      setChatMessages([
        { 
          sender: 'bot', 
          text: `Hello! I am your kitchen AI assistant. Do you have any questions about ingredients, uncommon culinary terms, or hard-to-understand words in the "${recipeContent.recipeName}" recipe? Feel free to ask me!` 
        }
      ]);
    }
  }, [recipeContent]);

  const handleSendChat = async (directMessage?: string) => {
    const rawMsg = directMessage || chatInput;
    if (!rawMsg.trim() || isTyping) return;

    const userMessage = rawMsg.trim();
    if (!directMessage) {
       setChatInput("");
    }

    const nextList = [...chatMessages, { sender: 'user' as const, text: userMessage }];
    setChatMessages(nextList);
    setIsTyping(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeName: recipeContent?.recipeName || recipe.id,
          stateName: recipe.stateName,
          message: userMessage,
          history: nextList.slice(-10)
        })
      });
      const data = await response.json();
      if (response.ok && data.text) {
        setChatMessages(prev => [...prev, { sender: 'bot', text: data.text }]);
      } else {
        setChatMessages(prev => [...prev, { sender: 'bot', text: "⚠️ Sorry, there was an issue with the chatbot. Please try again." }]);
      }
    } catch (e) {
       setChatMessages(prev => [...prev, { sender: 'bot', text: "⚠️ Connection error. Please check your Gemini API key in Settings or the Admin Panel." }]);
    } finally {
       setIsTyping(false);
    }
  };

  // Supported Indian Languages list
  const INDIAN_LANGUAGES = [
    "English",
    "Hindi (हिन्दी)",
    "Bengali (বাংলা)",
    "Tamil (தமிழ்)",
    "Telugu (తెలుగు)",
    "Marathi (मराठी)",
    "Gujarati (ગુજરાતી)",
    "Punjabi (ਪੰਜਾਬੀ)",
    "Malayalam (മലയാളം)",
    "Kannada (ಕನ್ನಡ)",
    "Odia (ଓଡ଼ିਆ)",
    "Assamese (অসমীয়া)",
    "Sanskrit (संस्कृतम्)"
  ];

  // Load Content based on language
  useEffect(() => {
    // If language model is literal name e.g. "Hindi (हिन्दी)" we strip the suffix or use raw name for translation lookups
    const lookupKey = selectedLang.split(" ")[0];

    if (recipe.content[lookupKey]) {
      setRecipeContent(recipe.content[lookupKey]);
      setTransError(null);
    } else {
      // We need to trigger server-side Gemini Translation
      handleTriggerTranslation(lookupKey);
    }
  }, [selectedLang, recipe]);

  const handleTriggerTranslation = async (langKey: string) => {
    setTranslating(true);
    setTransError(null);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: recipe.id, targetLanguage: langKey })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setRecipeContent(data.content);
        // Add translated content locally so they can use it instantly
        recipe.content[langKey] = data.content;
      } else {
        setTransError(data.error || "Failed to translate recipe.");
        setSelectedLang("English"); // revert to English
      }
    } catch (err: any) {
      console.error(err);
      setTransError("Connection issues or API limit reached. Fell back to English.");
      setSelectedLang("English");
    } finally {
      setTranslating(false);
    }
  };

  // Compute average ratings
  const ratingsList = recipe.ratings || [5];
  const avgRating = (ratingsList.reduce((a, b) => a + b, 0) / ratingsList.length).toFixed(1);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentValue.trim() || !authorName.trim()) return;

    setIsSubmittingComment(true);
    try {
      await onAddComment(recipe.id, authorName, commentValue, userRating);
      setCommentFeedback("Comment submitted! It will appear after admin review and approval.");
      setCommentValue("");
      setAuthorName("");
      setTimeout(() => setCommentFeedback(null), 5000);
    } catch (err) {
      console.error(err);
      setCommentFeedback("Could not post comment. Try again.");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleRateSubmit = async (stars: number) => {
    try {
      await onRateRecipe(recipe.id, stars);
      setRatingFeedback(`Thank you for rating this recipe ${stars} Stars!`);
      setTimeout(() => setRatingFeedback(null), 4000);
    } catch (err) {
      console.error(err);
      setRatingFeedback("Rating submission failed. Please try again.");
    }
  };

  // Convert Google Drive shareable URLs to actual direct image links
  const getDrivePreviewUrl = (url: string) => {
    if (!url) return "";
    const regExp = /(?:https?:\/\/)?(?:drive\.google\.com\/file\/d\/|open\?id=)([^/\s?&]+)/;
    const match = url.match(regExp);
    if (match && match[1]) {
      return `https://docs.google.com/uc?export=view&id=${match[1]}`;
    }
    return url;
  };

  const filteredComments = comments.filter((c) => c.recipeId === recipe.id && c.approved);

  return (
    <div id="recipe-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden border border-gray-100 animate-fade-in">
        
        {/* Header Block with background banner */}
        <div className="relative h-56 md:h-64 bg-slate-100 shrink-0">
          <img
            src={getDrivePreviewUrl(recipe.thumbnailUrl)}
            alt={recipeContent?.recipeName || "Recipe"}
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=800';
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col justify-end p-6">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="bg-primary/95 text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                <MapPin size={11} />
                {recipe.stateName} UT/State
              </span>
              <span className={`text-[10px] font-bold px-3 py-1 rounded-full shadow-sm ${
                recipe.isVeg ? 'bg-emerald-600 text-white' : 'bg-red-650 text-white bg-rose-600'
              }`}>
                {recipe.isVeg ? '🟢 PURE VEG' : '🔴 NON-VEG'}
              </span>
            </div>

            <div className="flex justify-between items-end gap-4">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight leading-tight">
                  {recipeContent?.recipeName || recipe.id}
                </h2>
                <div className="flex items-center gap-1.5 text-amber-400 mt-1.5 text-sm font-semibold">
                  <Star fill="currentColor" size={16} />
                  <span>{avgRating} Average Rating</span>
                  <span className="text-gray-300 font-normal text-xs">({ratingsList.length} votes)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action triggers in header */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full cursor-pointer transition-all border border-white/10"
            title="Close modal"
          >
            <X size={20} />
          </button>

          <button
            onClick={onToggleFavorite}
            className={`absolute top-4 left-4 p-2.5 rounded-full cursor-pointer transition-all shadow-md ${
              isFavorite
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-white/95 hover:bg-white text-gray-800'
            }`}
            title={isFavorite ? "Remove from Favorites" : "Bookmark Recipe"}
          >
            <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
          </button>
        </div>

        {/* Scrolling details Container */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
          
          {/* Dynamic Multilingual Selector Section */}
          <div className="bg-primary/[0.03] border border-primary/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Globe className="text-primary" size={18} />
              <div>
                <h4 className="text-xs font-bold text-gray-800 uppercase tracking-widest">Selected Translation</h4>
                <p className="text-[10.5px] text-gray-500 mt-0.5">Powered by Google Translate (with Gemini AI fallback)</p>
              </div>
            </div>

            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="bg-white text-xs font-semibold p-2.5 rounded-xl border border-gray-200 outline-hidden focus:ring-2 focus:ring-primary/20 shrink-0 self-start sm:self-auto cursor-pointer"
            >
              {INDIAN_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Translating Spinner */}
          {translating && (
            <div className="py-12 flex flex-col items-center justify-center space-y-3 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
              <Loader2 className="text-primary animate-spin" size={32} />
              <div className="text-center">
                <p className="text-xs font-bold text-gray-800 flex items-center justify-center gap-1.5">
                  <Sparkles size={14} className="text-amber-500 animate-pulse" />
                  Translating to {selectedLang.split(" ")[0]} with Google Translate...
                </p>
                <p className="text-[10px] text-gray-450 mt-1">Generating precise terms in real-time</p>
              </div>
            </div>
          )}

          {/* Error display */}
          {transError && (
            <div className="p-3 bg-red-50 border border-red-150 rounded-xl text-center">
              <p className="text-xs text-red-650 font-medium">⚠️ {transError}</p>
            </div>
          )}

          {/* Standard recipe elements block */}
          {!translating && recipeContent && (
            <div className="space-y-6">
              {/* Recipe Description */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold text-gray-450 uppercase tracking-widest">About this Dish</h3>
                <p className="text-sm text-gray-650 leading-relaxed font-serif">
                  {recipeContent.description}
                </p>
              </div>

              {/* Inside Content Banner ad */}
              {admobConfig && (
                <div className="pt-1 select-none">
                  <AdMobBanner
                    placementKey="insideRecipeContent"
                    admobConfig={admobConfig}
                    type="banner"
                    onAdInteraction={onAdInteraction}
                  />
                </div>
              )}

              {/* Ingredients & Cooking Steps split layout */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-6 pt-2">
                
                {/* Ingredients column */}
                <div className="md:col-span-2 bg-slate-50/50 rounded-2xl p-5 border border-gray-100">
                  <h3 className="text-xs font-bold text-gray-450 uppercase tracking-widest mb-3">Ingredients</h3>
                  <ul className="space-y-2.5">
                    {recipeContent.ingredients.map((ing, idx) => (
                      <li key={idx} className="flex items-start text-xs text-gray-700 leading-tight">
                        <span className="text-primary font-bold mr-2">•</span>
                        <span>{ing}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Numbered Steps column */}
                <div className="md:col-span-3">
                  <h3 className="text-xs font-bold text-gray-450 uppercase tracking-widest mb-3">Cooking Instructions</h3>
                  <ol className="space-y-4">
                    {recipeContent.steps.map((step, idx) => (
                      <li key={idx} className="flex gap-3 text-xs text-gray-700 leading-relaxed">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-[11px] shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="pt-0.5">
                          <p>{step}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

              </div>

              {/* AI KITCHEN CHAT COMPANION */}
              <div className="pt-6 border-t border-gray-100 space-y-4">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <span className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                          <Sparkles size={16} className="text-indigo-600 animate-pulse" />
                       </span>
                       <div>
                          <h4 className="text-xs font-extrabold uppercase tracking-widest text-indigo-950">Kitchen Companion AI</h4>
                          <p className="text-[10px] text-indigo-650">Don't understand specific words or ingredients? Live chat!</p>
                       </div>
                    </div>
                 </div>

                 {/* Chat Messages Log */}
                 <div className="p-4 bg-slate-50 border border-gray-150 rounded-2xl flex flex-col space-y-3.5 max-h-[300px] overflow-y-auto">
                    {chatMessages.map((msg, i) => (
                       <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                          <div className={`max-w-[85%] text-xs p-3 rounded-2xl leading-relaxed ${
                             msg.sender === 'user' 
                               ? 'bg-indigo-600 text-white rounded-br-none' 
                               : 'bg-white text-gray-800 rounded-bl-none shadow-xs border border-gray-100'
                          }`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                          </div>
                       </div>
                    ))}
                    {isTyping && (
                       <div className="flex justify-start animate-fade-in">
                          <div className="bg-white border border-gray-150 text-gray-500 rounded-2xl rounded-bl-none p-3.5 text-xs flex items-center gap-2 shadow-xs">
                             <span className="inline-block w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-75" />
                             <span className="inline-block w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-150" />
                             <span className="inline-block w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-200" />
                             <span className="text-[10px] italic">Assistant is explaining spices definition...</span>
                          </div>
                       </div>
                    )}
                 </div>

                 {/* Clickable Quick Questions chips */}
                 <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-[10px] font-bold text-gray-400 self-center uppercase tracking-wider">💡 Tap to ask:</span>
                    {[
                      "What are the main spices here?",
                      "Are there any ingredient alternatives?",
                      "Can you give me pro cooking tips?",
                      "Is there a gluten-free substitute?"
                    ].map((chip) => (
                       <button
                         key={chip}
                         type="button"
                         disabled={isTyping}
                         onClick={() => handleSendChat(chip)}
                         className="text-[10.5px] font-bold bg-white hover:bg-gray-150 text-gray-600 border border-gray-200 py-1.5 px-3.5 rounded-full cursor-pointer transition-all disabled:opacity-50"
                       >
                          {chip}
                       </button>
                    ))}
                 </div>

                 {/* Chat Input Field */}
                 <div className="flex gap-2">
                    <input
                       type="text"
                       placeholder="Ask about spices, Kashmiri chili, Hing substitutes or hard words..."
                       value={chatInput}
                       onChange={(e) => setChatInput(e.target.value)}
                       onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSendChat();
                       }}
                       disabled={isTyping}
                       className="flex-1 bg-white border border-gray-200 rounded-xl py-2.5 px-4 text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-400 placeholder:text-gray-400 disabled:opacity-50 text-gray-800"
                    />
                    <button
                       type="button"
                       disabled={isTyping || !chatInput.trim()}
                       onClick={() => handleSendChat()}
                       className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs py-2.5 px-4.5 rounded-xl transition-all cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
                    >
                       Ask AI
                    </button>
                 </div>
              </div>

              {/* AdMob Bottom placement inside modal */}
              {admobConfig && (
                <div className="pt-1 select-none">
                  <AdMobBanner
                    placementKey="recipeDetailsBottom"
                    admobConfig={admobConfig}
                    type="banner"
                    onAdInteraction={onAdInteraction}
                  />
                </div>
              )}

              {/* Star Rating Interaction Triggers */}
              <div className="pt-6 border-t border-gray-100">
                <h3 className="text-xs font-bold text-gray-450 uppercase tracking-widest mb-3 text-center">Rate this Recipe</h3>
                <div className="flex flex-col items-center space-y-2">
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((stars) => (
                      <button
                        key={stars}
                        onClick={() => handleRateSubmit(stars)}
                        className="text-gray-300 hover:text-amber-400 p-1 rounded-full cursor-pointer transition-all scale-100 hover:scale-110"
                        title={`Rate ${stars} stars`}
                      >
                        <Star size={26} className="text-amber-400" />
                      </button>
                    ))}
                  </div>
                  {ratingFeedback && (
                    <span className="text-xs text-emerald-650 font-semibold animate-fade-in">
                      {ratingFeedback}
                    </span>
                  )}
                </div>
              </div>

              {/* Dynamic Comments & Reviews Section */}
              <div className="pt-6 border-t border-gray-100 space-y-4">
                <h3 className="text-xs font-bold text-gray-450 uppercase tracking-widest">
                  Community Reviews & Discussions ({filteredComments.length})
                </h3>

                {filteredComments.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">No reviews published yet for this recipe. Be the first to flavor discuss!</p>
                ) : (
                  <div className="space-y-3">
                    {filteredComments.map((com) => (
                      <div key={com.id} className="p-3 bg-gray-50/70 border border-gray-100 rounded-xl space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-gray-900">{com.author}</span>
                            <span className="text-[10px] text-gray-400 font-medium">
                              {new Date(com.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                            ⭐️ {com.rating} Stars
                          </span>
                        </div>
                        <p className="text-xs text-gray-700 italic">"{com.text}"</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Submitting Comment Form with moderation warnings */}
                <form onSubmit={handleSubmitComment} className="bg-slate-50/50 p-4 rounded-2xl border border-gray-100 space-y-3 pt-4">
                  <h4 className="text-xs font-bold text-gray-800">Leave a response</h4>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold uppercase text-gray-500">Your Nickname</label>
                      <input
                        type="text"
                        placeholder="e.g. MasterChef Sam"
                        required
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        className="w-full text-xs font-medium bg-white p-2 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold uppercase text-gray-500">Rating Scale</label>
                      <select
                        value={userRating}
                        onChange={(e) => setUserRating(Number(e.target.value))}
                        className="w-full text-xs font-medium bg-white p-2 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/20 cursor-pointer"
                      >
                        <option value={5}>⭐⭐⭐⭐⭐ (Excellent)</option>
                        <option value={4}>⭐⭐⭐⭐ (Very Good)</option>
                        <option value={3}>⭐⭐⭐ (Average)</option>
                        <option value={2}>⭐⭐ (Fair)</option>
                        <option value={1}>⭐ (Poor)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-gray-500">Your Review Text</label>
                    <textarea
                      placeholder="Share your experience cooking this culinary masterpiece, seasonings adjustments..."
                      rows={3}
                      required
                      value={commentValue}
                      onChange={(e) => setCommentValue(e.target.value)}
                      className="w-full text-xs font-medium bg-white p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/20 resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-amber-600 font-semibold max-w-xs leading-tight">
                      ⚠️ Submission goes through modern admin moderation before being visible.
                    </span>
                    <button
                      type="submit"
                      disabled={isSubmittingComment}
                      className="flex items-center gap-1.5 bg-primary text-white font-semibold text-xs px-4 py-2 rounded-xl hover:bg-primary-dark transition-all disabled:opacity-50"
                    >
                      {isSubmittingComment ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send size={13} />
                          Post Review
                        </>
                      )}
                    </button>
                  </div>

                  {commentFeedback && (
                    <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-xl mt-1.5">
                      <p className="text-[10px] text-emerald-700 font-bold text-center">✓ {commentFeedback}</p>
                    </div>
                  )}
                </form>

              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
