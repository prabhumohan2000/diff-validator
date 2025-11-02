export type Mode =
  | 'json-validate'
  | 'json-compare'
  | 'xml-validate'
  | 'xml-compare'
  | 'text-compare';

export interface DiffOutput {
  left: string;
  right: string;
}

export interface EditorState {
  left: string;
  right: string;
  leftResult: string | null;
  rightResult: string | null;
  leftOk: boolean | null;
  rightOk: boolean | null;
  leftTitle: string | null;
  rightTitle: string | null;
  output: string | null;
  outputDiff: DiffOutput | null;
  // Optional fields referenced in existing logic
  // Keeping index page compatibility during refactor
  outputLeft?: string;
  outputRight?: string;
}

export const initialEditorState: EditorState = {
  left: '',
  right: '',
  leftResult: null,
  rightResult: null,
  leftOk: null,
  rightOk: null,
  leftTitle: null,
  rightTitle: null,
  output: null,
  outputDiff: null,
};


// Global editor settings shared between views
export interface EditorSettings {
  jsonIgnoreKeyOrder: boolean;
  jsonIgnoreWhitespace: boolean;
  jsonCaseSensitive: boolean;
  xmlIgnoreAttrOrder: boolean;
  xmlIgnoreWhitespace: boolean;
  xmlCaseSensitive: boolean;
}

// JSON value shape for structural normalization
export type JSONValue = string | number | boolean | null | JSONValue[] | { [k: string]: JSONValue };


