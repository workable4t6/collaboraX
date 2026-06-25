/**
 * White Box Tests — Module 5: Authentication & Task Creation Validation (Zod)
 */
import { describe, it, expect } from 'vitest';
import { signupSchema, taskCreateSchema } from '../server/schemas';

describe('Module 5: signupSchema — User Registration Validation', () => {
  it('WB-35: valid signup data → pass path', () => {
    const result = signupSchema.safeParse({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
    });
    expect(result.success).toBe(true);
  });

  it('WB-36: short name → validation fail path', () => {
    const result = signupSchema.safeParse({
      name: 'J',
      email: 'john@example.com',
      password: 'password123',
    });
    expect(result.success).toBe(false);
  });

  it('WB-37: invalid email → validation fail path', () => {
    const result = signupSchema.safeParse({
      name: 'John Doe',
      email: 'not-an-email',
      password: 'password123',
    });
    expect(result.success).toBe(false);
  });

  it('WB-38: short password → validation fail path', () => {
    const result = signupSchema.safeParse({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'short',
    });
    expect(result.success).toBe(false);
  });
});

describe('Module 5b: taskCreateSchema — Task Creation Validation', () => {
  it('WB-39: valid task → pass path', () => {
    const result = taskCreateSchema.safeParse({ title: 'New task', priority: 'high' });
    expect(result.success).toBe(true);
  });

  it('WB-40: empty title → fail path', () => {
    const result = taskCreateSchema.safeParse({ title: '' });
    expect(result.success).toBe(false);
  });

  it('WB-41: invalid priority enum → fail path', () => {
    const result = taskCreateSchema.safeParse({ title: 'Task', priority: 'urgent' });
    expect(result.success).toBe(false);
  });
});
