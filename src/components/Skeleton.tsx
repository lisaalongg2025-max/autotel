interface SkeletonProps {
  className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div 
      className={`skeleton bg-gray-800/50 ${className}`}
      aria-hidden="true"
    />
  )
}

export function ResultsSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in" aria-label="Loading results">
      {/* Summary Card Skeleton */}
      <div className="border border-green-500/30 rounded p-4 bg-green-500/5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Skeleton className="w-5 h-5 rounded-full" />
            <Skeleton className="w-32 h-4" />
          </div>
          <Skeleton className="w-24 h-3" />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="border border-gray-800 rounded p-2 text-center">
              <Skeleton className="w-8 h-8 mx-auto mb-1" />
              <Skeleton className="w-16 h-3 mx-auto" />
            </div>
          ))}
        </div>
      </div>

      {/* Section Skeletons */}
      {[...Array(3)].map((_, i) => (
        <div key={i} className="border border-gray-800/50 rounded overflow-hidden">
          <div className="px-4 py-3 flex items-center justify-between bg-gray-900/50">
            <div className="flex items-center gap-3">
              <Skeleton className="w-4 h-4" />
              <Skeleton className="w-32 h-4" />
              <Skeleton className="w-8 h-3" />
            </div>
            <Skeleton className="w-4 h-4" />
          </div>
          <div className="px-4 py-3 bg-black/50 space-y-3">
            {[...Array(3)].map((_, j) => (
              <div key={j} className="flex items-center justify-between py-2 border-b border-gray-800/30 last:border-0">
                <Skeleton className="w-24 h-3" />
                <Skeleton className="w-40 h-3" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function InputSkeleton() {
  return (
    <div className="space-y-4">
      <div className="border border-gray-800 rounded p-3 bg-gray-900/30">
        <Skeleton className="w-32 h-3 mb-2" />
        <Skeleton className="w-full h-8" />
      </div>
      <div className="border border-gray-800 rounded p-3 bg-gray-900/30">
        <Skeleton className="w-48 h-3 mb-2" />
        <Skeleton className="w-full h-20" />
      </div>
    </div>
  )
}
