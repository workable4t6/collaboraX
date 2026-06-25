/** Supported task attachment formats (mirrors server validation). */
export const TASK_FILE_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.txt', '.rtf',
  '.xls', '.xlsx', '.csv', '.ppt', '.pptx',
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
  '.zip', '.rar',
  '.md', '.json', '.xml',
] as const;

export const TASK_FILE_ACCEPT = TASK_FILE_EXTENSIONS.join(',');

export const TASK_FILE_MAX_BYTES = 5 * 1024 * 1024;

export const TASK_FILE_FORMATS_LABEL =
  'PDF, Word, Excel, PowerPoint, images (JPG, PNG, GIF, WebP), ZIP, TXT, CSV, MD';

function getExtension(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i >= 0 ? filename.slice(i).toLowerCase() : '';
}

export function validateTaskFile(filename: string, size: number): string | null {
  const ext = getExtension(filename);
  if (!ext || !(TASK_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
    return `Unsupported file type. Allowed: ${TASK_FILE_FORMATS_LABEL}.`;
  }
  if (size > TASK_FILE_MAX_BYTES) {
    return 'File must be under 5MB.';
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
