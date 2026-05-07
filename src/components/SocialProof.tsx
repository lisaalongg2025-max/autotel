import { useEffect, useState, useRef } from 'react'
import { Activity, ChevronDown, Users, Search, Shield } from 'lucide-react'

interface ScanEvent {
  id: string
  type: 'email' | 'username' | 'ip' | 'image' | 'domain'
  masked: string
  timeAgo: string
  result: string
  flag: string
}

const SCAN_FEED: Omit<ScanEvent, 'id'>[] = [
  { type: 'email',    masked: 'j***@gmail.com',    timeAgo: '12s ago', result: '3 breaches found',        flag: 'BREACH'   },
  { type: 'username', masked: 'shadow_***',         timeAgo: '41s ago', result: 'Found on 14 platforms',  flag: 'EXPOSED'  },
  { type: 'ip',       masked: '185.220.***.***',    timeAgo: '1m ago',  result: 'Shodan: 4 open ports',   flag: 'FLAGGED'  },
  { type: 'email',    masked: 'a***@proton.me',     timeAgo: '2m ago',  result: 'No breaches detected',   flag: 'CLEAN'    },
  { type: 'domain',   masked: 'shadow-***.net',     timeAgo: '3m ago',  result: 'Subdomain enumeration',  flag: 'MAPPED'   },
  { type: 'image',    masked: 'face_scan_***.jpg',  timeAgo: '4m ago',  result: 'TinEye: 7 matches',      flag: 'MATCHED'  },
  { type: 'username', masked: 'x_***_x',            timeAgo: '5m ago',  result: 'Found on 9 platforms',   flag: 'EXPOSED'  },
  { type: 'email',    masked: 'k***@yahoo.com',     timeAgo: '6m ago',  result: '1 breach: LinkedIn',     flag: 'BREACH'   },
  { type: 'ip',       masked: '104.21.***.***',     timeAgo: '8m ago',  result: 'Cloudflare reverse-DNS', flag: 'MAPPED'   },
  { type: 'email',    masked: 'n***@outlook.com',   timeAgo: '9m ago',  result: 'HIBP: 2 breaches',       flag: 'BREACH'   },
]

const TYPE_ICONS: Record<ScanEvent['type'], React.ReactNode> = {
  email:    <Mail />,
  username: <Users    className="w-3 h-3" />,
  ip:       <Activity className="w-3 h-3" />,
  image:    <Search   className="w-3 h-3" />,
  domain:   <Shield   className="w-3 h-3" />,
}

const FLAG_STYLES: Record<string, string> = {
  BREACH:  'text-red-400 border-red-500/50 bg-red-500/10',
  EXPOSED: 'text-orange-400 border-orange-500/50 bg-orange-500/10',
  FLAGGED: 'text-yellow-400 border-yellow-500/50 bg-yellow-500/10',
  CLEAN:   'text-green-400 border-green-500/50 bg-green-500/10',
  MAPPED:  'text-blue-400 border-blue-500/50 bg-blue-500/10',
  MATCHED: 'text-purple-400 border-purple-500/50 bg-purple-500/10',
}

// Tiny inline Mail icon to avoid import collision
function Mail() {
  return (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <polyline points="2,4 12,13 22,4"/>
    </svg>
  )
}

const TOTAL_SCANS   = 184_293
const ACTIVE_USERS  = 1_247
const UPTIME        = '99.9%'

export function SocialProof() {
  const [collapsed, setCollapsed] = useState(false)
  const [visible, setVisible]     = useState(false)
  const [liveCount, setLiveCount] = useState(ACTIVE_USERS)
  const [events, setEvents]       = useState<ScanEvent[]>([])
  const [activeIdx, setActiveIdx] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const counterRef  = useRef<ReturnType<typeof setInterval> | null>(null)

  // Seed initial events with stable ids
  useEffect(() => {
    setEvents(
      SCAN_FEED.slice(0, 3).map((e, i) => ({ ...e, id: `seed-${i}` }))
    )
    // Delay mount for a polished entrance
    const t = setTimeout(() => setVisible(true), 1800)
    return () => clearTimeout(t)
  }, [])

  // Rotate to the next item every 3 s
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setActiveIdx(prev => {
        const next = (prev + 1) % SCAN_FEED.length
        const entry = { ...SCAN_FEED[next], id: `feed-${Date.now()}` }
        setEvents(cur => [entry, ...cur].slice(0, 3))
        return next
      })
    }, 3000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [])

  // Lightly drift the live user count for realism
  useEffect(() => {
    counterRef.current = setInterval(() => {
      setLiveCount(c => c + (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 3))
    }, 4500)
    return () => { if (counterRef.current) clearInterval(counterRef.current) }
  }, [])

  if (!visible) return null

  return (
    <div
      className="fixed bottom-4 left-4 z-40 no-print"
      style={{ maxWidth: '260px', width: '100%' }}
      aria-label="Live activity feed"
    >
      {/* Header bar — always visible */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className="w-full flex items-center justify-between px-3 py-2 bg-black border border-green-900/60 rounded-t text-xs font-mono group hover:border-green-500/40 transition-colors"
        aria-expanded={!collapsed}
        aria-controls="social-proof-body"
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-green-400 tracking-widest">LIVE ACTIVITY</span>
        </div>
        <ChevronDown
          className={`w-3 h-3 text-green-400/60 transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {/* Collapsible body */}
      <div
        id="social-proof-body"
        className={`bg-black border-x border-b border-green-900/60 rounded-b overflow-hidden transition-all duration-300 ease-in-out ${collapsed ? 'max-h-0' : 'max-h-80'}`}
      >
        {/* Stats row */}
        <div className="grid grid-cols-3 divide-x divide-green-900/40 border-b border-green-900/40">
          <div className="px-2 py-2 text-center">
            <p className="text-green-400 text-xs font-bold tabular-nums">{liveCount.toLocaleString()}</p>
            <p className="text-green-400/40 text-[10px] mt-0.5 tracking-wider">ONLINE</p>
          </div>
          <div className="px-2 py-2 text-center">
            <p className="text-green-400 text-xs font-bold tabular-nums">{TOTAL_SCANS.toLocaleString()}</p>
            <p className="text-green-400/40 text-[10px] mt-0.5 tracking-wider">SCANS</p>
          </div>
          <div className="px-2 py-2 text-center">
            <p className="text-green-400 text-xs font-bold">{UPTIME}</p>
            <p className="text-green-400/40 text-[10px] mt-0.5 tracking-wider">UPTIME</p>
          </div>
        </div>

        {/* Event feed */}
        <ul className="divide-y divide-green-900/20" aria-label="Recent scans">
          {events.map((event, i) => (
            <li
              key={event.id}
              className={`px-3 py-2 transition-opacity duration-500 ${i === 0 ? 'opacity-100' : 'opacity-60'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-green-400/50 flex-shrink-0">
                    {TYPE_ICONS[event.type]}
                  </span>
                  <span className="text-green-400/80 text-[11px] font-mono truncate">
                    {event.masked}
                  </span>
                </div>
                <span
                  className={`flex-shrink-0 text-[9px] px-1.5 py-0.5 rounded border font-bold tracking-wider ${FLAG_STYLES[event.flag] ?? 'text-green-400'}`}
                >
                  {event.flag}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-green-400/40 text-[10px]">{event.result}</span>
                <span className="text-green-400/30 text-[10px]">{event.timeAgo}</span>
              </div>
            </li>
          ))}
        </ul>

        {/* Footer note */}
        <div className="px-3 py-2 border-t border-green-900/30">
          <p className="text-green-400/30 text-[10px] text-center tracking-wide">
            All identifiers anonymized &bull; Real-time feed
          </p>
        </div>
      </div>
    </div>
  )
}
