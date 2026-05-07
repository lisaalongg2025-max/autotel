import { Shield, Github, ExternalLink } from 'lucide-react'

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-green-900/30 bg-black/50 mt-auto no-print" role="contentinfo">
      <div className="px-4 py-6">
        {/* Main footer content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-green-400" aria-hidden="true" />
              <span className="text-sm font-bold text-green-400 tracking-wider">VOID ENGINE</span>
            </div>
            <p className="text-xs text-green-400/50 leading-relaxed">
              Advanced Open Source Intelligence platform for comprehensive digital footprint analysis.
            </p>
          </div>

          {/* Legal Links */}
          <div>
            <h3 className="text-xs text-red-500 tracking-wider mb-3">LEGAL</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="/privacy" className="text-green-400/60 hover:text-green-400 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="text-green-400/60 hover:text-green-400 transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="/disclaimer" className="text-green-400/60 hover:text-green-400 transition-colors">
                  Disclaimer
                </a>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-xs text-red-500 tracking-wider mb-3">RESOURCES</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a 
                  href="https://github.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-green-400/60 hover:text-green-400 transition-colors inline-flex items-center gap-1"
                >
                  <Github className="w-3 h-3" aria-hidden="true" />
                  Source Code
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="/docs" className="text-green-400/60 hover:text-green-400 transition-colors">
                  Documentation
                </a>
              </li>
              <li>
                <a href="/api" className="text-green-400/60 hover:text-green-400 transition-colors">
                  API Reference
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="border-t border-green-900/20 pt-4 mb-4">
          <p className="text-xs text-green-400/40 leading-relaxed">
            <strong className="text-yellow-500/70">Disclaimer:</strong> This tool is intended for legitimate security research, 
            penetration testing with authorization, and personal privacy audits only. Users are solely responsible 
            for ensuring compliance with all applicable laws and regulations. Unauthorized access to computer systems 
            is illegal.
          </p>
        </div>

        {/* Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-green-400/40">
          <p>&copy; {currentYear} VOID Engine. All rights reserved.</p>
          <p className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" aria-hidden="true"></span>
            <span>System Operational</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
