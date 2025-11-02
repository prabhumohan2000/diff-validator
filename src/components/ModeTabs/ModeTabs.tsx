import React from 'react';
import { Mode } from '../../types/editor';

interface ModeTabsProps {
  mode: Mode;
  setMode: (m: Mode) => void;
}

export function ModeTabs({ mode, setMode }: ModeTabsProps) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <nav>
        {[
          { key: 'json-validate', label: 'JSON Validate' },
          { key: 'json-compare', label: 'JSON Compare' },
          { key: 'xml-validate', label: 'XML Validate' },
          { key: 'xml-compare', label: 'XML Compare' },
          { key: 'text-compare', label: 'Text Compare' },
        ].map((b) => {
          const active = mode === (b.key as Mode);
          return (
            <button
              key={b.key}
              onClick={() => setMode(b.key as Mode)}
              style={{
                marginRight: 8,
                background: active ? 'linear-gradient(90deg,#059669,#34d399)' : '#fff',
                color: active ? '#fff' : '#111',
                borderRadius: 20,
                padding: '6px 12px',
                border: active ? 'none' : '1px solid #eee',
                cursor: 'pointer',
              }}
            >
              {b.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
