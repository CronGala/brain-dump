export type BrainDumpQuestion = {
  question: string
  options: string[]
}

export type BrainDumpLabels = {
  title: string
  sorting: string
  holding: string
  busy: string
  empty: string
  nothing: string
  send: string
  original: string
  edit: string
  editOriginal: string
  cancel: string
  retry: string
  own: string
  save: string
  willSend: string
  yourWords: string
  proposal: string
  editing: string
  failedApi: string
  failedUnusable: string
}

export type BrainDumpDraft = {
  clean: string
  questions: BrainDumpQuestion[]
  labels: BrainDumpLabels
}

declare module 'claude-code' {
  interface PluginState {
    'brain-dump': {
      run: number
      phase: 'idle' | 'sorting' | 'ready' | 'failed' | 'editing'
      original: string
      draft: BrainDumpDraft | null
      reason: 'api' | 'unusable'
      editing: 'proposal' | 'original'
      picks: string[]
      typed: string[]
    }
  }
}
