// AppLayout.tsx
import React from 'react';
import { createGlobalStyle } from 'styled-components';
import {
  AppLayoutContainer,
  AppLayoutHeader,
  HeaderTop,
  LogoSection,
  Logo,
  LogoIcon,
  HeaderContent,
  HeaderTitle,
  HeaderSubtitle,
  ClearButton,
} from './AppLayout.styles';
import { Toggle } from '../../components/styled';
import { useAppLayout } from './useAppLayout';

const GlobalThemeStyle = createGlobalStyle`
  :root[data-theme='dark'] body { background-color: #0a0f1e; color: #e5e7eb; }
  :root[data-theme='light'] body { background-color: #ffffff; color: #111827; }
`;

export const AppLayout: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { handleClearAll } = useAppLayout();
  const [mounted, setMounted] = React.useState(false);
  const [dark, setDark] = React.useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try { return window.localStorage.getItem('theme:dark') === '1'; } catch { return false; }
  });
  React.useEffect(() => { setMounted(true); }, []);

  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    }
    try { window.localStorage.setItem('theme:dark', dark ? '1' : '0'); } catch {
      // ignore
    }
  }, [dark]);

  return (
    <AppLayoutContainer>
      <GlobalThemeStyle />
      <AppLayoutHeader $dark={dark}>
        <HeaderTop>
          <LogoSection>
            <Logo>
              <LogoIcon>🧩</LogoIcon>
              IONIXX
            </Logo>
            <HeaderContent>
              <HeaderTitle>Data Diff & Validation Suite</HeaderTitle>
              <HeaderSubtitle>
                Validate and compare JSON, XML, and text locally in your browser
              </HeaderSubtitle>
            </HeaderContent>
          </LogoSection>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#eef2ff' }}>Dark mode</span>
              {mounted && (
                <Toggle aria-label="Toggle dark mode" aria-pressed={dark} $active={dark} onClick={() => setDark(v => !v)} />
              )}
            </div>
            <ClearButton aria-label="Clear all inputs" onClick={handleClearAll}>Clear All</ClearButton>
          </div>
        </HeaderTop>
      </AppLayoutHeader>

      {mounted && (
        <span aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}>
          {dark ? 'Dark mode on' : 'Dark mode off'}
        </span>
      )}

      {children}
    </AppLayoutContainer>
  );
};

