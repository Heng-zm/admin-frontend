import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router-dom';
import { Bot, LockKeyhole, UserRound } from 'lucide-react';
import { BackendStatus } from '../components/dashboard/BackendStatus';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { toast } from '../components/ui/Toast';
import { getMe, login } from '../lib/api';
import { extractAuthUser } from '../lib/authUser';
import { useAuthStore } from '../hooks/useAuth';

export default function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, setUser } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [secret, setSecret] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  const mutation = useMutation({
    mutationFn: async () => {
      const loginResult = await login(identifier.trim(), secret);
      let me = null;
      try {
        me = await getMe();
      } catch {
        // Some backend builds return the admin identity directly from login but
        // do not return a complete /me body immediately. Keep login usable.
      }
      const user = extractAuthUser(me) ?? extractAuthUser(loginResult);
      if (!user) {
        throw new Error('Login succeeded but admin profile was not returned by the backend. Update /api/admin/auth/me when possible.');
      }
      return user;
    },
    onSuccess: (user) => {
      setUser(user);
      queryClient.invalidateQueries();
      toast.success('Welcome back', 'Admin session is active.');
      navigate('/', { replace: true });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Login failed. Please check your credentials.';
      setFormError(message);
      toast.error('Login failed', message);
    },
  });

  if (isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFormError('');
    if (!identifier.trim() || !secret) {
      setFormError('Please enter admin ID/username and password/token.');
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="safe-px flex min-h-screen items-center justify-center p-4">
      <div className="grid w-full max-w-5xl gap-5 lg:grid-cols-[1fr_420px]">
        <div className="hidden flex-col justify-center lg:flex">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-soft dark:bg-white dark:text-slate-950">
            <Bot className="h-7 w-7" />
          </div>
          <h1 className="max-w-xl text-4xl font-bold tracking-tight text-slate-950 dark:text-white">Bot Admin Frontend</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-500 dark:text-slate-400">
            Clean separated dashboard for your API-only Telegram bot backend with primary and secondary Render server failover.
          </p>
          <BackendStatus className="mt-8 max-w-2xl" />
        </div>

        <Card className="animate-fade-in">
          <CardHeader>
            <div>
              <CardTitle>Admin login</CardTitle>
              <CardDescription>Use your backend admin session credentials. Nothing sensitive is stored in localStorage.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-5 lg:hidden">
              <BackendStatus />
            </div>
            <form className="space-y-4" onSubmit={onSubmit}>
              <Input
                label="Admin ID / Username"
                name="identifier"
                autoComplete="username"
                placeholder="admin or numeric ID"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
              />
              <Input
                label="Password / Secret Token"
                name="secret"
                type="password"
                autoComplete="current-password"
                placeholder="Enter password or secret token"
                value={secret}
                onChange={(event) => setSecret(event.target.value)}
              />
              {formError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{formError}</div>
              ) : null}
              <Button type="submit" className="w-full" size="lg" isLoading={mutation.isPending}>
                <LockKeyhole className="h-4 w-4" />
                Login
              </Button>
            </form>
            <div className="mt-5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <UserRound className="h-4 w-4" />
              Cookie/session auth uses `credentials: include` for every API request.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
