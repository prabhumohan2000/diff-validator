import React, { useEffect, useMemo, useRef } from 'react';
import { EditorState, Mode, EditorSettings } from '../../types/editor';
import { MainContent, EditorContainer, EditorSection, EditorWrapper, Textarea, ValidateButton, OutputBox, ResultBox, Toggle, ActionButton, InlineLabel, MetaText } from '../styled';
import { MESSAGES } from '@/constants';

interface CompareViewProps {
  mode: Mode;
  state: EditorState;
  setState: (s: EditorState) => void;
  onValidate: (m: Mode) => void;
  settings?: EditorSettings;
  setSettings?: (s: EditorSettings) => void;
}

export function CompareView({ mode, state, setState, onValidate, settings, setSettings }: CompareViewProps) {
  const modeKind: 'json' | 'xml' | 'text' =
    mode === 'json-compare' ? 'json' : mode === 'xml-compare' ? 'xml' : 'text';
  const leftInputRef = useRef<HTMLInputElement>(null);
  const rightInputRef = useRef<HTMLInputElement>(null);
  const leftAnchorRef = useRef<HTMLDivElement>(null);
  const rightAnchorRef = useRef<HTMLDivElement>(null);
  const compareRequested = useRef(false);
  useEffect(() => {
    if (!compareRequested.current) return;
    const target = leftAnchorRef.current || rightAnchorRef.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      compareRequested.current = false;
    }
  }, [state.outputDiff, state.leftResult, state.rightResult]);


  const MAX_BYTES = 2 * 1024 * 1024; // 2MB
  const prettyJSON = (s: string) => {
    try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
  };
  const prettyXML = (s: string) => {
    const nl = s.replace(/\r\n?/g, '\n');
    const decl = nl.match(/^\s*(<\?xml[^>]*\?>)/)?.[1] || '';
    const body = nl.replace(/^\s*<\?xml[^>]*\?>\s*/,'');
    const withBreaks = body.replace(/>\s*</g, '><').replace(/></g, '>$SPLIT$<').split('$SPLIT$');
    let indent = 0;
    const out = withBreaks.map(raw => {
      const line = raw.trim();
      const closing = /^<\//.test(line);
      const selfClose = /\/>$/.test(line) || /^<[^>]+><\/[^>]+>$/.test(line);
      if (closing) indent = Math.max(indent - 1, 0);
      const pad = '  '.repeat(indent);
      const txt = pad + line;
      if (!closing && !selfClose && /^<[^!?][^>]*>$/.test(line)) indent++;
      return txt;
    }).join('\n');
    return (decl ? decl + '\n' : '') + out;
  };
  const prettyTEXT = (s: string) => s.replace(/\r\n?/g, '\n');
  const prettify = (side: 'left'|'right') => {
    const content = side === 'left' ? state.left : state.right;
    let formatted = content;
    if (mode === 'json-compare') formatted = prettyJSON(content);
    else if (mode === 'xml-compare') formatted = prettyXML(content);
    else formatted = prettyTEXT(content);
    if (side === 'left') setState({ ...state, left: formatted }); else setState({ ...state, right: formatted });
  };
  const readFileText = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read-error'));
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.readAsText(file);
    });

  const getAcceptByMode = useMemo(() => {
    if (mode === 'json-compare') return '.json';
    if (mode === 'xml-compare') return '.xml';
    if (mode === 'text-compare') return '.txt';
    return '.json,.xml,.txt';
  }, [mode]);

  const isAllowedFile = (file: File) => {
    const name = (file.name || '').toLowerCase();
    if (mode === 'json-compare') return name.endsWith('.json');
    if (mode === 'xml-compare') return name.endsWith('.xml');
    if (mode === 'text-compare') return name.endsWith('.txt');
    return name.endsWith('.json') || name.endsWith('.xml') || name.endsWith('.txt');
  };

  const handleSelect = async (file: File | undefined, target: 'left' | 'right') => {
    if (!file) return;
    if (!isAllowedFile(file)) {
      const msg = `Unsupported file type. Allowed: ${getAcceptByMode}`;
      if (target === 'left') {
        setState({ ...state, leftOk: false, leftTitle: 'Upload Error', leftResult: msg });
      } else {
        setState({ ...state, rightOk: false, rightTitle: 'Upload Error', rightResult: msg });
      }
      return;
    }
    if (file.size > MAX_BYTES) {
      if (target === 'left') {
        setState({ ...state, leftOk: false, leftTitle: 'Upload Error', leftResult: MESSAGES.UPLOAD_TOO_LARGE });
      } else {
        setState({ ...state, rightOk: false, rightTitle: 'Upload Error', rightResult: MESSAGES.UPLOAD_TOO_LARGE });
      }
      return;
    }
    try {
      const text = await readFileText(file);
      if (target === 'left') {
        setState({ ...state, left: text });
      } else {
        setState({ ...state, right: text });
      }
    } catch {
      if (target === 'left') {
        setState({ ...state, leftOk: false, leftTitle: 'Upload Error', leftResult: MESSAGES.UPLOAD_READ_ERROR });
      } else {
        setState({ ...state, rightOk: false, rightTitle: 'Upload Error', rightResult: MESSAGES.UPLOAD_READ_ERROR });
      }
    }
  };

  const onDropTo = async (ev: React.DragEvent<HTMLTextAreaElement>, target: 'left' | 'right') => {
    ev.preventDefault();
    const f = ev.dataTransfer.files?.[0];
    if (f) handleSelect(f, target);
  };

  const onDragOver = (ev: React.DragEvent<HTMLTextAreaElement>) => {
    ev.preventDefault();
  };
  return (
    <MainContent>
      <div style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Input Content</h2>
          <ValidateButton onClick={() => { compareRequested.current = true; onValidate(mode); }}>Compare</ValidateButton>
        </div>

        {(mode === 'json-compare' || mode === 'xml-compare') && settings && setSettings && (
          <div style={{ display: 'flex', gap: 20, marginBottom: 12, flexWrap: 'wrap' }}>
            {mode === 'json-compare' && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InlineLabel>Ignore key order</InlineLabel>
                  <Toggle
                    aria-label="Toggle ignore key order"
                    aria-pressed={!!settings.jsonIgnoreKeyOrder}
                    $active={!!settings.jsonIgnoreKeyOrder}
                    onClick={() => setSettings({ ...settings, jsonIgnoreKeyOrder: !settings.jsonIgnoreKeyOrder })}
                    type="button"
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InlineLabel>Ignore whitespace</InlineLabel>
                  <Toggle
                    aria-label="Toggle ignore whitespace in strings"
                    aria-pressed={!!settings.jsonIgnoreWhitespace}
                    $active={!!settings.jsonIgnoreWhitespace}
                    onClick={() => setSettings({ ...settings, jsonIgnoreWhitespace: !settings.jsonIgnoreWhitespace })}
                    type="button"
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InlineLabel>Case sensitive</InlineLabel>
                  <Toggle
                    aria-label="Toggle case sensitive"
                    aria-pressed={!!settings.jsonCaseSensitive}
                    $active={!!settings.jsonCaseSensitive}
                    onClick={() => setSettings({ ...settings, jsonCaseSensitive: !settings.jsonCaseSensitive })}
                    type="button"
                  />
                </div>
              </>
            )}
            {mode === 'xml-compare' && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InlineLabel>Ignore whitespace</InlineLabel>
                  <Toggle
                    aria-label="Toggle ignore whitespace"
                    aria-pressed={!!settings.xmlIgnoreWhitespace}
                    $active={!!settings.xmlIgnoreWhitespace}
                    onClick={() => setSettings({ ...settings, xmlIgnoreWhitespace: !settings.xmlIgnoreWhitespace })}
                    type="button"
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InlineLabel>Case sensitive</InlineLabel>
                  <Toggle
                    aria-label="Toggle XML case sensitive"
                    aria-pressed={!!settings.xmlCaseSensitive}
                    $active={!!settings.xmlCaseSensitive}
                    onClick={() => setSettings({ ...settings, xmlCaseSensitive: !settings.xmlCaseSensitive })}
                    type="button"
                  />
                </div>
              </>
            )}
          </div>
        )}

        <EditorWrapper>
          <EditorContainer>
            <EditorSection>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ 
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: '#9333ea',
                  marginRight: '8px'
                }}></div>
                <label style={{ fontWeight: 600 }}>Left</label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <input
                  ref={leftInputRef}
                  type="file"
                  accept={getAcceptByMode}
                  style={{ display: 'none' }}
                  onChange={(e) => handleSelect(e.currentTarget.files?.[0], 'left')}
                />
                <ActionButton type="button" onClick={() => leftInputRef.current?.click()}>
                  Upload
                </ActionButton>
                <ActionButton type="button" onClick={() => prettify('left')}>
                  Prettify
                </ActionButton>
                <MetaText>Max 2MB &middot; {getAcceptByMode} &middot; Drag &amp; drop</MetaText>
              </div>
              <Textarea
                value={state.left} 
                onChange={(e) => setState({ ...state, left: e.target.value })} 
                placeholder="Paste left content..." 
                onDrop={(e) => onDropTo(e, 'left')}
                onDragOver={onDragOver}
              />
              {/* Anchor for scrolling to results */}
              <div ref={leftAnchorRef} />
              {(() => {
                const isSuccess = state.leftOk === true && !state.outputDiff && !!state.leftResult;
                const isError = state.leftOk === false && !!state.leftResult;
                return isSuccess || isError;
              })() ? (
                <ResultBox ok={state.leftOk === true && !state.outputDiff}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 18 }}>{state.leftOk ? '✔️' : '⚠️'}</span>
                    <div>
                      <div style={{ fontWeight: 700, color: state.leftOk ? '#059669' : '#b91c1c' }}>
                        {state.leftTitle ?? (state.leftOk ? 'Validation Successful' : 'Validation Error')}
                      </div>
                      <div style={{ marginTop: 4, color: state.leftOk ? '#059669' : '#b91c1c' }}>
                        {state.leftResult}
                      </div>
                    </div>
                  </div>
                </ResultBox>
              ) : null}
              {state.leftOk && state.outputDiff && (
                <OutputBox
                  className="sync-scroll"
                  isDiff={true}
                  $mode={modeKind}
                  dangerouslySetInnerHTML={{ __html: state.outputDiff.left }}
                />
              )}
            </EditorSection>
          </EditorContainer>
          
          <EditorContainer>
            <EditorSection>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ 
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: '#3b82f6',
                  marginRight: '8px'
                }}></div>
                <label style={{ fontWeight: 600 }}>Right</label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <input
                  ref={rightInputRef}
                  type="file"
                  accept={getAcceptByMode}
                  style={{ display: 'none' }}
                  onChange={(e) => handleSelect(e.currentTarget.files?.[0], 'right')}
                />
                <ActionButton type="button" onClick={() => rightInputRef.current?.click()}>
                  Upload
                </ActionButton>
                <ActionButton type="button" onClick={() => prettify('right')}>
                  Prettify
                </ActionButton>
                <MetaText>Max 2MB &middot; {getAcceptByMode} &middot; Drag &amp; drop</MetaText>
              </div>
              <Textarea
                value={state.right} 
                onChange={(e) => setState({ ...state, right: e.target.value })} 
                placeholder="Paste right content..." 
                onDrop={(e) => onDropTo(e, 'right')}
                onDragOver={onDragOver}
              />
              {/* Anchor for scrolling to results */}
              <div ref={rightAnchorRef} />
              {(() => {
                const isSuccess = state.rightOk === true && !state.outputDiff && !!state.rightResult;
                const isError = state.rightOk === false && !!state.rightResult;
                return isSuccess || isError;
              })() ? (
                <ResultBox ok={state.rightOk === true && !state.outputDiff}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 18 }}>{state.rightOk ? '✔️' : '⚠️'}</span>
                    <div>
                      <div style={{ fontWeight: 700, color: state.rightOk ? '#059669' : '#b91c1c' }}>
                        {state.rightTitle ?? (state.rightOk ? 'Validation Successful' : 'Validation Error')}
                      </div>
                      <div style={{ marginTop: 4, color: state.rightOk ? '#059669' : '#b91c1c' }}>
                        {state.rightResult}
                      </div>
                    </div>
                  </div>
                </ResultBox>
              ) : null}
              {state.rightOk && state.outputDiff && (
                <OutputBox
                  className="sync-scroll"
                  isDiff={true}
                  $mode={modeKind}
                  dangerouslySetInnerHTML={{ __html: state.outputDiff.right }}
                />
              )}
            </EditorSection>
          </EditorContainer>
        </EditorWrapper>
      </div>
    </MainContent>
  );}







