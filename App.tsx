import React, { useState, useCallback, ChangeEvent } from 'react';
import { editImageWithGemini, generateEditingSuggestions } from './services/geminiService';
import { UploadIcon, SparklesIcon, AlertIcon, LightbulbIcon, DownloadIcon } from './components/Icons';
import { Spinner } from './components/Spinner';
import { ImageContainer } from './components/ImageContainer';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [originalImageMimeType, setOriginalImageMimeType] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatedText, setGeneratedText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState<boolean>(false);
  
  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError("Image size exceeds 4MB. Please upload a smaller file.");
        return;
      }
      setError(null);
      setGeneratedImage(null);
      setGeneratedText(null);
      setSuggestions([]);
      setPrompt('');
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setOriginalImage(base64String);
        setOriginalImageMimeType(file.type);
        fetchSuggestions(base64String, file.type);
      };
      reader.onerror = () => {
        setError("Failed to read the image file.");
      }
      reader.readAsDataURL(file);
    }
  };

  const fetchSuggestions = async (base64Image: string, mimeType: string) => {
    setIsGeneratingSuggestions(true);
    try {
      const base64Data = base64Image.split(',')[1];
      const result = await generateEditingSuggestions(base64Data, mimeType);
      setSuggestions(result);
    } catch (e) {
      console.error("Failed to fetch suggestions:", e);
      // Don't show an error to the user, just fail silently.
    } finally {
      setIsGeneratingSuggestions(false);
    }
  };

  const isPromptInappropriate = (promptText: string): boolean => {
    const inappropriateKeywords = [
      'naked', 'nude', 'undressed', 'topless', 'bottomless', 
      'explicit', 'xxx', 'sex', 'sexy', 'porn', 'erotic', 'unclothed', 'bare'
    ];
    // Use word boundaries (\b) to avoid matching substrings within other words
    const regex = new RegExp(`\\b(${inappropriateKeywords.join('|')})\\b`, 'i');
    return regex.test(promptText);
  };

  const handleEditRequest = useCallback(async () => {
    if (!originalImage || !prompt || !originalImageMimeType) {
      setError("Please upload an image and provide an editing prompt.");
      return;
    }

    if (isPromptInappropriate(prompt)) {
      setError("Prompts requesting inappropriate content are not allowed. Please revise your request.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);
    setGeneratedText(null);

    try {
      const base64Data = originalImage.split(',')[1];
      const result = await editImageWithGemini(base64Data, originalImageMimeType, prompt);
      
      if (result.image) {
        setGeneratedImage(`data:image/png;base64,${result.image}`);
      }
      if (result.text) {
        setGeneratedText(result.text);
      }
      if (!result.image && !result.text) {
        setError("The AI model did not return an image or text. Please try a different prompt.");
      }
    } catch (e) {
      console.error(e);
      setError("An error occurred while editing the image. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, prompt, originalImageMimeType]);

  const handleDownload = useCallback(() => {
    if (!generatedImage) return;

    const link = document.createElement('a');
    link.href = generatedImage;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.download = `ai-edited-${timestamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [generatedImage]);

  const canEdit = !!originalImage && prompt.trim().length > 0 && !isLoading;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-600">
            AI Photo Studio
          </h1>
          <p className="mt-2 text-lg text-slate-400">
            Transform your images with the power of generative AI.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Controls and Original Image */}
          <div className="flex flex-col gap-6 p-6 bg-slate-800/50 rounded-2xl border border-slate-700 shadow-lg">
            <div>
              <label htmlFor="file-upload" className="block text-sm font-medium text-slate-300 mb-2">
                1. Upload Your Image
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-600 border-dashed rounded-md hover:border-sky-500 transition-colors">
                <div className="space-y-1 text-center">
                  <UploadIcon className="mx-auto h-12 w-12 text-slate-500" />
                  <div className="flex text-sm text-slate-400">
                    <label
                      htmlFor="file-upload"
                      className="relative cursor-pointer bg-slate-800 rounded-md font-medium text-sky-400 hover:text-sky-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-slate-800 focus-within:ring-sky-500"
                    >
                      <span>Upload a file</span>
                      <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-slate-500">PNG, JPG, WEBP up to 4MB</p>
                </div>
              </div>
            </div>

            <ImageContainer title="Original" imageSrc={originalImage} />

            <div>
              <label htmlFor="prompt" className="block text-sm font-medium text-slate-300 mb-2">
                2. Describe Your Edit
              </label>
              <textarea
                id="prompt"
                name="prompt"
                rows={3}
                className="block w-full bg-slate-900/70 border-slate-700 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-slate-100 placeholder-slate-500 transition"
                placeholder="e.g., 'make this a watercolor painting', 'add a futuristic city in the background'"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>
            
            {originalImage && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                   <LightbulbIcon className="h-5 w-5 text-yellow-400"/>
                   <h4 className="text-sm font-medium text-slate-300">Need some inspiration?</h4>
                </div>
                 {isGeneratingSuggestions ? (
                    <div className="flex items-center justify-center space-x-2 h-10">
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-pulse"></div>
                    </div>
                ) : suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        onClick={() => setPrompt(suggestion)}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-700 text-slate-300 rounded-full hover:bg-sky-600 hover:text-white transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            
            <button
              type="button"
              onClick={handleEditRequest}
              disabled={!canEdit}
              className="inline-flex items-center justify-center w-full px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-sky-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-all duration-200"
            >
              <SparklesIcon className={`-ml-1 mr-3 h-5 w-5 ${isLoading ? 'animate-pulse' : ''}`} />
              {isLoading ? 'Generating...' : 'Apply AI Edit'}
            </button>
            
            {error && (
              <div className="flex items-start p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-md">
                <AlertIcon className="h-5 w-5 mr-3 flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}
          </div>

          {/* Generated Image */}
          <div className="flex flex-col gap-6 p-6 bg-slate-800/50 rounded-2xl border border-slate-700 shadow-lg">
            <ImageContainer title="AI Edited" imageSrc={generatedImage} isLoading={isLoading}>
              {!generatedImage && !isLoading && (
                  <div className="flex flex-col items-center justify-center h-full text-center text-slate-500">
                    <SparklesIcon className="h-16 w-16 mb-4"/>
                    <p className="text-lg font-medium">Your edited image will appear here</p>
                    <p className="text-sm">Upload an image and provide a prompt to get started.</p>
                  </div>
              )}
            </ImageContainer>

            {generatedImage && !isLoading && (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center w-full px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-sky-500 transition-all duration-200"
              >
                <DownloadIcon className="-ml-1 mr-3 h-5 w-5" />
                Download Image
              </button>
            )}

            {generatedText && (
               <div className="p-4 bg-slate-900/70 rounded-md border border-slate-700">
                <h3 className="text-sm font-semibold text-sky-400 mb-2">AI Commentary:</h3>
                <p className="text-sm text-slate-300 italic">{generatedText}</p>
              </div>
            )}
          </div>
        </main>
        
        <footer className="text-center mt-12 py-4 border-t border-slate-800">
            <p className="text-sm text-slate-500">Powered by Google Gemini. Built by a world-class React engineer.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
