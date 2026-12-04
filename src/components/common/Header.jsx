import React from 'react';
import { X } from './GameGlyphs';

/* Chunky rounded back arrow — same painted icon as the Level Select back disc */
const ChunkyBackArrow = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path
      d="M14.8 5 L8 12 L14.8 19 M8.6 12 L19 12"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Header = ({ 
  title, 
  onBack, 
  rightContent, 
  showBack = true,
  backIcon = 'arrow' // 'arrow' or 'close'
}) => {
  return (
    <header className="screen-header">
      <div className="header-left">
        {showBack && (
          <button 
            className="icon-btn header-back-disc" 
            onClick={onBack}
            aria-label={backIcon === 'close' ? 'Close' : 'Go Back'}
          >
            {backIcon === 'close' ? (
              <X size={20} strokeWidth={2} />
            ) : (
              <ChunkyBackArrow />
            )}
          </button>
        )}
      </div>

      <h1 className="header-title">{title}</h1>

      <div className="header-right">
        {rightContent || <div style={{ width: 44 }} />}
      </div>
    </header>
  );
};
