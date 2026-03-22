// Tokyo Night-inspired color palette for terminal rendering
// Every color has semantic meaning — no decorative color use

export const T = {
  // Backgrounds (used sparingly — terminals handle their own bg)
  bgHighlight: '#283457',   // selected row highlight
  bgAccent: '#1a1b26',      // header areas

  // Primary accent — interactive elements, navigation
  accent: '#7aa2f7',        // soft blue

  // Semantic status colors
  ok: '#9ece6a',            // healthy, running, ready
  warn: '#e0af68',          // pending, warning, degraded
  err: '#f7768e',           // failed, error, crash
  info: '#7dcfff',          // informational, completed

  // Text hierarchy
  fg: '#c0caf5',            // primary text
  fgBright: '#ffffff',      // emphasis, selected
  fgMuted: '#565f89',       // labels, hints, inactive
  fgDim: '#3b4261',         // separators, very low emphasis

  // Decorative
  border: '#3b4261',        // borders, separators
  dot: '#73daca',           // live indicator, current marker
} as const;
