import { ThemeProvider } from '@/lib/hooks/use-theme';

export default function ConfigureLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <div className="min-h-[100dvh] w-full bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
        {children}
      </div>
    </ThemeProvider>
  );
}
