import React from 'react';
import { Badge, Banner, Button, Card, currentDay, DAYS, Empty, Field, Input, Loaded, PageHeader, save, Select, showDate, Tabs, today, useAction, useApi, useConfirm } from '@sos/shared';

function AffectedPeriod({ slot }: { slot: any }) {
  const { busy, error, run } = useAction();
  const [teacher, setTeacher] = React.useState(slot.substitute_teacher_id || '');
  const available: any[] = slot.availableTeachers;
  const options = available.map((item) => ({ value: item.id, label: `${item.name}${item.subjects.includes(slot.subject) ? ` (teaches ${slot.subject})` : ''}` }));
  if (slot.substitute_teacher_id && !available.some((item) => item.id === slot.substitute_teacher_id)) options.unshift({ value: slot.substitute_teacher_id, label: slot.substitute_teacher_name });
  return (
    <li className="grid gap-3 border-b border-line p-5 last:border-0 lg:grid-cols-[1fr_22rem] lg:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-2"><b className="font-semibold">Period {slot.period_number}, {slot.class_name}-{slot.section}</b>{slot.substitute_teacher_id ? <Badge tone="good">Covered by {slot.substitute_teacher_name}</Badge> : <Badge tone="bad">Needs a substitute</Badge>}</div>
        <p className="text-muted">{slot.subject}, {slot.time_slot}. {slot.teacher_name} is absent{slot.substitution_date && ` on ${showDate(slot.substitution_date)}`}.</p>
        <Banner>{error}</Banner>
      </div>
      <div className="flex gap-2">
        <Select aria-label={`Substitute for period ${slot.period_number}, ${slot.class_name}-${slot.section}`} placeholder={options.length ? 'Choose a free teacher' : 'No teacher is free'} value={teacher} onChange={(event) => setTeacher(event.target.value)} options={options} />
        <Button disabled={!teacher || teacher === slot.substitute_teacher_id} busy={!!busy} onClick={() => void run(() => save('POST', '/admin/substitutions/assign', { slotId: slot.id, substituteTeacherId: teacher, substituteSubject: slot.subject }))}>Assign</Button>
      </div>
    </li>
  );
}

export function Substitutions() {
  const [day, setDay] = React.useState(currentDay());
  const query = useApi(`/admin/substitutions/affected?dayOfWeek=${day}`);
  const staff = useApi('/admin/employees?department=Teaching');
  const confirm = useConfirm();
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({ teacherId: '', date: today() });
  const [saved, setSaved] = React.useState('');
  const mark = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaved('');
    const teacher = staff.data?.employees.find((item: any) => item.id === form.teacherId);
    if (!teacher || !form.date) { setError('Choose a teacher and a date.'); return; }
    if (!await confirm({ title: 'Mark teacher absent', detail: `${teacher.name} will be recorded as absent on ${showDate(form.date)}. This replaces any attendance already saved for that day.`, action: 'Mark absent', danger: true })) return;
    void run(async () => {
      const result = await save('POST', `/admin/teachers/${teacher.id}/mark-absent`, { date: form.date });
      setDay(result.dayOfWeek);
      setSaved(result.affectedSlots.length ? `${teacher.name} is marked absent. ${result.affectedSlots.length} periods need a substitute.` : `${teacher.name} is marked absent. No periods are affected.`);
    });
  };
  const slots: any[] = query.data?.affectedSlots || [];
  return <>
    <PageHeader title="Substitutions" detail="Mark a teacher absent, then give each period to a teacher who is free." />
    <div className="grid gap-5">
      <Card title="Mark a teacher absent">
        <form onSubmit={(event) => void mark(event)} className="grid items-end gap-4 sm:grid-cols-[1fr_12rem_auto]">
          <Field label="Teacher"><Select placeholder="Select a teacher" value={form.teacherId} onChange={(event) => setForm({ ...form, teacherId: event.target.value })} options={(staff.data?.employees || []).map((item: any) => ({ value: item.id, label: item.name }))} /></Field>
          <Field label="Date"><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
          <Button type="submit" kind="danger" busy={!!busy}>Mark absent</Button>
        </form>
        <div className="mt-4 empty:hidden"><Banner>{error || staff.error}</Banner>{saved && <Banner tone="good">{saved}</Banner>}</div>
      </Card>
      <Tabs label="Day" value={day} onChange={setDay} options={DAYS} />
      <Card title="Affected periods" flush><Loaded query={query}>{slots.length ? <ul>{slots.map((slot) => <AffectedPeriod key={slot.id} slot={slot} />)}</ul> : <Empty>No absent teachers on this day.</Empty>}</Loaded></Card>
    </div>
  </>;
}
