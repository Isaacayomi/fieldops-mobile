import assert from 'node:assert/strict';
import test from 'node:test';
import { statusBarStyle } from '../src/shared/theme/statusBar';
import { colors } from '../src/shared/theme/tokens';

test('status icons contrast with the actual screen background', () => {
  assert.equal(statusBarStyle('#FFFFFF'), 'dark');
  assert.equal(statusBarStyle('#000000'), 'light');
  assert.equal(statusBarStyle('#fff'), 'dark');
  assert.equal(statusBarStyle(colors.background), 'dark');
  assert.equal(statusBarStyle(colors.ink), 'light');
});
