
import React, { useState, useCallback } from 'react';
import { Analysis, AnalysisCategory, ChatMessage } from './types';
import { analyzeContract, startChat } from './services/geminiService';
import Header from './components/Header';
import ContractInput from './components/ContractInput';
import AnalysisOutput from './components/AnalysisOutput';
import type { Chat } from '@google/genai';

type ActiveTab = AnalysisCategory | 'chat';

const App: React.FC = () => {
  const [contractText, setContractText] = useState<string>('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('redFlags');

  // New state for chat and highlighting
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatting, setIsChatting] = useState<boolean>(false);
  const [highlightedClause, setHighlightedClause] = useState<string | null>(null);

  const handleClear = useCallback(() => {
    setContractText('');
    setAnalysis(null);
    setError(null);
    setIsLoading(false);
    setActiveTab('redFlags');
    setChatSession(null);
    setChatHistory([]);
    setIsChatting(false);
    setHighlightedClause(null);
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!contractText.trim()) {
      setError('Please paste or upload a contract to analyze.');
      return;
    }

    // Reset only the states that need to be cleared before analysis
    setAnalysis(null);
    setError(null);
    setChatSession(null);
    setChatHistory([]);
    setHighlightedClause(null);
    setIsLoading(true);

    try {
      const result = await analyzeContract(contractText);
      setAnalysis(result);
      const chat = startChat(contractText);
      setChatSession(chat);
      setChatHistory([{ role: 'model', text: "I've analyzed the contract. Feel free to ask me any questions about it." }]);
      setActiveTab('redFlags');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred during analysis.');
      }
      setAnalysis(null);
    } finally {
      setIsLoading(false);
    }
  }, [contractText]);

  const handleSendMessage = useCallback(async (message: string) => {
    if (!chatSession) return;

    setIsChatting(true);
    setChatHistory(prev => [...prev, { role: 'user', text: message }]);

    try {
      const response = await chatSession.sendMessage({ message });
      const modelResponse = response.text;
      setChatHistory(prev => [...prev, { role: 'model', text: modelResponse }]);
    } catch (err) {
       console.error("Chat error:", err);
       setChatHistory(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsChatting(false);
    }
  }, [chatSession]);
  
  const handleHighlight = useCallback((clause: string | null) => {
    setHighlightedClause(clause);
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-brand-dark">
      <Header />
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8">
            <div className="bg-white p-6 rounded-xl shadow-md border border-slate-200">
              <ContractInput
                contractText={contractText}
                setContractText={setContractText}
                onAnalyze={handleAnalyze}
                isLoading={isLoading}
                analysis={analysis}
                highlightedClause={highlightedClause}
                onClear={handleClear}
              />
            </div>
            <div className="mt-8 lg:mt-0">
               <AnalysisOutput
                analysis={analysis}
                isLoading={isLoading}
                error={error}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                chatHistory={chatHistory}
                isChatting={isChatting}
                onSendMessage={handleSendMessage}
                onHighlight={handleHighlight}
              />
            </div>
          </div>
        </div>
      </main>
      <footer className="text-center p-4 text-slate-500 text-sm">
        <p>Disclaimer: AI analysis is for informational purposes only and does not constitute legal advice. Always consult with a qualified legal professional.</p>
      </footer>
    </div>
  );
};

export default App;
