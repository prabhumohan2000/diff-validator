import React, { useRef } from 'react';
import { EditorState, Mode } from '../../types/editor';
import { MainContent, EditorContainer, EditorSection, Textarea, ValidateButton, ResultBox, OutputBox, ActionButton, MetaText } from '../styled';
import { MESSAGES } from '@/constants';

interface ValidateViewProps {
  mode: Mode;
  state: EditorState;
  setState: (s: EditorState) => void;
  onValidate: (m: Mode) => void;
}

export function ValidateView({ mode, state, setState, onValidate }: ValidateViewProps) {
  const modeKind: 'json' | 'xml' | 'text' =
    mode === 'json-validate' ? 'json' : mode === 'xml-validate' ? 'xml' : 'text';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const MAX_BYTES = 2 * 1024 * 1024;
  const prettyJSON = (s: string) => { try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; } };
  const prettyXML = (s: string) => {
    const nl = s.replace(/\r\n?/g, '\n');
    const decl = nl.match(/^\s*(<\?xml[^>]*\?>)/)?.[1] || '';
    const body = nl.replace(/^\s*<\?xml[^>]*\?>\s*/, '');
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
  const prettify = () => {
    const content = state.left;
    let formatted = content;
    if (mode === 'json-validate') formatted = prettyJSON(content);
    else if (mode === 'xml-validate') formatted = prettyXML(content);
    else formatted = prettyTEXT(content);
    setState({ ...state, left: formatted });
  };
  const acceptByMode = mode === 'json-validate' ? '.json' : mode === 'xml-validate' ? '.xml' : '.txt';
  const readFileText = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read-error'));
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.readAsText(file);
    });

  const isAllowedFile = (file: File) => {
    const name = (file.name || '').toLowerCase();
    if (mode === 'json-validate') return name.endsWith('.json');
    if (mode === 'xml-validate') return name.endsWith('.xml');
    return name.endsWith('.txt');
  };

  const handleSelect = async (file: File | undefined) => {
    if (!file) return;
    if (!isAllowedFile(file)) {
      const msg = `Unsupported file type. Allowed: ${acceptByMode}`;
      setState({ ...state, leftOk: false, leftTitle: 'Upload Error', leftResult: msg });
      return;
    }
    if (file.size > MAX_BYTES) {
      setState({ ...state, leftOk: false, leftTitle: 'Upload Error', leftResult: MESSAGES.UPLOAD_TOO_LARGE });
      return;
    }
    try {
      const text = await readFileText(file);
      setState({ ...state, left: text });
    } catch {
      setState({ ...state, leftOk: false, leftTitle: 'Upload Error', leftResult: MESSAGES.UPLOAD_READ_ERROR });
    }
  };

  const onDrop = async (ev: React.DragEvent<HTMLTextAreaElement>) => {
    ev.preventDefault();
    const f = ev.dataTransfer.files?.[0];
    if (f) handleSelect(f);
  };
  const onDragOver = (ev: React.DragEvent<HTMLTextAreaElement>) => ev.preventDefault();
  return (
    <MainContent>
      <EditorContainer>
        <EditorSection>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <label style={{ fontWeight: 600 }}>Input Content</label>
            <ValidateButton onClick={() => onValidate(mode)}>Validate</ValidateButton>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptByMode}
              style={{ display: 'none' }}
              onChange={(e) => handleSelect(e.currentTarget.files?.[0])}
            />
            <ActionButton type="button" onClick={() => fileInputRef.current?.click()}>Upload</ActionButton>
            <ActionButton type="button" onClick={prettify}>Prettify</ActionButton>
            <MetaText>Max 2MB &middot; {acceptByMode} &middot; Drag &amp; drop</MetaText>
          </div>
          <Textarea 
            value={state.left} 
            onChange={(e) => setState({ ...state, left: e.target.value })} 
            placeholder="Paste your content here..." 
            onDrop={onDrop}
            onDragOver={onDragOver}
          />
          {state.output ? <OutputBox $mode={modeKind}>{state.output}</OutputBox> : null}
          {state.leftResult && (
            <ResultBox ok={state.leftOk === true}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 18 }}>{state.leftOk ? '✔️' : '⚠️'}</span>
                <div>
                  <div style={{ fontWeight: 700, color: state.leftOk ? '#059669' : '#b91c1c' }}>
                    {state.leftTitle ?? (state.leftOk ? 'Success' : 'Validation Error')}
                  </div>
                  <div style={{ marginTop: 4, color: state.leftOk ? '#059669' : '#b91c1c' }}>
                    {state.leftResult}
                  </div>
                </div>
              </div>
            </ResultBox>
          )}
        </EditorSection>
      </EditorContainer>
    </MainContent>
  );
}



