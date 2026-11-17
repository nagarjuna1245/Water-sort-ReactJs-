import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { drawTube } from '../components/containers/tubeDraw.js';
import { getGlass } from '../game/glassGeometry.js';
import { playTapSound } from '../utils/audio';
import instructionsBackground from '../assets/instructions/instructions-background.webp';
import './InstructionsScreen.css';

/* Same glass + painter the gameplay and shop use, so the artwork is the real asset. */
const GLASS = getGlass('tube', 'default');

const PINK = '#EC4899';
const YELLOW = '#FACC15';
const BLUE = '#3B82F6';
const GREEN = '#22C55E';
const PURPLE = '#8B5CF6';

/**
 * One container, painted from a real bottle array (index 0 is the bottom layer).
 * The sized element is a wrapper: the painter pins the canvas' own inline
 * pixel size, so measuring the canvas would freeze it at its first paint.
 */
const Tube = ({ layers }) => {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return undefined;
    const paint = () => {
      const { width, height } = box.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      drawTube(canvas, { glass: GLASS, cssW: width, cssH: height, layers, level: layers.length });
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(box);
    return () => ro.disconnect();
  }, [layers]);

  return (
    <span ref={boxRef} className="ins-tube" aria-hidden="true">
      <canvas ref={canvasRef} />
    </span>
  );
};

const Sparkle = ({ variant = 'gold', style }) => (
  <svg className={`ins-sparkle ${variant}`} style={style} viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <radialGradient id={`spark-${variant}`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.45" stopColor={variant === 'gold' ? '#FFD34F' : '#5FD8F5'} />
        <stop offset="1" stopColor={variant === 'gold' ? '#FFB300' : '#0CA8D3'} stopOpacity="0.35" />
      </radialGradient>
    </defs>
    <path
      d="M12 1.6 C13.4 7, 14.6 8.4 20.2 9.6 C14.6 10.9 13.4 12.2 12 17.6 C10.6 12.2 9.4 10.9 3.8 9.6 C9.4 8.4 10.6 7 12 1.6 Z"
      fill={`url(#spark-${variant})`}
      transform="translate(0 2)"
    />
    <path
      d="M18.6 3.2 C19.2 6, 19.8 6.5 22.4 7.1 C19.8 7.7 19.2 8.2 18.6 11 C18 8.2 17.4 7.7 14.8 7.1 C17.4 6.5 18 6 18.6 3.2 Z"
      fill={`url(#spark-${variant})`}
      opacity="0.85"
    />
  </svg>
);

const ArrowDisc = () => (
  <span className="ins-arrow" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M5 12h12.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M12.6 6.4 19 12l-6.4 5.6" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

const CheckDisc = () => (
  <span className="ins-check" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M4.6 12.8 9.4 17.4 19.4 6.8" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

const LeafCluster = ({ side }) => (
  <svg className={`ins-leaf ${side}`} viewBox="0 0 64 44" aria-hidden="true">
    <defs>
      <linearGradient id={`leaf-${side}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#7BD45A" />
        <stop offset="0.55" stopColor="#3FA94B" />
        <stop offset="1" stopColor="#1E6B28" />
      </linearGradient>
    </defs>
    <g stroke="#17541F" strokeWidth="1.4">
      <ellipse cx="20" cy="14" rx="19" ry="9.5" transform="rotate(-24 20 14)" fill={`url(#leaf-${side})`} />
      <ellipse cx="30" cy="28" rx="21" ry="10" transform="rotate(8 30 28)" fill={`url(#leaf-${side})`} />
      <ellipse cx="14" cy="34" rx="14" ry="7.5" transform="rotate(30 14 34)" fill="#2E7D32" />
    </g>
    <g fill="#FFFFFF" opacity="0.3">
      <ellipse cx="16" cy="10" rx="7" ry="2.4" transform="rotate(-24 16 10)" />
      <ellipse cx="24" cy="24" rx="8" ry="2.4" transform="rotate(8 24 24)" />
    </g>
  </svg>
);

const STEPS = [
  {
    tone: 'purple',
    title: 'Select a Tube',
    desc: 'Tap a tube to select it.',
    tubes: [[PINK, YELLOW, BLUE]],
  },
  {
    tone: 'blue',
    title: 'Pour the Water',
    desc: 'Tap another tube to pour the top color.',
    tubes: [[GREEN, PURPLE, PINK], [YELLOW, PINK]],
    overlay: 'arrow',
  },
  {
    tone: 'pink',
    title: 'Match Colors',
    desc: 'Only the same color can be poured together.',
    tubes: [[PINK, PINK]],
    sparkles: 'gold',
  },
  {
    tone: 'green',
    title: 'Use Empty Space',
    desc: 'Use empty tubes to organize the colors.',
    tubes: [[]],
    sparkles: 'frost',
  },
  {
    tone: 'amber',
    title: 'Complete the Level',
    desc: 'Sort all colors to complete the level!',
    tubes: [[PINK, YELLOW, BLUE], [GREEN, PINK, PURPLE]],
    overlay: 'check',
  },
];

export const InstructionsScreen = () => {
  const navigate = useNavigate();
  const { soundEnabled } = usePlayer();

  const leave = () => {
    playTapSound(soundEnabled);
    navigate('/');
  };

  return (
    <div className="instr-screen">
      <img className="instr-bg" src={instructionsBackground} alt="" aria-hidden="true" decoding="async" />
      <div className="instr-veil" aria-hidden="true" />

      <div className="instr-scaler">
        <header className="instr-header">
          <button className="instr-back" onClick={leave} aria-label="Back to Home">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M19 12H6.4" stroke="#FFFFFF" strokeWidth="3.1" strokeLinecap="round" />
              <path d="M11.6 5.6 5 12l6.6 6.4" stroke="#FFFFFF" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <i className="instr-back-gloss" aria-hidden="true" />
          </button>

          <div className="instr-plaque">
            <LeafCluster side="left" />
            <div className="instr-plank">
              <h1 className="instr-plaque-title">Instructions</h1>
            </div>
            <LeafCluster side="right" />
          </div>
        </header>

        <ol className="instr-steps">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={`instr-card tone-${s.tone} count-${s.tubes.length}`}
              style={{ '--enter': `${0.08 + i * 0.09}s` }}
            >
              <span className="instr-badge" aria-hidden="true">{i + 1}</span>
              <span className="instr-art">
                <span className="ins-pond" aria-hidden="true" />
                <span className="ins-tubes">
                  {s.tubes.map((layers, t) => (
                    <Tube key={t} layers={layers} />
                  ))}
                </span>
                {s.overlay === 'arrow' && <ArrowDisc />}
                {s.overlay === 'check' && <CheckDisc />}
                {s.sparkles && (
                  <>
                    <Sparkle
                      variant={s.sparkles}
                      style={{ left: '58%', top: '4%', width: '40%' }}
                    />
                    <Sparkle
                      variant={s.sparkles}
                      style={{ right: '2%', top: '30%', width: '27%', animationDelay: '0.7s' }}
                    />
                    <Sparkle
                      variant={s.sparkles}
                      style={{ left: '0%', top: '40%', width: '22%', animationDelay: '1.3s' }}
                    />
                  </>
                )}
              </span>
              <span className="instr-copy">
                <h2 className="instr-title">{s.title}</h2>
                <p className="instr-desc">{s.desc}</p>
              </span>
            </li>
          ))}
        </ol>

        <div className="instr-cta-wrap">
          <button className="instr-cta" onClick={leave}>
            Got it!
            <i className="instr-cta-gloss" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstructionsScreen;
