import styled from 'styled-components';

export const MainContent = styled.main`
  margin-top: 24px;
`;

export const EditorContainer = styled.div`
  flex: 1;
  min-width: 0; 
`;

export const EditorSection = styled.section`
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 16px;
  min-height: 400px;
  background: #fff;
  @media (max-width: 768px) {
    min-height: 300px;
    padding: 12px;
  }
  :root[data-theme='dark'] & {
    background: #0b1220;
    border-color: #334155;
  }
`;

export const EditorWrapper = styled.div`
  display: flex;
  gap: 16px;
  @media (max-width: 768px) {
    flex-direction: column;
    gap: 12px;
  }
`;

// Column between editors that holds the big Compare button
export const MiddleColumn = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 100px;
  padding: 8px;
  @media (max-width: 768px) {
    min-width: 100%;
    padding: 0;
  }
`;

export const Textarea = styled.textarea`
  width: 100%;
  height: 320px;
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 12px;
  resize: vertical;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, 'Roboto Mono', 'Courier New', monospace;
  font-size: 13px;
  background: #fafafa;
  color: #222;
  @media (max-width: 768px) {
    height: 220px;
    font-size: 12px;
  }
  :root[data-theme='dark'] & {
    background: #0f172a;
    color: #e2e8f0;
    border-color: #334155;
  }
  :root[data-theme='dark'] &::placeholder {
    color: #94a3b8;
  }
`;

export const ValidateButton = styled.button`
  background: linear-gradient(90deg,#059669,#34d399);
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
`;

// Compact gradient button used for small actions like Upload/Prettify
export const ActionButton = styled.button`
  background: #ffffff;
  color: #111827; /* slate-900 */
  border: 1px solid #e5e7eb; /* slate-200 */
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  transition: background-color 120ms ease, border-color 120ms ease, filter 120ms ease;
  &:hover { filter: brightness(0.98); }
  &:active { filter: brightness(0.95); }
  :root[data-theme='dark'] & {
    background: #1f2937; /* slate-800 */
    color: #e2e8f0; /* slate-200 */
    border-color: #334155; /* slate-600 */
  }
`;

// Small inline label used next to toggles
export const InlineLabel = styled.span`
  font-size: 13px;
  color: #334155; /* slate-700 */
  :root[data-theme='dark'] & {
    color: #e2e8f0; /* slate-200 */
  }
`;

// Subtle meta text (file size, accept types, drag & drop)
export const MetaText = styled.span`
  font-size: 12px;
  color: #64748b; /* slate-500 */
  :root[data-theme='dark'] & {
    color: #cbd5e1; /* slate-300 */
  }
`;

export const Toggle = styled.button<{ $active?: boolean }>`
  position: relative;
  width: 44px;
  height: 24px;
  border-radius: 999px;
  border: 1px solid ${p => (p.$active ? 'rgba(16,185,129,0.8)' : '#e5e7eb')};
  background: ${p => (p.$active ? 'linear-gradient(90deg,#059669,#34d399)' : '#e5e7eb')};
  cursor: pointer;
  padding: 0;
  outline: none;
  transition: background 120ms ease, border-color 120ms ease;
  /* hide any accidental text children */
  color: transparent;
  font-size: 0;

  &::after {
    content: '';
    position: absolute;
    top: 2px;
    left: ${p => (p.$active ? '22px' : '2px')};
    width: 18px;
    height: 18px;
    background: #fff;
    border-radius: 50%;
    box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    transition: left 120ms ease;
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(59,130,246,0.35);
  }

  /* Dark mode contrast adjustments */
  :root[data-theme='dark'] & {
    border: 1px solid ${p => (p.$active ? 'rgba(16,185,129,0.8)' : '#475569')};
    background: ${p => (p.$active ? 'linear-gradient(90deg,#059669,#34d399)' : '#1f2937')};
  }
  :root[data-theme='dark'] &::after {
    background: #e2e8f0;
    box-shadow: 0 1px 3px rgba(0,0,0,0.6);
  }
`;

export const ResultBox = styled.div<{ ok?: boolean }>`
  margin-top: 12px;
  padding: 12px;
  border-radius: 8px;
  background: ${(p) => (p.ok ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.06)')};
  color: ${(p) => (p.ok ? '#059669' : '#b91c1c')};
  border: 1px solid ${(p) => (p.ok ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)')};
`;

export const OutputBox = styled.pre<{ isDiff?: boolean; $mode?: 'json' | 'xml' | 'text' }>`
  margin-top: 12px;
  padding: 12px;
  border-radius: 8px;
  background: #ffffff;
  color: #334155;
  
  /* Wrapping behavior */
  white-space: pre-wrap;      /* preserve line breaks but allow wrapping */
  word-break: break-word;     /* wrap long continuous words/strings */
  overflow-wrap: anywhere;    /* fallback for very long tokens */
  
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, 'Roboto Mono', 'Courier New', monospace;
  font-size: 13px;
  overflow-x: auto;
  overflow-y: auto;
  max-height: 400px;
  border: 1px solid #e2e8f0;
  /* Default line-height; for JSON/XML compare views use compact 0.7 */
  line-height: ${({ isDiff, $mode }) =>
    isDiff && ($mode === 'json' || $mode === 'xml') ? 0.7 : 1.5};
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
  @media (max-width: 768px) {
    max-height: 280px;
    font-size: 12px;
  }

  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background-color: #cbd5e1;
    border-radius: 4px;
  }

  .diff-added {
    display: block;
    background: #e0f2fe; /* use blue context for added/modified */
    color: inherit;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  .diff-removed {
    display: block;
    background: #fef2f2;
    color: #991b1b;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  .diff-validate {
    background: rgba(238, 144, 144, 0.8); 
    opacity: 0.9;
    display: inline;
    white-space: pre-wrap;
    padding: 0 1px;    
    margin: 0;                 
    border-radius: 2px;
    line-height: inherit;     
    font-weight: 400;    
  }


  .line-placeholder {
    display: block;
    color: #94a3b8;
    background: #f1f5f9; /* subtle slate background to indicate placeholder */
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  /* Token-level inline highlights (do NOT break lines) */
  .tok-added {
    display: inline;
    background: #f0fdf4; /* match line-level added */
    color: inherit;
    border: 1px solid #16a34a;
    border-radius: 3px;
    padding: 0 1px;
    margin: 0;
  }

  .tok-removed {
    display: inline;
    background: #fef2f2; /* match line-level removed */
    color: inherit;
    border: 1px solid #ef4444;
    border-radius: 3px;
    padding: 0 1px;
    margin: 0;
  }

  /* Inline whitespace difference highlight (XML) */
  .ws-changed {
    display: inline;
    background: #e0f2fe; /* light blue to match modified */
    color: inherit;
    border: 1px dashed #60a5fa; /* blue-400 */
    border-radius: 2px;
    padding: 0 1px;
  }

  /* Neutral inline change highlight for text compare */
  .tok-changed {
    display: inline;
    background: #e0f2fe; /* light blue */
    color: inherit;
    border: 1px solid #93c5fd; /* blue-300 */
    border-radius: 3px;
    padding: 0 1px;
    margin: 0;
  }

  /* Line wrapper spans should be block-level, but keep token spans inline */
  span:not(.tok-added):not(.tok-removed):not(.tok-changed):not(.diff-validate) {
    display: block;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
    white-space: pre;
  }

  /* Modified line context (both sides) */
  .diff-modified {
    display: block;
    background: #e0f2fe; /* light blue */
    color: inherit;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  /* XML-specific colors to match classic diff semantics */
  .xml-added {
    display: block;
    background: #ecfdf5; /* light green */
    color: #064e3b;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  .xml-removed {
    display: block;
    background: #fef2f2; /* light red */
    color: #7f1d1d;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  .xml-modified {
    display: block;
    background: #e0f2fe; /* light blue */
    color: inherit;
    margin: 0 -12px;
    padding: 0 12px;
    width: 100%;
    box-sizing: border-box;
  }

  &.sync-scroll {
    scrollbar-gutter: stable;
  }

  .diff-label {
    user-select: none;
    margin-right: 8px;
    opacity: 0.5;
  }
  :root[data-theme='dark'] & {
    background: #0f172a;
    color: #e2e8f0;
    border-color: #334155;
  }
`;

export const Card = styled.div`
  width: 100%;
  max-width: 1400px;
  margin: 16px auto;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
  padding: 24px;
  min-height: 120px;
  @media (max-width: 768px) {
    padding: 16px;
    margin: 12px auto;
  }
  :root[data-theme='dark'] & {
    background: #0b1220;
    border: 1px solid #334155;
    box-shadow: 0 8px 24px rgba(0,0,0,0.45);
  }
`;
