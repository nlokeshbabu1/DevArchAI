import { motion } from "framer-motion"
import { AlertTriangle, Bug, AlertCircle, Info, Shield } from "lucide-react"
import { memo } from "react"

import { cn } from "../../lib/utils"

interface RiskDistributionProps {
  riskDistribution: { critical: number; high: number; medium: number; low: number; info: number }
  totalFindings: number
}

const severityConfig = [
  { key: "critical", icon: AlertTriangle, color: "text-red-400", bar: "bg-red-400", label: "Critical" },
  { key: "high", icon: Bug, color: "text-orange-400", bar: "bg-orange-400", label: "High" },
  { key: "medium", icon: AlertCircle, color: "text-yellow-400", bar: "bg-yellow-400", label: "Medium" },
  { key: "low", icon: Info, color: "text-blue-400", bar: "bg-blue-400", label: "Low" },
  { key: "info", icon: Info, color: "text-gray-400", bar: "bg-gray-400", label: "Informational" },
]

export const RiskDistribution = memo(function RiskDistribution({
  riskDistribution,
  totalFindings,
}: RiskDistributionProps) {
  const hasData = totalFindings > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 h-full"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white/80">Security overview</h3>
          <p className="text-xs text-white/35 mt-0.5">{totalFindings} total findings</p>
        </div>
        <Shield className="w-4 h-4 text-indigo-300/70" />
      </div>

      {!hasData ? (
        <div className="flex items-center justify-center h-24 text-white/30 text-sm">
          <Shield className="w-5 h-5 mr-2" />
          No issues found
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex h-2 gap-0.5 rounded-full overflow-hidden bg-white/5" aria-label="Severity distribution">
            {severityConfig.map(({ key }) => {
              const count = riskDistribution[key as keyof typeof riskDistribution] || 0
              if (count === 0) { return null }
              return <motion.div key={key} initial={{ width: 0 }} animate={{ width: `${(count / totalFindings) * 100}%` }} transition={{ duration: 0.7, ease: "easeOut" }} className={cn("h-full rounded-full", severityConfig.find(item => item.key === key)?.bar)} />
            })}
          </div>

          {/* Severity list */}
          <div className="space-y-2">
            {severityConfig.map(({ key, icon: Icon, color, label }) => {
              const count = riskDistribution[key as keyof typeof riskDistribution] || 0
              return (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2"
                >
                  <Icon className={cn("w-4 h-4 shrink-0", color)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={cn("text-xs font-medium", color)}>{label}</span>
                      <span className="text-xs text-white/40">{count}</span>
                    </div>
                    <div className="h-1 rounded-full bg-white/5 overflow-hidden mt-1">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(count / totalFindings) * 100}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className={cn("h-full rounded-full", severityConfig.find(item => item.key === key)?.bar)}
                      />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      )}
    </motion.div>
  )
})
