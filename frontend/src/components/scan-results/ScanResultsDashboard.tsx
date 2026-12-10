import { motion } from "framer-motion"
import { X } from "lucide-react"
import { useState, useMemo } from "react"

import { resolveSecurityScore } from "../../lib/security-score"
import { getFileName, copyToClipboard } from "../../lib/utils"

import { DetectionCoverage } from "./DetectionCoverage"
import { EmptyState } from "./EmptyState"
import { FindingDetailsDrawer } from "./FindingDetailsDrawer"
import { FindingsExplorer } from "./FindingsExplorer"
import { ScannerExecutionTable, ScannerFailureWarning } from "./ScannerExecutionTable"
import { SecurityAnalytics } from "./SecurityAnalytics"
import { SecurityHero } from "./SecurityHero"
import { TopAffectedFiles } from "./TopAffectedFiles"


interface ScanResultData {
  id?: string
  ai_status?: "pending" | "queued" | "processing" | "completed" | "failed"
  completion_state?: "completed" | "partial" | "ai_enrichment_pending" | "ai_enrichment_running"
  security_grade_status?: "final" | "provisional"
  status?: string
  scan_id?: string
  overall_score?: number
  security_score?: number
  files_analyzed?: number
  directories_scanned?: number
  repository_size?: string
  branch?: string
  repository_url?: string
  repository_name?: string
  completed_at?: string
  analysis_duration_seconds?: number
  detected_technologies?: string[]
  technology_details?: { technology: string; files_count: number; findings_count: number; severity_counts: Record<string, number>; status: string }[]
  top_files?: { file_path: string; findings_count: number; actionable_count?: number; risk_weight?: number; line_numbers?: number[]; severities: Record<string, number> }[]
  findings?: any[]
  severity_counts?: Record<string, number>
  risk_distribution?: { critical: number; high: number; medium: number; low: number; info: number }
  category_scores?: { category: string; score: number; findings_count?: number; files_scanned?: number }[]
  commit_hash?: string
  scanner_executions?: any[]
  ai_suggestions_count?: number
  findings_count?: number
  scanners_used?: number
  rules_executed?: number
}

interface ScanResultsDashboardProps {
  result: ScanResultData
  repoName: string
  findings: any[]
  severityCounts: Record<string, number>
  priorityFixes: any[]
  isAiReady: boolean
  isAiPending: boolean
  aiSummary: string | null
  severityFilter: string
  sortBy: string
  expandedFinding: string | null
  searchQuery: string
  onSeverityFilterChange: (filter: string) => void
  onSortByChange: (sort: string) => void
  onExpandedFindingChange: (id: string | null) => void
  onSearchQueryChange: (query: string) => void
  onRescan: () => void
  onDownload: (format: "pdf" | "excel" | "json" | "sarif") => void
  onShare: () => void
  onFindFix: (findingId: string) => void
  onGenerateFix: (findingId: string) => void
  onCreatePR: (findingId: string) => void
  onRegeneratePatch?: (findingId: string) => void
  onBatchCreatePR?: (findingIds: string[]) => void
  hideHeaderActions?: boolean
  hideSummaryHero?: boolean
}

export function ScanResultsDashboard({
  result, repoName, findings,
  severityFilter, sortBy, expandedFinding, searchQuery,
  onSeverityFilterChange, onSortByChange, onExpandedFindingChange,
  onSearchQueryChange, onRescan, onCreatePR, onRegeneratePatch,
  hideSummaryHero = false,
}: ScanResultsDashboardProps) {
  const [drawerFindingId, setDrawerFindingId] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [sourceFilter, setSourceFilter] = useState('all')
  const [technologyFilter, setTechnologyFilter] = useState('all')
  const [filePathFilter, setFilePathFilter] = useState<string | null>(null)
  const isEmpty = findings.length === 0

  const scoreData = {
    security_score: result.security_score,
    overall_score: result.overall_score,
  }
  const resolvedScore = resolveSecurityScore(scoreData)?.value ?? 0

  const rawFindingsCount = useMemo(() => {
    if (!result.scanner_executions) {return undefined}
    const scannerFindings = result.scanner_executions.reduce((sum: number, e: any) => sum + (e.findings_count || 0), 0)
    return Math.max(scannerFindings, result.findings_count ?? 0)
  }, [result.scanner_executions, result.findings_count])

  const filesScanned = useMemo(() => {
    if (result.files_analyzed != null && result.files_analyzed > 0) {return result.files_analyzed}
    const uniqueFiles = new Set(findings.map(f => f.file_path).filter(Boolean))
    return uniqueFiles.size
  }, [result.files_analyzed, findings])

  const rulesExecuted = useMemo(() => {
    if (result.rules_executed != null && result.rules_executed > 0) {return result.rules_executed}
    return new Set(findings.map(f => f.rule_id).filter(Boolean)).size
  }, [result.rules_executed, findings])

  const topFiles = result.top_files || []

  const filteredByCategory = useMemo(() => {
    if (!categoryFilter) {return findings}
    const catKey = categoryFilter.toLowerCase()
    return findings.filter((f: any) => {
      const fc = (f.category ?? "").toLowerCase()
      const fp = (f.file_path ?? "").toLowerCase()
      if (catKey === "secrets") {return fc.includes("secret") || fc.includes("credential") || fc.includes("key") || fc.includes("token")}
      if (catKey === "sca") {return fc.includes("dependency") || fc.includes("sca") || fc.includes("package") || fc.includes("npm") || fc.includes("pip")}
      if (catKey === "container") {return fc.includes("container") || fc.includes("docker") || fp.includes("dockerfile")}
      if (catKey === "iac") {return fc.includes("iac") || fc.includes("terraform") || fc.includes("tf") || fp.endsWith(".tf")}
      if (catKey === "sast") {return fc.includes("sast") || fc.includes("code analysis") || fc.includes("static")}
      if (catKey === "cicd") {return fc.includes("ci") || fc.includes("cd") || fc.includes("cicd") || fp.includes(".github") || fp.includes("workflow")}
      if (catKey === "misconfig") {return fc.includes("misconfig") || fc.includes("misconfiguration") || fc.includes("hardening")}
      if (catKey === "license") {return fc.includes("license") || fc.includes("licensing") || fc.includes("compliance")}
      return true
    })
  }, [findings, categoryFilter])

  const drawerFinding = drawerFindingId
    ? findings.find(f => (f.id ?? f.rule_id) === drawerFindingId)
    : null

  const handleOpenDrawer = (id: string) => setDrawerFindingId(id)
  const handleCloseDrawer = () => setDrawerFindingId(null)

  const handleCopyFix = (code: string) => copyToClipboard(code)

  const handleDownloadPatch = (finding: any) => {
    if (!finding.fix_code) {return}
    const blob = new Blob([finding.fix_code], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `fix-${finding.rule_id}-${getFileName(finding.file_path) || "patch"}.patch`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleCreatePR = (finding: any) => onCreatePR(finding.id ?? finding.rule_id)
  const handleFileSelect = (filePath: string) => {
    setFilePathFilter(filePath)
    setTechnologyFilter('all')
    onSearchQueryChange('')
    document.getElementById("findings-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <div className="w-full">
      <div className="py-4 lg:py-6 space-y-4">

        {/* ===== SECTION 1: Repository Summary ===== */}
        {!hideSummaryHero && (
          <SecurityHero
            scoreData={scoreData}
            repoName={repoName}
            branch={result.branch}
            commitHash={result.commit_hash}
            completedAt={result.completed_at}
            status={result.completion_state || result.status}
            analysisDuration={result.analysis_duration_seconds}
          />
        )}

        {/* Empty State */}
        {isEmpty ? (
          <EmptyState
            score={resolvedScore}
            repoName={repoName}
            filesAnalyzed={filesScanned}
            rulesExecuted={rulesExecuted}
            onRescan={onRescan}
          />
        ) : (
          <>
            {result.scanner_executions && <ScannerFailureWarning executions={result.scanner_executions} />}
            {/* ===== SECTION 2: Technology Coverage ===== */}
            <DetectionCoverage
              scannerExecutions={result.scanner_executions}
              findings={findings}
              detectedTechnologies={result.detected_technologies}
              technologyDetails={result.technology_details}
              onTechnologySelect={(technology) => {
                const nextTechnology = technology || 'all'
                setTechnologyFilter((current) => current === nextTechnology ? 'all' : nextTechnology)
                setFilePathFilter(null)
                document.getElementById("findings-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }}
            />

            {/* ===== SECTION 3: Security analytics + affected files ===== */}
            <SecurityAnalytics
              findings={findings}
              scannerExecutions={result.scanner_executions}
              onSeveritySelect={(severity) => onSeverityFilterChange(severityFilter === severity ? 'all' : severity)}
            />
            <TopAffectedFiles topFiles={topFiles} onFileSelect={handleFileSelect} />

            {/* ===== SECTION 4: Security Findings ===== */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-5 rounded-full bg-indigo-500" />
                <h2 className="text-base font-bold text-white/80">Security Findings</h2>
                <span className="text-xs text-white/30">{findings.length} issue{findings.length !== 1 ? "s" : ""}</span>
              </div>

              {/* Findings Table */}
                <div id="findings-explorer">
                <FindingsExplorer
                findings={filteredByCategory}
                severityFilter={severityFilter}
                sortBy={sortBy}
                searchQuery={searchQuery}
                expandedFinding={expandedFinding}
                onSeverityFilterChange={onSeverityFilterChange}
                onSortByChange={onSortByChange}
                onSearchQueryChange={onSearchQueryChange}
                onExpandedFindingChange={onExpandedFindingChange}
                onFindingClick={handleOpenDrawer}
                rawFindingsCount={rawFindingsCount}
                sourceFilter={sourceFilter}
                onSourceFilterChange={setSourceFilter}
                technologyFilter={technologyFilter}
                onTechnologyFilterChange={(value) => {
                  setTechnologyFilter(value)
                  setFilePathFilter(null)
                }}
                filePathFilter={filePathFilter}
                onFilePathFilterChange={setFilePathFilter}
                />
                </div>
            </div>

            {/* Category filter indicator */}
            {categoryFilter && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2"
              >
                <span className="text-xs text-white/40">Filtered by category:</span>
                <button
                  onClick={() => setCategoryFilter(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-300 hover:bg-indigo-500/20 transition-colors"
                >
                  {categoryFilter}
                  <X className="w-3 h-3" />
                </button>
                <span className="text-xs text-white/20">{filteredByCategory.length} findings</span>
              </motion.div>
            )}

            {/* ===== SECTION 5: Scanner Health ===== */}
            {result.scanner_executions && result.scanner_executions.length > 0 && (
              <ScannerExecutionTable executions={result.scanner_executions} />
            )}

          </>
        )}
      </div>

      {/* Finding Details Drawer */}
      <FindingDetailsDrawer
        finding={drawerFinding}
        isOpen={!!drawerFinding}
        onClose={handleCloseDrawer}
        currentScore={resolvedScore}
        onCopyFix={handleCopyFix}
        onDownloadPatch={handleDownloadPatch}
        onCreatePR={handleCreatePR}
        onRegeneratePatch={onRegeneratePatch}
      />
    </div>
  )
}
