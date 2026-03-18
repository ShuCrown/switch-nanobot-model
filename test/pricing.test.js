import test from 'node:test';
import assert from 'node:assert/strict';
import { getFallbackCatalog } from '../src/catalog.js';
import { loadCatalog, normalizePricingResponse } from '../src/pricing.js';

test('normalizes provider and model list from pricing payload', () => {
  const payload = {
    data: {
      models: [
        { provider_name: 'OpenAI', model_name: 'gpt-4.1', available: true },
        { provider_name: 'OpenAI', model_name: 'gpt-4o-mini', available: true },
        { provider_name: 'Anthropic', model_name: 'claude-3-5-sonnet', available: true },
        { provider_name: 'OpenAI', model_name: 'gpt-4.1', available: true }
      ]
    }
  };

  const catalog = normalizePricingResponse(payload);

  assert.equal(catalog.source, 'duckcoding');
  assert.deepEqual(
    catalog.providers.map((provider) => provider.value),
    ['anthropic', 'openai']
  );
  assert.deepEqual(
    catalog.providers.find((provider) => provider.value === 'openai').models.map((model) => model.value),
    ['gpt-4.1', 'gpt-4o-mini']
  );
});

test('filters disabled models and infers provider from model id', () => {
  const payload = {
    models: [
      { id: 'openai/gpt-4.1', status: 'active' },
      { id: 'deepseek-chat', status: 'active' },
      { id: 'gemini-2.5-pro', status: 'inactive' }
    ]
  };

  const catalog = normalizePricingResponse(payload);

  assert.deepEqual(
    catalog.providers.map((provider) => provider.value),
    ['deepseek', 'openai']
  );
});

test('falls back to static catalog when fetch fails', async () => {
  const catalog = await loadCatalog({
    fetchImpl: async () => {
      throw new Error('network down');
    }
  });

  assert.deepEqual(catalog, getFallbackCatalog());
});
