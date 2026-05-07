import { useState, useCallback, useRef, useEffect } from 'react'
import './index.css'
import {
  Zap, Upload, Loader2, Globe, Database,
  Users, Mail, Shield,
  AlertTriangle, CheckCircle, ChevronDown, ChevronUp, ExternalLink,
  Image, Eye, Search, X, Copy, RotateCcw, FileJson, Printer
} from 'lucide-react'
import { startScan, getScanStatus, getScanResults } from '@/lib/api'
import type { OSINTScanResults, TargetType, HIBPBreach, UsernameSearchResult } from '@/types/osint'
import { ToastContainer } from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import { Footer } from '@/components/Footer'
import { SocialProof } from '@/components/SocialProof'

interface DataSection {
  title: string
  icon: React.ReactNode
  data: { label: string; value: string; link?: string }[]
}

function App() {
  const [searchTerm, setSearchTerm] = useState('')
  const [targetType, setTargetType] = useState<TargetType>('email')
  const [isScanning, setIsScanning] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [scanProgress, setScanProgress] = useState(0)
  const [scanMessage, setScanMessage] = useState('')
  const [expandedSections, setExpandedSections] = useState<string[]>(['breaches', 'social_profiles', 'image_results'])
  const [scanResults, setScanResults] = useState<OSINTScanResults | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploadedImage, setUploadedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toast = useToast()

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      toast.success('Connection restored')
    }
    const handleOffline = () => {
      setIsOnline(false)
      toast.warning('You are offline. Some features may not work.')
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section)
        ? prev.filter(s => s !== section)
        : [...prev, section]
    )
  }

  // Detect target type from input
  const detectTargetType = useCallback((input: string): TargetType => {
    if (!input) return 'email'
    
    // Email pattern
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) {
      return 'email'
    }
    
    // IP address pattern
    if (/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(input)) {
      return 'ip'
    }
    
    // Phone number pattern (basic)
    if (/^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(input.replace(/\s/g, ''))) {
      return 'phone'
    }
    
    // URL pattern (for image search)
    if (input.startsWith('http://') || input.startsWith('https://')) {
      return 'image'
    }
    
    // Default to username
    return 'username'
  }, [])

  const handleInputChange = (value: string) => {
    setSearchTerm(value)
    setTargetType(detectTargetType(value))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadedImage(file)
      setImagePreview(URL.createObjectURL(file))
      setTargetType('image')
    }
  }

  const clearImage = () => {
    setUploadedImage(null)
    setImagePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    if (!searchTerm) {
      setTargetType('email')
    }
  }

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleScan()
    }
  }

  const handleScan = async () => {
    if (!searchTerm.trim() && !uploadedImage) return
    if (!isOnline) {
      toast.error('Cannot scan while offline. Please check your connection.')
      return
    }
    
    // Clear previous intervals
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    
    setIsScanning(true)
    setShowResults(false)
    setScanProgress(0)
    setScanMessage('Initializing scan...')
    setError(null)
    setScanResults(null)
    setExpandedSections(['breaches', 'social_profiles', 'image_results'])

    try {
      // For image uploads, we'd normally upload first, but for now use URL
      const target = uploadedImage ? imagePreview || '' : searchTerm
      const type = uploadedImage ? 'image' : targetType

      toast.info(`Starting ${type} scan for: ${target.substring(0, 30)}${target.length > 30 ? '...' : ''}`)

      // Start the scan
      const scan = await startScan({ 
        target, 
        target_type: type 
      })

      // Poll for status
      pollIntervalRef.current = setInterval(async () => {
        try {
          const status = await getScanStatus(scan.id)
          setScanProgress(status.progress)
          
          if (status.progress < 30) {
            setScanMessage('Querying breach databases...')
          } else if (status.progress < 50) {
            setScanMessage('Scanning social platforms...')
          } else if (status.progress < 75) {
            setScanMessage('Deep web enumeration...')
          } else {
            setScanMessage('Cross-referencing data points...')
          }

          if (status.status === 'completed') {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
            const results = await getScanResults(scan.id)
            setScanResults(results)
            setIsScanning(false)
            setShowResults(true)
            setScanProgress(100)
            toast.success('Scan completed successfully!')
          } else if (status.status === 'failed') {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
            setError('Scan failed. Please try again.')
            setIsScanning(false)
            toast.error('Scan failed. Please try again.')
          }
        } catch (err) {
          console.error('Poll error:', err)
        }
      }, 1000)

      // Timeout after 60 seconds
      timeoutRef.current = setTimeout(() => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
        if (isScanning) {
          setError('Scan timed out. Please try again.')
          setIsScanning(false)
          toast.warning('Scan timed out. Please try again.')
        }
      }, 60000)
    } catch (err: any) {
      console.error('Scan error:', err)
      setError(err.message || 'Failed to start scan')
      setIsScanning(false)
      toast.error(err.message || 'Failed to start scan')
    }
  }

  // Build sections from real scan results
  const buildSections = (): DataSection[] => {
    if (!scanResults?.results) return []

    const sections: DataSection[] = []

    // HIBP Breaches
    if (scanResults.results.hibp?.breaches?.length) {
      const breaches = scanResults.results.hibp.breaches as HIBPBreach[]
      sections.push({
        title: 'DATA BREACHES',
        icon: <Database className="w-4 h-4" />,
        data: breaches.map(breach => ({
          label: `${breach.Name} (${breach.BreachDate})`,
          value: breach.DataClasses?.join(', ') || 'Unknown data exposed',
        }))
      })
    }

    // Hunter.io Email Info
    if (scanResults.results.hunter) {
      const hunter = scanResults.results.hunter as any
      sections.push({
        title: 'EMAIL INTELLIGENCE',
        icon: <Mail className="w-4 h-4" />,
        data: [
          { label: 'Status', value: hunter.status || 'Unknown' },
          { label: 'Deliverable', value: hunter.result || 'Unknown' },
          { label: 'Score', value: hunter.score ? `${hunter.score}%` : 'N/A' },
          hunter.domain && { label: 'Domain', value: hunter.domain },
          hunter.organization && { label: 'Organization', value: hunter.organization },
        ].filter(Boolean) as { label: string; value: string }[]
      })
    }

    // Shodan IP Intelligence
    if (scanResults.results.shodan) {
      const shodan = scanResults.results.shodan as any
      sections.push({
        title: 'IP INTELLIGENCE',
        icon: <Globe className="w-4 h-4" />,
        data: [
          { label: 'IP Address', value: shodan.ip_str || 'Unknown' },
          { label: 'Country', value: shodan.country_name || 'Unknown' },
          { label: 'City', value: shodan.city || 'Unknown' },
          { label: 'ISP', value: shodan.isp || 'Unknown' },
          { label: 'Organization', value: shodan.org || 'Unknown' },
          { label: 'Open Ports', value: shodan.ports?.join(', ') || 'None detected' },
          shodan.vulns?.length && { label: 'Vulnerabilities', value: shodan.vulns.join(', ') },
        ].filter(Boolean) as { label: string; value: string }[]
      })
    }

    // Username Search Results
    if (scanResults.results.username) {
      const usernames = scanResults.results.username as UsernameSearchResult[]
      const found = usernames.filter(u => u.exists)
      const notFound = usernames.filter(u => !u.exists)
      
      if (found.length > 0) {
        sections.push({
          title: 'SOCIAL PROFILES FOUND',
          icon: <Users className="w-4 h-4" />,
          data: found.map(u => ({
            label: u.platform,
            value: u.url,
            link: u.url,
          }))
        })
      }

      if (notFound.length > 0) {
        sections.push({
          title: 'PLATFORMS NOT FOUND',
          icon: <Search className="w-4 h-4" />,
          data: notFound.slice(0, 10).map(u => ({
            label: u.platform,
            value: 'Not registered',
          }))
        })
      }
    }

    // TinEye Results
    if (scanResults.results.tineye) {
      const tineye = scanResults.results.tineye as any
      if (tineye.matches?.length > 0) {
        sections.push({
          title: 'REVERSE IMAGE MATCHES',
          icon: <Image className="w-4 h-4" />,
          data: tineye.matches.slice(0, 10).map((match: any) => ({
            label: match.domain || 'Unknown',
            value: match.image_url || match.backlinks?.[0]?.url || 'No URL',
            link: match.backlinks?.[0]?.url,
          }))
        })
      }
    }

    // Google Vision Results
    if (scanResults.results.vision) {
      const vision = scanResults.results.vision as any
      
      if (vision.labels?.length > 0) {
        sections.push({
          title: 'IMAGE LABELS',
          icon: <Eye className="w-4 h-4" />,
          data: vision.labels.slice(0, 10).map((label: any) => ({
            label: label.description,
            value: `${(label.score * 100).toFixed(0)}% confidence`,
          }))
        })
      }

      if (vision.webEntities?.length > 0) {
        sections.push({
          title: 'WEB ENTITIES',
          icon: <Globe className="w-4 h-4" />,
          data: vision.webEntities.filter((e: any) => e.description).slice(0, 10).map((entity: any) => ({
            label: entity.description,
            value: entity.score ? `${(entity.score * 100).toFixed(0)}% relevance` : 'Related',
          }))
        })
      }

      if (vision.faces?.length > 0) {
        sections.push({
          title: 'FACE DETECTION',
          icon: <Users className="w-4 h-4" />,
          data: vision.faces.map((face: any, i: number) => ({
            label: `Face ${i + 1}`,
            value: [
              face.joy !== 'VERY_UNLIKELY' && `Joy: ${face.joy}`,
              face.anger !== 'VERY_UNLIKELY' && `Anger: ${face.anger}`,
              face.surprise !== 'VERY_UNLIKELY' && `Surprise: ${face.surprise}`,
            ].filter(Boolean).join(', ') || 'Neutral expression',
          }))
        })
      }

      if (vision.text?.length > 0) {
        sections.push({
          title: 'TEXT DETECTED (OCR)',
          icon: <Search className="w-4 h-4" />,
          data: [{
            label: 'Extracted Text',
            value: vision.text[0]?.substring(0, 200) + (vision.text[0]?.length > 200 ? '...' : ''),
          }]
        })
      }
    }

    // PimEyes Results
    if (scanResults.results.pimeyes) {
      const pimeyes = scanResults.results.pimeyes as any
      if (pimeyes.matches?.length > 0) {
        sections.push({
          title: 'FACIAL RECOGNITION MATCHES',
          icon: <Eye className="w-4 h-4" />,
          data: pimeyes.matches.slice(0, 10).map((match: any) => ({
            label: match.siteName || 'Unknown site',
            value: `${(match.confidence * 100).toFixed(0)}% match`,
            link: match.sourceUrl,
          }))
        })
      }
    }

    return sections
  }

  const sections = showResults ? buildSections() : []

  // Calculate summary stats
  const getStats = () => {
    if (!scanResults?.results) return { platforms: 0, breaches: 0, locations: 0, images: 0 }
    
    const platforms = (scanResults.results.username as UsernameSearchResult[] || []).filter(u => u.exists).length
    const breaches = (scanResults.results.hibp?.breaches as HIBPBreach[] || []).length
    const locations = scanResults.results.shodan ? 1 : 0
    const images = (scanResults.results.tineye as any)?.total_results || 0
    
    return { platforms, breaches, locations, images }
  }

  const stats = getStats()

  // Copy results to clipboard
  const copyResults = async () => {
    if (!scanResults) return
    try {
      await navigator.clipboard.writeText(JSON.stringify(scanResults, null, 2))
      toast.success('Results copied to clipboard!')
    } catch {
      toast.error('Failed to copy results')
    }
  }

  // Export as JSON
  const exportJSON = () => {
    if (!scanResults) return
    const data = JSON.stringify(scanResults, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `osint-report-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported successfully!')
  }

  // Print results
  const printResults = () => {
    window.print()
  }

  // Start new scan
  const newScan = () => {
    setSearchTerm('')
    setShowResults(false)
    setScanResults(null)
    setError(null)
    clearImage()
  }

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono flex flex-col">
      {/* Skip Navigation Link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="bg-yellow-500/20 border-b border-yellow-500/50 px-4 py-2 text-center text-yellow-400 text-xs" role="alert">
          You are currently offline. Some features may not be available.
        </div>
      )}

      {/* Header */}
      <header className="px-4 pt-6 pb-4 border-b border-green-900/50 no-print" role="banner">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full border-2 border-green-400 flex items-center justify-center" aria-hidden="true">
              <Zap className="w-4 h-4 text-green-400" />
            </div>
            <h1 className="text-lg font-bold tracking-wider text-green-400">VOID ENGINE</h1>
            <span className="text-xs text-red-500 tracking-widest" aria-label="version 2.0">v2.0</span>
          </div>
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            <span className="text-xs text-green-400/60">{showResults ? 'SCAN COMPLETE' : isScanning ? 'SCANNING' : 'READY'}</span>
            <div className={`w-2 h-2 rounded-full transition-all duration-300 ${showResults ? 'bg-green-500' : isScanning ? 'bg-yellow-500 animate-pulse' : 'bg-green-500/30'}`} aria-hidden="true"></div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="px-4 py-6 flex-1" role="main">
        {/* Hero Section */}
        <div className="mb-6 animate-fade-in">
          <h2 className="text-sm tracking-widest text-red-500 mb-1">DEEP SEARCH ENGINE</h2>
          <p className="text-green-400/60 text-xs">Enter any identifier for comprehensive OSINT extraction</p>
        </div>

        {/* Input Fields */}
        <div className="space-y-4 mb-6">
          <div className="border border-gray-800 rounded p-3 bg-gray-900/30 transition-all duration-300 hover:border-green-500/30 focus-within:border-green-500/50">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="search-input" className="text-xs text-red-500 tracking-wider">TARGET IDENTIFIER</label>
              <span className="text-xs text-green-400/40 uppercase" aria-live="polite">{targetType}</span>
            </div>
            <input
              id="search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter email, username, IP, or image URL..."
              className="w-full bg-transparent text-green-400 placeholder-gray-700 text-sm focus:outline-none transition-colors"
              disabled={isScanning}
              aria-label="Search target"
              aria-disabled={isScanning}
            />
            <p className="text-xs text-green-400/40 mt-1">Tip: Press Ctrl+Enter to scan</p>
          </div>

          <div className="border border-gray-800 rounded p-3 bg-gray-900/30 transition-all duration-300 hover:border-green-500/30">
            <label htmlFor="file-input" className="text-xs text-red-500 tracking-wider block mb-2">UPLOAD IMAGE (For Reverse Search)</label>
            <input
              id="file-input"
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              disabled={isScanning}
              aria-label="Upload image file"
            />
            {imagePreview ? (
              <div className="relative animate-fade-in">
                <img src={imagePreview} alt="Uploaded image preview" className="max-h-32 rounded border border-gray-700" />
                <button
                  onClick={clearImage}
                  className="absolute top-1 right-1 p-1 bg-red-500/80 rounded hover:bg-red-500 transition-colors"
                  aria-label="Remove uploaded image"
                  title="Remove image"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 text-green-400/50 text-sm cursor-pointer hover:text-green-400/70 transition-colors w-full p-2 rounded hover:bg-green-500/5"
                aria-label="Upload image file"
              >
                <Upload className="w-4 h-4" />
                <span>Drop image or browse</span>
              </button>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 border border-red-500/50 rounded bg-red-500/10 text-red-400 text-sm animate-fade-in" role="alert" aria-live="assertive">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
              <div>{error}</div>
            </div>
          </div>
        )}

        {/* Scan Button */}
        <button
          onClick={handleScan}
          disabled={isScanning || (!searchTerm.trim() && !uploadedImage)}
          className="w-full py-4 text-center border border-red-500/50 rounded bg-red-500/10 text-red-400 font-bold tracking-widest text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-500/20 hover:border-red-500 transition-all duration-300 mb-6 active:scale-95"
          aria-busy={isScanning}
        >
          {isScanning ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              [ DEEP SCANNING... ]
            </span>
          ) : (
            '[ INITIATE DEEP SCAN ]'
          )}
        </button>

        {/* Status Indicators */}
        <div className="flex flex-wrap gap-4 mb-6 text-xs" role="status" aria-label="Available OSINT services">
          {[
            { name: 'HIBP', active: true },
            { name: 'HUNTER', active: true },
            { name: 'SHERLOCK', active: true },
            { name: 'SHODAN', active: true },
            { name: 'TINEYE', active: false },
            { name: 'VISION', active: false },
          ].map(service => (
            <div key={service.name} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full transition-all ${service.active ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`} aria-hidden="true"></div>
              <span className="text-green-400/60">{service.name}</span>
            </div>
          ))}
        </div>

        {/* Progress Bar */}
        {isScanning && (
          <div className="mb-6 border border-red-500/50 rounded p-4 bg-red-500/5 animate-fade-in" role="progressbar" aria-valuenow={scanProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Scan progress">
            <div className="flex items-center gap-2 mb-3">
              <Loader2 className="w-4 h-4 text-green-400 animate-spin" aria-hidden="true" />
              <span className="text-xs text-green-400">SCANNING DEEP WEB LAYERS</span>
            </div>
            <div className="h-3 bg-gray-900 rounded overflow-hidden mb-2">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-red-500 transition-all duration-200 ease-out"
                style={{ width: `${scanProgress}%` }}
                aria-hidden="true"
              ></div>
            </div>
            <div className="space-y-1 text-xs font-mono text-green-400/60">
              <p>{`> ${scanMessage} ${scanProgress}%`}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {showResults && (
          <div className="space-y-3 animate-fade-in" role="region" aria-label="Scan results">
            {/* Summary Card */}
            <div className="border border-green-500/50 rounded p-4 bg-green-500/5 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-green-400 font-bold tracking-wider">SCAN COMPLETE</span>
                </div>
                <span className="text-xs text-green-400/60">
                  {scanResults?.scan.target_type?.toUpperCase()} SCAN
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="border border-green-500/30 rounded p-2">
                  <p className="text-2xl text-green-400 font-bold">{stats.platforms}</p>
                  <p className="text-xs text-green-400/60">Platforms</p>
                </div>
                <div className="border border-red-500/30 rounded p-2">
                  <p className="text-2xl text-red-400 font-bold">{stats.breaches}</p>
                  <p className="text-xs text-green-400/60">Breaches</p>
                </div>
                <div className="border border-yellow-500/30 rounded p-2">
                  <p className="text-2xl text-yellow-400 font-bold">{stats.locations}</p>
                  <p className="text-xs text-green-400/60">IPs</p>
                </div>
                <div className="border border-blue-500/30 rounded p-2">
                  <p className="text-2xl text-blue-400 font-bold">{stats.images}</p>
                  <p className="text-xs text-green-400/60">Images</p>
                </div>
              </div>
            </div>

            {/* No Results Message */}
            {sections.length === 0 && (
              <div className="border border-gray-800 rounded p-6 text-center">
                <Search className="w-8 h-8 text-green-400/30 mx-auto mb-2" />
                <p className="text-green-400/60 text-sm">No results found for this target.</p>
                <p className="text-green-400/40 text-xs mt-1">The target may not have any publicly available data.</p>
              </div>
            )}

            {/* Expandable Data Sections */}
            {sections.map((section) => (
              <div key={section.title} className="border border-gray-800/50 rounded overflow-hidden">
                <button
                  onClick={() => toggleSection(section.title)}
                  className="w-full px-4 py-3 flex items-center justify-between bg-gray-900/50 hover:bg-gray-900 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-red-500">{section.icon}</span>
                    <span className="text-xs text-green-400 tracking-wider">{section.title}</span>
                    <span className="text-xs text-green-400/40">({section.data.length})</span>
                  </div>
                  {expandedSections.includes(section.title) ? (
                    <ChevronUp className="w-4 h-4 text-green-400/60" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-green-400/60" />
                  )}
                </button>

                {expandedSections.includes(section.title) && (
                  <div className="px-4 py-3 bg-black/50">
                    <div className="space-y-2">
                      {section.data.map((item, i) => (
                        <div key={i} className="flex items-start justify-between py-2 border-b border-gray-800/30 last:border-0">
                          <span className="text-xs text-green-400/60 w-32 flex-shrink-0">{item.label}</span>
                          {item.link ? (
                            <a 
                              href={item.link} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-sm text-blue-400 hover:text-blue-300 text-right flex-1 ml-2 flex items-center justify-end gap-1"
                            >
                              <span className="truncate max-w-[200px]">{item.value}</span>
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                            </a>
                          ) : (
                            <span className="text-sm text-green-400 text-right flex-1 ml-2 break-words">{item.value}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Risk Assessment */}
            {stats.breaches > 0 && (
              <div className="border border-yellow-500/50 rounded p-4 bg-yellow-500/5 mt-6">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-yellow-500" />
                  <span className="text-xs text-yellow-500 tracking-wider">RISK ASSESSMENT</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-400/60">Overall Risk Score:</span>
                    <span className={`font-bold ${stats.breaches > 3 ? 'text-red-400' : stats.breaches > 1 ? 'text-yellow-400' : 'text-green-400'}`}>
                      {stats.breaches > 3 ? 'HIGH' : stats.breaches > 1 ? 'MEDIUM' : 'LOW'} ({Math.min(stats.breaches * 2, 10)}/10)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-400/60">Breach Exposure:</span>
                    <span className="text-red-400">{stats.breaches} breach{stats.breaches !== 1 ? 'es' : ''} detected</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-400/60">Digital Footprint:</span>
                    <span className="text-yellow-400">{stats.platforms} platform{stats.platforms !== 1 ? 's' : ''} found</span>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-6 no-print">
              <button 
                onClick={newScan}
                className="py-3 border border-blue-500/30 rounded text-blue-400/70 text-xs hover:bg-blue-500/10 hover:border-blue-500/50 transition-colors flex items-center justify-center gap-2"
                aria-label="Start new scan"
              >
                <RotateCcw className="w-4 h-4" />
                NEW SCAN
              </button>
              <button 
                onClick={copyResults}
                className="py-3 border border-green-500/30 rounded text-green-400/70 text-xs hover:bg-green-500/10 hover:border-green-500/50 transition-colors flex items-center justify-center gap-2"
                aria-label="Copy results to clipboard"
              >
                <Copy className="w-4 h-4" />
                COPY
              </button>
              <button 
                onClick={exportJSON}
                className="py-3 border border-green-500/30 rounded text-green-400/70 text-xs hover:bg-green-500/10 hover:border-green-500/50 transition-colors flex items-center justify-center gap-2"
                aria-label="Export as JSON"
              >
                <FileJson className="w-4 h-4" />
                EXPORT
              </button>
              <button 
                onClick={printResults}
                className="py-3 border border-gray-500/30 rounded text-gray-400/70 text-xs hover:bg-gray-500/10 hover:border-gray-500/50 transition-colors flex items-center justify-center gap-2"
                aria-label="Print results"
              >
                <Printer className="w-4 h-4" />
                PRINT
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Social Proof Widget */}
      <SocialProof />

      {/* Toast Notifications */}
      <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
    </div>
  )
}

export default App
