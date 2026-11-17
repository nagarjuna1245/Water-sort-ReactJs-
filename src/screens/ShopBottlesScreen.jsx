import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from '../components/common/GameGlyphs';
import { BottleRenderer } from '../components/containers/BottleRenderer';
import { usePlayer } from '../context/PlayerContext';
import { playTapSound, playPurchaseSound, playErrorSound } from '../utils/audio';
import { BOTTLES_CATALOG } from '../game/catalogData';
import shopBg from '../assets/shop_3d_bg.jpg';
import coinArt from '../assets/profile/coin-medallion.webp';
import './Shop3DScreen.css';

/**
 * SCREEN 6 — 3D MASTER SHOP (BOTTLES)
 * - Real 3D interactive buttons for Bottles & Tubes (inside 3D wooden plaque)
 * - Owned count badge on the right side of Bottles & Tubes
 * - Strictly 3 Columns Grid with balanced spacing
 * - Fixed inside mobile viewport (No outer page scroll)
 */

const SHOP_FIRST_BATCH = 15;
const SHOP_BATCH = 6;

export const ShopBottlesScreen = () => {
  const navigate = useNavigate();
  const { 
    coins, 
    currentBottle, 
    ownedBottles, 
    buyBottle, 
    equipBottle, 
    soundEnabled 
  } = usePlayer();

  const [pendingBottle, setPendingBottle] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  /* Dismiss toast timer */
  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const getRarityLabel = (price) => {
    if (price === 0) return { label: 'FREE', cls: 'free' };
    if (price <= 500) return { label: 'COMMON', cls: 'common' };
    if (price <= 1000) return { label: 'RARE', cls: 'rare' };
    if (price <= 1500) return { label: 'EPIC', cls: 'epic' };
    return { label: 'LEGENDARY', cls: 'legendary' };
  };

  const ownedCount = ownedBottles.length;

  /* Progressive mount for silky 60fps scrolling on mobile devices */
  const [mountedCount, setMountedCount] = useState(SHOP_FIRST_BATCH);
  useEffect(() => {
    if (mountedCount >= BOTTLES_CATALOG.length) return undefined;
    const id = requestAnimationFrame(() =>
      setMountedCount(c => Math.min(c + SHOP_BATCH, BOTTLES_CATALOG.length))
    );
    return () => cancelAnimationFrame(id);
  }, [mountedCount]);

  const handleBottleClick = (bottle) => {
    const isOwned = ownedBottles.some(b => b.toLowerCase() === bottle.skin.toLowerCase());
    if (isOwned) {
      playTapSound(soundEnabled);
      equipBottle(bottle.skin);
    } else {
      if (coins < bottle.price) {
        playErrorSound(soundEnabled);
        setToastMessage('Not enough coins! 🪙');
      } else {
        playTapSound(soundEnabled);
        setPendingBottle(bottle);
      }
    }
  };

  const handleConfirmPurchase = () => {
    if (!pendingBottle) return;
    buyBottle(pendingBottle.skin, pendingBottle.price);
    playPurchaseSound(soundEnabled);
    setPendingBottle(null);
  };

  return (
    <div className="shop3d-root">
      <div className="shop3d-board">
        {/* 3D Master Artwork Background */}
        <img src={shopBg} className="shop3d-bg" alt="Shop 3D Background" />

        {/* Dynamic Toast Message */}
        {toastMessage && (
          <div className="shop3d-toast" role="status">
            <span>🪙</span>
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. Top-Left 3D Purple Back Button */}
        <button
          className="shop3d-btn-back"
          onClick={() => {
            playTapSound(soundEnabled);
            navigate('/');
          }}
          aria-label="Back to Main Menu"
          type="button"
        />

        {/* 2. Top-Right 3D Coin Pill with Dynamic Player Coins */}
        <div className="shop3d-coin-val">{coins}</div>
        <button
          className="shop3d-coin-hitbox"
          onClick={() => playTapSound(soundEnabled)}
          aria-label={`${coins} Coins`}
        />

        {/* 3. Category Tabs: Bottles & Tubes (inside 3D Plaque) */}
        <div className="shop3d-plaque-tabs">
          <button
            className="shop3d-tab-btn is-active"
            onClick={() => {}}
            aria-selected="true"
          >
            <span className="shop3d-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M10 2h4M12 2v4M8.5 7h7l3.5 7.5A6.5 6.5 0 0 1 12.5 21a6.5 6.5 0 0 1-6.5-6.5L8.5 7z" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M7 14.5a5.5 5.5 0 0 0 10 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
            </span>
            <span>Bottles</span>
          </button>

          <button
            className="shop3d-tab-btn is-inactive"
            onClick={() => {
              playTapSound(soundEnabled);
              navigate('/shop/tubes');
            }}
            aria-selected="false"
          >
            <span className="shop3d-tab-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M14.5 2v17.5a2.5 2.5 0 0 1-5 0V2M8.5 2h7M14.5 15h-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
            <span>Tubes</span>
          </button>
        </div>

        {/* Owned Count Badge on Right Side of Bottles and Tubes */}
        <div className="shop3d-owned-badge">
          <span className="shop3d-check-blue">✓</span>
          <span>{ownedCount}/40</span>
        </div>

        {/* 4. Collection Board Title Banner */}
        <div className="shop3d-board-header">
          <div className="shop3d-board-title">
            <span className="shop3d-star-gold">⭐</span>
            <span>Bottles</span>
            <span className="shop3d-star-gold">⭐</span>
          </div>
          <div className="shop3d-board-sub">Choose your favourite bottle!</div>
        </div>

        {/* 5. Scrollable 3D Item Grid (Strictly 3 Equal Columns) */}
        <div className="shop3d-grid-viewport">
          <div className="shop3d-grid">
            {BOTTLES_CATALOG.slice(0, mountedCount).map((bottle) => {
              const isEquipped = currentBottle.toLowerCase() === bottle.skin.toLowerCase();
              const isOwned = ownedBottles.some(b => b.toLowerCase() === bottle.skin.toLowerCase());
              const rarity = getRarityLabel(bottle.price);

              return (
                <div
                  key={bottle.id}
                  className={`shop3d-card ${isEquipped ? 'is-selected' : ''}`}
                  onClick={() => handleBottleClick(bottle)}
                  role="button"
                  tabIndex={0}
                >
                  {/* Rarity Badge (Top-Left) */}
                  <div className={`shop3d-rarity-badge ${rarity.cls}`}>
                    {rarity.label}
                  </div>

                  {/* Selected Checkmark Badge (Top-Right) */}
                  {isEquipped && (
                    <div className="shop3d-check-badge">
                      <Check size={9} strokeWidth={3.5} color="#FFFFFF" />
                    </div>
                  )}

                  {/* Bottle Silhouette Preview with Radial Halo Glow */}
                  <div className="shop3d-pod">
                    <div className="shop3d-burst-glow" />
                    <BottleRenderer
                      skin={bottle.skin}
                      layers={bottle.layers}
                      height={38}
                      width={16}
                    />
                  </div>

                  {/* Item Name */}
                  <div className="shop3d-item-title">{bottle.name}</div>

                  {/* Action Button: Selected ✓, Equip, or Buy */}
                  {isEquipped ? (
                    <button className="shop3d-action-btn shop3d-btn-selected" tabIndex={-1}>
                      Selected ✓
                    </button>
                  ) : isOwned ? (
                    <button className="shop3d-action-btn shop3d-btn-equip" tabIndex={-1}>
                      Equip
                    </button>
                  ) : (
                    <button className="shop3d-action-btn shop3d-btn-buy" tabIndex={-1}>
                      <img className="shop3d-coin-mini" src={coinArt} alt="" />
                      <span>{bottle.price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 6. Buy Confirmation Modal */}
        {pendingBottle && (
          <div className="shop3d-modal-veil" onClick={() => setPendingBottle(null)}>
            <div className="shop3d-modal-card" onClick={e => e.stopPropagation()}>
              <div className="shop3d-modal-preview">
                <BottleRenderer
                  skin={pendingBottle.skin}
                  layers={pendingBottle.layers}
                  height={88}
                  width={38}
                />
              </div>
              <h3 className="shop3d-modal-title">Buy {pendingBottle.name}?</h3>
              <p className="shop3d-modal-desc">{pendingBottle.desc}</p>
              <div className="shop3d-modal-price">
                <img className="shop3d-coin-mini" src={coinArt} alt="" />
                <span>{pendingBottle.price} coins</span>
              </div>
              <div className="shop3d-modal-actions">
                <button
                  className="shop3d-modal-btn shop3d-btn-cancel"
                  onClick={() => setPendingBottle(null)}
                >
                  Cancel
                </button>
                <button
                  className="shop3d-modal-btn shop3d-btn-confirm"
                  onClick={handleConfirmPurchase}
                >
                  Buy
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ShopBottlesScreen;
