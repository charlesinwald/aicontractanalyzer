
import React from 'react';
import { ScaleIcon } from './icons';

const Header: React.FC = () => {
  return (
    <header className="bg-white shadow-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0 text-brand-primary">
              <ScaleIcon className="h-8 w-8" />
            </div>
            <div className="ml-4">
              <h1 className="text-xl font-bold text-brand-dark">
                AI Contract Analyzer
              </h1>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
