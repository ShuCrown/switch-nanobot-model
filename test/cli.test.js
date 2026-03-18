import test from 'node:test';
import assert from 'node:assert/strict';
import { filterModels } from '../src/cli.js';

test('filterModels returns all models when keyword is empty', () => {
  const models = [
    { value: 'gpt-4.1', label: 'GPT-4.1' },
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' }
  ];

  assert.deepEqual(filterModels(models, ''), models);
});

test('filterModels matches by model value and label', () => {
  const models = [
    { value: 'gpt-4.1', label: 'GPT-4.1' },
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }
  ];

  assert.deepEqual(filterModels(models, 'claude').map((model) => model.value), ['claude-3-5-sonnet']);
  assert.deepEqual(filterModels(models, 'flash').map((model) => model.value), ['gemini-2.5-flash']);
});
