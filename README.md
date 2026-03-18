# switch-nanobot-model

Vite-style CLI for selecting an AI provider and model, backed by DuckCoding pricing data with a local fallback catalog.

## Usage

```bash
npm start
```

Or with parameters:

```bash
node ./bin/switch-nanobot-model.js --provider openai --model gpt-4.1
```

The command writes the selected values to `switch-nanobot-model.config.json` by default.
