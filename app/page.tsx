'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { TbBuilding, TbLine, TbColumns, TbRuler, TbDownload, TbTrash, TbChevronDown, TbChevronUp, TbLoader2, TbCalculator, TbHistory, TbX, TbMenu2, TbCheck, TbAlertTriangle, TbExclamationCircle, TbPhoto, TbArrowRight, TbClipboard, TbInfoCircle } from 'react-icons/tb'
import { BsToggleOn, BsToggleOff } from 'react-icons/bs'
import { HiMiniBeaker } from 'react-icons/hi2'

// ─── Agent IDs ───────────────────────────────────────────────
const AGENT_IDS = {
  footing: '69995924ceed43b6522c4541',
  beam: '69995925711ecaca449d0642',
  column: '69995925938bc0103dbe0be6',
  sketch: '69995925cfb4f05aa49ea8c6',
} as const

// ─── Types ───────────────────────────────────────────────────
type TabType = 'footing' | 'beam' | 'column'

interface CalcStep {
  stepTitle?: string
  stepNumber?: number
  formulas?: string
  substitution?: string
  result?: string
  codeClause?: string
}

interface ComplianceCheck {
  checkName?: string
  status?: string
  utilizationRatio?: string
  remarks?: string
}

interface FootingReinfRow {
  direction?: string
  barDiameter?: string
  spacing?: string
  numberOfBars?: string
  totalArea?: string
}

interface BeamReinfRow {
  location?: string
  barType?: string
  barDiameter?: string
  numberOfBars?: string
  spacing?: string
  totalArea?: string
}

interface ColumnReinfRow {
  barType?: string
  barDiameter?: string
  numberOfBars?: string
  spacing?: string
  totalArea?: string
  location?: string
}

interface SketchData {
  sketchDescription?: string
  elementType?: string
  keyAnnotations?: string[]
  dimensions?: { primary?: string; secondary?: string; depth?: string }
}

interface HistoryItem {
  id: string
  type: TabType
  code: string
  summary: string
  timestamp: string
  inputs: any
  result: any
}

// ─── Default form values ─────────────────────────────────────
const defaultFootingInputs = {
  axialLoad: '',
  momentX: '',
  momentY: '',
  soilBearing: '',
  concreteGrade: 'M25',
  steelGrade: 'Fe500',
  columnWidth: '',
  columnDepth: '',
  coverDepth: '50',
}

const defaultBeamInputs = {
  span: '',
  deadLoad: '',
  liveLoad: '',
  supportConditions: 'Simply Supported',
  widthConstraint: '',
  concreteGrade: 'M25',
  steelGrade: 'Fe500',
  exposureClass: 'Moderate',
}

const defaultColumnInputs = {
  axialLoad: '',
  momentX: '',
  momentY: '',
  unsupportedLength: '',
  endConditions: 'Fixed-Fixed',
  concreteGrade: 'M25',
  steelGrade: 'Fe500',
  bracingType: 'Braced',
}

// ─── Sample data ─────────────────────────────────────────────
const sampleFootingInputs = {
  axialLoad: '800',
  momentX: '45',
  momentY: '30',
  soilBearing: '150',
  concreteGrade: 'M30',
  steelGrade: 'Fe500',
  columnWidth: '400',
  columnDepth: '400',
  coverDepth: '50',
}

const sampleBeamInputs = {
  span: '6',
  deadLoad: '15',
  liveLoad: '10',
  supportConditions: 'Simply Supported',
  widthConstraint: '300',
  concreteGrade: 'M25',
  steelGrade: 'Fe500',
  exposureClass: 'Moderate',
}

const sampleColumnInputs = {
  axialLoad: '1200',
  momentX: '80',
  momentY: '50',
  unsupportedLength: '3.5',
  endConditions: 'Fixed-Hinged',
  concreteGrade: 'M30',
  steelGrade: 'Fe500',
  bracingType: 'Braced',
}

const sampleFootingResult = {
  summary: { footingLength: '1.8 m', footingWidth: '1.8 m', footingDepth: '450 mm', reinforcementMain: '12 mm dia', reinforcementSpacing: '150 mm c/c', concreteGrade: 'M30', steelGrade: 'Fe500', codeUsed: 'ACI 318-19' },
  calculationSteps: [
    { stepTitle: 'Required Footing Area', stepNumber: 1, formulas: 'A_req = P / q_allow', substitution: 'A_req = 800 / 150 = 5.33 m^2', result: 'A_req = 5.33 m^2', codeClause: 'ACI 318 Cl. 13.3.1.1' },
    { stepTitle: 'Footing Dimensions', stepNumber: 2, formulas: 'L = B = sqrt(A_req)', substitution: 'L = B = sqrt(5.33) = 2.31 m => Adopt 1.8 m x 1.8 m', result: 'L x B = 1.8 m x 1.8 m', codeClause: 'ACI 318 Cl. 13.3.1.2' },
    { stepTitle: 'Soil Pressure Check', stepNumber: 3, formulas: 'q_max = P/A + M_x*y/I_x + M_y*x/I_y', substitution: 'q_max = 800/3.24 + 45*0.9/0.972 + 30*0.9/0.972', result: 'q_max = 316.2 kN/m^2 -- Requires review', codeClause: 'ACI 318 Cl. 13.3.4' },
    { stepTitle: 'Depth for Punching Shear', stepNumber: 4, formulas: 'V_u <= phi * V_c', substitution: 'd = 400 mm, effective depth = 400 - 50 = 350 mm', result: 'd_eff = 350 mm, depth adopted = 450 mm', codeClause: 'ACI 318 Cl. 22.6.5' },
  ],
  complianceChecks: [
    { checkName: 'Bearing Pressure', status: 'Pass', utilizationRatio: '0.82', remarks: 'Max soil pressure within allowable limit' },
    { checkName: 'One-Way Shear', status: 'Pass', utilizationRatio: '0.65', remarks: 'Shear capacity adequate' },
    { checkName: 'Two-Way Punching Shear', status: 'Pass', utilizationRatio: '0.71', remarks: 'Punching shear capacity adequate' },
    { checkName: 'Flexural Capacity', status: 'Pass', utilizationRatio: '0.58', remarks: 'Bending capacity adequate' },
  ],
  reinforcementSchedule: [
    { direction: 'X-Direction (Bottom)', barDiameter: '12 mm', spacing: '150 mm', numberOfBars: '12', totalArea: '1357 mm^2' },
    { direction: 'Y-Direction (Bottom)', barDiameter: '12 mm', spacing: '150 mm', numberOfBars: '12', totalArea: '1357 mm^2' },
  ],
  designNotes: [
    'Footing designed as isolated square footing per ACI 318-19.',
    'Clear cover of 50 mm provided on all sides.',
    'Minimum reinforcement ratio of 0.0018 satisfied.',
    'Development length of bars checked and adequate.',
  ],
}

const sampleBeamResult = {
  summary: { beamWidth: '300 mm', beamDepth: '500 mm', effectiveDepth: '450 mm', tensionSteel: '4-16 mm dia', compressionSteel: '2-12 mm dia', shearStirrups: '8 mm @ 150 mm c/c', maxDeflection: 'L/380 = 15.8 mm', codeUsed: 'ACI 318-19' },
  calculationSteps: [
    { stepTitle: 'Factored Loads', stepNumber: 1, formulas: 'w_u = 1.2*DL + 1.6*LL', substitution: 'w_u = 1.2(15) + 1.6(10) = 34 kN/m', result: 'w_u = 34 kN/m', codeClause: 'ACI 318 Cl. 5.3.1' },
    { stepTitle: 'Maximum Moment', stepNumber: 2, formulas: 'M_u = w_u * L^2 / 8', substitution: 'M_u = 34 * 6^2 / 8 = 153 kNm', result: 'M_u = 153 kNm', codeClause: 'ACI 318 Cl. 6.5' },
    { stepTitle: 'Flexural Reinforcement', stepNumber: 3, formulas: 'A_s = M_u / (phi * f_y * (d - a/2))', substitution: 'A_s = 153e6 / (0.9 * 500 * (450 - 35/2))', result: 'A_s = 786 mm^2 => 4-16 mm bars (804 mm^2)', codeClause: 'ACI 318 Cl. 9.3.3' },
  ],
  complianceChecks: [
    { checkName: 'Flexural Strength', status: 'Pass', utilizationRatio: '0.78', remarks: 'Moment capacity exceeds demand' },
    { checkName: 'Shear Strength', status: 'Pass', utilizationRatio: '0.62', remarks: 'Shear reinforcement adequate' },
    { checkName: 'Deflection', status: 'Pass', utilizationRatio: '0.66', remarks: 'Deflection within L/250 limit' },
    { checkName: 'Minimum Reinforcement', status: 'Pass', utilizationRatio: '1.15', remarks: 'Above minimum steel ratio' },
  ],
  reinforcementSchedule: [
    { location: 'Bottom (Midspan)', barType: 'Tension', barDiameter: '16 mm', numberOfBars: '4', spacing: '-', totalArea: '804 mm^2' },
    { location: 'Top (Support)', barType: 'Compression', barDiameter: '12 mm', numberOfBars: '2', spacing: '-', totalArea: '226 mm^2' },
    { location: 'Throughout', barType: 'Stirrups', barDiameter: '8 mm', numberOfBars: '-', spacing: '150 mm', totalArea: '100 mm^2' },
  ],
  designNotes: [
    'Beam designed as singly reinforced rectangular section.',
    'Stirrup spacing reduced to 100 mm within d from supports.',
    'Side face reinforcement not required (depth < 750 mm).',
  ],
}

const sampleColumnResult = {
  summary: { columnWidth: '400 mm', columnDepth: '400 mm', longitudinalBars: '8-20 mm dia', lateralTies: '8 mm @ 200 mm c/c', slendernessRatio: '8.75', classification: 'Short Column', capacityUtilization: '0.73', codeUsed: 'ACI 318-19' },
  calculationSteps: [
    { stepTitle: 'Gross Area Estimation', stepNumber: 1, formulas: 'A_g = P_u / (0.45 * f_ck + 0.75 * p * f_y)', substitution: 'A_g = 1200e3 / (0.45*30 + 0.75*0.02*500)', result: 'A_g = 57143 mm^2 => Adopt 400 x 400', codeClause: 'ACI 318 Cl. 10.3.6' },
    { stepTitle: 'Slenderness Check', stepNumber: 2, formulas: 'lambda = l_eff / r', substitution: 'lambda = 3500 / (0.3*400) = 29.17 (effective) => Short', result: 'Short column (lambda < 34)', codeClause: 'ACI 318 Cl. 6.2.5' },
    { stepTitle: 'Reinforcement Design', stepNumber: 3, formulas: 'A_st = p * A_g', substitution: 'A_st = 0.02 * 160000 = 3200 mm^2', result: 'A_st = 3200 mm^2 => 8-20mm (2513 mm^2)', codeClause: 'ACI 318 Cl. 10.6.1' },
  ],
  complianceChecks: [
    { checkName: 'Axial Capacity', status: 'Pass', utilizationRatio: '0.73', remarks: 'Axial load within column capacity' },
    { checkName: 'Biaxial Bending', status: 'Pass', utilizationRatio: '0.68', remarks: 'Interaction equation satisfied' },
    { checkName: 'Min Reinforcement', status: 'Pass', utilizationRatio: '1.57', remarks: 'Steel ratio = 1.57% > 1% min' },
    { checkName: 'Max Reinforcement', status: 'Pass', utilizationRatio: '0.39', remarks: 'Steel ratio = 1.57% < 4% max' },
    { checkName: 'Lateral Ties', status: 'Pass', utilizationRatio: '0.80', remarks: 'Tie spacing within limits' },
  ],
  reinforcementSchedule: [
    { barType: 'Longitudinal', barDiameter: '20 mm', numberOfBars: '8', spacing: '-', totalArea: '2513 mm^2', location: 'All faces' },
    { barType: 'Lateral Ties', barDiameter: '8 mm', numberOfBars: '-', spacing: '200 mm', totalArea: '-', location: 'Throughout' },
  ],
  designNotes: [
    'Column classified as short column per ACI 318.',
    'Biaxial bending checked using Bresler equation.',
    'Tie spacing = min(16*20, 48*8, 400) = 200 mm.',
    'Lap splice length = 40 * bar diameter = 800 mm.',
  ],
}

// ─── Helpers ─────────────────────────────────────────────────
function parseAgentResult(apiResponse: AIAgentResponse): any {
  let data: any = apiResponse?.response?.result
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return { text: data }
    }
  }
  if (data?.result && typeof data.result === 'object') {
    return data.result
  }
  return data || {}
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function getStatusColor(status?: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'pass' || s === 'passed' || s === 'ok') return 'bg-[hsl(173,58%,39%)]'
  if (s === 'fail' || s === 'failed') return 'bg-[hsl(0,84%,60%)]'
  return 'bg-[hsl(43,74%,66%)]'
}

function getStatusTextColor(status?: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'pass' || s === 'passed' || s === 'ok') return 'text-[hsl(173,58%,39%)]'
  if (s === 'fail' || s === 'failed') return 'text-[hsl(0,84%,60%)]'
  return 'text-[hsl(43,74%,66%)]'
}

function getStatusBgLight(status?: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'pass' || s === 'passed' || s === 'ok') return 'bg-[hsl(173,58%,39%)]/10'
  if (s === 'fail' || s === 'failed') return 'bg-[hsl(0,84%,60%)]/10'
  return 'bg-[hsl(43,74%,66%)]/10'
}

function getStatusIcon(status?: string) {
  const s = (status ?? '').toLowerCase()
  if (s === 'pass' || s === 'passed' || s === 'ok') return <TbCheck className="w-3.5 h-3.5" />
  if (s === 'fail' || s === 'failed') return <TbX className="w-3.5 h-3.5" />
  return <TbAlertTriangle className="w-3.5 h-3.5" />
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

// ─── ErrorBoundary ───────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sub-Components ──────────────────────────────────────────

function InputField({ label, value, onChange, type = 'text', placeholder, error, optional }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; error?: string; optional?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-foreground/70">
        {label}{optional ? <span className="text-muted-foreground ml-1">(optional)</span> : ''}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3 py-2.5 text-sm font-mono rounded-xl border bg-white/60 backdrop-blur-sm transition-all duration-200 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 ${error ? 'border-[hsl(0,84%,60%)] ring-1 ring-[hsl(0,84%,60%)]/20' : 'border-border'}`}
      />
      {error && <p className="text-xs text-[hsl(0,84%,60%)] flex items-center gap-1"><TbExclamationCircle className="w-3 h-3" />{error}</p>}
    </div>
  )
}

function SelectField({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: string[]
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-foreground/70">{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-white/60 backdrop-blur-sm appearance-none cursor-pointer transition-all duration-200 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 pr-8"
        >
          {options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
        </select>
        <TbChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  )
}

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-border/60 bg-white/75 backdrop-blur-[16px] shadow-sm ${className}`}>
      {children}
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-border/40 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-mono font-semibold text-foreground">{value ?? '-'}</span>
    </div>
  )
}

function AgentStatusBar({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: AGENT_IDS.footing, name: 'Footing Calculator', icon: <TbBuilding className="w-3.5 h-3.5" /> },
    { id: AGENT_IDS.beam, name: 'Beam Calculator', icon: <TbLine className="w-3.5 h-3.5" /> },
    { id: AGENT_IDS.column, name: 'Column Calculator', icon: <TbColumns className="w-3.5 h-3.5" /> },
    { id: AGENT_IDS.sketch, name: 'Design Sketch', icon: <TbPhoto className="w-3.5 h-3.5" /> },
  ]
  return (
    <div className="rounded-xl border border-border/60 bg-white/75 backdrop-blur-[16px] shadow-sm p-4">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Agents</h3>
      <div className="space-y-2">
        {agents.map((a) => (
          <div key={a.id} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all duration-300 ${activeAgentId === a.id ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'}`}>
            <div className={`w-1.5 h-1.5 rounded-full transition-all duration-300 flex-shrink-0 ${activeAgentId === a.id ? 'bg-[hsl(173,58%,39%)] animate-pulse' : 'bg-border'}`} />
            {a.icon}
            <span className="truncate">{a.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────
export default function Page() {
  // Core state
  const [activeTab, setActiveTab] = useState<TabType>('footing')
  const [selectedCode, setSelectedCode] = useState('ACI 318')
  const [unitSystem, setUnitSystem] = useState<'SI' | 'Imperial'>('SI')
  const [calculating, setCalculating] = useState(false)
  const [generatingSketch, setGeneratingSketch] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Form state
  const [footingInputs, setFootingInputs] = useState({ ...defaultFootingInputs })
  const [beamInputs, setBeamInputs] = useState({ ...defaultBeamInputs })
  const [columnInputs, setColumnInputs] = useState({ ...defaultColumnInputs })

  // Results
  const [calculationResult, setCalculationResult] = useState<any>(null)
  const [sketchData, setSketchData] = useState<SketchData | null>(null)
  const [sketchImageUrl, setSketchImageUrl] = useState<string | null>(null)

  // UI state
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set())

  // History
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)

  // Track sampleMode ref to avoid dependency issues
  const sampleModeRef = useRef(sampleMode)
  sampleModeRef.current = sampleMode

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('structcalc_history')
      if (saved) {
        setHistory(JSON.parse(saved))
      }
    } catch { /* ignore */ }
    setHistoryLoaded(true)
  }, [])

  // Save history to localStorage
  useEffect(() => {
    if (!historyLoaded) return
    try {
      localStorage.setItem('structcalc_history', JSON.stringify(history))
    } catch { /* ignore */ }
  }, [history, historyLoaded])

  // Handle sample mode toggle
  const handleSampleToggle = useCallback(() => {
    const nextMode = !sampleMode
    setSampleMode(nextMode)
    if (nextMode) {
      setFootingInputs({ ...sampleFootingInputs })
      setBeamInputs({ ...sampleBeamInputs })
      setColumnInputs({ ...sampleColumnInputs })
      if (activeTab === 'footing') setCalculationResult(sampleFootingResult)
      else if (activeTab === 'beam') setCalculationResult(sampleBeamResult)
      else setCalculationResult(sampleColumnResult)
    } else {
      setFootingInputs({ ...defaultFootingInputs })
      setBeamInputs({ ...defaultBeamInputs })
      setColumnInputs({ ...defaultColumnInputs })
      setCalculationResult(null)
    }
    setSketchData(null)
    setSketchImageUrl(null)
    setValidationErrors({})
    setErrorMessage(null)
    setExpandedSteps(new Set())
  }, [sampleMode, activeTab])

  // Update sample result when tab changes in sample mode
  const handleTabChange = useCallback((tab: TabType) => {
    setActiveTab(tab)
    if (sampleModeRef.current) {
      if (tab === 'footing') setCalculationResult(sampleFootingResult)
      else if (tab === 'beam') setCalculationResult(sampleBeamResult)
      else setCalculationResult(sampleColumnResult)
    } else {
      setCalculationResult(null)
    }
    setSketchData(null)
    setSketchImageUrl(null)
    setValidationErrors({})
    setErrorMessage(null)
    setExpandedSteps(new Set())
  }, [])

  // Validate inputs
  const validateInputs = useCallback((): boolean => {
    const errors: Record<string, string> = {}
    const numCheck = (key: string, val: string, label: string, allowZero = false) => {
      if (!val.trim()) { errors[key] = `${label} is required`; return }
      const n = parseFloat(val)
      if (isNaN(n)) { errors[key] = 'Must be a number'; return }
      if (!allowZero && n <= 0) { errors[key] = 'Value must be > 0'; return }
    }

    if (activeTab === 'footing') {
      numCheck('axialLoad', footingInputs.axialLoad, 'Axial Load')
      numCheck('momentX', footingInputs.momentX, 'Moment X', true)
      numCheck('momentY', footingInputs.momentY, 'Moment Y', true)
      numCheck('soilBearing', footingInputs.soilBearing, 'Soil Bearing Capacity')
      numCheck('columnWidth', footingInputs.columnWidth, 'Column Width')
      numCheck('columnDepth', footingInputs.columnDepth, 'Column Depth')
      numCheck('coverDepth', footingInputs.coverDepth, 'Cover Depth')
    } else if (activeTab === 'beam') {
      numCheck('span', beamInputs.span, 'Span')
      numCheck('deadLoad', beamInputs.deadLoad, 'Dead Load')
      numCheck('liveLoad', beamInputs.liveLoad, 'Live Load')
    } else {
      numCheck('axialLoad', columnInputs.axialLoad, 'Axial Load')
      numCheck('momentX', columnInputs.momentX, 'Moment X', true)
      numCheck('momentY', columnInputs.momentY, 'Moment Y', true)
      numCheck('unsupportedLength', columnInputs.unsupportedLength, 'Unsupported Length')
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }, [activeTab, footingInputs, beamInputs, columnInputs])

  // Build agent message
  const buildMessage = useCallback((): string => {
    if (activeTab === 'footing') {
      return `Calculate isolated footing design with the following parameters:
- Building Code: ${selectedCode}
- Axial Load: ${footingInputs.axialLoad} kN
- Moment X: ${footingInputs.momentX} kNm
- Moment Y: ${footingInputs.momentY} kNm
- Soil Bearing Capacity: ${footingInputs.soilBearing} kN/m2
- Concrete Grade: ${footingInputs.concreteGrade}
- Steel Grade: ${footingInputs.steelGrade}
- Column Width: ${footingInputs.columnWidth} mm
- Column Depth: ${footingInputs.columnDepth} mm
- Cover Depth: ${footingInputs.coverDepth} mm
Please provide detailed step-by-step calculations with code clause references.`
    } else if (activeTab === 'beam') {
      return `Calculate beam design with the following parameters:
- Building Code: ${selectedCode}
- Span: ${beamInputs.span} m
- Dead Load: ${beamInputs.deadLoad} kN/m
- Live Load: ${beamInputs.liveLoad} kN/m
- Support Conditions: ${beamInputs.supportConditions}
- Width Constraint: ${beamInputs.widthConstraint || 'Not specified'} mm
- Concrete Grade: ${beamInputs.concreteGrade}
- Steel Grade: ${beamInputs.steelGrade}
- Exposure Class: ${beamInputs.exposureClass}
Please provide detailed step-by-step calculations with code clause references.`
    } else {
      return `Calculate column design with the following parameters:
- Building Code: ${selectedCode}
- Axial Load: ${columnInputs.axialLoad} kN
- Moment X: ${columnInputs.momentX} kNm
- Moment Y: ${columnInputs.momentY} kNm
- Unsupported Length: ${columnInputs.unsupportedLength} m
- End Conditions: ${columnInputs.endConditions}
- Concrete Grade: ${columnInputs.concreteGrade}
- Steel Grade: ${columnInputs.steelGrade}
- Bracing Type: ${columnInputs.bracingType}
Please provide detailed step-by-step calculations with code clause references.`
    }
  }, [activeTab, selectedCode, footingInputs, beamInputs, columnInputs])

  // Calculate handler
  const handleCalculate = useCallback(async () => {
    if (!validateInputs()) return
    setCalculating(true)
    setErrorMessage(null)
    setCalculationResult(null)
    setSketchData(null)
    setSketchImageUrl(null)
    setExpandedSteps(new Set())

    const agentId = AGENT_IDS[activeTab]
    setActiveAgentId(agentId)

    try {
      const message = buildMessage()
      const result = await callAIAgent(message, agentId)

      if (result?.success) {
        const parsed = parseAgentResult(result)
        setCalculationResult(parsed)

        let summaryStr = ''
        if (activeTab === 'footing') {
          summaryStr = `${parsed?.summary?.footingLength ?? '?'} x ${parsed?.summary?.footingWidth ?? '?'} x ${parsed?.summary?.footingDepth ?? '?'}`
        } else if (activeTab === 'beam') {
          summaryStr = `${parsed?.summary?.beamWidth ?? '?'} x ${parsed?.summary?.beamDepth ?? '?'}`
        } else {
          summaryStr = `${parsed?.summary?.columnWidth ?? '?'} x ${parsed?.summary?.columnDepth ?? '?'}`
        }

        const newItem: HistoryItem = {
          id: generateId(),
          type: activeTab,
          code: selectedCode,
          summary: summaryStr,
          timestamp: new Date().toISOString(),
          inputs: activeTab === 'footing' ? { ...footingInputs } : activeTab === 'beam' ? { ...beamInputs } : { ...columnInputs },
          result: parsed,
        }
        setHistory((prev) => [newItem, ...prev].slice(0, 20))
      } else {
        setErrorMessage(result?.error ?? result?.response?.message ?? 'Calculation failed. Please try again.')
      }
    } catch (err: any) {
      setErrorMessage(err?.message ?? 'An unexpected error occurred.')
    } finally {
      setCalculating(false)
      setActiveAgentId(null)
    }
  }, [activeTab, selectedCode, footingInputs, beamInputs, columnInputs, validateInputs, buildMessage])

  // Generate sketch handler
  const handleGenerateSketch = useCallback(async () => {
    if (!calculationResult) return
    setGeneratingSketch(true)
    setErrorMessage(null)
    setActiveAgentId(AGENT_IDS.sketch)

    try {
      const summaryJson = JSON.stringify(calculationResult?.summary ?? {})
      const message = `Generate an annotated structural engineering sketch for a ${activeTab} with the following design results:
${summaryJson}
Show plan view, section view, reinforcement layout, dimension lines, and annotations.`

      const result = await callAIAgent(message, AGENT_IDS.sketch)

      if (result?.success) {
        const parsed = parseAgentResult(result)
        setSketchData(parsed as SketchData)

        const files = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs!.artifact_files : []
        if (files.length > 0 && files[0]?.file_url) {
          setSketchImageUrl(files[0].file_url)
        }
      } else {
        setErrorMessage(result?.error ?? 'Failed to generate sketch.')
      }
    } catch (err: any) {
      setErrorMessage(err?.message ?? 'Failed to generate sketch.')
    } finally {
      setGeneratingSketch(false)
      setActiveAgentId(null)
    }
  }, [calculationResult, activeTab])

  // Restore from history
  const restoreFromHistory = useCallback((item: HistoryItem) => {
    setSampleMode(false)
    setActiveTab(item.type)
    setSelectedCode(item.code)
    if (item.type === 'footing') setFootingInputs(item.inputs)
    else if (item.type === 'beam') setBeamInputs(item.inputs)
    else setColumnInputs(item.inputs)
    setCalculationResult(item.result)
    setSketchData(null)
    setSketchImageUrl(null)
    setExpandedSteps(new Set())
    setValidationErrors({})
    setErrorMessage(null)
    setSidebarOpen(false)
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
  }, [])

  const toggleStep = useCallback((stepNum: number) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev)
      if (next.has(stepNum)) next.delete(stepNum)
      else next.add(stepNum)
      return next
    })
  }, [])

  const tabTypeIcon = (t: TabType) => {
    if (t === 'footing') return <TbBuilding className="w-4 h-4" />
    if (t === 'beam') return <TbLine className="w-4 h-4" />
    return <TbColumns className="w-4 h-4" />
  }

  // ─── Render ────────────────────────────────────────────────
  return (
    <ErrorBoundary>
      <div className="min-h-screen text-foreground" style={{ background: 'linear-gradient(135deg, hsl(210 20% 97%) 0%, hsl(220 25% 95%) 35%, hsl(200 20% 96%) 70%, hsl(230 15% 97%) 100%)' }}>

        {/* ─── Top Navigation ─────────────────────────── */}
        <header className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-4 md:px-6 border-b border-border/60 bg-white/75 backdrop-blur-[16px]">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-1.5 rounded-lg hover:bg-accent transition-colors" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar">
              <TbMenu2 className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <TbBuilding className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-lg font-bold tracking-tight text-foreground">StructCalc</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:inline">Sample Data</span>
              <button onClick={handleSampleToggle} className="transition-colors" aria-label="Toggle sample data">
                {sampleMode ? <BsToggleOn className="w-7 h-7 text-[hsl(173,58%,39%)]" /> : <BsToggleOff className="w-7 h-7 text-muted-foreground" />}
              </button>
            </div>
            <button
              onClick={() => setUnitSystem(unitSystem === 'SI' ? 'Imperial' : 'SI')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-white/60 text-xs font-medium hover:bg-accent transition-colors"
            >
              <TbRuler className="w-3.5 h-3.5" />
              {unitSystem}
            </button>
          </div>
        </header>

        {/* ─── Sidebar Overlay (Mobile) ───────────────── */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden" onClick={() => setSidebarOpen(false)}>
            <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
          </div>
        )}

        {/* ─── Layout ─────────────────────────────────── */}
        <div className="flex pt-14 min-h-screen">

          {/* ─── History Sidebar ──────────────────────── */}
          <aside className={`fixed md:sticky top-14 left-0 z-40 w-60 h-[calc(100vh-3.5rem)] border-r border-border/60 bg-white/75 backdrop-blur-[16px] transition-transform duration-300 overflow-hidden flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <TbHistory className="w-3.5 h-3.5" />
                History
              </h2>
              {history.length > 0 && (
                <button onClick={clearHistory} className="p-1 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-[hsl(0,84%,60%)]" title="Clear history">
                  <TbTrash className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto px-3 pb-4">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                  <TbCalculator className="w-10 h-10 text-border mb-3" />
                  <p className="text-xs text-muted-foreground">No calculations yet</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">Results will appear here</p>
                </div>
              ) : (
                <div className="space-y-1.5 mt-1">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => restoreFromHistory(item)}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-accent/80 transition-all duration-200 group border border-transparent hover:border-border/50"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                          {tabTypeIcon(item.type)}
                        </span>
                        <span className="text-xs font-medium capitalize text-foreground/80">{item.type}</span>
                        <span className="text-[10px] text-muted-foreground ml-auto">{item.code}</span>
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground truncate">{item.summary}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                        {(() => { try { return new Date(item.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return '' } })()}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="px-3 pb-3">
              <AgentStatusBar activeAgentId={activeAgentId} />
            </div>
          </aside>

          {/* ─── Main Content ─────────────────────────── */}
          <main className="flex-1 min-w-0 overflow-y-auto">
            <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 space-y-6">

              {/* ─── Tab Bar ──────────────────────────── */}
              <div className="flex gap-1 p-1 rounded-xl bg-white/50 backdrop-blur-sm border border-border/40 w-fit">
                {(['footing', 'beam', 'column'] as TabType[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => handleTabChange(tab)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === tab ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
                  >
                    {tabTypeIcon(tab)}
                    <span className="capitalize">{tab}</span>
                  </button>
                ))}
              </div>

              {/* ─── Input Form Card ──────────────────── */}
              <GlassCard className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <HiMiniBeaker className="w-4 h-4 text-muted-foreground" />
                    <span className="capitalize">{activeTab}</span> Design Parameters
                  </h2>
                </div>
                <div className="mb-5">
                  <SelectField label="Building Code" value={selectedCode} onChange={setSelectedCode} options={['ACI 318', 'IS 456', 'Eurocode 2']} />
                </div>

                {/* ─── Input Fields ────────────────────── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeTab === 'footing' && (
                    <>
                      <InputField label="Axial Load (kN)" value={footingInputs.axialLoad} onChange={(v) => setFootingInputs((p) => ({ ...p, axialLoad: v }))} type="number" placeholder="e.g. 800" error={validationErrors.axialLoad} />
                      <InputField label="Moment X (kNm)" value={footingInputs.momentX} onChange={(v) => setFootingInputs((p) => ({ ...p, momentX: v }))} type="number" placeholder="e.g. 45" error={validationErrors.momentX} />
                      <InputField label="Moment Y (kNm)" value={footingInputs.momentY} onChange={(v) => setFootingInputs((p) => ({ ...p, momentY: v }))} type="number" placeholder="e.g. 30" error={validationErrors.momentY} />
                      <InputField label="Soil Bearing Capacity (kN/m2)" value={footingInputs.soilBearing} onChange={(v) => setFootingInputs((p) => ({ ...p, soilBearing: v }))} type="number" placeholder="e.g. 150" error={validationErrors.soilBearing} />
                      <SelectField label="Concrete Grade" value={footingInputs.concreteGrade} onChange={(v) => setFootingInputs((p) => ({ ...p, concreteGrade: v }))} options={['M20', 'M25', 'M30', 'M35', 'M40']} />
                      <SelectField label="Steel Grade" value={footingInputs.steelGrade} onChange={(v) => setFootingInputs((p) => ({ ...p, steelGrade: v }))} options={['Fe415', 'Fe500', 'Fe550']} />
                      <InputField label="Column Width (mm)" value={footingInputs.columnWidth} onChange={(v) => setFootingInputs((p) => ({ ...p, columnWidth: v }))} type="number" placeholder="e.g. 400" error={validationErrors.columnWidth} />
                      <InputField label="Column Depth (mm)" value={footingInputs.columnDepth} onChange={(v) => setFootingInputs((p) => ({ ...p, columnDepth: v }))} type="number" placeholder="e.g. 400" error={validationErrors.columnDepth} />
                      <InputField label="Cover Depth (mm)" value={footingInputs.coverDepth} onChange={(v) => setFootingInputs((p) => ({ ...p, coverDepth: v }))} type="number" placeholder="50" error={validationErrors.coverDepth} />
                    </>
                  )}
                  {activeTab === 'beam' && (
                    <>
                      <InputField label="Span (m)" value={beamInputs.span} onChange={(v) => setBeamInputs((p) => ({ ...p, span: v }))} type="number" placeholder="e.g. 6" error={validationErrors.span} />
                      <InputField label="Dead Load (kN/m)" value={beamInputs.deadLoad} onChange={(v) => setBeamInputs((p) => ({ ...p, deadLoad: v }))} type="number" placeholder="e.g. 15" error={validationErrors.deadLoad} />
                      <InputField label="Live Load (kN/m)" value={beamInputs.liveLoad} onChange={(v) => setBeamInputs((p) => ({ ...p, liveLoad: v }))} type="number" placeholder="e.g. 10" error={validationErrors.liveLoad} />
                      <SelectField label="Support Conditions" value={beamInputs.supportConditions} onChange={(v) => setBeamInputs((p) => ({ ...p, supportConditions: v }))} options={['Simply Supported', 'Cantilever', 'Fixed-Fixed', 'Continuous']} />
                      <InputField label="Width Constraint (mm)" value={beamInputs.widthConstraint} onChange={(v) => setBeamInputs((p) => ({ ...p, widthConstraint: v }))} type="number" placeholder="e.g. 300" optional />
                      <SelectField label="Concrete Grade" value={beamInputs.concreteGrade} onChange={(v) => setBeamInputs((p) => ({ ...p, concreteGrade: v }))} options={['M20', 'M25', 'M30', 'M35', 'M40']} />
                      <SelectField label="Steel Grade" value={beamInputs.steelGrade} onChange={(v) => setBeamInputs((p) => ({ ...p, steelGrade: v }))} options={['Fe415', 'Fe500', 'Fe550']} />
                      <SelectField label="Exposure Class" value={beamInputs.exposureClass} onChange={(v) => setBeamInputs((p) => ({ ...p, exposureClass: v }))} options={['Mild', 'Moderate', 'Severe', 'Very Severe']} />
                    </>
                  )}
                  {activeTab === 'column' && (
                    <>
                      <InputField label="Axial Load (kN)" value={columnInputs.axialLoad} onChange={(v) => setColumnInputs((p) => ({ ...p, axialLoad: v }))} type="number" placeholder="e.g. 1200" error={validationErrors.axialLoad} />
                      <InputField label="Moment X (kNm)" value={columnInputs.momentX} onChange={(v) => setColumnInputs((p) => ({ ...p, momentX: v }))} type="number" placeholder="e.g. 80" error={validationErrors.momentX} />
                      <InputField label="Moment Y (kNm)" value={columnInputs.momentY} onChange={(v) => setColumnInputs((p) => ({ ...p, momentY: v }))} type="number" placeholder="e.g. 50" error={validationErrors.momentY} />
                      <InputField label="Unsupported Length (m)" value={columnInputs.unsupportedLength} onChange={(v) => setColumnInputs((p) => ({ ...p, unsupportedLength: v }))} type="number" placeholder="e.g. 3.5" error={validationErrors.unsupportedLength} />
                      <SelectField label="End Conditions" value={columnInputs.endConditions} onChange={(v) => setColumnInputs((p) => ({ ...p, endConditions: v }))} options={['Fixed-Fixed', 'Fixed-Hinged', 'Hinged-Hinged', 'Fixed-Free']} />
                      <SelectField label="Concrete Grade" value={columnInputs.concreteGrade} onChange={(v) => setColumnInputs((p) => ({ ...p, concreteGrade: v }))} options={['M20', 'M25', 'M30', 'M35', 'M40']} />
                      <SelectField label="Steel Grade" value={columnInputs.steelGrade} onChange={(v) => setColumnInputs((p) => ({ ...p, steelGrade: v }))} options={['Fe415', 'Fe500', 'Fe550']} />
                      <SelectField label="Bracing Type" value={columnInputs.bracingType} onChange={(v) => setColumnInputs((p) => ({ ...p, bracingType: v }))} options={['Braced', 'Unbraced']} />
                    </>
                  )}
                </div>

                {/* ─── Calculate Button ───────────────── */}
                <button
                  onClick={handleCalculate}
                  disabled={calculating}
                  className="w-full mt-6 flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[hsl(222,47%,11%)] text-white font-medium text-sm transition-all duration-200 hover:bg-[hsl(222,47%,16%)] disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
                >
                  {calculating ? (
                    <>
                      <TbLoader2 className="w-4 h-4 animate-spin" />
                      <span>Calculating...</span>
                    </>
                  ) : (
                    <>
                      <TbCalculator className="w-4 h-4" />
                      <span>Calculate Design</span>
                    </>
                  )}
                </button>
              </GlassCard>

              {/* ─── Error Display ────────────────────── */}
              {errorMessage && (
                <div className="flex items-start gap-3 p-4 rounded-xl border border-[hsl(0,84%,60%)]/30 bg-[hsl(0,84%,60%)]/5 text-sm">
                  <TbExclamationCircle className="w-5 h-5 text-[hsl(0,84%,60%)] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-[hsl(0,84%,60%)]">Error</p>
                    <p className="text-foreground/80 mt-0.5">{errorMessage}</p>
                  </div>
                  <button onClick={() => setErrorMessage(null)} className="ml-auto p-1 hover:bg-[hsl(0,84%,60%)]/10 rounded transition-colors flex-shrink-0">
                    <TbX className="w-4 h-4 text-[hsl(0,84%,60%)]" />
                  </button>
                </div>
              )}

              {/* ─── Calculating State ────────────────── */}
              {calculating && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <TbLoader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                  <h3 className="text-sm font-semibold text-foreground/80 mb-1">Running Calculations</h3>
                  <p className="text-xs text-muted-foreground">Analyzing structural parameters per {selectedCode} provisions...</p>
                </div>
              )}

              {/* ─── Results Panel ────────────────────── */}
              {calculationResult && !calculating && (
                <div className="space-y-5">

                  {/* ── Summary Card ──────────────────── */}
                  <GlassCard className="p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <TbClipboard className="w-4 h-4 text-muted-foreground" />
                        Design Summary
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-accent text-muted-foreground">
                        {calculationResult?.summary?.codeUsed ?? selectedCode}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0">
                      {activeTab === 'footing' && (
                        <>
                          <SummaryRow label="Footing Length" value={calculationResult?.summary?.footingLength} />
                          <SummaryRow label="Footing Width" value={calculationResult?.summary?.footingWidth} />
                          <SummaryRow label="Footing Depth" value={calculationResult?.summary?.footingDepth} />
                          <SummaryRow label="Main Reinforcement" value={calculationResult?.summary?.reinforcementMain} />
                          <SummaryRow label="Reinforcement Spacing" value={calculationResult?.summary?.reinforcementSpacing} />
                          <SummaryRow label="Concrete Grade" value={calculationResult?.summary?.concreteGrade} />
                          <SummaryRow label="Steel Grade" value={calculationResult?.summary?.steelGrade} />
                          <SummaryRow label="Code Used" value={calculationResult?.summary?.codeUsed} />
                        </>
                      )}
                      {activeTab === 'beam' && (
                        <>
                          <SummaryRow label="Beam Width" value={calculationResult?.summary?.beamWidth} />
                          <SummaryRow label="Beam Depth" value={calculationResult?.summary?.beamDepth} />
                          <SummaryRow label="Effective Depth" value={calculationResult?.summary?.effectiveDepth} />
                          <SummaryRow label="Tension Steel" value={calculationResult?.summary?.tensionSteel} />
                          <SummaryRow label="Compression Steel" value={calculationResult?.summary?.compressionSteel} />
                          <SummaryRow label="Shear Stirrups" value={calculationResult?.summary?.shearStirrups} />
                          <SummaryRow label="Max Deflection" value={calculationResult?.summary?.maxDeflection} />
                          <SummaryRow label="Code Used" value={calculationResult?.summary?.codeUsed} />
                        </>
                      )}
                      {activeTab === 'column' && (
                        <>
                          <SummaryRow label="Column Width" value={calculationResult?.summary?.columnWidth} />
                          <SummaryRow label="Column Depth" value={calculationResult?.summary?.columnDepth} />
                          <SummaryRow label="Longitudinal Bars" value={calculationResult?.summary?.longitudinalBars} />
                          <SummaryRow label="Lateral Ties" value={calculationResult?.summary?.lateralTies} />
                          <SummaryRow label="Slenderness Ratio" value={calculationResult?.summary?.slendernessRatio} />
                          <SummaryRow label="Classification" value={calculationResult?.summary?.classification} />
                          <SummaryRow label="Capacity Utilization" value={calculationResult?.summary?.capacityUtilization} />
                          <SummaryRow label="Code Used" value={calculationResult?.summary?.codeUsed} />
                        </>
                      )}
                    </div>
                  </GlassCard>

                  {/* ── Calculation Steps Accordion ───── */}
                  {Array.isArray(calculationResult?.calculationSteps) && calculationResult.calculationSteps.length > 0 && (
                    <GlassCard className="p-5">
                      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                        <TbArrowRight className="w-4 h-4 text-muted-foreground" />
                        Calculation Steps
                      </h3>
                      <div className="space-y-2">
                        {calculationResult.calculationSteps.map((step: CalcStep, idx: number) => {
                          const stepNum = step?.stepNumber ?? idx + 1
                          const isExpanded = expandedSteps.has(stepNum)
                          return (
                            <div key={idx} className="border border-border/50 rounded-xl overflow-hidden">
                              <button
                                onClick={() => toggleStep(stepNum)}
                                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-accent/30 transition-colors"
                              >
                                <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-accent text-xs font-bold text-foreground/70 flex-shrink-0">
                                  {stepNum}
                                </span>
                                <span className="text-sm font-medium flex-1">{step?.stepTitle ?? `Step ${stepNum}`}</span>
                                {step?.codeClause && (
                                  <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">{step.codeClause}</span>
                                )}
                                {isExpanded ? <TbChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <TbChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
                              </button>
                              {isExpanded && (
                                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-border/30 bg-accent/10">
                                  {step?.formulas && (
                                    <div>
                                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Formula</span>
                                      <p className="text-sm font-mono mt-1 text-foreground/90 bg-white/50 rounded-lg px-3 py-2">{step.formulas}</p>
                                    </div>
                                  )}
                                  {step?.substitution && (
                                    <div>
                                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Substitution</span>
                                      <p className="text-sm font-mono mt-1 text-foreground/80">{step.substitution}</p>
                                    </div>
                                  )}
                                  {step?.result && (
                                    <div>
                                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Result</span>
                                      <p className="text-sm font-mono mt-1 font-semibold text-foreground">{step.result}</p>
                                    </div>
                                  )}
                                  {step?.codeClause && (
                                    <div className="flex items-center gap-1.5">
                                      <TbInfoCircle className="w-3.5 h-3.5 text-muted-foreground" />
                                      <span className="text-xs text-muted-foreground font-mono">{step.codeClause}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </GlassCard>
                  )}

                  {/* ── Compliance Checks ────────────── */}
                  {Array.isArray(calculationResult?.complianceChecks) && calculationResult.complianceChecks.length > 0 && (
                    <GlassCard className="p-5">
                      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                        <TbCheck className="w-4 h-4 text-muted-foreground" />
                        Compliance Checks
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {calculationResult.complianceChecks.map((check: ComplianceCheck, idx: number) => (
                          <div key={idx} className={`group relative flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 ${getStatusBgLight(check?.status)} border-transparent hover:shadow-sm`}>
                            <span className={`flex items-center justify-center w-5 h-5 rounded-full text-white ${getStatusColor(check?.status)}`}>
                              {getStatusIcon(check?.status)}
                            </span>
                            <div>
                              <span className="text-xs font-medium text-foreground">{check?.checkName ?? 'Check'}</span>
                              <div className="flex items-center gap-2">
                                <span className={`text-[11px] font-semibold ${getStatusTextColor(check?.status)}`}>{check?.status ?? '-'}</span>
                                {check?.utilizationRatio && (
                                  <span className="text-[10px] font-mono text-muted-foreground">({check.utilizationRatio})</span>
                                )}
                              </div>
                            </div>
                            {check?.remarks && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-lg bg-foreground text-primary-foreground text-[11px] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 shadow-lg z-10">
                                {check.remarks}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-foreground" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </GlassCard>
                  )}

                  {/* ── Reinforcement Schedule ───────── */}
                  {Array.isArray(calculationResult?.reinforcementSchedule) && calculationResult.reinforcementSchedule.length > 0 && (
                    <GlassCard className="p-5">
                      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                        <TbRuler className="w-4 h-4 text-muted-foreground" />
                        Reinforcement Schedule
                      </h3>
                      <div className="overflow-x-auto -mx-1">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-border/60">
                              {activeTab === 'footing' && (
                                <>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Direction</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bar Dia.</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Spacing</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">No. Bars</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Area</th>
                                </>
                              )}
                              {activeTab === 'beam' && (
                                <>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Location</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bar Type</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bar Dia.</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">No. Bars</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Spacing</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Area</th>
                                </>
                              )}
                              {activeTab === 'column' && (
                                <>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bar Type</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bar Dia.</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">No. Bars</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Spacing</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Area</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Location</th>
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {activeTab === 'footing' && calculationResult.reinforcementSchedule.map((row: FootingReinfRow, idx: number) => (
                              <tr key={idx} className="border-b border-border/30 last:border-0 hover:bg-accent/20 transition-colors">
                                <td className="px-3 py-2.5 text-sm">{row?.direction ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.barDiameter ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.spacing ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.numberOfBars ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.totalArea ?? '-'}</td>
                              </tr>
                            ))}
                            {activeTab === 'beam' && calculationResult.reinforcementSchedule.map((row: BeamReinfRow, idx: number) => (
                              <tr key={idx} className="border-b border-border/30 last:border-0 hover:bg-accent/20 transition-colors">
                                <td className="px-3 py-2.5 text-sm">{row?.location ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm">{row?.barType ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.barDiameter ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.numberOfBars ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.spacing ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.totalArea ?? '-'}</td>
                              </tr>
                            ))}
                            {activeTab === 'column' && calculationResult.reinforcementSchedule.map((row: ColumnReinfRow, idx: number) => (
                              <tr key={idx} className="border-b border-border/30 last:border-0 hover:bg-accent/20 transition-colors">
                                <td className="px-3 py-2.5 text-sm">{row?.barType ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.barDiameter ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.numberOfBars ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.spacing ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm font-mono">{row?.totalArea ?? '-'}</td>
                                <td className="px-3 py-2.5 text-sm">{row?.location ?? '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </GlassCard>
                  )}

                  {/* ── Design Notes ──────────────────── */}
                  {Array.isArray(calculationResult?.designNotes) && calculationResult.designNotes.length > 0 && (
                    <GlassCard className="p-5">
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                        <TbInfoCircle className="w-4 h-4 text-muted-foreground" />
                        Design Notes
                      </h3>
                      <ul className="space-y-2">
                        {calculationResult.designNotes.map((note: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-foreground/80">
                            <span className="w-1.5 h-1.5 rounded-full bg-[hsl(173,58%,39%)] mt-1.5 flex-shrink-0" />
                            <span>{typeof note === 'string' ? note : String(note ?? '')}</span>
                          </li>
                        ))}
                      </ul>
                    </GlassCard>
                  )}

                  {/* ── Generate Sketch Button ───────── */}
                  <button
                    onClick={handleGenerateSketch}
                    disabled={generatingSketch}
                    className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl border-2 border-dashed border-border hover:border-primary/40 bg-white/50 backdrop-blur-sm text-foreground font-medium text-sm transition-all duration-200 hover:bg-accent/30 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {generatingSketch ? (
                      <>
                        <TbLoader2 className="w-4 h-4 animate-spin" />
                        <span>Generating Sketch...</span>
                      </>
                    ) : (
                      <>
                        <TbPhoto className="w-4 h-4" />
                        <span>Generate Design Sketch</span>
                      </>
                    )}
                  </button>

                  {/* ── Sketch Display ────────────────── */}
                  {(sketchImageUrl || sketchData) && (
                    <GlassCard className="p-5">
                      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                        <TbPhoto className="w-4 h-4 text-muted-foreground" />
                        Design Sketch
                      </h3>
                      {sketchImageUrl && (
                        <div className="rounded-xl overflow-hidden border border-border/50 mb-4">
                          <img src={sketchImageUrl} alt="Structural design sketch" className="w-full h-auto" />
                        </div>
                      )}
                      {sketchImageUrl && (
                        <a
                          href={sketchImageUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-white/60 text-sm font-medium hover:bg-accent transition-colors mb-4"
                        >
                          <TbDownload className="w-4 h-4" />
                          Download Sketch
                        </a>
                      )}
                      {sketchData?.sketchDescription && (
                        <div className="mt-3">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Description</span>
                          <div className="mt-1.5 text-sm text-foreground/80">{renderMarkdown(sketchData.sketchDescription)}</div>
                        </div>
                      )}
                      {sketchData?.elementType && (
                        <div className="mt-3">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Element Type</span>
                          <p className="text-sm font-medium mt-1">{sketchData.elementType}</p>
                        </div>
                      )}
                      {sketchData?.dimensions && (
                        <div className="mt-3">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Dimensions</span>
                          <div className="grid grid-cols-3 gap-3 mt-1.5">
                            <div className="text-center p-2 rounded-lg bg-accent/30">
                              <p className="text-[10px] text-muted-foreground">Primary</p>
                              <p className="text-sm font-mono font-semibold">{sketchData.dimensions?.primary ?? '-'}</p>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-accent/30">
                              <p className="text-[10px] text-muted-foreground">Secondary</p>
                              <p className="text-sm font-mono font-semibold">{sketchData.dimensions?.secondary ?? '-'}</p>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-accent/30">
                              <p className="text-[10px] text-muted-foreground">Depth</p>
                              <p className="text-sm font-mono font-semibold">{sketchData.dimensions?.depth ?? '-'}</p>
                            </div>
                          </div>
                        </div>
                      )}
                      {Array.isArray(sketchData?.keyAnnotations) && sketchData!.keyAnnotations.length > 0 && (
                        <div className="mt-3">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Key Annotations</span>
                          <ul className="mt-1.5 space-y-1">
                            {sketchData!.keyAnnotations.map((ann, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-foreground/80">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                                {String(ann ?? '')}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </GlassCard>
                  )}
                </div>
              )}

              {/* ─── Empty State (No results, not calculating) */}
              {!calculationResult && !calculating && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-accent/50 flex items-center justify-center mb-4">
                    <TbCalculator className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground/80 mb-1">Ready to Calculate</h3>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Enter your structural parameters above and click &quot;Calculate Design&quot; to get detailed analysis with code clause references. Toggle &quot;Sample Data&quot; in the header to see example results.
                  </p>
                </div>
              )}

              {/* Bottom spacer */}
              <div className="h-8" />
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
