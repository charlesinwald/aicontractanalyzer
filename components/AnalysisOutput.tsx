
import React, { useState, useRef, useEffect } from 'react';
import { Analysis, AnalysisCategory, AnalysisItem as AnalysisItemType, ChatMessage } from '../types';
import Spinner from './Spinner';
import { FlagIcon, CheckCircleIcon, CalendarDaysIcon, ExclamationTriangleIcon, LightBulbIcon, ChatBubbleLeftRightIcon, PaperAirplaneIcon, UserCircleIcon, SparklesIcon as AiIcon } from './icons';

type ActiveTab = AnalysisCategory | 'chat';

interface AnalysisOutputProps {
  analysis: Analysis | null;
  isLoading: boolean;
  error: string | null;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  chatHistory: ChatMessage[];
  isChatting: boolean;
  onSendMessage: (message: string) => void;
  onHighlight: (clause: string | null) => void;
}

const tabConfig: Record<ActiveTab, { label: string; icon: React.FC<React.SVGProps<SVGSVGElement>>; color: string }> = {
  redFlags: { label: 'Red Flags', icon: FlagIcon, color: 'text-brand-danger' },
  obligations: { label: 'Obligations', icon: CheckCircleIcon, color: 'text-brand-secondary' },
  deadlines: { label: 'Deadlines', icon: CalendarDaysIcon, color: 'text-yellow-600' },
  chat: { label: 'Chat', icon: ChatBubbleLeftRightIcon, color: 'text-green-600' },
};

const AnalysisItem: React.FC<{ item: AnalysisItemType; icon: React.FC<React.SVGProps<SVGSVGElement>>; color: string; onHighlight: (clause: string | null) => void; }> = ({ item, icon: Icon, color, onHighlight }) => (
    <li 
      className="p-4 bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md hover:border-brand-secondary transition-all duration-200"
      onMouseEnter={() => onHighlight(item.clause)}
      onMouseLeave={() => onHighlight(null)}
    >
        <div className="flex items-start">
            <div className={`flex-shrink-0 mr-4 mt-1 ${color}`}>
                <Icon className="h-6 w-6" />
            </div>
            <p className="text-slate-700 text-sm">{item.summary}</p>
        </div>
    </li>
);

const ChatInterface: React.FC<{ history: ChatMessage[]; isChatting: boolean; onSendMessage: (message: string) => void }> = ({ history, isChatting, onSendMessage }) => {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(scrollToBottom, [history, isChatting]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && !isChatting) {
            onSendMessage(input);
            setInput('');
        }
    };

    return (
        <div className="flex flex-col h-full">
            <div className="flex-grow space-y-4 pr-2">
                {history.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                        {msg.role === 'model' && <div className="flex-shrink-0 h-8 w-8 rounded-full bg-brand-primary text-white flex items-center justify-center"><AiIcon className="h-5 w-5" /></div>}
                        <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${msg.role === 'user' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-slate-200 text-slate-800 rounded-bl-none'}`}>
                            <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                        </div>
                         {msg.role === 'user' && <div className="flex-shrink-0 h-8 w-8 rounded-full bg-slate-400 text-white flex items-center justify-center"><UserCircleIcon className="h-6 w-6" /></div>}
                    </div>
                ))}
                {isChatting && (
                    <div className="flex items-start gap-3">
                         <div className="flex-shrink-0 h-8 w-8 rounded-full bg-brand-primary text-white flex items-center justify-center"><AiIcon className="h-5 w-5" /></div>
                         <div className="max-w-xs px-4 py-3 rounded-2xl bg-slate-200 text-slate-800 rounded-bl-none flex items-center space-x-1">
                            <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                            <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                            <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></span>
                         </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask a follow-up question..."
                    className="flex-grow p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary focus:border-transparent transition-shadow duration-200"
                    disabled={isChatting}
                />
                <button
                    type="submit"
                    disabled={isChatting || !input.trim()}
                    className="px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
                >
                    <PaperAirplaneIcon className="h-5 w-5" />
                </button>
            </form>
        </div>
    );
};


const AnalysisOutput: React.FC<AnalysisOutputProps> = ({ analysis, isLoading, error, activeTab, setActiveTab, chatHistory, isChatting, onSendMessage, onHighlight }) => {
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-slate-500">
          <Spinner className="text-brand-primary" />
          <p className="mt-4 text-lg">AI is analyzing your contract...</p>
          <p className="text-sm">This may take a moment.</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-red-600 bg-red-50 p-6 rounded-lg border border-red-200">
          <ExclamationTriangleIcon className="h-12 w-12" />
          <h3 className="mt-4 text-xl font-semibold">Analysis Failed</h3>
          <p className="mt-2 text-center">{error}</p>
        </div>
      );
    }
    
    if (!analysis) {
      return (
        <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-slate-500 bg-slate-50 p-6 rounded-lg border-2 border-dashed border-slate-300">
          <LightBulbIcon className="h-12 w-12 text-slate-400"/>
          <h3 className="mt-4 text-xl font-semibold">Awaiting Analysis</h3>
          <p className="mt-2 text-center max-w-sm">Your contract analysis and chat will appear here once you submit a document.</p>
        </div>
      );
    }
    
    if (activeTab === 'chat') {
        return <ChatInterface history={chatHistory} isChatting={isChatting} onSendMessage={onSendMessage} />;
    }

    const items = analysis[activeTab];
    const { icon, color } = tabConfig[activeTab];

    return (
        items.length > 0 ? (
            <ul className="space-y-3">
                {items.map((item, index) => (
                    <AnalysisItem key={`${activeTab}-${index}`} item={item} icon={icon} color={color} onHighlight={onHighlight} />
                ))}
            </ul>
        ) : (
            <div className="text-center py-16 text-slate-500">
                <p>No {tabConfig[activeTab].label.toLowerCase()} were found in this contract.</p>
            </div>
        )
    );
  };
  
  return (
    <div className="bg-slate-50 p-6 rounded-xl shadow-md border border-slate-200 h-full flex flex-col">
      <h2 className="text-lg font-semibold mb-4 text-brand-dark">Analysis Results</h2>
      {analysis && !error && !isLoading && (
        <div className="mb-4 border-b border-slate-200">
          <nav className="-mb-px flex space-x-4" aria-label="Tabs">
            {(Object.keys(tabConfig) as ActiveTab[]).map((key) => {
              const tab = tabConfig[key];
              const isActive = activeTab === key;
              const count = key !== 'chat' ? analysis[key].length : null;

              return (
                <button
                  key={tab.label}
                  onClick={() => setActiveTab(key)}
                  className={`
                    ${isActive ? 'border-brand-secondary text-brand-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}
                    group inline-flex items-center py-3 px-1 border-b-2 font-medium text-sm transition-colors duration-200
                  `}
                >
                  <tab.icon className={`
                    ${isActive ? tab.color : 'text-slate-400 group-hover:text-slate-500'}
                    -ml-0.5 mr-2 h-5 w-5
                  `} />
                  <span>{tab.label} {count !== null && `(${count})`}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
      <div className="custom-scrollbar overflow-y-auto flex-grow max-h-[500px] lg:max-h-[550px] pr-2 -mr-4">
        {renderContent()}
      </div>
    </div>
  );
};

export default AnalysisOutput;
