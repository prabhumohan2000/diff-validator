export const theme = {
  colors: {
    primary: '#111827',
    text: '#111827',
    subtleText: '#6b7280',
    border: '#e5e7eb',
    error: '#ef4444',
    white: '#ffffff',
  },
  radii: {
    sm: '6px',
    md: '8px',
    lg: '12px',
  },
  spacing: (n: number) => `${n * 4}px`,
} as const;

export type AppTheme = typeof theme;

