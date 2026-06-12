'use client';

import Link from 'next/link';
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Toast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().default(false),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    setMessage(null);

    try {
      await login(values.email, values.password, values.rememberMe);
      router.push('/dashboard');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  });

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
            <form className="space-y-4" onSubmit={onSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="email">
                  Email address
                </label>
                <Input id="email" type="email" {...register('email')} />
                {errors.email ? <p className="text-sm text-red-600">{errors.email.message}</p> : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="password">
                  Password
                </label>
                <Input id="password" type="password" {...register('password')} />
                {errors.password ? <p className="text-sm text-red-600">{errors.password.message}</p> : null}
              </div>
              <label className="flex items-center gap-3 text-sm text-muted-foreground" htmlFor="rememberMe">
                <input id="rememberMe" type="checkbox" className="h-4 w-4 rounded border border-border" {...register('rememberMe')} />
                Remember me on this device
              </label>
              <Button className="w-full" disabled={submitting} type="submit">
                {submitting ? 'Authenticating...' : 'Sign in'}
              </Button>
            </form>
            {message ? <Toast className="mt-4" title="Authentication failed" description={message} variant="error" /> : null}
            <div className="mt-6 flex flex-col gap-3 text-sm text-muted-foreground">
              <p>Need an administrator invitation to access the platform?</p>
              <Link className={cn(buttonVariants({ variant: 'outline' }), 'w-full')} href="/register">
                Create account with invitation token
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
