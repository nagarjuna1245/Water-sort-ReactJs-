import React, { forwardRef, createElement } from 'react';

/*
 * The game's icon set, inlined.
 *
 * These are Lucide's exact geometries, so every glyph draws identically to the
 * library it replaces — but as data instead of a dependency. Lucide's ESM entry
 * re-exports roughly 1,500 icons: in development that meant a megabyte of
 * JavaScript handed to the browser before the home screen could appear, for
 * twenty-five shapes. Keeping the paths here costs nothing at startup on a phone.
 */

const createGlyph = (name, nodes) => forwardRef(function Glyph(
  { size = 24, strokeWidth = 2, absoluteStrokeWidth, color = 'currentColor', className = '', children, ...rest },
  ref,
) {
  return createElement('svg', {
    ref,
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: absoluteStrokeWidth ? (Number(strokeWidth) * 24) / Number(size) : strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: ['lucide', `lucide-${name}`, className].filter(Boolean).join(' '),
    ...rest,
  }, [
    ...nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs })),
    ...(Array.isArray(children) ? children : children ? [children] : []),
  ]);
});

export const ArrowLeft = createGlyph('arrow-left', [["path",{"d":"m12 19-7-7 7-7","key":"1l729n"}],["path",{"d":"M19 12H5","key":"x3x0zl"}]]);

export const Pause = createGlyph('pause', [["rect",{"x":"14","y":"4","width":"4","height":"16","rx":"1","key":"zuxfzm"}],["rect",{"x":"6","y":"4","width":"4","height":"16","rx":"1","key":"1okwgv"}]]);

export const X = createGlyph('x', [["path",{"d":"M18 6 6 18","key":"1bl5f8"}],["path",{"d":"m6 6 12 12","key":"d8bk6v"}]]);

export const Calendar = createGlyph('calendar', [["path",{"d":"M8 2v4","key":"1cmpym"}],["path",{"d":"M16 2v4","key":"4m81vk"}],["rect",{"width":"18","height":"18","x":"3","y":"4","rx":"2","key":"1hopcy"}],["path",{"d":"M3 10h18","key":"8toen8"}]]);

export const Trophy = createGlyph('trophy', [["path",{"d":"M6 9H4.5a2.5 2.5 0 0 1 0-5H6","key":"17hqa7"}],["path",{"d":"M18 9h1.5a2.5 2.5 0 0 0 0-5H18","key":"lmptdp"}],["path",{"d":"M4 22h16","key":"57wxv0"}],["path",{"d":"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22","key":"1nw9bq"}],["path",{"d":"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22","key":"1np0yb"}],["path",{"d":"M18 2H6v7a6 6 0 0 0 12 0V2Z","key":"u46fv3"}]]);

export const Zap = createGlyph('zap', [["path",{"d":"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z","key":"1xq2db"}]]);

export const Star = createGlyph('star', [["path",{"d":"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z","key":"r04s7s"}]]);

export const Play = createGlyph('play', [["polygon",{"points":"6 3 20 12 6 21 6 3","key":"1oa8hb"}]]);

export const Gift = createGlyph('gift', [["rect",{"x":"3","y":"8","width":"18","height":"4","rx":"1","key":"bkv52"}],["path",{"d":"M12 8v13","key":"1c76mn"}],["path",{"d":"M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7","key":"6wjy6b"}],["path",{"d":"M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5","key":"1ihvrl"}]]);

export const Clock = createGlyph('clock', [["circle",{"cx":"12","cy":"12","r":"10","key":"1mglay"}],["polyline",{"points":"12 6 12 12 16 14","key":"68esgv"}]]);

export const Check = createGlyph('check', [["path",{"d":"M20 6 9 17l-5-5","key":"1gmf2c"}]]);

export const Flame = createGlyph('flame', [["path",{"d":"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z","key":"96xj49"}]]);

export const Settings = createGlyph('settings', [["path",{"d":"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z","key":"1qme2f"}],["circle",{"cx":"12","cy":"12","r":"3","key":"1v7zrd"}]]);

export const Crown = createGlyph('crown', [["path",{"d":"M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z","key":"1vdc57"}],["path",{"d":"M5 21h14","key":"11awu3"}]]);

export const Lightbulb = createGlyph('lightbulb', [["path",{"d":"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5","key":"1gvzjb"}],["path",{"d":"M9 18h6","key":"x1upvd"}],["path",{"d":"M10 22h4","key":"ceow96"}]]);

export const RotateCcw = createGlyph('rotate-ccw', [["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8","key":"1357e3"}],["path",{"d":"M3 3v5h5","key":"1xhq8a"}]]);

export const Gem = createGlyph('gem', [["path",{"d":"M6 3h12l4 6-10 13L2 9Z","key":"1pcd5k"}],["path",{"d":"M11 3 8 9l4 13 4-13-3-6","key":"1fcu3u"}],["path",{"d":"M2 9h20","key":"16fsjt"}]]);

export const Palette = createGlyph('palette', [["circle",{"cx":"13.5","cy":"6.5","r":".5","fill":"currentColor","key":"1okk4w"}],["circle",{"cx":"17.5","cy":"10.5","r":".5","fill":"currentColor","key":"f64h9f"}],["circle",{"cx":"8.5","cy":"7.5","r":".5","fill":"currentColor","key":"fotxhn"}],["circle",{"cx":"6.5","cy":"12.5","r":".5","fill":"currentColor","key":"qy21gx"}],["path",{"d":"M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z","key":"12rzf8"}]]);

export const Droplets = createGlyph('droplets', [["path",{"d":"M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z","key":"1ptgy4"}],["path",{"d":"M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97","key":"1sl1rz"}]]);

export const FlaskConical = createGlyph('flask-conical', [["path",{"d":"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2","key":"18mbvz"}],["path",{"d":"M6.453 15h11.094","key":"3shlmq"}],["path",{"d":"M8.5 2h7","key":"csnxdl"}]]);

export const BarChart3 = createGlyph('bar-chart-3', [["path",{"d":"M3 3v16a2 2 0 0 0 2 2h16","key":"c24i48"}],["path",{"d":"M18 17V9","key":"2bz60n"}],["path",{"d":"M13 17V5","key":"1frdt8"}],["path",{"d":"M8 17v-3","key":"17ska0"}]]);

export const Pencil = createGlyph('pencil', [["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z","key":"1a8usu"}],["path",{"d":"m15 5 4 4","key":"1mk7zo"}]]);

export const Search = createGlyph('search', [["circle",{"cx":"11","cy":"11","r":"8","key":"4ej97u"}],["path",{"d":"m21 21-4.3-4.3","key":"1qie3q"}]]);

export const Wine = createGlyph('wine', [["path",{"d":"M8 22h8","key":"rmew8v"}],["path",{"d":"M7 10h10","key":"1101jm"}],["path",{"d":"M12 15v7","key":"t2xh3l"}],["path",{"d":"M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z","key":"10ffi3"}]]);

export const TestTube = createGlyph('test-tube', [["path",{"d":"M14.5 2v17.5c0 1.4-1.1 2.5-2.5 2.5c-1.4 0-2.5-1.1-2.5-2.5V2","key":"125lnx"}],["path",{"d":"M8.5 2h7","key":"csnxdl"}],["path",{"d":"M14.5 16h-5","key":"1ox875"}]]);
