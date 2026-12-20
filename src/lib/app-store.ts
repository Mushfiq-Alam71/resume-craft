import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'

export type AiProvider = 'openai' | 'gemini' | 'anthropic' | 'ollama'

export type AiSettings = {
  provider: AiProvider
  baseUrl: string
  apiKey: string
  model: string
  visionModel: string
}

export const PROVIDER_PRESETS: Record<AiProvider, { label: string; baseUrl: string; model: string; visionModel: string; keyLabel: string; hint: string }> = {
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4.1-mini',
    visionModel: 'gpt-4.1-mini',
    keyLabel: 'sk-…',
    hint: 'Also works for any OpenAI-compatible API: OpenRouter, Groq, DeepSeek, Together, LM Studio…',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-2.5-flash',
    visionModel: 'gemini-2.5-flash',
    keyLabel: 'AIza…',
    hint: 'Gemini has a free tier with generous limits — a good default.',
  },
  anthropic: {
    label: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-sonnet-4-5',
    visionModel: 'claude-sonnet-4-5',
    keyLabel: 'sk-ant-…',
    hint: 'Excellent at structured extraction and design interpretation.',
  },
  ollama: {
    label: 'Local (Ollama)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen3:8b',
    visionModel: 'qwen3-vl:8b',
    keyLabel: 'not needed',
    hint: 'Runs entirely on your machine. No key, no cost, no data leaving the computer.',
  },
}

type AppStore = {
  themeMode: ThemeMode
  setThemeMode: (mode: ThemeMode) => void
  zoom: number
  setZoom: (zoom: number) => void
  ai: AiSettings
  setAi: (patch: Partial<AiSettings>) => void
  setProvider: (provider: AiProvider) => void
  hasSeenWelcome: boolean
  dismissWelcome: () => void
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      themeMode: 'system',
      setThemeMode: (themeMode) => set({ themeMode }),
      zoom: 1,
      setZoom: (zoom) => set({ zoom }),
      ai: {
        provider: 'gemini',
        baseUrl: PROVIDER_PRESETS.gemini.baseUrl,
        apiKey: '',
        model: PROVIDER_PRESETS.gemini.model,
        visionModel: PROVIDER_PRESETS.gemini.visionModel,
      },
      setAi: (patch) => set((state) => ({ ai: { ...state.ai, ...patch } })),
      setProvider: (provider) =>
        set((state) => {
          const preset = PROVIDER_PRESETS[provider]
          return {
            ai: {
              ...state.ai,
              provider,
              baseUrl: preset.baseUrl,
              model: preset.model,
              visionModel: preset.visionModel,
            },
          }
        }),
      hasSeenWelcome: false,
      dismissWelcome: () => set({ hasSeenWelcome: true }),
    }),
    {
      name: 'rc-app-v1',
      version: 1,
      partialize: (state) => ({
        themeMode: state.themeMode,
        zoom: state.zoom,
        ai: state.ai,
        hasSeenWelcome: state.hasSeenWelcome,
      }),
    },
  ),
)

export function isAiConfigured(ai: AiSettings) {
  if (ai.provider === 'ollama') return Boolean(ai.model)
  return Boolean(ai.apiKey && ai.model && ai.baseUrl)
}
