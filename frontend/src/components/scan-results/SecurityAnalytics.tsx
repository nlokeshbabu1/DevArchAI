import { motion, useReducedMotion } from "framer-motion"
import { AlertCircle, CheckCircle2, FileWarning, ScanLine } from "lucide-react"
import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell } from "recharts"

import { cn } from "../../lib/utils"
import type { ScannerExecution } from "../../types"

type Severity = "critical" | "high" | "medium" | "low" | "info"
const SEVERITIES: Severity[] = ["critical", "high", "medium", "low", "info"]
const COLORS: Record<Severity, string> = { critical: "#ef4444", high: "#f97316", medium: "#eab308", low: "#38bdf8", info: "#64748b" }

interface SecurityAnalyticsProps {
  findings: any[]
  scannerExecutions?: ScannerExecution[]
  onSeveritySelect: (severity: string) => void
}

function scannerStatus(status: string): { label: string; color: string } {
  if (status === "FAILED") {return { label: "Failed", color: "text-red-300" }}
  if (status === "SKIPPED_NOT_APPLICABLE") {return { label: "Not applicable", color: "text-amber-300" }}
  if (status === "COMPLETED_NO_FINDINGS") {return { label: "Clear", color: "text-emerald-300" }}
  if (["COMPLETED", "COMPLETED_WITH_FINDINGS"].includes(status)) {return { label: "Completed", color: "text-emerald-300" }}
  return { label: status.replace(/_/g, " ").toLowerCase(), color: "text-slate-300" }
}

export function SecurityAnalytics({ findings, scannerExecutions = [], onSeveritySelect }: SecurityAnalyticsProps) {
  const reduceMotion = useReducedMotion()
  const counts = SEVERITIES.reduce<Record<string, number>>((result, severity) => { result[severity] = findings.filter((finding) => String(finding.severity ?? "info").toLowerCase() === severity).length; return result }, {})
  const chartData = SEVERITIES.map((severity) => ({ name: severity, value: counts[severity], color: COLORS[severity] })).filter((entry) => entry.value > 0)
  const actionable = findings.filter((finding) => String(finding.severity ?? "info").toLowerCase() !== "info").length
  const scannerCounts = scannerExecutions.reduce<Record<string, number>>((result, execution) => { const key = scannerStatus(execution.status).label; result[key] = (result[key] ?? 0) + 1; return result }, {})

  return <section className="rounded-2xl border border-white/10 bg-[#0d1726] p-4 sm:p-5" aria-label="Security analytics">
    <div className="flex items-center gap-2 border-b border-white/[0.07] pb-4"><ScanLine className="h-4 w-4 text-indigo-300" /><div><h2 className="text-sm font-semibold text-slate-100">Security analytics</h2><p className="mt-1 text-xs text-slate-500">Actionable risk and scanner coverage from the same canonical result set.</p></div></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(230px,0.75fr)_minmax(260px,1fr)_minmax(230px,0.8fr)]">
      <div className="rounded-xl border border-white/[0.08] bg-[#101d30] p-4"><div className="flex items-center justify-between"><h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">Severity distribution</h3><AlertCircle className="h-4 w-4 text-slate-500" /></div><div className="relative mt-2 h-[180px]" role="img" aria-label={`${findings.length} unique findings by severity`}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={72} paddingAngle={3} stroke="none" isAnimationActive={!reduceMotion}>{chartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={{ background: "#0b1626", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 8, fontSize: 12 }} formatter={(value, name) => [String(value), String(name)]} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="font-mono text-2xl font-semibold text-slate-50">{findings.length}</span><span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">unique</span></div></div><div className="grid grid-cols-2 gap-2">{SEVERITIES.map((severity) => <button key={severity} type="button" onClick={() => onSeveritySelect(severity)} className="flex items-center justify-between rounded-md border border-white/[0.06] px-2 py-1.5 text-[10px] hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-300"><span className="flex items-center gap-1.5 capitalize text-slate-400"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: COLORS[severity] }} />{severity}</span><span className="font-mono text-slate-200">{counts[severity]}</span></button>)}</div></div>
      <div className="rounded-xl border border-white/[0.08] bg-[#101d30] p-4"><div className="flex items-center justify-between"><h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">Finding priorities</h3><FileWarning className="h-4 w-4 text-slate-500" /></div><div className="mt-5"><div className="flex items-end justify-between"><div><div className="font-mono text-3xl font-semibold text-slate-50">{actionable}</div><div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-slate-500">actionable findings</div></div><div className="text-right"><div className="font-mono text-xl text-slate-300">{counts.info}</div><div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">informational</div></div></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-white/[0.06]"><motion.div initial={{ width: 0 }} animate={{ width: `${findings.length ? actionable / findings.length * 100 : 0}%` }} transition={{ duration: reduceMotion ? 0 : 0.5 }} className="h-full rounded-full bg-gradient-to-r from-red-400 via-orange-400 to-yellow-300" /></div><p className="mt-3 text-xs leading-relaxed text-slate-500">Informational volume is separated so it cannot obscure remediation priorities.</p></div></div>
      <div className="rounded-xl border border-white/[0.08] bg-[#101d30] p-4"><div className="flex items-center justify-between"><h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">Scanner coverage</h3><CheckCircle2 className="h-4 w-4 text-slate-500" /></div><div className="mt-4 space-y-2">{scannerExecutions.length ? scannerExecutions.map((execution) => { const state = scannerStatus(execution.status); return <div key={execution.scanner_id} className="flex items-center justify-between gap-2 text-[11px]"><span className="min-w-0 truncate text-slate-400">{execution.scanner_name}</span><span className={cn("shrink-0", state.color)}>{state.label}</span></div> }) : <p className="text-xs text-slate-500">No scanner execution data.</p>}</div><div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-3">{Object.entries(scannerCounts).map(([label, value]) => <span key={label} className="rounded border border-white/[0.08] px-1.5 py-1 text-[9px] text-slate-400">{label}: {value}</span>)}</div></div>
    </div>
  </section>
}
