export const FALLBACK_CATALOG = {
  source: 'fallback',
  providers: [
    {
      value: 'anthropic',
      label: 'Anthropic',
      models: [
        { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
        { value: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku' }
      ]
    },
    {
      value: 'deepseek',
      label: 'DeepSeek',
      models: [
        { value: 'deepseek-chat', label: 'DeepSeek Chat' },
        { value: 'deepseek-reasoner', label: 'DeepSeek Reasoner' }
      ]
    },
    {
      value: 'gemini',
      label: 'Gemini',
      models: [
        { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
        { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }
      ]
    },
    {
      value: 'openai',
      label: 'OpenAI',
      models: [
        { value: 'gpt-4.1', label: 'GPT-4.1' },
        { value: 'gpt-4o-mini', label: 'GPT-4o Mini' }
      ]
    },
    {
      value: 'openrouter',
      label: 'OpenRouter',
      models: [
        { value: 'openai/gpt-4.1', label: 'OpenAI / GPT-4.1' },
        { value: 'anthropic/claude-3.5-sonnet', label: 'Anthropic / Claude 3.5 Sonnet' }
      ]
    }
  ]
};

export function getFallbackCatalog() {
  return structuredClone(FALLBACK_CATALOG);
}
