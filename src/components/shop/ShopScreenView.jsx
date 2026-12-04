import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from '../common/GameGlyphs';
import { BottleRenderer } from '../containers/BottleRenderer';
import { TubeRenderer } from '../containers/TubeRenderer';
import { usePlayer } from '../../context/PlayerContext';
import { playTapSound, playPurchaseSound, playErrorSound } from '../../utils/audio';
import { BOTTLES_CATALOG, TUBES_CATALOG, THEMES_CATALOG } from '../../game/catalogData';
import coinArt from '../../assets/profile/coin-medallion.webp';
import '../../screens/Shop3DScreen.css';

const SHOP_FIRST_BATCH = 15;
const SHOP_BATCH = 9;

const getRarity = (price) => {
  if (price === 0) return { label: 'FREE', cls: 'free' };
  if (price <= 500) return { label: 'COMMON', cls: 'common' };
  if (price <= 1000) return { label: 'RARE', cls: 'rare' };
  if (price <= 1500) return { label: 'EPIC', cls: 'epic' };
  return { label: 'LEGENDARY', cls: 'legendary' };
};

export const ShopScreenView = ({ initialTab = 'bottles' }) => {
  const navigate = useNavigate();
  const {
    coins,
    currentBottle,
    ownedBottles,
    buyBottle,
    equipBottle,
    currentTube,
    ownedTubes,
    buyTube,
    equipTube,
    currentTheme,
    ownedThemes,
    buyTheme,
    equipTheme,
    soundEnabled,
  } = usePlayer();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'owned' | 'affordable'
  const [pendingItem, setPendingItem] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [mountedCount, setMountedCount] = useState(SHOP_FIRST_BATCH);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setMountedCount(SHOP_FIRST_BATCH);
  }, [activeTab, filterMode]);

  const activeCatalog = useMemo(() => {
    if (activeTab === 'tubes') return TUBES_CATALOG;
    if (activeTab === 'themes') return THEMES_CATALOG;
    return BOTTLES_CATALOG;
  }, [activeTab]);

  const isItemOwned = (item) => {
    if (activeTab === 'tubes') {
      return ownedTubes.some((t) => t.toLowerCase() === item.styleType.toLowerCase());
    }
    if (activeTab === 'themes') {
      return ownedThemes.some((t) => t.toLowerCase() === item.id.toLowerCase());
    }
    return ownedBottles.some((b) => b.toLowerCase() === item.skin.toLowerCase());
  };

  const isItemEquipped = (item) => {
    if (activeTab === 'tubes') {
      return currentTube.toLowerCase() === item.styleType.toLowerCase();
    }
    if (activeTab === 'themes') {
      return currentTheme.toLowerCase() === item.id.toLowerCase();
    }
    return currentBottle.toLowerCase() === item.skin.toLowerCase();
  };

  const filteredItems = useMemo(() => {
    if (filterMode === 'owned') return activeCatalog.filter(isItemOwned);
    if (filterMode === 'affordable') {
      return activeCatalog.filter((item) => !isItemOwned(item) && coins >= item.price);
    }
    return activeCatalog;
  }, [activeCatalog, filterMode, coins, ownedBottles, ownedTubes, ownedThemes, activeTab]);

  useEffect(() => {
    if (mountedCount >= filteredItems.length) return undefined;
    const id = requestAnimationFrame(() =>
      setMountedCount((c) => Math.min(c + SHOP_BATCH, filteredItems.length))
    );
    return () => cancelAnimationFrame(id);
  }, [mountedCount, filteredItems.length]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const ownedCount = useMemo(() => {
    if (activeTab === 'tubes') return ownedTubes.length;
    if (activeTab === 'themes') return ownedThemes.length;
    return ownedBottles.length;
  }, [activeTab, ownedTubes, ownedThemes, ownedBottles]);

  const equippedItem = useMemo(() => {
    return activeCatalog.find(isItemEquipped) || activeCatalog[0];
  }, [activeCatalog, currentBottle, currentTube, currentTheme, activeTab]);

  const handleTabSwitch = (tab) => {
    if (tab === activeTab) return;
    playTapSound(soundEnabled);
    if (tab === 'bottles') navigate('/shop/bottles');
    else if (tab === 'tubes') navigate('/shop/tubes');
    else setActiveTab('themes');
  };

  const handleItemClick = (item) => {
    if (isItemOwned(item)) {
      playTapSound(soundEnabled);
      if (activeTab === 'tubes') equipTube(item.styleType);
      else if (activeTab === 'themes') equipTheme(item.id);
      else equipBottle(item.skin);
      setToastMessage(`Equipped ${item.name}!`);
      return;
    }

    if (coins < item.price) {
      playErrorSound(soundEnabled);
      setToastMessage(`Need ${item.price - coins} more coins!`);
      return;
    }

    playTapSound(soundEnabled);
    setPendingItem(item);
  };

  const handleConfirmPurchase = () => {
    if (!pendingItem) return;
    if (activeTab === 'tubes') buyTube(pendingItem.styleType, pendingItem.price);
    else if (activeTab === 'themes') buyTheme(pendingItem.id, pendingItem.price);
    else buyBottle(pendingItem.skin, pendingItem.price);

    playPurchaseSound(soundEnabled);
    setToastMessage(`Unlocked & equipped ${pendingItem.name}!`);
    setPendingItem(null);
  };

  const renderPreview = (item, large = false) => {
    if (activeTab === 'tubes') {
      return (
        <TubeRenderer
          styleType={item.styleType}
          layers={item.layers}
          height={large ? 84 : 44}
          width={large ? 36 : 19}
        />
      );
    }
    if (activeTab === 'themes') {
      return (
        <div
          className={`s3d-theme-swatch ${large ? 'is-large' : ''}`}
          style={{
            background: `linear-gradient(135deg, ${item.colors[0]} 0%, ${item.colors[1]} 55%, ${item.colors[2]} 100%)`,
          }}
        >
          <span className="s3d-theme-dot" style={{ background: item.colors[2] }} />
        </div>
      );
    }
    return (
      <BottleRenderer
        skin={item.skin}
        layers={item.layers}
        height={large ? 84 : 44}
        width={large ? 36 : 19}
      />
    );
  };

  return (
    <div className="s3d-root">
      {/* Ambient glows */}
      <div className="s3d-glow s3d-glow-top" aria-hidden="true" />
      <div className="s3d-glow s3d-glow-bottom" aria-hidden="true" />

      {/* Toast */}
      {toastMessage && (
        <div className="s3d-toast" role="status" aria-live="polite">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── TOP HEADER ── */}
      <header className="s3d-header">
        <button
          className="s3d-back-btn"
          onClick={() => {
            playTapSound(soundEnabled);
            navigate('/');
          }}
          aria-label="Back to Home"
          type="button"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="s3d-title-wrap">
          <h1 className="s3d-title">Shop</h1>
          <span className="s3d-owned-pill">{ownedCount}/{activeCatalog.length} Owned</span>
        </div>

        <div className="s3d-coin-pill" aria-label={`Coins: ${coins}`}>
          <img src={coinArt} alt="" className="s3d-coin-icon" />
          <span className="s3d-coin-val">{coins}</span>
        </div>
      </header>

      {/* ── CATEGORY TABS (Bottles | Tubes | Themes) ── */}
      <nav className="s3d-tabs" aria-label="Shop categories">
        <button
          type="button"
          className={`s3d-tab ${activeTab === 'bottles' ? 'is-active' : ''}`}
          onClick={() => handleTabSwitch('bottles')}
        >
          <span>Bottles</span>
        </button>
        <button
          type="button"
          className={`s3d-tab ${activeTab === 'tubes' ? 'is-active' : ''}`}
          onClick={() => handleTabSwitch('tubes')}
        >
          <span>Tubes</span>
        </button>
        <button
          type="button"
          className={`s3d-tab ${activeTab === 'themes' ? 'is-active' : ''}`}
          onClick={() => handleTabSwitch('themes')}
        >
          <span>Themes</span>
        </button>
      </nav>

      {/* ── LIVE EQUIPPED PREVIEW + FILTER BAR ── */}
      <div className="s3d-subbar">
        {equippedItem && (
          <div className="s3d-equipped-banner">
            <div className="s3d-equipped-thumb">{renderPreview(equippedItem, false)}</div>
            <div className="s3d-equipped-info">
              <span className="s3d-equipped-tag">Equipped</span>
              <span className="s3d-equipped-name">{equippedItem.name}</span>
            </div>
          </div>
        )}

        <div className="s3d-filters" role="group" aria-label="Filter items">
          {[
            { id: 'all', label: 'All' },
            { id: 'owned', label: 'Owned' },
            { id: 'affordable', label: 'Can Buy' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`s3d-filter-btn ${filterMode === f.id ? 'is-active' : ''}`}
              onClick={() => {
                playTapSound(soundEnabled);
                setFilterMode(f.id);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 3-COLUMN ITEM GRID ── */}
      <div className="s3d-grid-scroll">
        {filteredItems.length === 0 ? (
          <div className="s3d-empty">
            <p>No items match this filter yet.</p>
          </div>
        ) : (
          <div className="s3d-grid">
            {filteredItems.slice(0, mountedCount).map((item) => {
              const owned = isItemOwned(item);
              const equipped = isItemEquipped(item);
              const canAfford = coins >= item.price;
              const rarity = getRarity(item.price);

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`s3d-card ${equipped ? 'is-equipped' : owned ? 'is-owned' : ''}`}
                  onClick={() => handleItemClick(item)}
                >
                  <span className={`s3d-rarity ${rarity.cls}`}>{rarity.label}</span>

                  {equipped && (
                    <span className="s3d-check-badge" aria-hidden="true">
                      <Check size={10} strokeWidth={3.5} color="#FFFFFF" />
                    </span>
                  )}

                  <div className="s3d-pod">
                    <div className="s3d-pod-glow" />
                    {renderPreview(item, false)}
                  </div>

                  <span className="s3d-item-name">{item.name}</span>

                  {equipped ? (
                    <span className="s3d-action is-equipped">Equipped ✓</span>
                  ) : owned ? (
                    <span className="s3d-action is-equip">Equip</span>
                  ) : (
                    <span className={`s3d-action is-buy ${!canAfford ? 'is-locked' : ''}`}>
                      <img src={coinArt} alt="" className="s3d-mini-coin" />
                      <span>{item.price}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── BUY CONFIRMATION MODAL ── */}
      {pendingItem && (
        <div className="s3d-modal-backdrop" onClick={() => setPendingItem(null)}>
          <div className="s3d-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="s3d-modal-preview">{renderPreview(pendingItem, true)}</div>
            <h2 className="s3d-modal-title">Unlock {pendingItem.name}?</h2>
            <p className="s3d-modal-desc">{pendingItem.desc}</p>

            <div className="s3d-modal-balance">
              <div className="s3d-modal-price">
                <img src={coinArt} alt="" className="s3d-mini-coin" />
                <span>{pendingItem.price} Coins</span>
              </div>
              <span className="s3d-modal-after">
                Balance after: {coins - pendingItem.price}
              </span>
            </div>

            <div className="s3d-modal-actions">
              <button
                type="button"
                className="s3d-modal-btn is-cancel"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setPendingItem(null);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="s3d-modal-btn is-confirm"
                onClick={handleConfirmPurchase}
              >
                Buy &amp; Equip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopScreenView;
