export const MESSAGES = {
  NO_INPUT: 'No input provided',
  INVALID_JSON: 'Invalid JSON',
  INVALID_XML: 'Invalid XML',
  UPLOAD_TOO_LARGE: 'File too large (max 2MB)',
  UPLOAD_READ_ERROR: 'Could not read the selected file',
  UPLOAD_INVALID_TYPE: 'Unsupported file type. Allowed: .json, .xml, .txt',
} as const;

export type MessageKey = keyof typeof MESSAGES;

export const formatInvalidJsonAt = (line: number, col: number) =>
  `Invalid JSON at line ${line}, col ${col}`;

export const formatInvalidXmlAt = (line: number, col: number) =>
  `Invalid XML at line ${line}, col ${col}`;
