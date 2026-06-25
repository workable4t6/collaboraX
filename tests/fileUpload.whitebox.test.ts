/**
 * White Box Tests — Module 1: Task File Upload Validation (Client)
 * Covers all decision paths in validateTaskFile() and formatFileSize()
 */
import { describe, it, expect } from 'vitest';
import {
  validateTaskFile,
  formatFileSize,
  TASK_FILE_MAX_BYTES,
} from '../src/lib/fileUpload';

describe('Module 1: validateTaskFile — File Upload Validation', () => {
  it('WB-01: valid PDF under size limit → success path', () => {
    expect(validateTaskFile('report.pdf', 1024)).toBeNull();
  });

  it('WB-02: unsupported extension → invalid type path', () => {
    expect(validateTaskFile('malware.exe', 1024)).toContain('Unsupported file type');
  });

  it('WB-03: missing extension → invalid type path', () => {
    expect(validateTaskFile('readme', 1024)).toContain('Unsupported file type');
  });

  it('WB-04: file exceeds 5MB → size limit path', () => {
    expect(validateTaskFile('large.pdf', TASK_FILE_MAX_BYTES + 1)).toContain('5MB');
  });

  it('WB-05: uppercase extension normalized → valid path', () => {
    expect(validateTaskFile('Photo.JPG', 500)).toBeNull();
  });
});

describe('Module 1b: formatFileSize — Display Formatting', () => {
  it('WB-06: bytes path (< 1024)', () => {
    expect(formatFileSize(512)).toBe('512 B');
  });

  it('WB-07: kilobytes path (< 1 MB)', () => {
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });

  it('WB-08: megabytes path (>= 1 MB)', () => {
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
