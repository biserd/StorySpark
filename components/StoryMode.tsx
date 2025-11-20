import React, { useState, useEffect, useCallback } from 'react';
import { Story, ImageSize } from '../types';
import { generateStory, generateStoryImage, generateSpeech } from '../services/geminiService';
import { decodeBase64, decodeAudioData, playAudioBuffer } from '../utils/audioUtils';
import Button from './ui/Button';

const StoryMode: React.FC = () => {
  // State
  const [topic, setTopic] = useState('');
  const [isLoadingStory, setIsLoadingStory] = useState(false);
  const [story, setStory] = useState<Story | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  
  // Page-specific content cache
  const [images, setImages] = useState<Record<number, string>>({});
  const [imageLoading, setImageLoading] = useState<Record<number, boolean>>({});
  const [audioLoading, setAudioLoading] = useState(false);

  // Settings
  const [imageSize, setImageSize] = useState<ImageSize>(ImageSize.Size1K);

  // Handlers
  const handleGenerateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    
    setIsLoadingStory(true);
    setStory(null);
    setImages({});
    setCurrentPage(0);

    try {
      const newStory = await generateStory(topic);
      setStory(newStory);
    } catch (err) {
      console.error(err);
      alert("Oops! Could not write the story right now.");
    } finally {
      setIsLoadingStory(false);
    }
  };

  const handleGenerateImage = useCallback(async () => {
    if (!story) return;
    const page = story.pages[currentPage];
    if (images[currentPage] || imageLoading[currentPage]) return; // Already exists or loading

    setImageLoading(prev => ({ ...prev, [currentPage]: true }));
    try {
      const base64Image = await generateStoryImage(page.imagePrompt, imageSize);
      if (base64Image) {
        setImages(prev => ({ ...prev, [currentPage]: base64Image }));
      }
    } catch (err) {
      console.error(err);
      // Optional: Show error UI
    } finally {
      setImageLoading(prev => ({ ...prev, [currentPage]: false }));
    }
  }, [story, currentPage, images, imageLoading, imageSize]);

  const handleReadPage = async () => {
    if (!story) return;
    if (audioLoading) return;
    
    setAudioLoading(true);
    try {
      const pageText = story.pages[currentPage].text;
      const base64Audio = await generateSpeech(pageText);
      if (base64Audio) {
        const audioBytes = decodeBase64(base64Audio);
        const audioContext = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 24000});
        const audioBuffer = await decodeAudioData(audioBytes, audioContext);
        await playAudioBuffer(audioBuffer);
      }
    } catch (err) {
      console.error(err);
      alert("Could not read the page aloud.");
    } finally {
      setAudioLoading(false);
    }
  };

  // Effects
  // Auto-generate image when turning to a new page if not present
  useEffect(() => {
    if (story && !images[currentPage] && !imageLoading[currentPage]) {
      handleGenerateImage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, story]);

  // Reset logic
  const reset = () => {
    setStory(null);
    setTopic('');
    setImages({});
    setCurrentPage(0);
  };

  if (!story) {
    return (
      <div className="flex flex-col items-center justify-center max-w-md mx-auto p-6 bg-white rounded-3xl shadow-xl border-4 border-orange-100">
        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mb-6">
          <span className="text-4xl">📚</span>
        </div>
        <h2 className="text-3xl font-bold text-indigo-900 mb-2 text-center">Create a Story</h2>
        <p className="text-slate-500 mb-8 text-center">What would you like to read about today?</p>
        
        <form onSubmit={handleGenerateStory} className="w-full">
          <div className="mb-6">
            <label className="block text-sm font-bold text-indigo-900 mb-2">Story Topic</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., A dinosaur who loves ballet"
              className="w-full px-4 py-3 rounded-xl border-2 border-indigo-100 focus:border-indigo-400 focus:outline-none text-lg"
            />
          </div>

          <div className="mb-6">
             <label className="block text-sm font-bold text-indigo-900 mb-2">Illustration Quality</label>
             <select 
              value={imageSize} 
              onChange={(e) => setImageSize(e.target.value as ImageSize)}
              className="w-full px-4 py-3 rounded-xl border-2 border-indigo-100 focus:border-indigo-400 focus:outline-none bg-white"
             >
               <option value={ImageSize.Size1K}>Standard (1K)</option>
               <option value={ImageSize.Size2K}>High Quality (2K)</option>
               <option value={ImageSize.Size4K}>Ultra Quality (4K)</option>
             </select>
             <p className="text-xs text-slate-400 mt-1">Note: High quality requires a paid API key.</p>
          </div>

          <Button 
            type="submit" 
            variant="primary" 
            className="w-full" 
            isLoading={isLoadingStory}
            disabled={!topic.trim()}
          >
            {isLoadingStory ? 'Writing Magic...' : 'Write My Story!'}
          </Button>
        </form>
      </div>
    );
  }

  const page = story.pages[currentPage];
  const hasImage = !!images[currentPage];
  const isGeneratingImage = !!imageLoading[currentPage];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header with Nav */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={reset}
          className="text-indigo-600 font-bold hover:bg-indigo-50 px-3 py-1 rounded-lg transition-colors flex items-center gap-2"
        >
          ← New Story
        </button>
        <h1 className="text-xl md:text-2xl font-bold text-indigo-900 truncate max-w-[200px] md:max-w-md">
          {story.title}
        </h1>
        <div className="text-indigo-400 font-bold">
          Page {currentPage + 1} of {story.pages.length}
        </div>
      </div>

      {/* Book Content */}
      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-indigo-50 flex flex-col md:flex-row min-h-[500px]">
        {/* Image Side */}
        <div className="md:w-1/2 bg-slate-100 relative min-h-[300px] flex items-center justify-center p-4">
          {hasImage ? (
            <img 
              src={images[currentPage]} 
              alt="Story illustration" 
              className="w-full h-full object-contain rounded-xl shadow-sm animate-fade-in"
            />
          ) : (
            <div className="flex flex-col items-center text-slate-400">
              {isGeneratingImage ? (
                <>
                  <div className="w-12 h-12 border-4 border-indigo-300 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                  <p className="font-medium animate-pulse">Painting current page...</p>
                </>
              ) : (
                 <Button variant="outline" onClick={handleGenerateImage} size="sm">Try Painting Again</Button>
              )}
            </div>
          )}
          
          {/* Size Badge */}
          <div className="absolute top-4 right-4 bg-black/50 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
            {imageSize}
          </div>
        </div>

        {/* Text Side */}
        <div className="md:w-1/2 p-8 flex flex-col justify-between">
          <div className="flex-1 flex items-center">
            <p className="text-2xl md:text-3xl leading-relaxed text-indigo-950 font-medium">
              {page.text}
            </p>
          </div>
          
          <div className="flex flex-col gap-4 mt-8">
             <Button 
               variant="secondary" 
               onClick={handleReadPage} 
               isLoading={audioLoading}
               className="w-full"
             >
               🔊 Read Aloud
             </Button>

             <div className="flex gap-3">
               <Button 
                 variant="outline" 
                 onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                 disabled={currentPage === 0}
                 className="flex-1"
               >
                 Previous
               </Button>
               <Button 
                 variant="primary"
                 onClick={() => setCurrentPage(p => Math.min(story.pages.length - 1, p + 1))}
                 disabled={currentPage === story.pages.length - 1}
                 className="flex-1"
               >
                 Next
               </Button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StoryMode;