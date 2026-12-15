/**
 * Client for the FastAPI backend in main.py.
 * Only these endpoints exist (see GET /api/v1/info):
 *   POST /api/v1/design-brief    -> DesignBriefResponse
 *   POST /api/v1/check-selection -> SelectionCheckResponse
 *   GET  /health
 * Types below mirror the Pydantic models field for field.
 */

export interface ExplicitSuggested { explicit: string[]; suggested: string[] }
export interface ColorRuleModel {
  label: string
  kind: 'shade' | 'family' | 'family_attribute' | 'attribute' | 'families'
  family: string | null
  families: string[]
  shade: string | null
  undertone: string | null
  depth: string | null
  vivid: boolean | null
  pastel: boolean | null
  scope: string | null
  exceptions: string[]
}
export interface Conflict { description: string; involved: string[]; resolution: string; held_items: string[]; kind: string }
export interface FollowUpQuestion { question: string; topic: string; reason: string; priority: number }

export interface DesignBrief {
  request: string
  room: string | null
  style: { primary: string | null; basis: 'explicit' | 'inferred' | 'insufficient'; secondary: string[]; qualifiers: string[]; notes: string }
  colors_to_use: ExplicitSuggested
  colors_to_avoid: { explicit: string[]; inferred: string[]; rules: ColorRuleModel[]; related_not_blocked: string[] }
  furniture: { explicit: string[]; restrictions: string[]; suggested: string[] }
  atmosphere_mood: { explicit: string[]; inferred: string[] }
  layout_space: ExplicitSuggested
  additional_requirements: {
    budget: string | null; materials: string[]; material_restrictions: string[]; household: string[]
    accessibility: string[]; lighting: string[]; maintenance: string[]; other: string[]; suggested: string[]
  }
  materials_and_finishes: {
    preferred_materials: string[]; prohibited_materials: string[]
    preferred_finishes: string[]; prohibited_finishes: string[]; suggested: string[]
  }
  missing_information: string[]
  potential_conflicts: Conflict[]
  follow_up_questions: FollowUpQuestion[]
  summary: string
}

export interface DesignBriefResponse {
  brief: DesignBrief
  validation: { passed: boolean; issues_fixed: Array<{ kind: string; detail: string }>; prohibited_terms_checked: number }
  engine: 'deterministic' | 'deterministic+llm'
  llm_note: string | null
  llm_rejected_items: Array<{ item: string; field: string; reason: string }>
  processing_time_ms: number
}

export interface SelectionCheckResult { item: string; allowed: boolean; restriction: string | null }
export interface SelectionCheckResponse { results: SelectionCheckResult[]; restrictions: string[] }

export class ApiError extends Error {
  constructor(message: string, readonly status: number | null) {
    super(message)
  }
}

/** Same origin by default (FastAPI serves the built site; Vite proxies in development). */
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? ''
/** A separately hosted backend (free tiers sleep when idle) gets longer timeouts and visitor-facing wording. */
const HOSTED = API_BASE !== ''
const UNREACHABLE = HOSTED
  ? 'The design engine is waking up or unavailable. Please try again in a moment.'
  : 'The design engine is not reachable. Start the backend with "python main.py" and try again.'

/** Ping /health once so a sleeping backend starts up while the visitor watches the intro. */
export function wakeBackend(): void {
  if (!HOSTED) return
  fetch(`${API_BASE}/health`, { method: 'GET', cache: 'no-store' }).catch(() => undefined)
}

async function post<T>(path: string, body: unknown, timeoutMs = HOSTED ? 75000 : 20000): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === 'AbortError'
    throw new ApiError(aborted ? 'The design engine took too long to answer. Please try again.' : UNREACHABLE, null)
  } finally {
    window.clearTimeout(timer)
  }
  if (!response.ok) {
    if ([502, 503, 504].includes(response.status)) {
      throw new ApiError(UNREACHABLE, response.status)
    }
    if (response.status === 429) {
      throw new ApiError('Too many requests right now. Please wait a minute and try again.', 429)
    }
    let detail = `The design engine returned an error (${response.status}).`
    try {
      const data = await response.json()
      if (response.status === 422 && Array.isArray(data?.details)) {
        detail = data.details.map((d: { message: string }) => d.message.replace(/^Value error, /, '')).join(' ')
      }
    } catch {
      /* body was not JSON; keep the generic message */
    }
    throw new ApiError(detail, response.status)
  }
  return (await response.json()) as T
}

export const generateBrief = (request: string) =>
  post<DesignBriefResponse>('/api/v1/design-brief', { request })

export const checkSelection = (request: string, items: string[]) =>
  post<SelectionCheckResponse>('/api/v1/check-selection', { request, items }, HOSTED ? 45000 : 10000)
