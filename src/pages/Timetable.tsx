import React from 'react';
import { Plus } from 'lucide-react';
import { Banner, Button, Card, currentDay, DAYS, Dialog, Empty, Field, Input, Loaded, PageHeader, save, Select, Tabs, useAction, useApi, useConfirm } from '@sos/shared';
import { classOptions, subjectOptions } from './staff';

const slotState = (slot: any) => (!slot.is_absent_slot ? null : slot.substitute_teacher_id ? <span className="block text-sm font-medium text-brand">Substitute: {slot.substitute_teacher_name}</span> : <span className="block text-sm font-medium text-bad">Teacher absent</span>);

function PeriodForm({ slot, group, day, period, slots, onClose }: { slot?: any; group: string; day: string; period?: number; slots: any[]; onClose: () => void }) {
  const [className, section] = group.split(' - ');
  const staff = useApi('/admin/employees?department=Teaching');
  const setup = useApi('/admin/classes');
  const confirm = useConfirm();
  const { busy, error, setError, run } = useAction();
  const timeOf = (number: string) => slots.find((item) => String(item.period_number) === number)?.time_slot || '';
  const free = period ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((number) => !slots.some((item) => item.day_of_week === day && item.period_number === number)) ?? 1;
  const [form, setForm] = React.useState({
    dayOfWeek: slot?.day_of_week || day, periodNumber: String(slot?.period_number || free), timeSlot: slot?.time_slot || timeOf(String(free)),
    subject: slot?.subject || '', teacherId: slot?.teacher_id || '', room: slot?.room || ''
  });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: event.target.value });
  const pickSubject = (subject: string) => {
    const usual = setup.data?.allocations.find((item: any) => item.class_name === className && item.section === section && item.subject_name === subject);
    setForm({ ...form, subject, teacherId: usual?.teacher_id || form.teacherId });
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.subject || !form.teacherId || !form.timeSlot.trim()) { setError('Choose a subject and teacher, and enter the time.'); return; }
    void run(async () => { await save(slot ? 'PUT' : 'POST', slot ? `/admin/timetables/${slot.id}` : '/admin/timetables', { ...form, periodNumber: Number(form.periodNumber), className, section }); onClose(); });
  };
  const remove = async () => {
    if (await confirm({ title: 'Delete period', detail: `${slot.subject} on ${slot.day_of_week}, period ${slot.period_number}, will be removed from the timetable of ${className}-${section}.`, action: 'Delete', danger: true })) void run(async () => { await save('DELETE', `/admin/timetables/${slot.id}`); onClose(); }, 'delete');
  };
  return (
    <Dialog title={`${slot ? 'Edit' : 'Add'} period, ${className}-${section}`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {error && <div className="sm:col-span-2"><Banner>{error}</Banner></div>}
        <Field label="Day"><Select value={form.dayOfWeek} onChange={set('dayOfWeek')} options={DAYS} /></Field>
        <Field label="Period"><Select value={form.periodNumber} onChange={(event) => setForm({ ...form, periodNumber: event.target.value, timeSlot: timeOf(event.target.value) || form.timeSlot })} options={Array.from({ length: 12 }, (_, index) => String(index + 1))} /></Field>
        <Field label="Subject"><Select placeholder="Select a subject" value={form.subject} onChange={(event) => pickSubject(event.target.value)} options={subjectOptions(setup.data, staff.data?.employees)} /></Field>
        <Field label="Teacher"><Select placeholder="Select a teacher" value={form.teacherId} onChange={set('teacherId')} options={(staff.data?.employees || []).map((item: any) => ({ value: item.id, label: item.name }))} /></Field>
        <Field label="Time"><Input value={form.timeSlot} onChange={set('timeSlot')} placeholder="08:00 AM - 08:45 AM" /></Field>
        <Field label="Room"><Input value={form.room} onChange={set('room')} /></Field>
        <div className="flex justify-end gap-2 sm:col-span-2">{slot && <Button kind="danger" className="mr-auto" busy={busy === 'delete'} onClick={() => void remove()}>Delete</Button>}<Button kind="outline" onClick={onClose}>Cancel</Button><Button type="submit" busy={busy === 'save'}>Save</Button></div>
      </form>
    </Dialog>
  );
}

const Slot = ({ slot, onEdit }: { slot: any; onEdit: () => void }) => {
  const body = <><span className="block font-medium">{slot.subject}</span><span className="block text-sm text-muted">{slot.teacher_name}{slot.room && `, ${slot.room}`}</span>{slotState(slot)}</>;
  return slot.is_recess ? <div className="p-2.5 text-muted">{slot.subject}</div>
    : <button type="button" onClick={onEdit} className="w-full rounded-lg bg-tint p-2.5 text-left hover:bg-brand-soft">{body}</button>;
};

export function Timetable() {
  const setup = useApi('/admin/classes');
  const groups = classOptions(setup.data);
  const [picked, setPicked] = React.useState('');
  const group = picked || groups[0] || '';
  const [className, section] = group.split(' - ');
  const query = useApi(group ? `/admin/timetables?${new URLSearchParams({ className, section })}` : null);
  const [day, setDay] = React.useState(currentDay());
  const [form, setForm] = React.useState<{ slot?: any; day: string; period?: number } | null>(null);
  const slots: any[] = query.data?.slots || [];
  const periods = [...new Set(slots.map((slot) => slot.period_number as number))].sort((a, b) => a - b);
  const at = (dayName: string, period: number) => slots.find((slot) => slot.day_of_week === dayName && slot.period_number === period);
  return <>
    <PageHeader title="Timetable" detail="Select a period to change it. Teachers and students see changes at once.">
      <Select aria-label="Class" className="w-auto" value={group} onChange={(event) => setPicked(event.target.value)} options={groups} />
      <Button icon={Plus} disabled={!group} onClick={() => setForm({ day })}>Add period</Button>
    </PageHeader>
    <Banner onRetry={setup.reload}>{setup.error}</Banner>
    <Loaded query={query}>
      {!slots.length ? <Card><Empty>No periods for this class yet.</Empty></Card> : <>
        <div className="hidden overflow-x-auto rounded-xl border border-line bg-white lg:block">
          <table className="w-full min-w-[60rem] table-fixed text-left align-top">
            <thead><tr className="border-b border-line text-sm text-muted"><th scope="col" className="w-32 px-3 py-2.5 font-medium">Period</th>{DAYS.map((name) => <th key={name} scope="col" className={`px-2 py-2.5 font-medium ${name === currentDay() ? 'text-brand' : ''}`}>{name}</th>)}</tr></thead>
            <tbody>{periods.map((period) => <tr key={period} className="border-b border-line last:border-0">
              <th scope="row" className="px-3 py-2 align-top font-medium">{period}<span className="block text-xs font-normal text-muted">{slots.find((slot) => slot.period_number === period)?.time_slot}</span></th>
              {DAYS.map((name) => { const slot = at(name, period); return <td key={name} className="p-1.5 align-top">{slot ? <Slot slot={slot} onEdit={() => setForm({ slot, day: name })} /> : <button type="button" aria-label={`Add ${name} period ${period}`} onClick={() => setForm({ day: name, period })} className="grid min-h-14 w-full place-items-center rounded-lg border border-dashed border-line text-muted hover:bg-tint"><Plus className="size-4" aria-hidden /></button>}</td>; })}
            </tr>)}</tbody>
          </table>
        </div>
        <div className="grid gap-4 lg:hidden">
          <Tabs label="Day" value={day} onChange={setDay} options={DAYS} />
          {slots.some((slot) => slot.day_of_week === day) ? <ol className="grid gap-3">{slots.filter((slot) => slot.day_of_week === day).sort((a, b) => a.period_number - b.period_number).map((slot) => <li key={slot.id} className="rounded-xl border border-line bg-white p-3"><p className="mb-2 text-sm text-muted">Period {slot.period_number}, {slot.time_slot}</p><Slot slot={slot} onEdit={() => setForm({ slot, day })} /></li>)}</ol> : <Card><Empty>No periods on this day.</Empty></Card>}
        </div>
      </>}
    </Loaded>
    {form && <PeriodForm {...form} group={group} slots={slots} onClose={() => setForm(null)} />}
  </>;
}
