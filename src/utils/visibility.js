import { useEffect, useState } from 'react';

/**
 * Page visibility, in two shapes.
 *
 * `watchPageVisibility` mirrors `document.hidden` onto the root element so the
 * stylesheet can freeze every decorative animation at once — a backgrounded phone
 * should not be burning frames on bubbles and idle bobs it cannot see. Called once
 * from the app shell, and it returns its own teardown.
 *
 * `usePageHidden` is the same signal for components that own real behaviour, like
 * the level clock, which must stop counting while the screen is away.
 */
export const watchPageVisibility = () => {
  const apply = () => {
    document.documentElement.setAttribute('data-page', document.hidden ? 'hidden' : 'visible');
  };
  apply();
  document.addEventListener('visibilitychange', apply);
  return () => {
    document.removeEventListener('visibilitychange', apply);
    document.documentElement.removeAttribute('data-page');
  };
};

export const usePageHidden = () => {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);

  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    /* A screen can be switched off while this component was mounting, so re-read
       the state on subscribe instead of trusting the value captured at render. */
    setHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return hidden;
};
