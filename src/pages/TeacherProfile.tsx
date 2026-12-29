import React from 'react';
import { FileUp, KeyRound, Pencil, Trash2, UserCheck, UserX } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AttendancePhotoRow, Banner, Button, Card, countStatus, DataTable, Details, Empty, fileUrl, IconButton, Loaded, Loading, PageHeader, save, Select, showDate, Stats, StatusBadge, Tabs, useAction, useApi, useConfirm } from '@sos/shared';
import { AllocationForm, Credentials, CredentialsDialog, issuePassword, StaffForm } from './staff';

const MAX_FILE = 4 * 1024 * 1024;

function Documents({ employee }: { employee: any }) {
  const { busy, error, setError, run } = useAction();
  const confirm = useConfirm();
  const [type, setType] = React.useState('ID Proof');
  const input = React.useRef<HTMLInputElement>(null);
  const upload = (file?: File) => {
    if (input.current) input.current.value = '';
    if (!file) return;
    if (file.size > MAX_FILE) { setError('Choose a file smaller than 4 MB.'); return; }
    const body = new FormData();
    body.append('docType', type);
    body.append('document', file);
    void run(() => save('POST', `/admin/employees/${employee.id}/documents`, body));
  };
  const remove = async (doc: any) => {
    if (await confirm({ title: 'Delete document', detail: `${doc.file_name} will be deleted permanently.`, action: 'Delete', danger: true })) void run(() => save('DELETE', `/admin/employees/${employee.id}/documents/${doc.id}`), doc.id);
  };
  return (
    <Card title="Documents" flush action={<div className="flex items-center gap-2">
      <Select aria-label="Document type" className="w-auto" value={type} onChange={(event) => setType(event.target.value)} options={['ID Proof', 'Qualification', 'Joining Letter']} />
      <input ref={input} type="file" hidden accept="application/pdf,image/*" onChange={(event) => upload(event.target.files?.[0])} />
      <Button kind="outline" icon={FileUp} busy={busy === 'save'} onClick={() => input.current?.click()}>Upload</Button>
    </div>}>
      {error && <div className="p-4"><Banner>{error}</Banner></div>}
      <DataTable rows={employee.documents as any[]} rowKey={(row) => row.id} message="No documents uploaded." columns={[
        { label: 'File', render: (row) => (row.file_url ? <a className="text-brand hover:underline" href={fileUrl(row.file_url)} target="_blank" rel="noreferrer">{row.file_name}</a> : row.file_name) },
        { label: 'Type', render: (row) => row.doc_type },
        { label: 'Uploaded', render: (row) => showDate(row.uploaded_at) },
        { label: 'Delete', right: true, render: (row) => <IconButton icon={Trash2} label={`Delete ${row.file_name}`} disabled={!!busy} onClick={() => void remove(row)} /> }
      ]} />
    </Card>
  );
}

function History({ id }: { id: string }) {
  const query = useApi(`/admin/employees/${id}/attendance`);
  const records: any[] = query.data?.records || [];
  const totals = countStatus(records);
  return (
    <Loaded query={query}><div className="grid gap-5">
      <Stats items={[{ label: 'Days recorded', value: totals.total }, { label: 'Present', value: totals.Present, tone: 'good' }, { label: 'Absent', value: totals.Absent, tone: 'bad' }, { label: 'Half days', value: totals['Half Day'], tone: 'warn' }]} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card title="Daily record" flush><DataTable rows={records} rowKey={(row) => row.id} message="No attendance recorded yet." columns={[
          { label: 'Date', render: (row) => showDate(row.date) }, { label: 'In', render: (row) => row.check_in_time || '—' }, { label: 'Out', render: (row) => row.check_out_time || '—' },
          { label: 'Method', render: (row) => row.method }, { label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
        ]} /></Card>
        <Card title="Geotagged photos" flush>{query.data?.events.length ? <ul>{query.data.events.map((event: any) => <AttendancePhotoRow key={event.id} event={event} />)}</ul> : <Empty>No geotagged photos yet.</Empty>}</Card>
      </div>
    </div></Loaded>
  );
}

export function TeacherProfile() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const staff = useApi('/admin/employees');
  const accounts = useApi('/admin/accounts');
  const setup = useApi('/admin/classes');
  const { busy, error, run } = useAction();
  const [tab, setTab] = React.useState<'Profile' | 'Classes' | 'Attendance' | 'Documents'>('Profile');
  const [open, setOpen] = React.useState<'edit' | 'assign' | ''>('');
  const [credentials, setCredentials] = React.useState<Credentials | null>(null);
  const employee = staff.data?.employees.find((item: any) => item.id === id);
  if (!employee) return staff.loading ? <Loading /> : <><PageHeader title="Staff profile" /><Banner onRetry={staff.reload}>{staff.error || 'This staff member no longer exists.'}</Banner></>;

  const account = accounts.data?.accounts.find((item: any) => item.employee_id === id);
  const allocations: any[] = (setup.data?.allocations || []).filter((item: any) => item.teacher_id === id);
  const teaching = employee.department === 'Teaching';

  const password = async () => {
    if (account && !await confirm({ title: 'Reset password', detail: `${employee.name}'s current password stops working and they are signed out everywhere, including the mobile app.`, action: 'Reset password' })) return;
    void run(async () => setCredentials(await issuePassword(employee)), 'password');
  };
  const toggle = async () => {
    const active = !account.is_active;
    if (!active && !await confirm({ title: 'Deactivate login', detail: `${employee.name} is signed out at once and cannot sign in on the website or the mobile app until you activate the login again. No records are deleted.`, action: 'Deactivate', danger: true })) return;
    void run(() => save('PATCH', `/admin/employees/${id}/account`, { active }), 'account');
  };
  const remove = async () => {
    if (!await confirm({ title: 'Delete staff member', danger: true, action: 'Delete permanently', detail: <>
      <p>This permanently deletes {employee.name} together with their attendance history, leave requests, class assignments and documents. It cannot be undone.</p>
      {account && <p className="mt-2">To only stop them signing in, deactivate the login instead.</p>}
    </> })) return;
    if (await run(() => save('DELETE', `/admin/employees/${id}`), 'delete')) navigate('/admin/teachers', { replace: true });
  };
  const unassign = async (item: any) => {
    if (await confirm({ title: 'Remove class', detail: `${employee.name} will no longer be assigned ${item.subject_name} in ${item.class_name}-${item.section}. Timetable periods stay as they are.`, action: 'Remove', danger: true })) void run(() => save('DELETE', `/admin/allocations/${item.id}`), item.id);
  };

  return <>
    <Link to="/admin/teachers" className="text-sm font-medium text-brand hover:underline">Teachers and staff</Link>
    <PageHeader title={employee.name} detail={`${employee.employee_id}, ${employee.role_title}`}>
      <Button kind="outline" icon={Pencil} onClick={() => setOpen('edit')}>Edit</Button>
      <Button kind="danger" icon={Trash2} busy={busy === 'delete'} onClick={() => void remove()}>Delete</Button>
    </PageHeader>
    <div className="grid gap-5">
      <Banner>{error}</Banner>
      <Tabs label="Profile sections" value={tab} onChange={setTab} options={teaching ? ['Profile', 'Classes', 'Attendance', 'Documents'] : ['Profile', 'Attendance', 'Documents']} />
      {tab === 'Profile' && <div className="grid items-start gap-5 xl:grid-cols-3">
        <Card title="Details" className="xl:col-span-2"><Details items={[
          ['Department', employee.department], ['Status', <StatusBadge status={employee.status} />], ['Mobile', employee.phone], ['Email', employee.email],
          ['Qualification', employee.qualification], ['Joined', employee.joining_date && showDate(employee.joining_date)], ['Class teacher of', employee.assigned_class], ['Subjects', employee.subjects.join(', ')]
        ]} /></Card>
        {teaching && <Card title="Sign-in account"><Loaded query={accounts}>
          <Details items={[['Login', <StatusBadge status={account ? (account.is_active ? 'Active' : 'Deactivated') : 'No login'} />], ['Sign-in email', account?.login_email]]} />
          <div className="mt-5 flex flex-wrap gap-2">
            {(!account || !!account.is_active) && <Button kind="outline" icon={KeyRound} busy={busy === 'password'} onClick={() => void password()}>{account ? 'Reset password' : 'Create login'}</Button>}
            {account && <Button kind={account.is_active ? 'danger' : 'primary'} icon={account.is_active ? UserX : UserCheck} busy={busy === 'account'} onClick={() => void toggle()}>{account.is_active ? 'Deactivate' : 'Activate'}</Button>}
          </div>
        </Loaded></Card>}
      </div>}
      {tab === 'Classes' && <Card title="Assigned classes" flush action={<Button small onClick={() => setOpen('assign')}>Assign class</Button>}>
        <Loaded query={setup}><DataTable rows={allocations} rowKey={(row) => row.id} message="No classes assigned yet." columns={[
          { label: 'Class', render: (row) => `${row.class_name}-${row.section}` }, { label: 'Subject', render: (row) => row.subject_name },
          { label: 'Remove', right: true, render: (row) => <IconButton icon={Trash2} label={`Remove ${row.class_name}-${row.section} ${row.subject_name}`} disabled={!!busy} onClick={() => void unassign(row)} /> }
        ]} /></Loaded>
      </Card>}
      {tab === 'Attendance' && <History id={id} />}
      {tab === 'Documents' && <Documents employee={employee} />}
    </div>
    {open === 'edit' && <StaffForm employee={employee} onClose={() => setOpen('')} />}
    {open === 'assign' && <AllocationForm teacherId={id} onClose={() => setOpen('')} />}
    {credentials && <CredentialsDialog credentials={credentials} onClose={() => setCredentials(null)} />}
  </>;
}
