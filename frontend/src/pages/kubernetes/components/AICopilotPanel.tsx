import { motion } from 'framer-motion'
import {
  Brain, ChevronDown, ChevronRight, Loader2, MessageSquare, Search,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { kubernetesApi, type ClusterAIJob } from '@/api/endpoints/kubernetes'
import { cn } from '@/lib/utils'

const RUNNING = new Set(['queued', 'running', 'collecting', 'checking_cache', 'rag_retrieving', 'mcp_retrieving', 'generating'])

function troubleshootEvidenceLists(evidence: unknown): {
  events: Record<string, unknown>[]
  logExcerpts: Record<string, unknown>[]
} {
  if (!evidence || typeof evidence !== 'object') {
    return { events: [], logExcerpts: [] }
  }
  const payload = evidence as { events?: unknown; log_excerpts?: unknown }
  return {
    events: Array.isArray(payload.events) ? (payload.events as Record<string, unknown>[]) : [],
    logExcerpts: Array.isArray(payload.log_excerpts) ? (payload.log_excerpts as Record<string, unknown>[]) : [],
  }
}

interface Props {
  connectionId: string
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = score >= 75 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{score}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

function SeveritySection({
  title,
  items,
  color,
}: {
  title: string
  items: Record<string, unknown>[]
  color: string
}) {
  const [open, setOpen] = useState(items.length > 0 && items.length <= 3)
  if (items.length === 0) {return null}
  return (
    <div className="border border-white/10 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full px-3 py-2 text-left text-sm hover:bg-white/5"
      >
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <span className={cn('font-medium', color)}>{title}</span>
        <span className="text-xs text-muted-foreground ml-auto">{items.length}</span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          {items.map((item, i) => (
            <div key={i} className="rounded-lg border border-white/10 p-3 text-xs space-y-1.5">
              <div className="font-semibold">{String(item.title || item.finding || item.issue)}</div>
              {item.affected_resource != null ? (
                <div className="text-muted-foreground font-mono">
                  {String(item.namespace)}{item.namespace ? '/' : ''}{String(item.affected_resource)}
                </div>
              ) : null}
              {item.explanation != null ? <div>{String(item.explanation)}</div> : null}
              {item.recommended_action != null ? (
                <div className="text-emerald-400/80">→ {String(item.recommended_action)}</div>
              ) : null}
              <div className="flex gap-3 text-muted-foreground">
                {item.confidence != null ? <span>Confidence: {String(item.confidence)}</span> : null}
                {item.source != null ? <span>Source: {String(item.source)}</span> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ResourceTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows.length) {return <p className="text-xs text-muted-foreground">No matching resources.</p>}
  const keys = Object.keys(rows[0]).slice(0, 6)
  return (
    <div className="overflow-x-auto rounded-lg border border-white/10">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-white/10 text-muted-foreground">
            {keys.map((k) => (
              <th key={k} className="px-2 py-1.5 text-left font-medium capitalize">{k.replace(/_/g, ' ')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 25).map((row, i) => (
            <tr key={i} className="border-b border-white/5 last:border-0">
              {keys.map((k) => (
                <td key={k} className="px-2 py-1.5 font-mono">{String(row[k] ?? '—')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function AICopilotPanel({ connectionId }: Props) {
  const [aiJob, setAiJob] = useState<ClusterAIJob | null>(null)
  const [copilotJob, setCopilotJob] = useState<ClusterAIJob | null>(null)
  const [loading, setLoading] = useState(false)
  const [investigating, setInvestigating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [lastQuestion, setLastQuestion] = useState('')
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startPolling = useCallback((jobId: string, isTroubleshoot: boolean) => {
    if (pollRef.current) {clearInterval(pollRef.current)}
    pollRef.current = setInterval(async () => {
      try {
        const updated = await kubernetesApi.getAiAnalysis(connectionId, jobId)
        if (isTroubleshoot) {
          setAiJob(updated)
        } else {
          setCopilotJob(updated)
          setAiJob(updated)
        }
        if (updated.status === 'completed' || updated.status === 'failed') {
          if (pollRef.current) {clearInterval(pollRef.current)}
          pollRef.current = null
          setLoading(false)
          setInvestigating(false)
        }
      } catch {
        if (pollRef.current) {clearInterval(pollRef.current)}
        pollRef.current = null
        setLoading(false)
        setInvestigating(false)
      }
    }, 2500)
  }, [connectionId])

  useEffect(() => {
    kubernetesApi.getAiAnalysisLatest(connectionId).then((job) => {
      if (!job) {return}
      if (job.analysis_type === 'troubleshoot') {
        setAiJob(job)
        if (job.result?.question) {setLastQuestion(String(job.result.question))}
      } else {
        setCopilotJob(job)
        setAiJob(null)
      }
      if (RUNNING.has(job.status)) {
        setLoading(true)
        setInvestigating(job.analysis_type === 'troubleshoot')
        startPolling(job.id, job.analysis_type === 'troubleshoot')
      }
    }).catch(() => {})
    return () => {
      if (pollRef.current) {clearInterval(pollRef.current)}
    }
  }, [connectionId, startPolling])

  const handleCopilot = async () => {
    setLoading(true)
    setError(null)
    try {
      const job = await kubernetesApi.startAiAnalysis(connectionId, { analysis_type: 'copilot' })
      setCopilotJob(job)
      setAiJob(null)
      startPolling(job.id, false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start analysis')
      setLoading(false)
    }
  }

  const handleInvestigate = async () => {
    const q = question.trim()
    if (!q) {return}
    setInvestigating(true)
    setLoading(true)
    setError(null)
    setLastQuestion(q)
    try {
      const job = await kubernetesApi.startAiAnalysis(connectionId, { question: q, analysis_type: 'troubleshoot' })
      setAiJob(job)
      startPolling(job.id, true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Investigation failed')
      setLoading(false)
      setInvestigating(false)
    }
  }

  const troubleshootResult = aiJob?.analysis_type === 'troubleshoot' ? aiJob.result : null
  const copilotResult = copilotJob?.result
  const healthScores = copilotResult?.health_scores as Record<string, number> | undefined
  const bySeverity = copilotResult?.findings_by_severity as Record<string, Record<string, unknown>[]> | undefined
  const affected = (troubleshootResult?.affected_resources as Record<string, unknown>[]) || []
  const troubleshootEvidence = troubleshootEvidenceLists(troubleshootResult?.evidence)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleCopilot}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          {loading && !investigating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
          Run Copilot Analysis
        </button>
        {loading && (
          <span className="text-xs text-muted-foreground">
            {investigating ? 'Investigating cluster…' : (aiJob?.status?.replace(/_/g, ' ') || 'Starting...')}
          </span>
        )}
      </div>

      <div className="rounded-xl border border-cyan-500/20 bg-card/60 p-4 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-cyan-300" />
          Troubleshooting Agent
        </h3>
        <p className="text-xs text-muted-foreground">
          Ask about live pods, services, namespaces, events, or failing workloads. Answers use fresh cluster data, not security scan cache.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="How many pods are running in the default namespace?"
            className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-primary/50"
          />
          <button
            type="button"
            onClick={handleInvestigate}
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-500/30 text-sm hover:bg-cyan-500/10 disabled:opacity-50"
          >
            {investigating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Investigate
          </button>
        </div>
        {lastQuestion && (
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground/80">Question:</span> {lastQuestion}
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {troubleshootResult && aiJob?.status === 'completed' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-cyan-200">Investigation answer</h3>
            <div className="flex gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
              <span>Live snapshot</span>
              {troubleshootResult.data_freshness != null ? (
                <span>{String(troubleshootResult.data_freshness)}</span>
              ) : null}
            </div>
          </div>
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {String(troubleshootResult.answer ?? '').replace(/\*\*/g, '')}
          </div>
          {troubleshootResult.data_source === 'live_api' ? (
            <p className="text-[10px] uppercase text-cyan-300/80">Includes live events and log tail</p>
          ) : null}
          {troubleshootResult.resource_summary != null ? (
            <div>
              <h4 className="text-xs font-medium text-muted-foreground mb-1">Live cluster summary</h4>
              <pre className="text-[11px] rounded-lg bg-black/30 p-2 overflow-x-auto font-mono">
                {JSON.stringify(troubleshootResult.resource_summary, null, 2)}
              </pre>
            </div>
          ) : null}
          {affected.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Affected resources</h4>
              <ResourceTable rows={affected} />
            </div>
          )}
          {troubleshootEvidence.events.length > 0 || troubleshootEvidence.logExcerpts.length > 0 ? (
            <div className="space-y-2 text-xs">
              {troubleshootEvidence.events.length > 0 ? (
                <div>
                  <h4 className="font-medium text-muted-foreground mb-1">Evidence — events</h4>
                  <ul className="space-y-1 font-mono text-[11px]">
                    {troubleshootEvidence.events.slice(0, 8).map((ev, i) => (
                      <li key={i} className="rounded bg-black/30 px-2 py-1">
                        <span className="text-amber-300">{String(ev.reason)}</span>{' '}
                        {String(ev.message ?? '')}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {troubleshootEvidence.logExcerpts.length > 0 ? (
                <div>
                  <h4 className="font-medium text-muted-foreground mb-1">Evidence — log tail</h4>
                  {troubleshootEvidence.logExcerpts.map((log, i) => (
                    <pre key={i} className="max-h-40 overflow-auto rounded bg-black/40 p-2 font-mono text-[10px]">
                      {((log.lines as string[]) || []).join('\n')}
                    </pre>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {(troubleshootResult.tool_errors as string[] | undefined)?.length ? (
            <p className="text-xs text-amber-400">
              {(troubleshootResult.tool_errors as string[]).join(' ')}
            </p>
          ) : null}
          {troubleshootResult.recommended_remediation != null ? (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs">
              <h4 className="font-medium text-amber-200 mb-1">Recommended fix (read-only — approval required to apply)</h4>
              <pre className="font-mono whitespace-pre-wrap">{JSON.stringify(troubleshootResult.recommended_remediation, null, 2)}</pre>
            </div>
          ) : null}
        </motion.div>
      )}

      {healthScores && copilotJob?.status === 'completed' ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-white/10 bg-card/60 p-4"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Cluster Health (Copilot)</h3>
            <div className="text-2xl font-bold">{healthScores.overall}<span className="text-sm text-muted-foreground">/100</span></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ScoreBar label="Reliability" score={healthScores.reliability} />
            <ScoreBar label="Security" score={healthScores.security} />
            <ScoreBar label="Configuration" score={healthScores.configuration} />
            <ScoreBar label="Upgrade Readiness" score={healthScores.upgrade_readiness} />
          </div>
        </motion.div>
      ) : null}

      {bySeverity && copilotJob?.status === 'completed' ? (
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-muted-foreground">Copilot security recommendations (deduplicated)</h3>
          <SeveritySection title="Critical" items={bySeverity.critical || []} color="text-red-400" />
          <SeveritySection title="High" items={bySeverity.high || []} color="text-orange-400" />
          <SeveritySection title="Medium" items={bySeverity.medium || []} color="text-amber-400" />
          <SeveritySection title="Informational" items={bySeverity.informational || []} color="text-muted-foreground" />
        </div>
      ) : null}

      {copilotJob?.status === 'failed' && (
        <div className="space-y-2">
          <p className="text-sm text-red-400">{copilotJob.error_message || 'Analysis failed'}</p>
          <button type="button" onClick={handleCopilot} className="text-xs text-primary hover:underline">Retry</button>
        </div>
      )}

      {aiJob?.status === 'failed' && aiJob.analysis_type === 'troubleshoot' && (
        <p className="text-sm text-red-400">{aiJob.error_message || 'Investigation failed'}</p>
      )}

      {!copilotJob && !aiJob && !loading && (
        <p className="text-sm text-muted-foreground">
          Run Copilot for security posture recommendations, or ask the Troubleshooting Agent a cluster operations question.
        </p>
      )}
    </div>
  )
}