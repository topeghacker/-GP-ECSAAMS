import Link from 'next/link';
import { ClipboardList, GraduationCap, LayoutDashboard, ScanLine, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/students', label: 'Students', icon: GraduationCap },
  { href: '/examinations', label: 'Examinations', icon: ClipboardList },
  { href: '/attendance', label: 'Attendance', icon: ScanLine },
  { href: '/security', label: 'Security', icon: Shield },
];

export function Sidebar({ className }: { className?: string }) {
  return (
    <aside className={cn('w-full rounded-3xl border border-border bg-card p-6 shadow-panel', className)}>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">GP-ECSAAMS</p>
        <h2 className="mt-2 text-xl font-semibold">Operations Console</h2>
      </div>
      <nav className="space-y-2">
        {navigation.map(({ href, icon: Icon, label }) => (
          <Link key={href} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition hover:bg-muted" href={href}>
            <Icon className="h-4 w-4 text-primary" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
