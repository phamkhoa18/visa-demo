import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { LanguageProvider } from '@/app/contexts/LanguageContext';
import { Toaster } from 'sonner';
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-heading',
});

export const metadata: Metadata = {
  title: 'Piggy Legal IMMI',
  description: 'AI Assistant for Australian Migration Lawyers managing Visas.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(inter.variable, outfit.variable)}>
      <body className="font-sans font-normal text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden min-h-screen relative" suppressHydrationWarning>
        {/* Global Background Gradients: Blue to White (Top Left) and Pink to White (Bottom Right) */}
        <div className="fixed inset-0 bg-white -z-20" />
        <div className="fixed top-0 left-0 w-[100vw] h-[100vh] bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-blue-100/60 via-white/0 to-transparent -z-10 pointer-events-none" />
        <div className="fixed bottom-0 right-0 w-[100vw] h-[100vh] bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-pink-100/60 via-white/0 to-transparent -z-10 pointer-events-none" />
        
        <LanguageProvider>
          {children}
          <Toaster position="top-right" richColors />
        </LanguageProvider>
      </body>
    </html>
  );
}
