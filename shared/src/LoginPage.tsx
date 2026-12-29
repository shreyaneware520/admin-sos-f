import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Role, useAuth } from './auth';
import { useAction } from './hooks';
import { Brand } from './Shell';
import { Banner, Button, Field, IconButton, Input } from './ui';

export function LoginPage({ role, title, detail, idLabel, idHint, forgot, children }: { role: Role; title: string; detail: string; idLabel: string; idHint: string; forgot: string; children?: React.ReactNode }) {
  const { user, login, ended } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({ id: '', password: '', remember: true });
  const [visible, setVisible] = React.useState(false);
  const [help, setHelp] = React.useState(false);
  React.useEffect(() => { document.title = `${title} | School of Scholars, Katol`; }, [title]);
  if (user) return <Navigate to={from?.startsWith(`/${user.role}`) ? from : `/${user.role}`} replace />;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.id.trim() || !form.password) { setError(`Enter your ${idLabel.toLowerCase()} and password.`); return; }
    void run(async () => {
      const signedIn = await login(form.id, form.password, role, form.remember);
      navigate(from?.startsWith(`/${signedIn.role}`) ? from : `/${signedIn.role}`, { replace: true });
    });
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(20rem,5fr)_7fr]">
      <div className="hidden flex-col justify-between bg-navy p-10 text-white lg:flex">
        <Brand portal="Katol" />
        <div><p className="max-w-sm text-4xl leading-tight font-semibold tracking-tight">{title}</p><p className="mt-4 max-w-sm text-white/75">{detail}</p></div>
        <p className="text-sm text-white/60">School of Scholars, Katol</p>
      </div>
      <main className="grid place-items-center p-5">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Brand portal="Katol" /></div>
          <h1 className="text-2xl font-semibold tracking-tight">{title} sign in</h1>
          {children}
          <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
            {ended && !error && <Banner tone="warn">Your session has ended. Please sign in again.</Banner>}
            <Banner>{error}</Banner>
            <Field label={idLabel} hint={idHint}><Input value={form.id} onChange={(event) => setForm({ ...form, id: event.target.value })} autoComplete="username" autoCapitalize="none" spellCheck={false} /></Field>
            <div className="relative">
              <Field label="Password"><Input type={visible ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="current-password" className="pr-12" /></Field>
              <IconButton icon={visible ? EyeOff : Eye} label={visible ? 'Hide password' : 'Show password'} className="absolute right-0 bottom-0" onClick={() => setVisible(!visible)} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" className="size-4 accent-brand" checked={form.remember} onChange={(event) => setForm({ ...form, remember: event.target.checked })} />Keep me signed in</label>
              <button type="button" className="min-h-11 font-medium text-brand hover:underline" onClick={() => setHelp(!help)}>Forgot password?</button>
            </div>
            {help && <Banner tone="warn">{forgot}</Banner>}
            <Button type="submit" busy={!!busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
          </form>
        </div>
      </main>
    </div>
  );
}
