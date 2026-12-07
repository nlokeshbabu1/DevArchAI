import { motion } from "framer-motion"
import { GitBranch, Clock, CheckCircle2 } from "lucide-react"

import type { ScoreSource } from "../../lib/security-score"
import { formatDuration, getRelativeTime } from "../../lib/utils"

interface SecurityHeroProps {
  /** Canonical score fields from API */
  scoreData: ScoreSource
  repoName: string
  branch?: string
  commitHash?: string
  completedAt?: string
  status?: string
  analysisDuration?: number
}

export function SecurityHero({
  scoreData: _scoreData, repoName, branch, commitHash, completedAt,
  status, analysisDuration
}: SecurityHeroProps) {
  const isEnriching = status === "ai_enrichment_pending" || status === "ai_enrichment_running"
  const isPartial = status === "partial"
  const statusLabel = isEnriching
    ? "Static Scan Complete — Enriching with AI..."
    : status === "partial"
      ? "Static Scan Complete — Partial Results"
      : status === "completed"
        ? "Scan complete"
        : status || "Scan result"
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900/55 backdrop-blur-xl saturate-150 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
    >
      <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="relative z-10 p-4 lg:p-5">
        {/* Top row: repo identity + score */}
        <div className="flex items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 shrink-0">
              <GitBranch className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-white/90 truncate">{repoName}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-white/40">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
                    isEnriching || isPartial
                      ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                      : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  }`}>
                  <CheckCircle2 className="h-3 w-3" />
                  {statusLabel}
                </span>
                <span className="font-mono px-1.5 py-0.5 rounded border border-white/[0.08] bg-white/[0.04] text-indigo-300/80">
                  {branch || 'main'}
                </span>
                {commitHash && (
                  <span className="font-mono truncate max-w-[120px]" title={commitHash}>
                    {commitHash.slice(0, 7)}
                  </span>
                )}
                {completedAt && (
                  <span>{getRelativeTime(completedAt)}</span>
                )}
              </div>
            </div>
          </div>

          <div className="hidden sm:block text-right">
            <div className="text-[10px] uppercase tracking-[0.16em] text-white/30">Completed</div>
            <div className="mt-1 text-xs text-white/60">
              {completedAt ? new Date(completedAt).toLocaleString() : "—"}
            </div>
          </div>
        </div>

        {analysisDuration != null && (
          <div className="flex items-center gap-1 text-[11px] text-white/50">
            <Clock className="w-3 h-3 text-white/30" />
            {formatDuration(analysisDuration)} scan duration
          </div>
        )}
      </div>
    </motion.div>
  )
}
