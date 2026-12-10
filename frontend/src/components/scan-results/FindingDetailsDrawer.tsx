import { motion, AnimatePresence } from "framer-motion"
import {
  X, AlertTriangle, Sparkles, Shield,
  Copy, Check, Download, GitPullRequest,
  TrendingUp, Clock, Target,
  FileCode, BookOpen, ExternalLink, MessageSquare,
  HelpCircle, GitBranch, BadgeCheck, ScanSearch,
  Zap, Search, GitMerge, Bug, Package2
} from "lucide-react"
import { useState } from "react"

import { formatRuleIdentifier, resolveRuleDocumentationUrl } from "../../lib/rule-documentation"
import { cn, getSeverityColor, sanitizePath, copyToClipboard, parseScannerSources } from "../../lib/utils"
import { Finding } from "../../types"
import { DiffViewer } from "../DiffViewer"
import { AISourceBadge } from "../ui/AISourceBadge"
import { AISources } from "../ui/AISources"
import { FocusTrap } from "../ui/focus-trap"
import { Button } from "../ui-animated"

interface FindingDetailsDrawerProps {
  finding: Finding | null
  isOpen: boolean
  onClose: () => void
  currentScore: number
  onCopyFix: (code: string) => void
  onDownloadPatch: (finding: Finding) => void
  onCreatePR: (finding: Finding) => void
  onRegeneratePatch?: (findingId: string) => void
}

interface PRConfirmation {
  show: boolean
  affectedFiles: number
  scoreImprovement: number
}

const computePredictedScore = (currentScore: number, finding: Finding): number =>
  finding.predicted_score_after_fix ?? currentScore

const severityBorderColors: Record<string, string> = {
  critical: "border-l-red-500",
  high: "border-l-orange-500",
  medium: "border-l-yellow-500",
  low: "border-l-blue-500",
  info: "border-l-gray-500",
}

function analysisStatusLabel(finding: Finding): string {
  if (finding.analysis_status === "completed") {
    return finding.ai_generated ? "AI analysis completed" : "Rule-based guidance completed"
  }
  if (finding.analysis_status === "provider_unavailable") {return "Analysis unavailable"}
  if (finding.analysis_status === "not_supported") {return "Analysis not supported"}
  return "Analysis pending"
}

export function FindingDetailsDrawer({
  finding, isOpen, onClose, currentScore,
  onCopyFix, onDownloadPatch, onCreatePR, onRegeneratePatch
}: FindingDetailsDrawerProps) {
  const [copied, setCopied] = useState(false)
  const [prConfirm, setPrConfirm] = useState<PRConfirmation | null>(null)

  if (!finding) {return null}

  const severityColor = getSeverityColor(finding.severity)
  const riskReduction = finding.risk_reduction_score
  const predictedScore = computePredictedScore(currentScore, finding)
  const improvement = predictedScore - currentScore
  const hasSecurityProjection = finding.predicted_score_after_fix != null
  const repoPath = sanitizePath(finding.file_path)
  const severityBorder = severityBorderColors[finding.severity] || "border-l-gray-500"
  const formattedRuleId = formatRuleIdentifier(finding.rule_id)
  const documentationUrl = resolveRuleDocumentationUrl(finding)

  const handleCopy = async () => {
    if (!finding.fix_code) {return}
    await copyToClipboard(finding.fix_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    onCopyFix(finding.fix_code)
  }

  const handleCreatePR = () => {
    setPrConfirm({
      show: true,
      affectedFiles: 1,
      scoreImprovement: improvement,
    })
  }

  const confirmPR = () => {
    setPrConfirm(null)
    onCreatePR(finding)
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            />

            <FocusTrap active onClose={onClose}>
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-2xl border-l border-white/15 bg-slate-900/55 backdrop-blur-xl saturate-150 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)] overflow-hidden flex flex-col"
                aria-label="Finding details"
              >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={cn(
                    "px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider",
                    severityColor.bg, severityColor.text
                  )}>
                    {finding.severity}
                  </span>
                  <span className="text-xs text-white/40 font-mono truncate" title={finding.rule_id}>{formattedRuleId}</span>
                  {finding.confidence != null && (
                    <span className={cn(
                      "text-[10px] font-medium px-1.5 py-0.5 rounded",
                      finding.confidence >= 0.8 ? "bg-emerald-500/10 text-emerald-400" :
                      finding.confidence >= 0.5 ? "bg-yellow-500/10 text-yellow-400" :
                      "bg-gray-500/10 text-gray-400"
                    )}>
                      {(finding.confidence * 100).toFixed(0)}% confidence
                    </span>
                  )}
                </div>
                <button onClick={onClose} className="text-white/30 hover:text-white/60 transition-colors flex-shrink-0" aria-label="Close finding details">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-6 space-y-5">

                  {/* 1. Finding Metadata */}
                  <div>
                    <h2 className="text-base font-semibold text-white/90">
                      {finding.summary || finding.message || finding.rule_name}
                    </h2>
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Severity</div>
                        <div className={cn("text-xs font-semibold uppercase", severityColor.text)}>{finding.severity}</div>
                      </div>
                      <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Detection source</div>
                        <div className="text-xs font-medium text-white/70 truncate">
                          {finding.scanner_name || (finding.detection_source === "devarchai_scanner" ? "DevArchAI scanner" : "DevArchAI rules")}
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Rule ID</div>
                        <div className="text-xs font-medium text-white/70 font-mono truncate">{finding.scanner_rule_id || finding.rule_id}</div>
                      </div>
                      <div className="rounded-lg border border-indigo-500/10 bg-indigo-500/5 p-2.5">
                        <div className="text-[10px] text-indigo-300/50 uppercase tracking-wider mb-1">DevArchAI analysis</div>
                        <div className="text-xs font-medium text-indigo-200/80">
                          {analysisStatusLabel(finding)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">File</div>
                        <div className="text-xs font-medium text-white/70 font-mono truncate" title={repoPath}>
                          {repoPath || "—"}
                        </div>
                      </div>
                      {finding.line_number && (
                        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                          <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Line</div>
                          <div className="text-xs font-medium text-white/70 font-mono">{finding.line_number}</div>
                        </div>
                      )}
                      {finding.cve && (
                        <div className="rounded-lg border border-red-500/10 bg-red-500/5 p-2.5">
                          <div className="text-[10px] text-red-300/50 uppercase tracking-wider mb-1">CVE</div>
                          <div className="text-xs font-medium text-red-300 font-mono truncate">{finding.cve}</div>
                        </div>
                      )}
                      {finding.cwe && (
                        <div className="rounded-lg border border-orange-500/10 bg-orange-500/5 p-2.5">
                          <div className="text-[10px] text-orange-300/50 uppercase tracking-wider mb-1">CWE</div>
                          <div className="text-xs font-medium text-orange-300 font-mono truncate">{finding.cwe}</div>
                        </div>
                      )}
                      {finding.package && (
                        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                          <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Package</div>
                          <div className="text-xs font-medium text-white/70 truncate">
                            {finding.package}
                            {finding.installed_version && ` ${finding.installed_version}`}
                          </div>
                          {finding.fixed_version && (
                            <div className="text-[9px] text-emerald-400/60 mt-0.5">
                              Fix: {finding.fixed_version}
                            </div>
                          )}
                        </div>
                      )}
                      {finding.estimated_fix_time && (
                        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                          <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Estimated fix time</div>
                          <div className="text-xs font-medium text-white/70">{finding.estimated_fix_time}</div>
                        </div>
                      )}
                      {riskReduction != null && (
                        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                          <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Estimated risk reduction</div>
                          <div className="text-xs font-bold text-indigo-300">{riskReduction}%</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Why This Matters */}
                  {(finding.description || finding.risk) && (
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <HelpCircle className="w-4 h-4 text-amber-400" />
                        <h4 className="text-xs font-semibold text-amber-300 uppercase tracking-wider">Why This Matters</h4>
                      </div>
                      <p className="text-sm text-amber-200/70 leading-relaxed">
                        {finding.description || finding.risk}
                      </p>
                    </div>
                  )}

                  {/* 3. Security Impact */}
                  <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-4 h-4 text-orange-400" />
                      <h4 className="text-xs font-semibold text-orange-300 uppercase tracking-wider">Security Impact</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-black/20 p-3">
                        <div className="text-[10px] text-orange-300/50 uppercase tracking-wider mb-1">Risk Level</div>
                        <div className={cn(
                          "text-sm font-bold",
                          (finding.risk_level || finding.severity) === "critical" ? "text-red-400" :
                          (finding.risk_level || finding.severity) === "high" ? "text-orange-400" :
                          (finding.risk_level || finding.severity) === "medium" ? "text-yellow-400" : "text-blue-400"
                        )}>
                          {(finding.risk_level || finding.severity).toUpperCase()}
                        </div>
                      </div>
                      <div className="rounded-lg bg-black/20 p-3">
                        <div className="text-[10px] text-orange-300/50 uppercase tracking-wider mb-1">Attack Scenario</div>
                        <p className="text-xs text-orange-200/70 leading-relaxed">{finding.attack_scenario || finding.risk || "\u2014"}</p>
                      </div>
                      <div className="rounded-lg bg-black/20 p-3">
                        <div className="text-[10px] text-orange-300/50 uppercase tracking-wider mb-1">Business Impact</div>
                        <p className="text-xs text-orange-200/70 leading-relaxed">{finding.business_impact || finding.impact || "\u2014"}</p>
                      </div>
                      <div className="rounded-lg bg-black/20 p-3">
                        <div className="text-[10px] text-orange-300/50 uppercase tracking-wider mb-1">Environment Impact</div>
                        <p className="text-xs text-orange-200/70 leading-relaxed">{finding.environment_impact || "\u2014"}</p>
                      </div>
                    </div>
                  </div>

                  {/* 4. Current Code */}
                  {finding.before_code && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <FileCode className="w-3.5 h-3.5 text-white/40" />
                        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Current Code</h4>
                      </div>
                      <div className={cn(
                        "rounded-xl border border-white/5 bg-black/40 overflow-hidden",
                        "border-l-2", severityBorder
                      )}>
                        <pre className="p-4 overflow-x-auto max-h-[300px] text-sm">
                          <code className="text-red-300/80 font-mono whitespace-pre">{finding.before_code}</code>
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* 5. Recommended Code */}
                  {finding.fix_code && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Recommended Code</h4>
                      </div>
                      <div className="rounded-xl border border-emerald-500/20 bg-black/40 border-l-2 border-l-emerald-500 overflow-hidden">
                        <pre className="p-4 overflow-x-auto max-h-[300px] text-sm">
                          <code className="text-emerald-300 font-mono whitespace-pre">{finding.fix_code}</code>
                        </pre>
                      </div>
                    </div>
                  )}

                  {Boolean(finding.patch_status || finding.processing_metadata?.remediation) && (
                    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 space-y-2">
                      <h4 className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                        Stored remediation patch
                      </h4>
                      {['patch_rejected', 'stale_patch', 'regeneration_required'].includes(String(
                        finding.patch_status ||
                        (finding.processing_metadata?.remediation as { patch_status?: string })?.patch_status || ''
                      )) && (
                        <div className="rounded-lg border border-red-400/20 bg-red-400/10 p-3">
                          <p className="text-xs font-semibold text-red-200">Patch could not be applied safely</p>
                          <p className="mt-1 text-xs leading-relaxed text-red-200/70">The source context changed or the generated diff did not match the target file. The original file was preserved.</p>
                          {onRegeneratePatch && <Button variant="secondary" size="sm" className="mt-3" onClick={() => onRegeneratePatch(finding.id ?? finding.rule_id)}>
                            Regenerate against source
                          </Button>}
                        </div>
                      )}
                      <p className="text-xs text-white/60">
                        Status:{' '}
                        <span className="text-cyan-200 font-medium">
                          {String(
                            finding.patch_status ||
                              (finding.processing_metadata?.remediation as { patch_status?: string })?.patch_status ||
                              'not_evaluated'
                          ).replace(/_/g, ' ')}
                        </span>
                      </p>
                      {(finding.patch_explanation ||
                        (finding.processing_metadata?.remediation as { explanation?: string })?.explanation) && (
                        <p className="text-xs text-white/50 leading-relaxed">
                          {finding.patch_explanation ||
                            (finding.processing_metadata?.remediation as { explanation?: string })?.explanation}
                        </p>
                      )}
                      {(finding.patch_skip_reason ||
                        (finding.processing_metadata?.remediation as { skip_reason?: string })?.skip_reason) && (
                        <p className="text-xs text-amber-300/80">
                          {finding.patch_skip_reason ||
                            (finding.processing_metadata?.remediation as { skip_reason?: string })?.skip_reason}
                        </p>
                      )}
                      {((finding.processing_metadata?.remediation as { unified_diff?: string })?.unified_diff ||
                        finding.unified_diff) && (
                        <DiffViewer
                          unifiedDiff={
                            (finding.processing_metadata?.remediation as { unified_diff?: string })?.unified_diff ||
                            finding.unified_diff
                          }
                          filename={repoPath || 'file'}
                        />
                      )}
                    </div>
                  )}

                  {/* 6. Diff View */}
                  {(finding.before_code || finding.after_code || finding.unified_diff) && (
                    <div>
                      <DiffViewer
                        beforeCode={finding.before_code}
                        afterCode={finding.after_code}
                        unifiedDiff={finding.unified_diff}
                        filename={repoPath || "file"}
                      />
                    </div>
                  )}

                  {/* 7. Best Practices */}
                  {finding.best_practices && finding.best_practices.length > 0 && (
                    <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Shield className="w-4 h-4 text-indigo-400" />
                        <h4 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Best Practices</h4>
                      </div>
                      <ul className="space-y-1.5">
                        {finding.best_practices.map((practice, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-indigo-200/60">
                            <span className="text-indigo-400 mt-0.5">•</span>
                            {practice}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 8. AI Explanation */}
                  {finding.ai_explanation && finding.analysis_status === "completed" && (
                    <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <MessageSquare className="w-4 h-4 text-purple-400" />
                        <h4 className="text-xs font-semibold text-purple-300 uppercase tracking-wider">
                          {finding.explanation_source === 'ai_generated' ? 'AI-generated explanation' : 'DevArchAI analysis'}
                        </h4>
                      </div>
                      <p className="text-sm text-purple-200/70 leading-relaxed">{finding.ai_explanation}</p>
                      <AISourceBadge
                        className="mt-3"
                        source={(finding as { ai_source?: string }).ai_source ?? (finding as { job?: { source?: string } }).job?.source}
                        sourceDisplay={(finding as { source_display?: string }).source_display}
                        technology={(finding as { technology?: string }).technology}
                      />
                    </div>
                  )}

                  {/* 8b. Documentation Sources (strict provenance) */}
                  {((finding.sources && finding.sources.length > 0) || finding.documentation_status || finding.documentation_source) && (
                    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <BookOpen className="w-4 h-4 text-white/30" />
                        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Documentation Sources</h4>
                      </div>
                      <AISources
                        sources={finding.sources}
                        documentationStatus={finding.documentation_status}
                        documentationStatusDisplay={finding.documentation_status_display}
                      />
                    </div>
                  )}

                  {/* 9. References */}
                  {(documentationUrl || (finding.references && finding.references.length > 0)) && (
                    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <BookOpen className="w-4 h-4 text-white/30" />
                        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider">References</h4>
                      </div>
                      <div className="space-y-2">
                        {documentationUrl && (
                          <a
                            href={documentationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            Verified reference
                          </a>
                        )}
                        {finding.references?.filter((ref): ref is string => !!ref).map((ref, idx) => (
                          <a
                            key={idx}
                            href={ref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-xs text-white/50 hover:text-indigo-400 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{ref}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 10. AI Analysis Pipeline */}
                  <div className="rounded-xl border border-indigo-500/10 bg-gradient-to-b from-indigo-950/20 to-slate-900/30 p-4">
                    <div className="flex items-center gap-2 mb-4">
                      <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
                      <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Analysis Pipeline</h4>
                    </div>
                    <div className="relative">
                        {(() => {
                        const analysisCompleted = finding.analysis_status === "completed"
                        const analysisDescription = analysisCompleted
                          ? (finding.ai_generated ? "AI security context analysis completed" : "Rule-based guidance completed")
                          : finding.analysis_status === "provider_unavailable"
                            ? "AI provider was unavailable for this finding"
                            : "Waiting for persisted analysis results"
                        const stages = [
                          { icon: ScanSearch, label: "Scanner Detection", description: `Identified by ${finding.scanner_name || "DevArchAI"}${finding.scanner_rule_id ? ` (rule: ${finding.scanner_rule_id})` : ""}`, active: true },
                          { icon: GitMerge, label: "Finding Normalization", description: "Standardized into common format across scanners", active: true },
                          { icon: Search, label: "AI Analysis", description: analysisDescription, active: analysisCompleted },
                          { icon: Zap, label: "Risk Scoring", description: `${finding.severity.toUpperCase()} severity`, active: true },
                          { icon: Shield, label: "Business Impact", description: finding.business_impact || finding.impact || "Contextual business risk assessment", active: !!finding.business_impact },
                          { icon: Sparkles, label: "Fix Generation", description: "AI-powered remediation", active: !!finding.fix_code },
                          { icon: GitPullRequest, label: "One-Click PR", description: "Create patch PR with a single click", active: true },
                        ]
                        return stages.map((stage, idx) => (
                          <div key={idx} className="flex items-start gap-3 pb-4 last:pb-0 relative">
                            {idx < stages.length - 1 && (
                              <div className="absolute left-[11px] top-6 bottom-0 w-px bg-gradient-to-b from-indigo-500/20 to-indigo-500/5" />
                            )}
                            <div className={cn(
                              "w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 z-10 ring-2 ring-[#0a0a10]",
                              stage.active
                                ? "bg-indigo-500/20 border border-indigo-500/30"
                                : "bg-white/5 border border-white/10"
                            )}>
                              {stage.active ? (
                                <stage.icon className="w-2.5 h-2.5 text-indigo-400" />
                              ) : (
                                <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                                <span className={cn(
                                  "text-xs font-medium",
                                  stage.active ? "text-white/70" : "text-white/30"
                                )}>
                                  {stage.label}
                                </span>
                                {stage.active && (
                                  <BadgeCheck className="w-3 h-3 text-emerald-400/60 shrink-0" />
                                )}
                              </div>
                              {stage.description && (
                                <p className={cn(
                                  "text-[10px] leading-relaxed mt-0.5",
                                  stage.active ? "text-white/30" : "text-white/20"
                                )}>
                                  {stage.description}
                                </p>
                              )}
                            </div>
                          </div>
                        ))
                      })()}
                    </div>
                  </div>

                  {/* 11. Security Improvement */}
                  {hasSecurityProjection && (
                  <div className="rounded-xl border border-white/5 bg-gradient-to-br from-indigo-950/30 to-slate-900/50 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-4 h-4 text-indigo-400" />
                      <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Security Improvement</h4>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-lg border border-white/5 bg-white/[0.03] p-4 text-center">
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Current</div>
                        <div className="text-2xl font-bold text-white/60">{currentScore}</div>
                      </div>
                      <div className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-4 text-center">
                        <div className="text-[10px] text-indigo-300/50 uppercase tracking-wider mb-1">After Fix</div>
                        <div className="text-2xl font-bold text-indigo-300">{predictedScore}</div>
                      </div>
                      <div className={cn(
                        "rounded-lg border p-4 text-center",
                        improvement > 0 ? "border-emerald-500/20 bg-emerald-500/5" : "border-white/5 bg-white/[0.03]"
                      )}>
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Delta</div>
                        <div className={cn(
                          "text-2xl font-bold flex items-center justify-center gap-1",
                          improvement > 0 ? "text-emerald-400" : "text-white/40"
                        )}>
                          {improvement > 0 ? <>+{improvement}</> : "\u2014"}
                        </div>
                      </div>
                    </div>
                  </div>
                  )}
                </div>
              </div>

              {/* Action bar */}
              <div className="flex-shrink-0 border-t border-white/5 bg-white/[0.02] px-6 py-4">
                <div className="flex items-center gap-2">
                  {finding.fix_code && (
                    <Button variant="secondary" size="sm" onClick={handleCopy}>
                      {copied ? <><Check className="w-4 h-4 mr-1.5" /> Copied</> : <><Copy className="w-4 h-4 mr-1.5" /> Copy Fix</>}
                    </Button>
                  )}
                  {finding.fix_code && (
                    <Button variant="ghost" size="sm" onClick={() => onDownloadPatch(finding)}>
                      <Download className="w-4 h-4 mr-1.5" />
                      Patch
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={handleCreatePR}>
                    <GitPullRequest className="w-4 h-4 mr-1.5" />
                    PR
                  </Button>
                  {documentationUrl && (
                    <Button variant="ghost" size="sm" onClick={() => window.open(documentationUrl, '_blank')}>
                      <ExternalLink className="w-4 h-4 mr-1.5" />
                      Docs
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>
            </FocusTrap>
          </>
        )}
      </AnimatePresence>

      {/* PR Confirmation Modal */}
      <AnimatePresence>
        {prConfirm?.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label="Create pull request"
            >
              <div className="flex items-center gap-2 mb-4">
                <GitPullRequest className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-semibold text-white/90">Create Pull Request</h3>
              </div>

              <p className="text-xs text-white/40 mb-5">
                This will create a patch-based PR fixing only the lines related to this finding.
              </p>

              <div className="space-y-3 mb-5">
                <div className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3">
                  <span className="text-sm text-white/60">Affected Files</span>
                  <span className="text-sm font-bold text-white/80">{prConfirm.affectedFiles}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                  <span className="text-sm text-emerald-300/80">Score Improvement</span>
                  <span className="text-sm font-bold text-emerald-400">+{prConfirm.scoreImprovement}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPrConfirm(null)} className="flex-1">
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={confirmPR} glow className="flex-1">
                  <GitPullRequest className="w-4 h-4 mr-1.5" />
                  Create Patch PR
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
