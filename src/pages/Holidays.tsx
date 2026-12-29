import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Banner, Button, dayKey, Dialog, Field, HolidayList, IconButton, Input, Loaded, PageHeader, save, Select, showDate, useAction, useApi, useConfirm } from '@sos/shared';

function HolidayForm({ holiday, onClose }: { holiday?: any; onClose: () => void }) {
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({ name: holiday?.name || '', date: dayKey(holiday?.date), type: holiday?.type || 'School Holiday' });
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.date) { setError('Enter the name and date.'); return; }
    void run(async () => { await save(holiday ? 'PUT' : 'POST', holiday ? `/admin/holidays/${holiday.id}` : '/admin/holidays', form); onClose(); });
  };
  return <Dialog title={holiday ? 'Edit holiday' : 'Add holiday'} onClose={onClose}><form onSubmit={submit} noValidate className="grid gap-4">
    <Banner>{error}</Banner>
    <Field label="Name"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
    <Field label="Date"><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
    <Field label="Type"><Select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} options={['Gazetted', 'School Holiday']} /></Field>
    <div className="flex justify-end gap-2"><Button kind="outline" onClick={onClose}>Cancel</Button><Button type="submit" busy={!!busy}>Save</Button></div>
  </form></Dialog>;
}

export function Holidays() {
  const query = useApi('/admin/holidays');
  const confirm = useConfirm();
  const { error, run } = useAction();
  const [form, setForm] = React.useState<{ holiday?: any } | null>(null);
  const remove = async (holiday: any) => {
    if (await confirm({ title: 'Delete holiday', detail: `${holiday.name} on ${showDate(holiday.date)} will be removed from the calendar.`, action: 'Delete', danger: true })) void run(() => save('DELETE', `/admin/holidays/${holiday.id}`));
  };
  return <>
    <PageHeader title="Holidays" detail="Teachers see this calendar too."><Button icon={Plus} onClick={() => setForm({})}>Add holiday</Button></PageHeader>
    <div className="grid gap-4"><Banner>{error}</Banner>
      <Loaded query={query}><HolidayList holidays={query.data?.holidays || []} actions={(holiday) => <><IconButton icon={Pencil} label={`Edit ${holiday.name}`} onClick={() => setForm({ holiday })} /><IconButton icon={Trash2} label={`Delete ${holiday.name}`} onClick={() => void remove(holiday)} /></>} /></Loaded></div>
    {form && <HolidayForm holiday={form.holiday} onClose={() => setForm(null)} />}
  </>;
}
