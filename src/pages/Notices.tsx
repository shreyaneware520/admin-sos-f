import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Banner, Button, Dialog, Field, IconButton, Input, Loaded, NoticeCard, PageHeader, save, Select, Tabs, TextArea, today, Toggle, useAction, useApi, useConfirm } from '@sos/shared';

const AUDIENCES = [{ value: 'All', label: 'Everyone' }, 'Teachers', 'Students'];

function NoticeForm({ onClose }: { onClose: () => void }) {
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({ title: '', content: '', targetAudience: 'All', date: today(), isUrgent: false });
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim() || !form.date) { setError('Enter the title, message and date.'); return; }
    void run(async () => { await save('POST', '/notices', form); onClose(); });
  };
  return <Dialog title="New notice" onClose={onClose}><form onSubmit={submit} noValidate className="grid gap-4">
    <Banner>{error}</Banner>
    <Field label="Title"><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
    <Field label="Message"><TextArea value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} /></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Send to"><Select value={form.targetAudience} onChange={(event) => setForm({ ...form, targetAudience: event.target.value })} options={AUDIENCES} /></Field>
      <Field label="Date"><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
    </div>
    <Toggle label="Urgent" detail="Shows a red label on the notice." checked={form.isUrgent} onChange={(isUrgent) => setForm({ ...form, isUrgent })} />
    <div className="flex justify-end gap-2"><Button kind="outline" onClick={onClose}>Cancel</Button><Button type="submit" busy={!!busy}>Publish</Button></div>
  </form></Dialog>;
}

export function Notices() {
  const query = useApi('/notices');
  const confirm = useConfirm();
  const { error, run } = useAction();
  const [filter, setFilter] = React.useState('');
  const [adding, setAdding] = React.useState(false);
  const notices = (query.data?.notices || []).filter((notice: any) => !filter || notice.target_audience === filter);
  const remove = async (notice: any) => {
    if (await confirm({ title: 'Delete notice', detail: `“${notice.title}” disappears for everyone, also in the mobile apps.`, action: 'Delete', danger: true })) void run(() => save('DELETE', `/notices/${notice.id}`));
  };
  return <>
    <PageHeader title="Notice board" detail="Published to the websites and both mobile apps."><Button icon={Plus} onClick={() => setAdding(true)}>New notice</Button></PageHeader>
    <div className="grid gap-4">
      <Banner>{error}</Banner>
      <Tabs label="Audience" value={filter} onChange={setFilter} options={[{ value: '', label: 'All notices' }, ...AUDIENCES.map((item) => (typeof item === 'string' ? { value: item, label: item } : item))]} />
      <Loaded query={query} empty={!notices.length} message="No notices here.">{notices.map((notice: any) => <NoticeCard key={notice.id} notice={notice} action={<IconButton icon={Trash2} label={`Delete ${notice.title}`} onClick={() => void remove(notice)} />} />)}</Loaded>
    </div>
    {adding && <NoticeForm onClose={() => setAdding(false)} />}
  </>;
}
