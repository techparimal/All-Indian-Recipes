import React, { useState, useEffect } from "react";
import { Recipe, RecipeContent } from "../types";
import { X, Plus, Trash2, HelpCircle } from "lucide-react";

interface AddRecipeModalProps {
  recipeToEdit?: Recipe | null;
  onClose: () => void;
  onSubmit: (recipeData: Partial<Recipe>) => Promise<void>;
}

export default function AddRecipeModal({ recipeToEdit, onClose, onSubmit }: AddRecipeModalProps) {
  const [stateName, setStateName] = useState<string>("Punjab");
  const [isVeg, setIsVeg] = useState<boolean>(true);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>("");
  const [recipeName, setRecipeName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [ingredients, setIngredients] = useState<string[]>([""]);
  const [steps, setSteps] = useState<string[]>([""]);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  // Suggested Indian states list for consistency
  const INDIAN_STATES = [
    "Punjab",
    "Karnataka",
    "West Bengal",
    "Gujarat",
    "Tamil Nadu",
    "Maharashtra",
    "Jammu & Kashmir",
    "Rajasthan",
    "Bihar",
    "Uttar Pradesh",
    "Goa",
    "Assam",
    "Andhra Pradesh / Telangana",
    "Kerala"
  ];

  useEffect(() => {
    if (recipeToEdit) {
      setStateName(recipeToEdit.stateName);
      setIsVeg(recipeToEdit.isVeg);
      setThumbnailUrl(recipeToEdit.thumbnailUrl || "");
      
      const engContent = recipeToEdit.content[recipeToEdit.defaultLanguage] || Object.values(recipeToEdit.content)[0];
      if (engContent) {
        setRecipeName(engContent.recipeName);
        setDescription(engContent.description);
        setIngredients(engContent.ingredients.length > 0 ? engContent.ingredients : [""]);
        setSteps(engContent.steps.length > 0 ? engContent.steps : [""]);
      }
    }
  }, [recipeToEdit]);

  const handleAddField = (type: 'ingredients' | 'steps') => {
    if (type === 'ingredients') {
      setIngredients([...ingredients, ""]);
    } else {
      setSteps([...steps, ""]);
    }
  };

  const handleRemoveField = (type: 'ingredients' | 'steps', index: number) => {
    if (type === 'ingredients') {
      const updated = [...ingredients];
      updated.splice(index, 1);
      setIngredients(updated.length > 0 ? updated : [""]);
    } else {
      const updated = [...steps];
      updated.splice(index, 1);
      setSteps(updated.length > 0 ? updated : [""]);
    }
  };

  const handleFieldChange = (type: 'ingredients' | 'steps', index: number, value: string) => {
    if (type === 'ingredients') {
      const updated = [...ingredients];
      updated[index] = value;
      setIngredients(updated);
    } else {
      const updated = [...steps];
      updated[index] = value;
      setSteps(updated);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeName.trim() || !description.trim()) {
      setErrorFeedback("Recipe name and description are mandatory.");
      return;
    }

    const filteredIngredients = ingredients.filter(i => i.trim() !== "");
    const filteredSteps = steps.filter(s => s.trim() !== "");

    if (filteredIngredients.length === 0 || filteredSteps.length === 0) {
      setErrorFeedback("At least one ingredient and one cooking step are required.");
      return;
    }

    setIsSaving(true);
    setErrorFeedback(null);

    try {
      // Craft Recipe payload format
      const payload: Partial<Recipe> = {
        stateName,
        isVeg,
        thumbnailUrl: thumbnailUrl.trim() || "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=600",
        defaultLanguage: "English",
        content: {
          English: {
            recipeName: recipeName.trim(),
            description: description.trim(),
            ingredients: filteredIngredients,
            steps: filteredSteps
          }
        }
      };

      if (recipeToEdit) {
        payload.id = recipeToEdit.id;
        payload.status = recipeToEdit.status; 
      } else {
        payload.status = "draft"; // starts as unapproved submission
      }

      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorFeedback(err.message || "Failed to submit recipe.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="recipe-add-edit-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-xl border border-gray-100 flex flex-col max-h-[90vh] overflow-hidden animate-fade-in">
        
        {/* Header toolbar */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
          <div>
            <h3 className="text-base font-bold text-gray-950">
              {recipeToEdit ? `📝 Edit Recipe: ${recipeName || "Loading..."}` : "🥘 Submit New Regional Recipe"}
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {recipeToEdit ? "Modify already published or drafted recipe layouts" : "Compose a regional dish to submit to the admin queue"}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-650 hover:bg-gray-50 rounded-full transition-all">
            <X size={18} />
          </button>
        </div>

        {/* Scroll form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorFeedback && (
            <div className="p-3 bg-rose-50 border border-rose-150 rounded-xl text-center">
              <p className="text-xs text-rose-650 font-bold">⚠️ {errorFeedback}</p>
            </div>
          )}

          {/* Core metadata blocks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Indian Regional State Selection */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">Target State / UT</label>
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full text-xs font-semibold bg-gray-50 p-2.5 rounded-xl border border-gray-200 outline-hidden focus:ring-1 focus:ring-primary/20 cursor-pointer"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {/* Diet toggle switcher */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">Dietary Orientation</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsVeg(true)}
                  className={`p-2.5 rounded-xl text-xs font-bold transition-all border ${
                    isVeg
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/10'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  🟢 Veg / Plant-based
                </button>
                <button
                  type="button"
                  onClick={() => setIsVeg(false)}
                  className={`p-2.5 rounded-xl text-xs font-bold transition-all border ${
                    !isVeg
                      ? 'border-rose-600 bg-rose-50 text-rose-800 ring-2 ring-rose-500/10'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  🔴 Non-Veg
                </button>
              </div>
            </div>

          </div>

          <div className="space-y-4">
            {/* Recipe Name translation hook */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">Recipe Name (English Default)</label>
              <input
                type="text"
                placeholder="e.g. Kashmiri Dum Aloo"
                required
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
                className="w-full text-xs font-medium bg-gray-50/50 p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/25"
              />
            </div>

            {/* Recipe Short description */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">Short Description / Origin Vibe</label>
              <textarea
                placeholder="Introduce this recipe, its celebrations, spices context..."
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full text-xs font-medium bg-gray-50/55 p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/25 resize-none"
              />
            </div>

            {/* Google Drive links image preview support explanation */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-bold text-gray-650 uppercase tracking-wider">Image / Drive Shareable Link</label>
                <span className="text-[9.5px] text-primary font-bold flex items-center gap-1">
                  <HelpCircle size={11} /> Google Drive Supported!
                </span>
              </div>
              <input
                type="url"
                placeholder="e.g. https://drive.google.com/file/d/FILE_ID/view"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="w-full text-xs font-medium bg-gray-50/40 p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/25"
              />
              <p className="text-[9.5px] text-gray-400">
                Put any standard image url or absolute Google Drive preview sharing link. We convert Drive links automatically to direct previews!
              </p>
            </div>
          </div>

          {/* Dynamic ingredients adder list fields */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-[10px] font-bold text-gray-650 uppercase tracking-wider">Ingredients List</label>
              <button
                type="button"
                onClick={() => handleAddField('ingredients')}
                className="text-[10px] text-primary font-bold hover:underline flex items-center gap-1"
              >
                + Add Ingredient
              </button>
            </div>
            
            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <span className="text-gray-400 text-xs font-mono select-none">{(idx + 1).toString().padStart(2, '0')}.</span>
                  <input
                    type="text"
                    placeholder="e.g. 2 tbsp Kashmiri red chili powder"
                    value={ing}
                    required
                    onChange={(e) => handleFieldChange('ingredients', idx, e.target.value)}
                    className="flex-1 text-xs font-medium bg-gray-55/70 p-2 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/25"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveField('ingredients', idx)}
                    className="p-1 px-2 text-rose-600 hover:bg-rose-50 rounded-lg text-xs"
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Cooking steps list */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-[10px] font-bold text-gray-650 uppercase tracking-wider">Numbered Cooking Steps</label>
              <button
                type="button"
                onClick={() => handleAddField('steps')}
                className="text-[10px] text-primary font-bold hover:underline flex items-center gap-1"
              >
                + Add Cooking Step
              </button>
            </div>

            <div className="space-y-2.5">
              {steps.map((st, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <span className="text-gray-400 text-xs font-mono select-none pt-2">{(idx + 1).toString().padStart(2, '0')}.</span>
                  <textarea
                    placeholder={`Step ${idx + 1} cooking instruction detail...`}
                    rows={1}
                    required
                    value={st}
                    onChange={(e) => handleFieldChange('steps', idx, e.target.value)}
                    className="flex-1 text-xs font-medium bg-gray-55/70 p-2 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary/25 resize-y"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveField('steps', idx)}
                    className="p-1 px-2 text-rose-600 hover:bg-rose-50 rounded-lg text-xs mt-1"
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action triggers */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-150">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-gray-500 font-semibold px-4 py-2.5 rounded-xl hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-primary hover:bg-primary-dark text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all disabled:opacity-50"
            >
              {isSaving ? "Saving details..." : recipeToEdit ? "Update Recipe Details" : "Submit Draft in Auditing queue"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
