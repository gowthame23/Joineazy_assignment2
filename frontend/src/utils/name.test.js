import test from 'node:test';
import assert from 'node:assert/strict';
import { greetingName, initialsOf } from './name.js';

test('greetingName skips titles and keeps them with the surname', () => {
  assert.equal(greetingName('Dr. Anita Sharma'), 'Dr. Sharma');
  assert.equal(greetingName('Aarav Patel'), 'Aarav');
  assert.equal(greetingName('', 'Student'), 'Student');
});

test('initialsOf ignores titles', () => {
  assert.equal(initialsOf('Dr. Anita Sharma'), 'AS');
  assert.equal(initialsOf('Aarav Patel'), 'AP');
  assert.equal(initialsOf('Madonna'), 'MA');
});
