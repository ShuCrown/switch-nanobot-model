import process from 'node:process';
import { autocomplete, cancel, intro, isCancel, log, outro, select } from '@clack/prompts';
import { DEFAULT_OUTPUT, writeSelectionConfig } from './config.js';
import { loadCatalog } from './pricing.js';

export async function runCli(argv, options = {}) {
  const parsed = parseArgs(argv);
  const isInteractive = options.isInteractive ?? (process.stdin.isTTY && process.stdout.isTTY);
  const catalog = await loadCatalog({ fetchImpl: options.fetchImpl, timeoutMs: options.timeoutMs });

  if (catalog.source === 'fallback') {
    log.warn('DuckCoding pricing API unavailable. Using fallback provider/model catalog.');
  }

  const providerMap = new Map(catalog.providers.map((provider) => [provider.value, provider]));

  if (parsed.model && !parsed.provider) {
    throw new Error('`--model` requires `--provider`.');
  }

  let provider = parsed.provider;
  if (provider) {
    provider = validateProvider(providerMap, provider);
  }

  let model = parsed.model;
  if (provider && model) {
    model = validateModel(providerMap.get(provider), model);
  }

  if (!provider) {
    if (parsed.defaultMode) {
      provider = catalog.providers[0]?.value;
    } else if (isInteractive) {
      intro('Switch Nanobot Model');
      provider = await promptForProvider(catalog.providers);
    } else {
      throw new Error('Non-interactive mode requires `--provider --model` or `--yes`.');
    }
  }

  const providerEntry = providerMap.get(provider);
  if (!providerEntry) {
    throw new Error(`Provider not found: ${provider}`);
  }

  if (!model) {
    if (parsed.defaultMode && !isInteractive) {
      model = providerEntry.models[0]?.value;
    } else if (parsed.defaultMode && isInteractive) {
      model = providerEntry.models[0]?.value;
    } else if (isInteractive) {
      model = await promptForModel(providerEntry);
    } else {
      throw new Error('Non-interactive mode requires `--model` when `--provider` is set.');
    }
  }

  model = validateModel(providerEntry, model);

  const outputPath = await writeSelectionConfig(
    { provider, model, source: catalog.source },
    parsed.output || DEFAULT_OUTPUT
  );

  log.success(`Selected ${provider} / ${model}`);
  outro(`Wrote config to ${outputPath}`);

  return { provider, model, outputPath, source: catalog.source };
}

function parseArgs(argv) {
  const parsed = {
    provider: '',
    model: '',
    output: '',
    defaultMode: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--provider') {
      parsed.provider = argv[index + 1] ?? '';
      index += 1;
      continue;
    }

    if (arg === '--model') {
      parsed.model = argv[index + 1] ?? '';
      index += 1;
      continue;
    }

    if (arg === '--output') {
      parsed.output = argv[index + 1] ?? '';
      index += 1;
      continue;
    }

    if (arg === '--yes' || arg === '--default') {
      parsed.defaultMode = true;
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  return parsed;
}

async function promptForProvider(providers) {
  const answer = await select({
    message: 'Select a provider',
    options: providers.map((provider) => ({
      value: provider.value,
      label: provider.label,
      hint: provider.models[0]?.label ? `${provider.models.length} models` : undefined
    }))
  });

  if (isCancel(answer)) {
    cancel('Selection cancelled.');
    process.exit(1);
  }

  return answer;
}

async function promptForModel(provider) {
  const answer = await autocomplete({
    message: 'Select a model',
    placeholder: 'Type to filter models',
    options: provider.models.map((model) => ({
      value: model.value,
      label: model.label
    })),
    filter: (search, option) => filterModels([option], search).length > 0,
    validate: (value) => {
      if (!value) {
        return 'Pick a model from the filtered list.';
      }
      return undefined;
    }
  });

  if (isCancel(answer)) {
    cancel('Selection cancelled.');
    process.exit(1);
  }

  return answer;
}

function filterModels(models, keyword) {
  const normalizedKeyword = keyword.trim().toLowerCase();
  if (!normalizedKeyword) {
    return models;
  }

  return models.filter((model) => {
    const haystack = `${model.value} ${model.label}`.toLowerCase();
    return haystack.includes(normalizedKeyword);
  });
}

export { filterModels };

function validateProvider(providerMap, provider) {
  if (providerMap.has(provider)) {
    return provider;
  }

  const supported = [...providerMap.keys()].join(', ');
  throw new Error(`Unknown provider "${provider}". Available providers: ${supported}`);
}

function validateModel(provider, model) {
  if (provider.models.some((entry) => entry.value === model)) {
    return model;
  }

  const supported = provider.models.map((entry) => entry.value).join(', ');
  throw new Error(
    `Unknown model "${model}" for provider "${provider.value}". Available models: ${supported}`
  );
}

function printHelp() {
  console.log(`switch-nanobot-model

Usage:
  switch-nanobot-model [--provider <id>] [--model <id>] [--yes] [--output <path>]

Options:
  --provider <id>  Preselect a provider
  --model <id>     Preselect a model for the chosen provider
  --yes            Use defaults in non-interactive mode
  --default        Alias for --yes
  --output <path>  Output config file path (default: ${DEFAULT_OUTPUT})
  -h, --help       Show help
`);
}
