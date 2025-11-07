
import React, { useState } from 'react';
import N8nChatBot from './components/N8nChatBot';
import ImageAnalyzer from './components/ImageAnalyzer';
import VideoAnalyzer from './components/VideoAnalyzer';
import LiveConversation from './components/LiveConversation';
import PromptCreator from './components/PromptCreator';
import { BotIcon, ImageIcon, VideoIcon, MicIcon, PromptIcon } from './components/icons/Icons';
import { Tab } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.N8N_CHATBOT);

  const renderContent = () => {
    switch (activeTab) {
      case Tab.N8N_CHATBOT:
        return <N8nChatBot />;
      case Tab.PROMPT_CREATOR:
        return <PromptCreator />;
      case Tab.IMAGE_ANALYZER:
        return <ImageAnalyzer />;
      case Tab.VIDEO_ANALYZER:
        return <VideoAnalyzer />;
      case Tab.LIVE_CONVERSATION:
        return <LiveConversation />;
      default:
        return <N8nChatBot />;
    }
  };

  // Fix: Use React.ReactElement instead of JSX.Element to avoid namespace error.
  const TabButton = ({ tab, icon, label }: { tab: Tab, icon: React.ReactElement, label: string }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-2 px-4 py-3 rounded-lg transition-all duration-200 w-full text-left ${
        activeTab === tab ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
      }`}
    >
      {icon}
      <span className="text-sm sm:text-base font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex flex-col md:flex-row h-screen font-sans bg-gray-900 text-gray-100">
      <nav className="w-full md:w-64 bg-gray-800 p-4 border-b-2 md:border-b-0 md:border-r-2 border-gray-700 flex flex-row md:flex-col gap-2 overflow-x-auto">
        <div className="hidden md:flex items-center gap-3 mb-6">
          <img src="https://n8n.io/n8n-logo.svg" alt="n8n Logo" className="w-8 h-8"/>
          <h1 className="text-xl font-bold whitespace-nowrap">AI Assistant</h1>
        </div>
        <div className="flex flex-row md:flex-col gap-2 w-full">
          <TabButton tab={Tab.N8N_CHATBOT} icon={<BotIcon />} label="n8n Chatbot" />
          <TabButton tab={Tab.PROMPT_CREATOR} icon={<PromptIcon />} label="Prompt Creator" />
          <TabButton tab={Tab.IMAGE_ANALYZER} icon={<ImageIcon />} label="Image Analyzer" />
          <TabButton tab={Tab.VIDEO_ANALYZER} icon={<VideoIcon />} label="Video Analyzer" />
          <TabButton tab={Tab.LIVE_CONVERSATION} icon={<MicIcon />} label="Live Conversation" />
        </div>
      </nav>
      <main className="flex-1 flex flex-col overflow-hidden">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;