import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  Activity, Box, ChevronDown, CircleDot, Cloud, Code2,
  FileCode2, GanttChartSquare, Globe2, Layers3, LockKeyhole, Package2,
  Server, ShieldCheck, TerminalSquare,
} from "lucide-react"
import { useMemo, useState, type ComponentType } from "react"
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts"

import { cn } from "../../lib/utils"
import type { ScannerExecution } from "../../types"

interface TechnologyDetail {
  technology: string
  files_count: number
  findings_count: number
  severity_counts: Record<string, number>
  status: string
}

interface DetectionCoverageProps {
  scannerExecutions?: ScannerExecution[]
  findings?: any[]
  detectedTechnologies?: string[]
  technologyDetails?: TechnologyDetail[]
  onTechnologySelect?: (technology: string) => void
}

type Icon = ComponentType<{ className?: string }>
type Severity = "critical" | "high" | "medium" | "low" | "info"
const SEVERITIES: Severity[] = ["critical", "high", "medium", "low", "info"]
const SEVERITY_HEX: Record<Severity, string> = { critical: "#ef4444", high: "#f97316", medium: "#eab308", low: "#38bdf8", info: "#64748b" }
const COMPLETED = new Set(["COMPLETED", "COMPLETED_WITH_FINDINGS", "COMPLETED_NO_FINDINGS"])

const TECHNOLOGY_META: Record<string, { label: string; icon: Icon; family: string; accent: string }> = {
  docker: { label: "Docker", icon: Box, family: "Container", accent: "#22d3ee" },
  docker_compose: { label: "Docker Compose", icon: Layers3, family: "Container", accent: "#22d3ee" },
  kubernetes: { label: "Kubernetes", icon: Server, family: "Orchestration", accent: "#60a5fa" },
  helm: { label: "Helm", icon: Package2, family: "Orchestration", accent: "#818cf8" },
  terraform: { label: "Terraform", icon: GanttChartSquare, family: "Infrastructure as Code", accent: "#a78bfa" },
  github_actions: { label: "GitHub Actions", icon: Globe2, family: "CI/CD", accent: "#c084fc" },
  gitlab_ci: { label: "GitLab CI", icon: Activity, family: "CI/CD", accent: "#fb923c" },
  jenkins: { label: "Jenkins", icon: TerminalSquare, family: "CI/CD", accent: "#f87171" },
  circleci: { label: "CircleCI", icon: CircleDot, family: "CI/CD", accent: "#22d3ee" },
  azure_devops: { label: "Azure DevOps", icon: Cloud, family: "CI/CD", accent: "#60a5fa" },
  ansible: { label: "Ansible", icon: Code2, family: "Configuration", accent: "#fb7185" },
  secrets: { label: "Secret Detection", icon: LockKeyhole, family: "Security", accent: "#fbbf24" },
  dependencies: { label: "Dependencies", icon: Package2, family: "Software Composition", accent: "#34d399" },
  aws: { label: "AWS", icon: Cloud, family: "Cloud", accent: "#f59e0b" },
  azure: { label: "Azure", icon: Cloud, family: "Cloud", accent: "#38bdf8" },
  gcp: { label: "GCP", icon: Cloud, family: "Cloud", accent: "#60a5fa" },
}

function normalize(value: string): string { return value.toLowerCase().replace(/[\s-]+/g, "_") }
function severityTotal(counts: Record<string, number>): number { return SEVERITIES.reduce((total, severity) => total + (counts[severity] ?? 0), 0) }
function findingTechnology(finding: any): string {
  const explicit = normalize(String(finding.technology ?? ""))
  if (explicit) {return explicit}
  const path = String(finding.file_path ?? "").toLowerCase()
  if (path.includes(".github/workflows")) {return "github_actions"}
  if (path.includes("dockerfile") || path.includes("docker-compose")) {return "docker"}
  if (path.endsWith(".tf") || path.includes("terraform")) {return "terraform"}
  if (path.includes("helm") || path.includes("chart.yaml") || path.includes("values.yaml")) {return "helm"}
  if (path.includes("kubernetes") || path.includes("k8s") || /\/(deployment|service|ingress|statefulset|daemonset|configmap|secret)s?\.(ya?ml)$/.test(path)) {return "kubernetes"}
  return ""
}
function scannerLabel(status: string): string {
  if (status === "COMPLETED_NO_FINDINGS") {return "Clear"}
  if (status === "COMPLETED" || status === "COMPLETED_WITH_FINDINGS") {return "Completed"}
  if (status === "SKIPPED_NOT_APPLICABLE") {return "Not applicable"}
  if (status === "UNAVAILABLE" || status === "DISABLED") {return "Unavailable"}
  if (status === "FAILED") {return "Failed"}
  return status.replace(/_/g, " ").toLowerCase()
}
function statusStyle(status: string): string {
  if (COMPLETED.has(status)) {return "text-emerald-300 bg-emerald-400/10 border-emerald-400/15"}
  if (status === "FAILED") {return "text-red-300 bg-red-400/10 border-red-400/15"}
  if (status === "SKIPPED_NOT_APPLICABLE") {return "text-amber-300 bg-amber-400/10 border-amber-400/15"}
  return "text-slate-300 bg-slate-400/10 border-slate-400/15"
}

function SeverityStrip({ counts }: { counts: Record<string, number> }) {
  const total = Math.max(severityTotal(counts), 1)
  return <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]" aria-label="Severity distribution">
    {SEVERITIES.map((severity) => {
      const value = counts[severity] ?? 0
      if (!value) {return null}
      return <motion.span key={severity} initial={{ width: 0 }} animate={{ width: `${(value / total) * 100}%` }} transition={{ duration: 0.45, ease: "easeOut" }} style={{ backgroundColor: SEVERITY_HEX[severity] }} title={`${severity}: ${value}`} />
    })}
  </div>
}

export function DetectionCoverage({ scannerExecutions = [], findings = [], detectedTechnologies = [], technologyDetails = [], onTechnologySelect }: DetectionCoverageProps) {
  const reduceMotion = useReducedMotion()
  const [expandedTech, setExpandedTech] = useState<string | null>(null)
  const cards = useMemo(() => {
    const detailMap = new Map(technologyDetails.map((detail) => [normalize(detail.technology), detail]))
    const keys = Array.from(new Set([...detectedTechnologies.map(normalize), ...technologyDetails.map((detail) => normalize(detail.technology))]))
    return keys.map((key) => {
      const detail = detailMap.get(key)
      const techFindings = findings.filter((finding) => findingTechnology(finding) === key)
      const counts = detail?.severity_counts ?? techFindings.reduce<Record<string, number>>((result, finding) => {
        const severity = String(finding.severity ?? "info").toLowerCase()
        result[severity] = (result[severity] ?? 0) + 1
        return result
      }, {})
      const scanners = scannerExecutions.filter((execution) => {
        const scanner = execution.scanner_id.toLowerCase()
        if (key === "docker" || key === "docker_compose") {return ["hadolint", "trivy_filesystem", "trivy", "checkov"].includes(scanner)}
        if (key === "kubernetes" || key === "helm") {return ["kube_score", "trivy_config", "checkov"].includes(scanner)}
        if (key === "terraform") {return ["tfsec", "checkov", "trivy_config"].includes(scanner)}
        if (key.includes("actions") || key.includes("jenkins") || key.includes("ci")) {return scanner === "gitleaks"}
        if (key === "dependencies") {return ["npm_audit", "pip_audit", "govulncheck", "dependency_check"].includes(scanner)}
        return false
      })
      const meta = TECHNOLOGY_META[key] ?? { label: key.replace(/_/g, " "), icon: ShieldCheck, family: "Detected capability", accent: "#94a3b8" }
      return { key, detail, findings: techFindings, counts, scanners, files: detail?.files_count ?? new Set(techFindings.map((finding) => finding.file_path).filter(Boolean)).size, findingCount: detail?.findings_count ?? techFindings.length, status: detail?.status ?? (techFindings.length ? "DETECTED" : "CLEAN"), ...meta }
    }).filter((card) => card.findingCount > 0 || card.files > 0 || card.scanners.length > 0)
  }, [detectedTechnologies, findings, scannerExecutions, technologyDetails])
  const selected = cards.find((card) => card.key === expandedTech)
  const chartData = cards.map((card) => ({ name: card.label, technology: card.key, findings: card.findingCount, fill: card.accent }))
  const totalUniqueFindings = findings.length

  if (!cards.length) {
    return <section className="rounded-2xl border border-white/10 bg-[#0d1726] p-5" aria-label="Technology Coverage"><div className="flex items-center gap-2 text-slate-200"><Layers3 className="h-4 w-4 text-cyan-300" /><h2 className="text-sm font-semibold">Technology Coverage</h2></div><p className="mt-3 text-sm text-slate-400">No detected technologies were returned for this scan.</p></section>
  }

  return <section className="rounded-2xl border border-white/10 bg-[#0d1726] p-4 shadow-[0_18px_60px_rgba(2,8,23,0.24)] sm:p-5" aria-label="Technology Coverage">
    <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 text-slate-100"><Layers3 className="h-4 w-4 text-cyan-300" /><h2 className="text-sm font-semibold tracking-wide">Technology Coverage</h2></div><p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">Detected capabilities, scanner reach, and risk concentration for this repository.</p></div><div className="flex items-center gap-2 text-[11px] text-slate-400"><span className="font-mono text-slate-200">{cards.length}</span> detected <span className="text-slate-600">·</span> <span className="font-mono text-slate-200">{totalUniqueFindings}</span> unique findings</div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card, index) => { const TechIcon = card.icon; const isSelected = expandedTech === card.key; const completed = card.scanners.filter((scanner) => COMPLETED.has(scanner.status)).length; const failed = card.scanners.filter((scanner) => scanner.status === "FAILED").length; return <motion.button type="button" key={card.key} initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : index * 0.045 }} onClick={() => { setExpandedTech(isSelected ? null : card.key); onTechnologySelect?.(isSelected ? "" : card.key) }} className={cn("group min-h-[174px] rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70", isSelected ? "border-cyan-300/45 bg-cyan-300/[0.07]" : "border-white/[0.09] bg-[#111f32] hover:border-white/20 hover:bg-[#14263d]")} aria-expanded={isSelected} aria-label={`${card.label} technology details`}>
        <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/15" style={{ color: card.accent }}><TechIcon className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-100">{card.label}</span><span className="mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-slate-500">{card.family}</span></span></div><ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-500 transition-transform", isSelected && "rotate-180 text-cyan-300")} /></div>
        <div className="mt-4 flex items-end justify-between gap-3"><div><span className="block font-mono text-2xl font-semibold tracking-tight text-slate-50">{card.findingCount}</span><span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">unique findings</span></div><span className={cn("rounded-md border px-2 py-1 text-[10px] font-medium", statusStyle(card.status))}>{card.status === "DETECTED" ? "Detected" : card.status.replace(/_/g, " ")}</span></div>
        <div className="mt-4"><SeverityStrip counts={card.counts} /><div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[9px] text-slate-400">{SEVERITIES.map((severity) => (card.counts[severity] ?? 0) > 0 ? <span key={severity} className="capitalize">{card.counts[severity]} {severity}</span> : null)}{card.findingCount === 0 && <span className="text-emerald-300/80">No security issues</span>}</div><div className="mt-2 flex items-center justify-between text-[10px] text-slate-500"><span>{card.files} associated file{card.files === 1 ? "" : "s"}</span><span>{card.scanners.length ? `${completed}/${card.scanners.length} scanners complete${failed ? ` · ${failed} failed` : ""}` : "Scanner coverage unavailable"}</span></div></div>
      </motion.button> })}
    </div>
    <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)]">
      <div className="rounded-xl border border-white/[0.08] bg-[#101d30] p-4"><div className="mb-3 flex items-center justify-between"><div><h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">Findings by technology</h3><p className="mt-1 text-[11px] text-slate-500">Unique canonical findings; technology totals may overlap when associations are multi-valued.</p></div><Activity className="h-4 w-4 text-slate-500" /></div><div className="h-[220px]" role="img" aria-label="Horizontal bar chart showing findings by technology"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 34, left: 8, bottom: 4 }} barCategoryGap="28%"><CartesianGrid horizontal={false} stroke="rgba(148,163,184,0.10)" /><XAxis type="number" allowDecimals={false} hide /><YAxis type="category" dataKey="name" width={110} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: "rgba(148,163,184,0.06)" }} contentStyle={{ background: "#0b1626", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 8, color: "#e2e8f0", fontSize: 12 }} formatter={(value) => [`${String(value)} findings`, "Unique"]} /><Bar dataKey="findings" radius={[0, 4, 4, 0]} onClick={(entry) => { if (entry?.technology) { onTechnologySelect?.(entry.technology); setExpandedTech(entry.technology) } }} cursor="pointer">{chartData.map((entry) => <Cell key={entry.technology} fill={entry.fill} fillOpacity={expandedTech && expandedTech !== entry.technology ? 0.35 : 0.9} />)}<LabelList dataKey="findings" position="right" fill="#cbd5e1" fontSize={11} /></Bar></BarChart></ResponsiveContainer></div></div>
      <AnimatePresence initial={false} mode="wait">{selected ? <motion.div key={selected.key} initial={{ opacity: 0, height: reduceMotion ? "auto" : 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: reduceMotion ? "auto" : 0 }} className="overflow-hidden rounded-xl border border-cyan-300/20 bg-[#101d30] p-4" aria-live="polite"><div className="flex items-center justify-between gap-3"><div><h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-200">{selected.label} detail</h3><p className="mt-1 text-[11px] text-slate-500">The selection also filters Findings Explorer.</p></div><FileCode2 className="h-4 w-4 text-cyan-300" /></div><div className="mt-4 grid grid-cols-2 gap-2 text-[11px]"><div className="rounded-lg border border-white/[0.07] bg-black/10 p-2.5"><span className="block text-slate-500">Files</span><span className="mt-1 block font-mono text-slate-100">{selected.files}</span></div><div className="rounded-lg border border-white/[0.07] bg-black/10 p-2.5"><span className="block text-slate-500">Findings</span><span className="mt-1 block font-mono text-slate-100">{selected.findingCount}</span></div></div><div className="mt-4 space-y-2"><div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Severity</div>{SEVERITIES.map((severity) => <div key={severity} className="flex items-center gap-2 text-[11px]"><span className="w-16 capitalize text-slate-400">{severity}</span><div className="h-1.5 flex-1 rounded-full bg-white/[0.06]"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, ((selected.counts[severity] ?? 0) / Math.max(selected.findingCount, 1)) * 100)}%` }} className="h-full rounded-full" style={{ backgroundColor: SEVERITY_HEX[severity] }} /></div><span className="w-5 text-right font-mono text-slate-300">{selected.counts[severity] ?? 0}</span></div>)}</div><div className="mt-4 space-y-2"><div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Scanner coverage</div>{selected.scanners.length ? selected.scanners.map((scanner) => <div key={scanner.scanner_id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-black/10 px-2.5 py-2"><span className="flex min-w-0 items-center gap-2 text-[11px] text-slate-300"><span className={cn("h-1.5 w-1.5 rounded-full", scanner.status === "FAILED" ? "bg-red-400" : COMPLETED.has(scanner.status) ? "bg-emerald-400" : "bg-amber-400")} />{scanner.scanner_name}</span><span className={cn("rounded border px-1.5 py-0.5 text-[9px]", statusStyle(scanner.status))}>{scannerLabel(scanner.status)}</span></div>) : <p className="text-[11px] text-slate-500">No scanner execution record was returned.</p>}</div></motion.div> : <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-[#101d30] p-6 text-center"><div><ShieldCheck className="mx-auto h-6 w-6 text-slate-600" /><p className="mt-3 text-xs font-medium text-slate-400">Select a technology to inspect coverage</p><p className="mt-1 text-[11px] text-slate-600">Choose a tile to expand its scanner detail.</p></div></div>}</AnimatePresence>
    </div>
  </section>
}
