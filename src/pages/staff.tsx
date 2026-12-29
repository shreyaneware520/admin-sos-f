// Forms and dialogs shared by the teacher list and the teacher profile.
import React from 'react';
import { Copy } from 'lucide-react';
import { Banner, Button, dayKey, Dialog, Field, Input, save, Select, today, useAction, useApi } from '@sos/shared';

export type Credentials = { name: string; employeeId: string; email: string; temporaryPassword: string };
export async function issuePassword(employee: any): Promise<Credentials> {
  const issued = await save<Omit<Credentials, 'name'>>('POST', `/admin/employees/${employee.id}/credentials`);
  return { ...issued, name: employee.name };
}

/** The only time the password can be seen. The server keeps just its hash. */
export function CredentialsDialog({ credentials, onClose }: { credentials: Credentials; onClose: () => void }) {
  const [note, setNote] = React.useState('');
  const details = `Employee ID: ${credentials.employeeId}\nEmail: ${credentials.email}\nTemporary password: ${credentials.temporaryPassword}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(details); setNote('Copied.'); } catch { setNote('Copying is blocked by the browser. Select the text instead.'); }
  };
  return (
    <Dialog title={`Login for ${credentials.name}`} onClose={onClose}>
      <div className="grid gap-4">
        <Banner tone="warn">This password is shown once. Copy it now and give it to the teacher in private.</Banner>
        <pre className="rounded-lg bg-tint p-4 font-mono text-[0.95rem] whitespace-pre-wrap select-all">{details}</pre>
        <p className="text-sm text-muted">It works on the teacher website and in the Teacher &amp; Student mobile app. The teacher can change it under Profile on the website.</p>
        <div className="flex items-center justify-end gap-2"><span role="status" className="mr-auto text-sm text-muted">{note}</span><Button kind="outline" icon={Copy} onClick={() => void copy()}>Copy</Button><Button onClick={onClose}>Done</Button></div>
      </div>
    </Dialog>
  );
}

export const classOptions = (setup?: { classes: any[] }) =>
  (setup?.classes || []).flatMap((item) => item.sections.map((section: string) => `${item.name} - ${section}`)).sort();

/** The school's subject list, plus subjects that teachers have but the list does not. */
export const subjectOptions = (setup?: { subjects: any[]; allocations: any[] }, employees: any[] = []) =>
  [...new Set<string>([...(setup?.subjects || []).map((item) => item.name), ...(setup?.allocations || []).map((item) => item.subject_name), ...employees.flatMap((item) => item.subjects)])].filter(Boolean).sort();

export function StaffForm({ employee, onClose, onCreated }: { employee?: any; onClose: () => void; onCreated?: (credentials: Credentials | null, warning: string) => void }) {
  const setup = useApi('/admin/classes');
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({
    name: employee?.name || '', employeeId: employee?.employee_id || '', phone: employee?.phone || '', email: employee?.email || '',
    department: employee?.department || 'Teaching', roleTitle: employee?.role_title || '', qualification: employee?.qualification || '',
    subjects: (employee?.subjects || []).join(', '), assignedClass: employee?.assigned_class || '', password: '', confirmPassword: '',
    joiningDate: dayKey(employee?.joining_date) || today(), status: employee?.status || 'Active'
  });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: event.target.value });
  const teaching = form.department === 'Teaching';
  // The server keeps one teacher per class and subject, and leaves an existing one in place.
  const firstSubject = form.subjects.split(',')[0].trim();
  const taken = !employee && teaching && setup.data?.allocations.find((item: any) => `${item.class_name} - ${item.section}` === form.assignedClass && item.subject_name === firstSubject);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const subjects = form.subjects.split(',').map((value: string) => value.trim()).filter(Boolean);
    if (!form.name.trim() || !form.employeeId.trim()) { setError('Enter the full name and Employee ID.'); return; }
    if (form.phone.replace(/\D/g, '').length !== 10) { setError('Enter a 10-digit mobile number.'); return; }
    if (teaching && !form.email.trim()) { setError('A teacher email is required to create the login.'); return; }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) { setError('Enter a valid email address.'); return; }
    if (teaching && !subjects.length) { setError('Enter at least one subject.'); return; }
    if (teaching && !employee && form.password.length < 10) { setError('Teacher passwords must be at least 10 characters.'); return; }
    if (teaching && !employee && form.password !== form.confirmPassword) { setError('The teacher passwords do not match.'); return; }
    const roleTitle = form.roleTitle.trim() || (teaching ? `${subjects[0]} Faculty` : `${form.department} Staff`);
    void run(async () => {
      if (employee) { await save('PUT', `/admin/employees/${employee.id}`, { ...form, subjects, roleTitle }); onClose(); return; }
      const { password, confirmPassword, ...employeeFields } = form;
      await save('POST', '/admin/employees', {
        ...employeeFields, subjects, roleTitle,
        ...(teaching ? { password, confirmPassword } : {})
      });
      onCreated?.(null, teaching ? 'Teacher profile and sign-in account created.' : 'Staff member added.');
    });
  };

  return (
    <Dialog title={employee ? `Edit ${employee.name}` : 'Add staff member'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error && <div className="sm:col-span-2"><Banner>{error}</Banner></div>}
        <Field label="Full name"><Input value={form.name} onChange={set('name')} /></Field>
        <Field label="Employee ID" hint={employee ? 'Cannot be changed.' : undefined}><Input value={form.employeeId} onChange={set('employeeId')} disabled={!!employee} placeholder="EMP-1050" /></Field>
        <Field label="Mobile number"><Input type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Email" hint={employee ? 'Contact email. The sign-in email stays the same.' : teaching ? 'This will be the teacher sign-in email.' : 'Optional contact email.'}><Input type="email" autoComplete="email" value={form.email} onChange={set('email')} /></Field>
        {teaching && !employee && <>
          <Field label="Password" hint="At least 10 characters. The password is securely hashed by the backend."><Input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field>
          <Field label="Confirm password"><Input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} /></Field>
        </>}
        <Field label="Department"><Select value={form.department} onChange={set('department')} options={['Teaching', 'Admin', 'Support']} /></Field>
        <Field label="Designation" hint="Leave empty to use the subject."><Input value={form.roleTitle} onChange={set('roleTitle')} /></Field>
        {teaching && <Field label="Subjects" hint="Separate several with commas. The first is used for the class below."><Input value={form.subjects} onChange={set('subjects')} placeholder="Mathematics, Physics" /></Field>}
        {teaching && <Field label="Class teacher of"><Select value={form.assignedClass} onChange={set('assignedClass')} options={[{ value: '', label: 'No class' }, ...classOptions(setup.data)]} /></Field>}
        <Field label="Joining date"><Input type="date" value={form.joiningDate} onChange={set('joiningDate')} /></Field>
        {employee ? <Field label="Employment status"><Select value={form.status} onChange={set('status')} options={['Active', 'On Leave']} /></Field>
          : <Field label="Qualification"><Input value={form.qualification} onChange={set('qualification')} placeholder="M.Sc., B.Ed." /></Field>}
        {taken && <div className="sm:col-span-2"><Banner tone="warn">{taken.teacher_name} already teaches {firstSubject} in {form.assignedClass}, so that subject stays with them. You can change it under Classes and academics.</Banner></div>}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button kind="outline" onClick={onClose}>Cancel</Button><Button type="submit" busy={!!busy}>{employee ? 'Save changes' : teaching ? 'Add and create login' : 'Add staff member'}</Button></div>
      </form>
    </Dialog>
  );
}

/** Gives a teacher a class and subject. Replaces whoever taught it before, as the mobile app does. */
export function AllocationForm({ teacherId, onClose }: { teacherId?: string; onClose: () => void }) {
  const setup = useApi('/admin/classes');
  const staff = useApi('/admin/employees?department=Teaching');
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = React.useState({ teacherId: teacherId || '', group: '', subjectName: '' });
  const [className, section] = form.group.split(' - ');
  const current = setup.data?.allocations.find((item: any) => item.class_name === className && item.section === section && item.subject_name === form.subjectName);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.teacherId || !form.group || !form.subjectName) { setError('Choose a teacher, class and subject.'); return; }
    void run(async () => { await save('POST', '/admin/allocations', { teacherId: form.teacherId, className, section, subjectName: form.subjectName }); onClose(); });
  };
  return (
    <Dialog title="Assign class and subject" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <Banner>{error || setup.error}</Banner>
        {!teacherId && <Field label="Teacher"><Select placeholder="Select a teacher" value={form.teacherId} onChange={(event) => setForm({ ...form, teacherId: event.target.value })} options={(staff.data?.employees || []).map((item: any) => ({ value: item.id, label: `${item.name} (${item.employee_id})` }))} /></Field>}
        <Field label="Class"><Select placeholder="Select a class" value={form.group} onChange={(event) => setForm({ ...form, group: event.target.value })} options={classOptions(setup.data)} /></Field>
        <Field label="Subject"><Select placeholder="Select a subject" value={form.subjectName} onChange={(event) => setForm({ ...form, subjectName: event.target.value })} options={subjectOptions(setup.data, staff.data?.employees)} /></Field>
        {current && current.teacher_id !== form.teacherId && <Banner tone="warn">{current.teacher_name} teaches this now and will be replaced, also in the timetable.</Banner>}
        <div className="flex justify-end gap-2"><Button kind="outline" onClick={onClose}>Cancel</Button><Button type="submit" busy={!!busy}>Assign</Button></div>
      </form>
    </Dialog>
  );
}
