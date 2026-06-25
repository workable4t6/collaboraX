/**
 * White Box Tests — Module 4: Server Pure Logic (Auth, Chat, AI, Files)
 */
import { describe, it, expect } from 'vitest';
import {
  validateTaskFileUpload,
  getFileExtension,
  userAllowsNotif,
  sanitizeChatMessage,
  normalizeParticipantIds,
  userIsInPrivateChat,
  buildLocalAiFallback,
} from '../server/pureLogic';

describe('Module 4: validateTaskFileUpload — Server File Validation', () => {
  it('WB-23: valid docx under limit', () => {
    expect(validateTaskFileUpload('slides.docx', 1000)).toBeNull();
  });

  it('WB-24: blocked extension', () => {
    expect(validateTaskFileUpload('script.bat', 100)).toContain('Unsupported');
  });

  it('WB-25: exceeds 5MB on server', () => {
    expect(validateTaskFileUpload('big.zip', 6_000_000)).toContain('5MB');
  });
});

describe('Module 4b: getFileExtension', () => {
  it('WB-26: extracts lowercase extension', () => {
    expect(getFileExtension('File.PDF')).toBe('.pdf');
  });

  it('WB-27: no dot → empty string', () => {
    expect(getFileExtension('filename')).toBe('');
  });
});

describe('Module 4c: userAllowsNotif — Notification Preferences', () => {
  it('WB-28: undefined prefs → allow (default on)', () => {
    expect(userAllowsNotif(undefined, 'taskReminders')).toBe(true);
  });

  it('WB-29: explicit false → block', () => {
    expect(userAllowsNotif({ taskReminders: false }, 'taskReminders')).toBe(false);
  });

  it('WB-30: explicit true → allow', () => {
    expect(userAllowsNotif({ taskReminders: true }, 'taskReminders')).toBe(true);
  });
});

describe('Module 4d: sanitizeChatMessage — Chat Security', () => {
  it('WB-31: strips storagePath from attachment', () => {
    const msg = {
      text: 'hi',
      attachment: { filename: 'a.pdf', storagePath: '/secret/path/a.pdf', size: 100 },
    };
    const safe = sanitizeChatMessage(msg);
    expect(safe.attachment.filename).toBe('a.pdf');
    expect(safe.attachment.storagePath).toBeUndefined();
  });

  it('WB-32: message without attachment unchanged', () => {
    const msg = { text: 'hello only' };
    expect(sanitizeChatMessage(msg).text).toBe('hello only');
  });
});

describe('Module 4d-b: private chat participant helpers', () => {
  it('WB-32a: normalizeParticipantIds sorts lexicographically', () => {
    expect(normalizeParticipantIds('bbb', 'aaa')).toEqual(['aaa', 'bbb']);
    expect(normalizeParticipantIds('aaa', 'bbb')).toEqual(['aaa', 'bbb']);
  });

  it('WB-32b: userIsInPrivateChat allows only conversation members', () => {
    const pair = [{ toString: () => 'aaa' }, { toString: () => 'bbb' }];
    expect(userIsInPrivateChat(pair, 'aaa')).toBe(true);
    expect(userIsInPrivateChat(pair, 'ccc')).toBe(false);
    expect(userIsInPrivateChat(undefined, 'aaa')).toBe(false);
  });
});

describe('Module 4e: buildLocalAiFallback — AI Assistant Fallback', () => {
  const tracking = {
    progress: { overdue: 1, pending: 2, completionRate: 50 },
    delayed: [{ taskId: 't1', title: 'Late task', daysLate: 3 }],
    upcomingReminders: [{}],
  };

  it('WB-33: overdue task gets high priority suggestion', () => {
    const tasks = [{ _id: 't1', title: 'Late task', priority: 'medium', completed: false }];
    const result = buildLocalAiFallback(tracking, tasks);
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0].suggestedPriority).toBe('high');
    expect(result.aiFallback).toBe(true);
  });

  it('WB-34: no overdue → alternate summary path', () => {
    const clean = {
      progress: { overdue: 0, pending: 1, completionRate: 80 },
      delayed: [],
      upcomingReminders: [],
    };
    const result = buildLocalAiFallback(clean, []);
    expect(result.summary).toContain('80%');
    expect(result.tips[0]).toContain('No overdue');
  });
});
