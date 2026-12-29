import React from 'react';
import { Banner, Button, dayKey, Dialog, Field, Input, save, Select, today, useAction, useApi } from '@sos/shared';

export function StudentForm({ student, onClose }: { student?: any; onClose: () => void }) {
  const setup = useApi('/admin/classes');
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({
    name: student?.name || '', className: student?.class_name || '', section: student?.section || '', rollNo: student?.roll_no || '', phone: student?.contact_number || '',
    gender: student?.gender || '', parentName: student?.parent_name || '', dob: dayKey(student?.dob), bloodGroup: student?.blood_group || '', house: student?.house || '',
    address: student?.address || '', status: student?.status || 'Active'
  });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: event.target.value });
  const classes: any[] = setup.data?.classes || [];
  const selectedClass = classes.find((item) => item.name === form.className || item.storageNames?.includes(form.className));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.className || !form.section || !form.rollNo.trim() || !form.gender) { setError('Enter the name, class, section, roll number and gender.'); return; }
    if (form.phone.replace(/\D/g, '').length !== 10) { setError('Enter a 10-digit mobile number.'); return; }
    void run(async () => { await (student ? save('PUT', `/admin/students/${student.id}`, form) : save('POST', '/admin/students', form)); onClose(); });
  };
  return (
    <Dialog title={student ? `Edit ${student.name}` : 'Add student'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {(error || setup.error) && <div className="sm:col-span-2"><Banner>{error || setup.error}</Banner></div>}
        <Field label="Full name"><Input value={form.name} onChange={set('name')} /></Field>
        <Field label="Roll number"><Input value={form.rollNo} onChange={set('rollNo')} /></Field>
        <Field label="Class"><Select placeholder="Select a class" value={selectedClass?.name || form.className} onChange={(event) => setForm({ ...form, className: event.target.value, section: '' })} options={classes.map((item) => item.name)} /></Field>
        <Field label="Section"><Select placeholder="Select a section" value={form.section} onChange={set('section')} options={selectedClass?.sections || []} /></Field>
        <Field label="Mobile number"><Input type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Parent or guardian"><Input value={form.parentName} onChange={set('parentName')} /></Field>
        <Field label="Gender"><Select placeholder="Select gender" value={form.gender} onChange={set('gender')} options={['Male', 'Female', 'Other']} /></Field>
        {student && <>
          <Field label="Date of birth"><Input type="date" max={today()} value={form.dob} onChange={set('dob')} /></Field>
          <Field label="Blood group"><Input value={form.bloodGroup} onChange={set('bloodGroup')} /></Field>
          <Field label="House"><Input value={form.house} onChange={set('house')} /></Field>
          <Field label="Address"><Input value={form.address} onChange={set('address')} /></Field>
          <Field label="Status"><Select value={form.status} onChange={set('status')} options={['Active', 'Inactive']} /></Field>
        </>}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button kind="outline" onClick={onClose}>Cancel</Button><Button type="submit" busy={!!busy}>{student ? 'Save changes' : 'Add student'}</Button></div>
      </form>
    </Dialog>
  );
}
