import { Bell, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from './theme-toggle';

export function Header() {
  return (
    <header className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 shadow-panel md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-sm text-muted-foreground">Welcome back</p>
        <h1 className="text-2xl font-semibold">Examination Control Centre</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative w-full min-w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search examinations, scripts, or rooms" />
        </div>
        <button className="rounded-xl border border-border p-3 text-muted-foreground transition hover:bg-muted" type="button">
          <Bell className="h-4 w-4" />
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
