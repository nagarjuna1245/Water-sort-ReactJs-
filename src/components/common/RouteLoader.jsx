import React from 'react';
import './RouteLoader.css';

/**
 * The screen shown while a lazy route chunk is still arriving. It has to read as
 * part of the game rather than as a browser wait state, so it draws the same
 * glass tubes as the puzzle itself and lets the themed page background show
 * through — the player never sees a blank white panel.
 */
export const RouteLoader = () => (
  <div className="rtload" role="status" aria-live="polite">
    <div className="rtload-scene" aria-hidden="true">
      <span className="rtload-tube rtload-tube--a">
        <span className="rtload-water" />
        <span className="rtload-gloss" />
      </span>
      <span className="rtload-tube rtload-tube--b">
        <span className="rtload-water" />
        <span className="rtload-gloss" />
        <span className="rtload-bubbles">
          <i /><i /><i />
        </span>
      </span>
      <span className="rtload-tube rtload-tube--c">
        <span className="rtload-water" />
        <span className="rtload-gloss" />
      </span>
    </div>
  </div>
);

export default RouteLoader;
