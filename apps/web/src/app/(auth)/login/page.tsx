'use client';

import { useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Toast } from '@/components/ui/toast';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';

export default function LoginPage() {
  const setSession = useAuthStore((state) => state.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await apiClient.post<{ accessToken: string; user: { email: string; role: string } }>(
        '/auth/login',
        { email, password },
      );

      setSession({
        accessToken: response.accessToken,
        email: response.user.email,
        role: response.user.role,
      });
      setMessage('Authentication successful. Redirect the user to the workspace after route guards are added.');
    } catch (error) {
      const friendlyMessage = error instanceof Error ? error.message : 'Unable to authenticate.';
      setMessage(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-grid px-6 py-10">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <div className="grid w-full max-w-6xl gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-3xl border border-border/60 bg-card/80 p-10 shadow-panel backdrop-blur">
          <div className="mb-10 flex items-center gap-3 text-primary">
            <ShieldCheck className="h-9 w-9" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">Enterprise SaaS</p>
              <h1 className="text-4xl font-semibold text-foreground">GP-ECSAAMS</h1>
            </div>
          </div>
          <h2 className="max-w-2xl text-3xl font-semibold leading-tight">
            Secure examination operations, anonymised assessment, and script chain-of-custody at GP Schools scale.
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              'Encrypted identity vault for candidate protection',
              'AI-ready operational workflows with provider abstraction',
              'Anonymous marking and moderation controls across programmes',
            ].map((item) => (
              <div key={item} className="rounded-2xl border border-border/70 bg-background/80 p-5 text-sm text-muted-foreground">
                <Sparkles className="mb-3 h-4 w-4 text-primary" />
                {item}
              </div>
            ))}
          </div>
        </section>

        <Card className="border-border/70 bg-card/90 shadow-panel backdrop-blur">
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>
              Access your examination dashboard using the credentials issued by the school administrator.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="email">
                  Email address
                </label>
                <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="password">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <Button className="w-full" disabled={loading} type="submit">
                {loading ? 'Authenticating...' : 'Sign in'}
              </Button>
            </form>
            {message ? <Toast className="mt-4" title="Authentication status" description={message} /> : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
