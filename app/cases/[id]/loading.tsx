export default function Loading() {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F7F6] text-[#2F3640] font-sans">
      {/* Sidebar Skeleton */}
      <aside className="w-[240px] bg-[#1A252F] flex flex-col py-6 shrink-0">
        <div className="flex items-center px-6 pb-8 gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/10 animate-pulse"></div>
          <div className="h-5 w-24 bg-white/10 rounded animate-pulse"></div>
        </div>
        <div className="px-6 pb-4 mb-4 border-b border-white/10">
          <div className="h-4 w-32 bg-white/10 rounded animate-pulse"></div>
        </div>
        <div className="flex-1 flex flex-col gap-2 px-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-10 w-full bg-white/5 rounded animate-pulse"></div>
          ))}
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="h-[70px] bg-white border-b border-[#DCDDE1] flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-6 w-64 bg-[#F4F7F6] rounded animate-pulse"></div>
            <div className="h-6 w-20 bg-[#F4F7F6] rounded animate-pulse"></div>
          </div>
          <div className="flex items-center gap-4">
            <div className="h-8 w-8 bg-[#F4F7F6] rounded-full animate-pulse"></div>
            <div className="h-5 w-32 bg-[#F4F7F6] rounded animate-pulse"></div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 h-full">
            <div className="flex flex-col gap-5">
              {/* Stats Skeleton */}
              <div className="grid grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-[#DCDDE1] p-5 h-[104px] animate-pulse">
                    <div className="h-3 w-20 bg-[#F4F7F6] rounded mb-3"></div>
                    <div className="h-6 w-32 bg-[#F4F7F6] rounded"></div>
                  </div>
                ))}
              </div>
              {/* Content Skeleton */}
              <div className="bg-white rounded-xl border border-[#DCDDE1] p-5 h-[400px] animate-pulse">
                <div className="h-5 w-48 bg-[#F4F7F6] rounded mb-6"></div>
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-12 w-full bg-[#F4F7F6] rounded"></div>
                  ))}
                </div>
              </div>
            </div>
            {/* Red Team Sidebar Skeleton */}
            <div className="bg-[#2C3E50]/50 rounded-xl p-6 animate-pulse">
              <div className="h-6 w-48 bg-white/10 rounded mb-6"></div>
              <div className="h-24 w-full bg-white/10 rounded mb-4"></div>
              <div className="h-32 w-full bg-white/10 rounded"></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
