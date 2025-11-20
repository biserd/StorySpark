import React, { useState } from 'react';
import StoryMode from './components/StoryMode';
import ChatMode from './components/ChatMode';

function App() {
  const [currentTab, setCurrentTab] = useState<'story' | 'chat'>('story');

  return (
    <div className="min-h-screen bg-[#FDF6E3] text-slate-800 pb-12">
      {/* Navbar */}
      <nav className="bg-white border-b-4 border-orange-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">✨</span>
            <h1 className="text-2xl md:text-3xl font-black text-indigo-900 tracking-tight">StorySpark</h1>
          </div>
          
          <div className="flex gap-2 md:gap-4">
            <button 
              onClick={() => setCurrentTab('story')}
              className={`px-4 py-2 md:px-6 md:py-2.5 rounded-full font-bold transition-all duration-200 ${
                currentTab === 'story' 
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-200 scale-105' 
                : 'bg-transparent text-slate-500 hover:bg-indigo-50'
              }`}
            >
              📖 Story Time
            </button>
            <button 
              onClick={() => setCurrentTab('chat')}
              className={`px-4 py-2 md:px-6 md:py-2.5 rounded-full font-bold transition-all duration-200 ${
                currentTab === 'chat' 
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-200 scale-105' 
                : 'bg-transparent text-slate-500 hover:bg-indigo-50'
              }`}
            >
              💬 Ask Robot
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pt-8 md:pt-12">
        {currentTab === 'story' ? (
          <div className="animate-fade-in-up">
            <StoryMode />
          </div>
        ) : (
          <div className="animate-fade-in-up">
            <ChatMode />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;