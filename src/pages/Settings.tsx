import React from 'react';
import { Banner, Button, Card, ChangePassword, Details, Field, Input, Loaded, PageHeader, save, useAction, useApi, useAuth } from '@sos/shared';

function SchoolSettings({ settings }: { settings: Record<string, string> }) {
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({ campus_name: settings.campus_name || '', academic_session: settings.academic_session || '' });
  const [saved, setSaved] = React.useState(false);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSaved(false);
    if (!form.campus_name.trim() || !form.academic_session.trim()) { setError('Enter the campus name and academic session.'); return; }
    void run(async () => { await save('PUT', '/admin/settings', form); setSaved(true); });
  };
  return <form onSubmit={submit} className="grid max-w-md gap-4">
    <Banner>{error}</Banner>{saved && <Banner tone="good">Settings saved.</Banner>}
    <Field label="Campus name"><Input value={form.campus_name} onChange={(event) => setForm({ ...form, campus_name: event.target.value })} /></Field>
    <Field label="Academic session"><Input value={form.academic_session} onChange={(event) => setForm({ ...form, academic_session: event.target.value })} /></Field>
    <div><Button type="submit" busy={!!busy}>Save settings</Button></div>
  </form>;
}

export function Settings() {
  const { user } = useAuth();
  const query = useApi('/admin/settings');
  return <>
    <PageHeader title="Profile and settings" />
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card title="My profile" className="xl:col-span-2"><Details items={[['Name', user?.name], ['Email', user?.email], ['Designation', user?.designation], ['Mobile', user?.phone]]} /></Card>
      <Card title="School"><Loaded query={query}><SchoolSettings settings={query.data?.settings || {}} /></Loaded></Card>
      <ChangePassword />
    </div>
  </>;
}
