
import React, { useRef, useMemo } from 'react';
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';
import { DocumentTextIcon, UploadIcon, SparklesIcon, XCircleIcon } from './icons';
import Spinner from './Spinner';
import { Analysis } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.5.136/pdf.worker.min.mjs`;

interface ContractInputProps {
  contractText: string;
  setContractText: (text: string) => void;
  onAnalyze: () => void;
  isLoading: boolean;
  analysis: Analysis | null;
  highlightedClause: string | null;
  onClear: () => void;
}

const ContractInput: React.FC<ContractInputProps> = ({ contractText, setContractText, onAnalyze, isLoading, analysis, highlightedClause, onClear }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      let text = '';
      if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        const pageTexts = await Promise.all(Array.from({ length: pdf.numPages }, async (_, i) => {
          const page = await pdf.getPage(i + 1);
          const textContent = await page.getTextContent();
          return textContent.items.map(item => ('str' in item ? item.str : '')).join(' ');
        }));
        text = pageTexts.join('\n\n');
      } else {
        text = await file.text();
      }
      setContractText(text);
    } catch (error) {
      console.error('Failed to read file:', error);
      alert('There was an error reading the file. Please ensure it is a valid .txt, .md, or .pdf file.');
    } finally {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const highlightedHtml = useMemo(() => {
    if (!analysis || !contractText) return '';
    
    // Basic escaping to prevent rendering unintended HTML
    const escapeHtml = (unsafe: string) => unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const escapedContractText = escapeHtml(contractText);
    if (!highlightedClause) return escapedContractText;
    
    const escapedClause = escapeHtml(highlightedClause);
    return escapedContractText.replace(
        escapedClause,
        `<mark class="bg-yellow-300 rounded-sm">${escapedClause}</mark>`
    );
  }, [contractText, highlightedClause, analysis]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center mb-4">
        <DocumentTextIcon className="h-6 w-6 text-brand-primary" />
        <h2 className="text-lg font-semibold ml-2 text-brand-dark">Contract Document</h2>
      </div>
      <p className="text-sm text-slate-500 mb-4">
        {analysis ? 'Analyzed contract text. Hover over results to highlight.' : 'Paste your contract below or upload a file (.txt, .md, .pdf).'}
      </p>
      
      <div className="flex-grow flex flex-col">
        {analysis ? (
          <div
            className="w-full flex-grow p-4 border border-slate-300 rounded-lg bg-slate-50 overflow-y-auto whitespace-pre-wrap min-h-[300px] lg:min-h-[400px] custom-scrollbar"
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        ) : (
          <textarea
            value={contractText}
            onChange={(e) => setContractText(e.target.value)}
            placeholder="Paste your full contract text here..."
            className="w-full flex-grow p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary focus:border-transparent transition-shadow duration-200 resize-none min-h-[300px] lg:min-h-[400px]"
            disabled={isLoading}
          />
        )}
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-4">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept=".txt,.md,text/plain,application/pdf"
          disabled={isLoading || !!analysis}
        />
        {analysis ? (
           <button
             onClick={onClear}
             className="w-full sm:w-auto flex items-center justify-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary transition-colors duration-200"
           >
             <XCircleIcon className="h-5 w-5 mr-2" />
             Start Over
           </button>
        ) : (
          <button
            onClick={handleUploadClick}
            disabled={isLoading}
            className="w-full sm:w-auto flex items-center justify-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UploadIcon className="h-5 w-5 mr-2" />
            Upload File
          </button>
        )}
        <button
          onClick={onAnalyze}
          disabled={isLoading || !contractText || !!analysis}
          className="w-full sm:w-auto flex-grow flex items-center justify-center px-6 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-brand-primary hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary transition-colors duration-200 disabled:bg-slate-400 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Spinner className="text-white"/>
              Analyzing...
            </>
          ) : (
            <>
              <SparklesIcon className="h-5 w-5 mr-2" />
              Analyze Contract
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default ContractInput;
