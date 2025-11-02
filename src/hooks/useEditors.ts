import { useEffect, useState } from 'react';
import { EditorState, Mode, initialEditorState, EditorSettings, JSONValue } from '../types/editor';
import { MESSAGES, formatInvalidJsonAt, formatInvalidXmlAt } from '@/constants';

export function useEditors() {
  const [mode, setMode] = useState<Mode>('json-validate');

  const defaultSettings: EditorSettings = {
    jsonIgnoreKeyOrder: false,
    jsonIgnoreWhitespace: false,
    jsonCaseSensitive: true,
    xmlIgnoreAttrOrder: false,
    xmlIgnoreWhitespace: false,
    xmlCaseSensitive: false,
  };

  const [settings, setSettings] = useState<EditorSettings>(() => {
    if (typeof window === 'undefined') return defaultSettings;
    try {
      const raw = window.localStorage.getItem('json-validator-settings');
      return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
    } catch {
      // ignore
      return defaultSettings;
    }
  });

  const [jsonValidateState, setJsonValidateState] = useState<EditorState>(initialEditorState);
  const [jsonCompareState, setJsonCompareState] = useState<EditorState>(initialEditorState);
  const [xmlValidateState, setXmlValidateState] = useState<EditorState>(initialEditorState);
  const [xmlCompareState, setXmlCompareState] = useState<EditorState>(initialEditorState);
  const [textCompareState, setTextCompareState] = useState<EditorState>(initialEditorState);

  const getCurrentState = (forMode?: Mode) => {
    const target = forMode ?? mode;
    switch (target) {
      case 'json-validate':
        return [jsonValidateState, setJsonValidateState] as const;
      case 'json-compare':
        return [jsonCompareState, setJsonCompareState] as const;
      case 'xml-validate':
        return [xmlValidateState, setXmlValidateState] as const;
      case 'xml-compare':
        return [xmlCompareState, setXmlCompareState] as const;
      case 'text-compare':
        return [textCompareState, setTextCompareState] as const;
    }
  };

  const [currentState, setCurrentState] = getCurrentState();

  // Persist settings
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try { window.localStorage.setItem('json-validator-settings', JSON.stringify(settings)); } catch {
        // ignore
      }
    }
  }, [settings]);

  // Load saved editor states
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('json-validator-state');
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.jsonValidateState) setJsonValidateState(saved.jsonValidateState);
        if (saved.jsonCompareState) setJsonCompareState(saved.jsonCompareState);
        if (saved.xmlValidateState) setXmlValidateState(saved.xmlValidateState);
        if (saved.xmlCompareState) setXmlCompareState(saved.xmlCompareState);
        if (saved.textCompareState) setTextCompareState(saved.textCompareState);
      }
    } catch { /* ignore */ }
  }, []);

  // Save editor states
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('json-validator-state', JSON.stringify({
          jsonValidateState, jsonCompareState, xmlValidateState, xmlCompareState, textCompareState,
        }));
      } catch { /* ignore */ }
    }
  }, [jsonValidateState, jsonCompareState, xmlValidateState, xmlCompareState, textCompareState]);

  // Token-level, line-preserving JSON diff per requirements
  const diffJsonTokenPerLine = (leftText: string, rightText: string): { left: string; right: string } => {
    const escapeHTML = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const leftLines = leftText.split('\n');
    const rightLines = rightText.split('\n');

    // Line-level LCS to align additions/removals and replacements
    const N = leftLines.length;
    const M = rightLines.length;
    const dpLines: number[][] = Array.from({ length: N + 1 }, () => Array(M + 1).fill(0));
    for (let i = N - 1; i >= 0; i--) {
      for (let j = M - 1; j >= 0; j--) {
        dpLines[i][j] = leftLines[i] === rightLines[j]
          ? dpLines[i + 1][j + 1] + 1
          : Math.max(dpLines[i + 1][j], dpLines[i][j + 1]);
      }
    }

    type LOp = { type: 'eq' | 'del' | 'add'; l?: string; r?: string };
    const lineOps: LOp[] = [];
    let iL = 0, jR = 0;
    while (iL < N && jR < M) {
      if (leftLines[iL] === rightLines[jR]) {
        lineOps.push({ type: 'eq', l: leftLines[iL], r: rightLines[jR] });
        iL++; jR++;
      } else if (dpLines[iL + 1][jR] >= dpLines[iL][jR + 1]) {
        lineOps.push({ type: 'del', l: leftLines[iL++] });
      } else {
        lineOps.push({ type: 'add', r: rightLines[jR++] });
      }
    }
    while (iL < N) lineOps.push({ type: 'del', l: leftLines[iL++] });
    while (jR < M) lineOps.push({ type: 'add', r: rightLines[jR++] });

    const leftOutLines: string[] = [];
    const rightOutLines: string[] = [];
    const placeholderFor = (s: string) => `<span class="line-placeholder">${'&nbsp;'.repeat((s ?? '').length)}</span>`;

    const keyRegex = /^\s*"([^"\\]|\\.)*"\s*:/; // rough key detection

    for (let idx = 0; idx < lineOps.length; idx++) {
      const op = lineOps[idx];
      if (op.type === 'eq') {
        const t = escapeHTML(op.l || '');
        leftOutLines.push(`<span>${t}</span>`);
        rightOutLines.push(`<span>${t}</span>`);
        continue;
      }
      // Detect replace pair (del followed by add)
      if (op.type === 'del' && lineOps[idx + 1] && lineOps[idx + 1].type === 'add') {
        const l = op.l || '';
        const r = lineOps[idx + 1].r || '';
        const leftIsKey = keyRegex.test(l);
        const rightIsKey = keyRegex.test(r);
        const sameKey = leftIsKey && rightIsKey && (l.match(/^\s*"([^"\\]|\\.)*"/ )?.[0] === r.match(/^\s*"([^"\\]|\\.)*"/ )?.[0]);
        if (!sameKey && (leftIsKey || rightIsKey)) {
          // Treat as independent removal and addition
          // Removal on left; width-matched placeholder on right
          leftOutLines.push(`<span class="diff-removed">${escapeHTML(l)}</span>`);
          rightOutLines.push(placeholderFor(l));
          // Addition on right; width-matched placeholder on left
          leftOutLines.push(placeholderFor(r));
          rightOutLines.push(`<span class="diff-added">${escapeHTML(r)}</span>`);
          idx++; // consumed next
          continue;
        }
        // Same key replacement: mark entire line as modified on both sides (remove token colors)
        leftOutLines.push(`<span class="diff-modified">${escapeHTML(l)}</span>`);
        rightOutLines.push(`<span class="diff-modified">${escapeHTML(r)}</span>`);
        idx++; // consumed add
        continue;
      }
      if (op.type === 'del') {
        const l = op.l || '';
        // Removal: highlight on LEFT, placeholder on RIGHT with equal width
        leftOutLines.push(`<span class="diff-removed">${escapeHTML(l)}</span>`);
        rightOutLines.push(placeholderFor(l));
      } else if (op.type === 'add') {
        const r = op.r || '';
        // Addition: placeholder on LEFT with equal width, highlight on RIGHT
        leftOutLines.push(placeholderFor(r));
        rightOutLines.push(`<span class="diff-added">${escapeHTML(r)}</span>`);
      }
    }

    return { left: leftOutLines.join('\n'), right: rightOutLines.join('\n') };
  };

  const validate = (m?: Mode) => {
    const current = m || mode;
    const [state, setState] = getCurrentState(current);

    setState((prev) => ({
      ...prev,
      leftResult: null,
      rightResult: null,
      leftOk: null,
      rightOk: null,
      leftTitle: null,
      rightTitle: null,
      output: null,
      outputDiff: null,
    }));

    if (current === 'json-validate') {
      if (!state.left.trim()) {
        setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: MESSAGES.NO_INPUT }));
        return;
      }
      try {
        JSON.parse(state.left);
        setState((prev) => ({
          ...prev,
          leftOk: true,
          leftTitle: 'Validation Successful',
          leftResult: 'Your content is valid and well-formed.',
          output: null,
        }));
      } catch (e) {
        let msg: string = MESSAGES.INVALID_JSON;
        const err = e as Error;
        if (err && typeof err.message === 'string') {
          const mPos = err.message.match(/position\s*(\d+)/i);
          const mLineCol = err.message.match(/line\s*(\d+)\s*column\s*(\d+)/i);
          if (mLineCol) {
            msg = formatInvalidJsonAt(Number(mLineCol[1]), Number(mLineCol[2]));
          } else if (mPos) {
            const pos = parseInt(mPos[1], 10);
            const before = state.left.slice(0, pos);
            const line = before.split('\n').length;
            const col = before.length - (before.lastIndexOf('\n') + 1) + 1;
            msg = formatInvalidJsonAt(line, col);
          }
        }
        setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: msg }));
      }
    } else if (current === 'json-compare') {
      let leftJson: JSONValue | null = null;
      let rightJson: JSONValue | null = null;

      if (!state.left.trim()) {
        setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: MESSAGES.NO_INPUT }));
      } else {
        try {
          leftJson = JSON.parse(state.left) as JSONValue;
          setState((prev) => ({ ...prev, leftOk: true, leftTitle: null, leftResult: null }));
        } catch (e) {
          let msg: string = MESSAGES.INVALID_JSON;
          const err = e as Error;
          if (err && typeof err.message === 'string') {
            const mPos = err.message.match(/position\s*(\d+)/i);
            const mLineCol = err.message.match(/line\s*(\d+)\s*column\s*(\d+)/i);
            if (mLineCol) {
              msg = formatInvalidJsonAt(Number(mLineCol[1]), Number(mLineCol[2]));
            } else if (mPos) {
              const pos = parseInt(mPos[1], 10);
              const before = state.left.slice(0, pos);
              const line = before.split('\n').length;
              const col = before.length - (before.lastIndexOf('\n') + 1) + 1;
              msg = formatInvalidJsonAt(line, col);
            }
          }
          setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: msg }));
        }
      }

      if (!state.right.trim()) {
        setState((prev) => ({ ...prev, rightOk: false, rightTitle: 'Validation Error', rightResult: MESSAGES.NO_INPUT }));
      } else {
        try {
          rightJson = JSON.parse(state.right) as JSONValue;
          setState((prev) => ({ ...prev, rightOk: true, rightTitle: null, rightResult: null }));
        } catch (e) {
          let msg: string = MESSAGES.INVALID_JSON;
          const err = e as Error;
          if (err && typeof err.message === 'string') {
            const mPos = err.message.match(/position\s*(\d+)/i);
            const mLineCol = err.message.match(/line\s*(\d+)\s*column\s*(\d+)/i);
            if (mLineCol) {
              msg = formatInvalidJsonAt(Number(mLineCol[1]), Number(mLineCol[2]));
            } else if (mPos) {
              const pos = parseInt(mPos[1], 10);
              const before = state.right.slice(0, pos);
              const line = before.split('\n').length;
              const col = before.length - (before.lastIndexOf('\n') + 1) + 1;
              msg = formatInvalidJsonAt(line, col);
            }
          }
          setState((prev) => ({ ...prev, rightOk: false, rightTitle: 'Validation Error', rightResult: msg }));
        }
      }

      if (leftJson !== null && rightJson !== null) {
        // Structural normalization per settings
        const normalize = (v: JSONValue): JSONValue => {
          if (Array.isArray(v)) {
            const arr = (v as JSONValue[]).map(normalize);
            return arr;
          }
          if (v && typeof v === 'object') {
            const obj = v as Record<string, JSONValue>;
            const keys = Object.keys(obj);
            const ordered = settings.jsonIgnoreKeyOrder ? keys.slice().sort((a,b)=>a.localeCompare(b)) : keys;
            const out: Record<string, JSONValue> = {};
            for (const k of ordered) out[k] = normalize(obj[k]);
            return out;
          }
          if (typeof v === 'string') {
            let s = v as string;
            if (settings.jsonIgnoreWhitespace) s = s.replace(/\s+/g, ' ').trim();
            if (!settings.jsonCaseSensitive) s = s.toLowerCase();
            return s;
          }
          return v;
        };
        const leftNorm = normalize(leftJson);
        const rightNorm = normalize(rightJson);
        const leftStr = JSON.stringify(leftNorm, null, 2);
        const rightStr = JSON.stringify(rightNorm, null, 2);
        if (leftStr === rightStr) {
          setState((prev) => ({
            ...prev,
            leftOk: true,
            rightOk: true,
            leftTitle: 'Validation Successful',
            rightTitle: 'Validation Successful',
            leftResult: 'Both JSON inputs are valid and identical.',
            rightResult: 'Both JSON inputs are valid and identical.',
            outputDiff: null,
          }));
        } else {
          const { left, right } = diffJsonTokenPerLine(leftStr, rightStr);
          setState((prev) => ({
            ...prev,
            outputDiff: { left, right },
          }));
        }
      }
    } else if (current === 'xml-validate') {
      if (!state.left.trim()) {
        setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: MESSAGES.NO_INPUT }));
        return;
      }
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(state.left, 'application/xml');
        const errNode = doc.querySelector('parsererror');
        if (errNode) {
          let msg: string = MESSAGES.INVALID_XML;
          const t = errNode.textContent || '';
          const m = t.match(/line\s*(\d+)\s*column\s*(\d+)/i);
          if (m) msg = formatInvalidXmlAt(Number(m[1]), Number(m[2]));
          setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: msg }));
        } else {
          setState((prev) => ({ ...prev, leftOk: true, leftTitle: 'Validation Successful', leftResult: 'Your content is valid and well-formed.', output: null }));
        }
      } catch {
        setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: MESSAGES.INVALID_XML }));
      }
    } else if (current === 'text-compare') {
      // Validate left input
      let leftText = '';
      let rightText = '';
      if (!state.left.trim()) {
        setState((prev) => ({ ...prev, leftOk: false, leftTitle: 'Validation Error', leftResult: MESSAGES.NO_INPUT }));
      } else {
        leftText = state.left;
        setState((prev) => ({ ...prev, leftOk: true, leftTitle: 'OK', leftResult: 'OK', outputLeft: leftText }));
      }

      // Validate right input
    if (!state.right.trim()) {
      setState((prev) => ({ ...prev, rightOk: false, rightTitle: 'Validation Error', rightResult: MESSAGES.NO_INPUT }));
    } else {
      rightText = state.right;
      setState((prev) => ({ ...prev, rightOk: true, rightTitle: 'OK', rightResult: 'OK', outputRight: rightText }));
    }

    // If both provided and identical (normalize newlines), show success and no diff
    if (leftText && rightText) {
      const leftNorm = leftText.replace(/\r\n?/g, '\n');
      const rightNorm = rightText.replace(/\r\n?/g, '\n');
      if (leftNorm === rightNorm) {
        setState((prev) => ({
          ...prev,
          leftOk: true,
          rightOk: true,
          leftTitle: 'Validation Successful',
          rightTitle: 'Validation Successful',
          leftResult: 'Both text inputs are identical.',
          rightResult: 'Both text inputs are identical.',
          outputDiff: null,
        }));
        return;
      }
    }

    if (leftText && rightText) {
      const tokenize = (s: string): string[] =>
        s.split(/(\n|[ \t]+|[^\p{L}\p{N}_ \t\n]+)/u).filter(t => t !== '');
  
      type Op = { type: 'eq' | 'del' | 'add'; a?: string; b?: string };
  
      const lcsDiff = (aTok: string[], bTok: string[]): Op[] => {
        const n = aTok.length, m = bTok.length;
        const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  
        for (let i = n - 1; i >= 0; i--) {
          for (let j = m - 1; j >= 0; j--) {
            dp[i][j] = aTok[i] === bTok[j]
              ? dp[i + 1][j + 1] + 1
              : Math.max(dp[i + 1][j], dp[i][j + 1]);
          }
        }
  
        const ops: Op[] = [];
        let i = 0, j = 0;
        while (i < n && j < m) {
          if (aTok[i] === bTok[j]) {
            ops.push({ type: 'eq', a: aTok[i], b: bTok[j] }); i++; j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            ops.push({ type: 'del', a: aTok[i++] });
          } else {
            ops.push({ type: 'add', b: bTok[j++] });
          }
        }
        while (i < n) ops.push({ type: 'del', a: aTok[i++] });
        while (j < m) ops.push({ type: 'add', b: bTok[j++] });
        return ops;
      };
  
      const esc = (s: string) =>
        s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  
     const renderToken = (t: string) => t === '\n' ? '\n' : esc(t);
  
  
      const aTokens = tokenize(leftText);
      const bTokens = tokenize(rightText);
      const ops = lcsDiff(aTokens, bTokens);
  
      const leftParts: string[] = [];
      const rightParts: string[] = [];
  
      for (const op of ops) {
        if (op.type === 'eq') {
          const t = renderToken(op.a!);
          leftParts.push(t);
          rightParts.push(t);
        } else if (op.type === 'del') {
          const t = renderToken(op.a!);
          if (t === '\n') {
            leftParts.push('\n');
          } else {
            leftParts.push(`<span class="tok-changed">${t}</span>`);
          }
        } else {
          const t = renderToken(op.b!);
          if (t === '\n') {
            rightParts.push('\n');
          } else {
            rightParts.push(`<span class="tok-changed">${t}</span>`);
          }
        }
      }
  
  const toHtml = (htmlStr: string) => htmlStr.replace(/\n/g, '<br>');
  
  const leftHTML = toHtml(leftParts.join(''));
  const rightHTML = toHtml(rightParts.join(''));
  
      setState((prev) => ({
        ...prev,
        outputDiff: { left: leftHTML, right: rightHTML },
      }));
    }
    }else if (current === 'xml-compare') {
  const parser = new DOMParser();
  let leftDoc: Document | null = null;
  let rightDoc: Document | null = null;

  // Helper functions
  const escapeHTML = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const normalizeLineBreaks = (s: string) => s.replace(/\r\n?/g, '\n');

  const extractXmlDeclaration = (s: string) => {
    const match = s.match(/^\uFEFF?\s*(<\?xml\s+version=["']1\.0["']\s+encoding=["']UTF-8["']\s*\?>)/i);
    return match ? match[1] : '';
  };

  const formatInvalidXmlAt = (line: number, col: number) =>
    `Invalid XML at line ${line}, column ${col}`;

  // Validate left input
  if (!state.left.trim()) {
    setState((prev) => ({
      ...prev,
      leftOk: false,
      leftTitle: 'Validation Error',
      leftResult: MESSAGES.NO_INPUT
    }));
  } else {
    const doc = parser.parseFromString(state.left, 'application/xml');
    const errNode = doc.querySelector('parsererror');
    
    if (errNode) {
      let msg: string = MESSAGES.INVALID_XML;
      const errorText = errNode.textContent || '';
      const match = errorText.match(/line\s*(\d+)\s*column\s*(\d+)/i);
      if (match) msg = formatInvalidXmlAt(Number(match[1]), Number(match[2]));
      
      setState((prev) => ({
        ...prev,
        leftOk: false,
        leftTitle: 'Validation Error',
        leftResult: msg
      }));
    } else {
      leftDoc = doc;
      setState((prev) => ({
        ...prev,
        leftOk: true,
        leftTitle: null,
        leftResult: null,
        outputLeft: escapeHTML(normalizeLineBreaks(state.left))
      }));
    }
  }

  // Validate right input
  if (!state.right.trim()) {
    setState((prev) => ({
      ...prev,
      rightOk: false,
      rightTitle: 'Validation Error',
      rightResult: MESSAGES.NO_INPUT
    }));
  } else {
    const doc = parser.parseFromString(state.right, 'application/xml');
    const errNode = doc.querySelector('parsererror');
    
    if (errNode) {
      let msg: string = MESSAGES.INVALID_XML;
      const errorText = errNode.textContent || '';
      const match = errorText.match(/line\s*(\d+)\s*column\s*(\d+)/i);
      if (match) msg = formatInvalidXmlAt(Number(match[1]), Number(match[2]));
      
      setState((prev) => ({
        ...prev,
        rightOk: false,
        rightTitle: 'Validation Error',
        rightResult: msg
      }));
    } else {
      rightDoc = doc;
      setState((prev) => ({
        ...prev,
        rightOk: true,
        rightTitle: null,
        rightResult: null,
        outputRight: escapeHTML(normalizeLineBreaks(state.right))
      }));
    }
  }

  // If both documents are valid, perform comparison
  if (leftDoc && rightDoc) {
    const normalizeCase = (s: string) =>
      settings.xmlCaseSensitive ? s : s.toLowerCase();

    // Serialize DOM to normalized string
    const serializeDOM = (doc: Document): string => {
      const walk = (node: Node): string => {
        // Text nodes
        if (node.nodeType === 3) {
          let text = node.textContent || '';
          const isOnlyWhitespace = /^\s*$/.test(text);
          
          if (settings.xmlIgnoreWhitespace) {
            if (isOnlyWhitespace) return '';
            text = text.replace(/\s+/g, ' ').trim();
          }
          
          return text;
        }
        
        // Element nodes
        if (node.nodeType === 1) {
          const element = node as Element;
          const tagName = element.tagName;
          
          // Handle attributes
          const attrs = Array.from(element.attributes).map(a => [a.name, a.value] as const);
          const sortedAttrs = settings.xmlIgnoreAttrOrder
            ? attrs.sort((a, b) => a[0].localeCompare(b[0]))
            : attrs;
          const attrsStr = sortedAttrs.map(([k, v]) => ` ${k}="${v}"`).join('');
          
          // Handle children
          const childStrings = Array.from(element.childNodes)
            .map(walk)
            .filter(s => !settings.xmlIgnoreWhitespace || s !== '');
          
          const kids = childStrings.join('');
          return `<${tagName}${attrsStr}>${kids}</${tagName}>`;
        }
        
        return '';
      };
      
      return Array.from(doc.childNodes).map(walk).join('');
    };

    // Generate canonical signature for equality check
    const canonicalSignature = (doc: Document): string => {
      const walk = (node: Node): string => {
        if (node.nodeType === 3) {
          let text = node.textContent || '';
          const isOnlyWhitespace = /^\s*$/.test(text);
          
          if (settings.xmlIgnoreWhitespace) {
            if (isOnlyWhitespace) return '';
            text = text.replace(/\s+/g, ' ').trim();
          }
          
          text = normalizeCase(text);
          return `T(${text})`;
        }
        
        if (node.nodeType === 1) {
          const element = node as Element;
          const tagName = normalizeCase(element.tagName);
          
          const attrs = Array.from(element.attributes).map(a => [
            normalizeCase(a.name),
            normalizeCase(a.value)
          ] as const);
          
          const sortedAttrs = settings.xmlIgnoreAttrOrder
            ? attrs.sort((a, b) => a[0].localeCompare(b[0]))
            : attrs;
          
          const attrsStr = sortedAttrs.map(([k, v]) => `${k}=${JSON.stringify(v)}`).join('|');
          
          const childSigs: string[] = [];
          Array.from(element.childNodes).forEach(child => {
            const sig = walk(child);
            if (sig) childSigs.push(sig);
          });
          
          const childrenStr = settings.xmlIgnoreAttrOrder
            ? childSigs.sort().join(',')
            : childSigs.join(',');
          
          return `<${tagName}(${attrsStr})[${childrenStr}]>`;
        }
        
        return '';
      };
      
      return Array.from(doc.childNodes).map(walk).filter(Boolean).join('');
    };

    // Check if documents are identical
    const leftSig = canonicalSignature(leftDoc);
    const rightSig = canonicalSignature(rightDoc);

    if (leftSig === rightSig) {
      setState((prev) => ({
        ...prev,
        leftOk: true,
        rightOk: true,
        leftTitle: 'Validation Successful',
        rightTitle: 'Validation Successful',
        leftResult: 'Both XML inputs are valid and identical.',
        rightResult: 'Both XML inputs are valid and identical.',
        outputDiff: null
      }));
      return;
    }

    // Documents are different - generate diff
    const leftDecl = extractXmlDeclaration(state.left);
    const rightDecl = extractXmlDeclaration(state.right);
    
    const leftBody = serializeDOM(leftDoc).replace(/></g, '>\n<');
    const rightBody = serializeDOM(rightDoc).replace(/></g, '>\n<');
    
    const leftNorm = (leftDecl ? leftDecl + '\n' : '') + leftBody;
    const rightNorm = (rightDecl ? rightDecl + '\n' : '') + rightBody;
    
    const leftLines = leftNorm.split('\n');
    const rightLines = rightNorm.split('\n');

    // LCS-based diff algorithm
    const computeLCS = (a: string[], b: string[]): number[][] => {
      const m = a.length;
      const n = b.length;
      const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
      
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = a[i] === b[j]
            ? dp[i + 1][j + 1] + 1
            : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      
      return dp;
    };

    const dp = computeLCS(leftLines, rightLines);

    // Generate diff operations
    type DiffOp = { type: 'equal' | 'delete' | 'insert'; left?: string; right?: string };
    const diffOps: DiffOp[] = [];
    let i = 0;
    let j = 0;

    while (i < leftLines.length || j < rightLines.length) {
      if (i < leftLines.length && j < rightLines.length && leftLines[i] === rightLines[j]) {
        diffOps.push({ type: 'equal', left: leftLines[i], right: rightLines[j] });
        i++;
        j++;
      } else if (j >= rightLines.length || (i < leftLines.length && dp[i + 1][j] >= dp[i][j + 1])) {
        diffOps.push({ type: 'delete', left: leftLines[i] });
        i++;
      } else {
        diffOps.push({ type: 'insert', right: rightLines[j] });
        j++;
      }
    }

    // Helper to check if two lines differ only by whitespace
    const differsOnlyByWhitespace = (a: string, b: string) =>
      a.replace(/\s+/g, '') === b.replace(/\s+/g, '');

    // Helper to highlight whitespace differences
    const highlightWhitespaceDiff = (lineA: string, lineB: string): { left: string; right: string } => {
      let posA = 0;
      let posB = 0;
      const leftParts: string[] = [];
      const rightParts: string[] = [];

      while (posA < lineA.length || posB < lineB.length) {
        const charA = lineA[posA] || '';
        const charB = lineB[posB] || '';
        const isWhitespaceA = /\s/.test(charA);
        const isWhitespaceB = /\s/.test(charB);

        if (isWhitespaceA || isWhitespaceB) {
          // Collect whitespace runs
          let endA = posA;
          let endB = posB;
          while (endA < lineA.length && /\s/.test(lineA[endA])) endA++;
          while (endB < lineB.length && /\s/.test(lineB[endB])) endB++;

          const wsA = lineA.slice(posA, endA);
          const wsB = lineB.slice(posB, endB);
          const wsEscA = escapeHTML(wsA).replace(/ /g, '&nbsp;').replace(/\t/g, '&nbsp;&nbsp;');
          const wsEscB = escapeHTML(wsB).replace(/ /g, '&nbsp;').replace(/\t/g, '&nbsp;&nbsp;');

          if (wsA !== wsB) {
            leftParts.push(`<span class="ws-changed">${wsEscA}</span>`);
            rightParts.push(`<span class="ws-changed">${wsEscB}</span>`);
          } else {
            leftParts.push(wsEscA);
            rightParts.push(wsEscB);
          }

          posA = endA;
          posB = endB;
        } else {
          // Collect non-whitespace runs
          let endA = posA;
          let endB = posB;
          while (endA < lineA.length && !/\s/.test(lineA[endA])) endA++;
          while (endB < lineB.length && !/\s/.test(lineB[endB])) endB++;

          const segA = lineA.slice(posA, endA);
          const segB = lineB.slice(posB, endB);

          if (segA !== segB) {
            return { left: escapeHTML(lineA), right: escapeHTML(lineB) };
          }

          leftParts.push(escapeHTML(segA));
          rightParts.push(escapeHTML(segB));
          posA = endA;
          posB = endB;
        }
      }

      return { left: leftParts.join(''), right: rightParts.join('') };
    };

    // Character-level diff for similar lines
    const characterLevelDiff = (lineA: string, lineB: string): { left: string; right: string } => {
      const charsA = lineA.split('');
      const charsB = lineB.split('');
      const dpChars = computeLCS(charsA, charsB);

      const leftChars: string[] = [];
      const rightChars: string[] = [];
      let x = 0;
      let y = 0;

      while (x < charsA.length || y < charsB.length) {
        if (x < charsA.length && y < charsB.length && charsA[x] === charsB[y]) {
          const esc = escapeHTML(charsA[x]);
          leftChars.push(esc);
          rightChars.push(esc);
          x++;
          y++;
        } else if (y >= charsB.length || (x < charsA.length && dpChars[x + 1][y] >= dpChars[x][y + 1])) {
          leftChars.push(`<span class="tok-changed">${escapeHTML(charsA[x])}</span>`);
          x++;
        } else {
          rightChars.push(`<span class="tok-changed">${escapeHTML(charsB[y])}</span>`);
          y++;
        }
      }

      return { left: leftChars.join(''), right: rightChars.join('') };
    };

    // Process diff operations and generate output
    const leftOutput: string[] = [];
    const rightOutput: string[] = [];

    for (let idx = 0; idx < diffOps.length; idx++) {
      const op = diffOps[idx];

      if (op.type === 'equal') {
        const escaped = escapeHTML(op.left || '');
        leftOutput.push(`<span>${escaped}</span>`);
        rightOutput.push(`<span>${escaped}</span>`);
        continue;
      }

      // Look ahead to pair delete+insert as modifications
      if (op.type === 'delete' && idx + 1 < diffOps.length && diffOps[idx + 1].type === 'insert') {
        const nextOp = diffOps[idx + 1];
        const lineA = op.left || '';
        const lineB = nextOp.right || '';

        // Whitespace-only difference (when not ignoring whitespace)
        if (!settings.xmlIgnoreWhitespace && differsOnlyByWhitespace(lineA, lineB)) {
          const { left, right } = highlightWhitespaceDiff(lineA, lineB);
          leftOutput.push(`<span class="diff-modified">${left}</span>`);
          rightOutput.push(`<span class="diff-modified">${right}</span>`);
          idx++; // Skip next operation
          continue;
        }

        // Try character-level diff for single-line elements with same tag
        const tagPattern = /^\s*<([A-Za-z_][\w:.-]*)([^>]*)>([^<]*)<\/\1>\s*$/;
        const matchA = lineA.match(tagPattern);
        const matchB = lineB.match(tagPattern);

        if (matchA && matchB && matchA[1] === matchB[1]) {
          const tagName = matchA[1];
          const attrsA = matchA[2] || '';
          const attrsB = matchB[2] || '';
          const textA = matchA[3] || '';
          const textB = matchB[3] || '';

          const { left: leftText, right: rightText } = characterLevelDiff(textA, textB);

          const leftLine = `&lt;${tagName}${escapeHTML(attrsA)}&gt;${leftText}&lt;/${tagName}&gt;`;
          const rightLine = `&lt;${tagName}${escapeHTML(attrsB)}&gt;${rightText}&lt;/${tagName}&gt;`;

          leftOutput.push(`<span>${leftLine}</span>`);
          rightOutput.push(`<span>${rightLine}</span>`);
          idx++; // Skip next operation
          continue;
        }

        // Default: treat as modified lines
        leftOutput.push(`<span class="xml-modified">${escapeHTML(lineA)}</span>`);
        rightOutput.push(`<span class="xml-modified">${escapeHTML(lineB)}</span>`);
        idx++; // Skip next operation
        continue;
      }

      // Unpaired delete
      if (op.type === 'delete') {
        leftOutput.push(`<span class="xml-modified">${escapeHTML(op.left || '')}</span>`);
        rightOutput.push(`<span class="xml-removed"></span>`);
        continue;
      }

      // Unpaired insert
      if (op.type === 'insert') {
        leftOutput.push(`<span class="xml-removed"></span>`);
        rightOutput.push(`<span class="xml-modified">${escapeHTML(op.right || '')}</span>`);
      }
    }

    setState((prev) => ({
      ...prev,
      outputDiff: {
        left: leftOutput.join('\n'),
        right: rightOutput.join('\n')
      }
    }));
  }
  }
  };

  // Clear all handler (preserved behavior)
  useEffect(() => {
    const handler = () => {
      setJsonValidateState(initialEditorState);
      setJsonCompareState(initialEditorState);
      setXmlValidateState(initialEditorState);
      setXmlCompareState(initialEditorState);
      setTextCompareState(initialEditorState);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('json-validator-clear-all', handler as EventListener);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('json-validator-clear-all', handler as EventListener);
      }
    };
  }, []);

  return {
    mode,
    setMode,
    currentState,
    setCurrentState,
    getCurrentState,
    validate,
    settings,
    setSettings,
  } as const;
}
