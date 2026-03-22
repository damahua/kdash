// Emerald Maritime — a Kubernetes dashboard should feel nautical.
// "Kubernetes" = Greek for helmsman. Emerald green as primary accent
// is distinctive (most terminal tools use blue/cyan) and reads as
// "healthy systems" at a glance. Slate grays for structure.

export const T = {
  // Primary accent — emerald green. Interactive elements, navigation.
  accent: '#10b981',

  // Semantic status — each visually distinct at a glance
  ok: '#34d399',       // mint: healthy, running, ready
  warn: '#fbbf24',     // amber: pending, degraded
  err: '#f87171',      // coral: failed, crash, error
  info: '#60a5fa',     // sky: informational, completed

  // Text hierarchy — slate palette
  fg: '#e2e8f0',       // primary text (slate-200)
  fgBright: '#f8fafc',  // emphasis, selected (slate-50)
  fgMuted: '#94a3b8',   // labels, column headers (slate-400)
  fgDim: '#475569',     // separators, very low emphasis (slate-600)

  // Structure
  bgHighlight: '#1e293b', // selected row background (slate-800)
  border: '#334155',      // panel borders (slate-700)

  // Special
  dot: '#2dd4bf',        // live indicator, current context marker (teal)
  namespace: '#a78bfa',  // namespace label — purple stands out from green (violet-400)

  // Unicode glyphs — the "font" of the terminal
  sym: {
    sel: '❯',         // selection cursor
    dot: '●',         // status dot
    live: '◉',        // live streaming indicator
    pause: '⏸',       // paused
    nav: '›',         // breadcrumb separator
    helm: '⎈',        // kubernetes wheel (helm)
    up: '▲',
    down: '▼',
    bar: '│',         // vertical separator
    line: '─',        // horizontal line
    check: '✓',
    cross: '✗',
    diamond: '◆',     // active tab marker
    ring: '○',        // inactive tab marker
  },
} as const;
