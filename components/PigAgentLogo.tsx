import React from 'react';
import { cn } from '@/lib/utils';
import { PiggyBank } from 'lucide-react';

export function PigAgentLogo({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-full border border-slate-100 shadow-[0_0_20px_rgba(59,130,246,0.3)] bg-gradient-to-br from-blue-50 to-pink-50 flex items-center justify-center text-slate-800", className)}>
      <PiggyBank className="w-1/2 h-1/2 text-pink-500 drop-shadow-sm" strokeWidth={1.5} />
    </div>
  );
}
