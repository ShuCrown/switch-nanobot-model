import { getFallbackCatalog } from './catalog.js';

export const PRICING_URL = 'https://www.duckcoding.ai/api/pricing';

const DISABLED_STATUSES = new Set(['disabled', 'inactive', 'offline', 'deprecated', 'unavailable']);
const PROVIDER_ALIASES = new Map([
  ['claude', 'anthropic'],
  ['anthropic', 'anthropic'],
  ['deepseek', 'deepseek'],
  ['gemini', 'gemini'],
  ['google', 'gemini'],
  ['gpt', 'openai'],
  ['openai', 'openai'],
  ['openrouter', 'openrouter']
]);

export async function loadCatalog({ fetchImpl = fetch, timeoutMs = 5000 } = {}) {
  try {
    return await fetchPricingCatalog({ fetchImpl, timeoutMs });
  } catch {
    return getFallbackCatalog();
  }
}

export async function fetchPricingCatalog({ fetchImpl = fetch, timeoutMs = 5000 } = {}) {
  const response = await fetchImpl(PRICING_URL, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (!response.ok) {
    throw new Error(`DuckCoding pricing API returned ${response.status}`);
  }

  const raw = await response.json();
  return normalizePricingResponse(raw);
}

export function normalizePricingResponse(raw) {
  const items = extractArrayCandidates(raw);
  if (items.length === 0) {
    throw new Error('DuckCoding pricing API returned no model entries');
  }

  const providers = new Map();

  for (const item of items) {
    const normalized = normalizeModelEntry(item);
    if (!normalized) {
      continue;
    }

    const providerEntry = providers.get(normalized.provider) ?? {
      value: normalized.provider,
      label: normalized.providerLabel,
      models: []
    };

    if (!providerEntry.models.some((model) => model.value === normalized.model)) {
      providerEntry.models.push({
        value: normalized.model,
        label: normalized.modelLabel
      });
    }

    providers.set(normalized.provider, providerEntry);
  }

  const providerList = [...providers.values()]
    .map((provider) => ({
      ...provider,
      models: provider.models.sort((a, b) => a.label.localeCompare(b.label))
    }))
    .filter((provider) => provider.models.length > 0)
    .sort((a, b) => a.label.localeCompare(b.label));

  if (providerList.length === 0) {
    throw new Error('DuckCoding pricing API returned no usable models');
  }

  return {
    source: 'duckcoding',
    providers: providerList
  };
}

function extractArrayCandidates(raw) {
  const queue = [raw];
  const visited = new Set();
  const items = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || visited.has(current)) {
      continue;
    }
    visited.add(current);

    if (Array.isArray(current)) {
      for (const entry of current) {
        if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
          items.push(entry);
        }
      }
      continue;
    }

    if (typeof current === 'object') {
      for (const value of Object.values(current)) {
        if (value && typeof value === 'object') {
          queue.push(value);
        }
      }
    }
  }

  return dedupeObjects(items);
}

function dedupeObjects(items) {
  const seen = new Set();
  const deduped = [];

  for (const item of items) {
    const key = JSON.stringify(item);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    deduped.push(item);
  }

  return deduped;
}

function normalizeModelEntry(item) {
  const available = pickFirst(item, [
    'available',
    'enabled',
    'active',
    'isAvailable',
    'is_available'
  ]);

  if (available === false) {
    return null;
  }

  const status = pickFirst(item, ['status', 'state', 'availability']);
  if (typeof status === 'string' && DISABLED_STATUSES.has(status.toLowerCase())) {
    return null;
  }

  const model = stringify(
    pickFirst(item, ['model', 'modelId', 'model_id', 'id', 'name', 'modelName', 'model_name', 'slug'])
  );
  if (!model) {
    return null;
  }

  const provider = normalizeProvider(
    stringify(
      pickFirst(item, [
        'provider',
        'providerId',
        'provider_id',
        'providerName',
        'provider_name',
        'vendor',
        'vendorName',
        'vendor_name',
        'ownedBy',
        'owned_by',
        'company',
        'source'
      ])
    ) ?? inferProviderFromModel(model)
  );

  if (!provider) {
    return null;
  }

  return {
    provider,
    providerLabel: prettifyProviderLabel(provider),
    model,
    modelLabel: stringify(
      pickFirst(item, ['displayName', 'display_name', 'label', 'title', 'name'])
    ) || model
  };
}

function pickFirst(item, keys) {
  for (const key of keys) {
    if (key in item && item[key] !== undefined && item[key] !== null && item[key] !== '') {
      return item[key];
    }
  }
  return null;
}

function stringify(value) {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return null;
}

function inferProviderFromModel(model) {
  const lower = model.toLowerCase();
  if (lower.includes('/')) {
    const prefix = lower.split('/')[0];
    return PROVIDER_ALIASES.get(prefix) ?? prefix;
  }

  for (const [alias, provider] of PROVIDER_ALIASES) {
    if (lower.startsWith(`${alias}-`) || lower.startsWith(`${alias}_`) || lower === alias) {
      return provider;
    }
  }

  return null;
}

function normalizeProvider(provider) {
  if (!provider) {
    return null;
  }

  const normalized = provider.trim().toLowerCase().replace(/\s+/g, '-');
  return PROVIDER_ALIASES.get(normalized) ?? normalized;
}

function prettifyProviderLabel(provider) {
  const labels = {
    anthropic: 'Anthropic',
    deepseek: 'DeepSeek',
    gemini: 'Gemini',
    openai: 'OpenAI',
    openrouter: 'OpenRouter'
  };

  return labels[provider] ?? provider.replace(/(^|-)(\w)/g, (_, prefix, char) => `${prefix === '-' ? ' ' : ''}${char.toUpperCase()}`);
}
