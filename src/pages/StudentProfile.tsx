import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AssignmentList, attendanceColumns, Banner, Button, Card, DataTable, Details, Empty, fileUrl, Loading, PageHeader, Photo, ResultCard, save, showDate, Stats, StatusBadge, Tabs, useAction, useApi, useConfirm } from '@sos/shared';
import { StudentForm } from './StudentForm';

export function StudentProfile() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { busy, error, run } = useAction();
  const [deleted, setDeleted] = React.useState(false);
  const query = useApi(deleted ? null : `/admin/students/${id}/record`);
  const [tab, setTab] = React.useState<'Profile' | 'Attendance' | 'Results' | 'Assignments'>('Profile');
  const [editing, setEditing] = React.useState(false);
  if (!query.data) return query.error ? <><PageHeader title="Student profile" /><Banner onRetry={query.reload}>{query.error}</Banner></> : <Loading />;
  const { student, records, results, assignments, summary } = query.data;
  const remove = async () => {
    if (!await confirm({ title: 'Delete student', danger: true, action: 'Delete permanently', detail: `This permanently deletes ${student.name} together with their attendance and results. It cannot be undone. To keep the records, edit the student and set the status to Inactive.` })) return;
    if (await run(async () => { setDeleted(true); try { await save('DELETE', `/admin/students/${id}`); } catch (e) { setDeleted(false); throw e; } })) navigate('/admin/students', { replace: true });
  };
  return <>
    <Link to="/admin/students" className="text-sm font-medium text-brand hover:underline">Students</Link>
    <PageHeader title={student.name} detail={`${student.class_name}-${student.section}, roll ${student.roll_no}`}>
      <Button kind="outline" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button><Button kind="danger" icon={Trash2} busy={!!busy} onClick={() => void remove()}>Delete</Button>
    </PageHeader>
    <div className="grid gap-5">
      <Banner>{error || query.error}</Banner>
      <Tabs label="Profile sections" value={tab} onChange={setTab} options={['Profile', 'Attendance', 'Results', 'Assignments']} />
      {tab === 'Profile' && <Card title="Details"><div className="flex flex-col gap-6 sm:flex-row">
        {student.profile_photo_url && <Photo src={fileUrl(student.profile_photo_url)} alt={`${student.name} photo`} className="size-32 shrink-0" />}
        <div className="flex-1"><Details items={[
          ['Admission number', student.admission_no], ['Status', <StatusBadge status={student.status} />], ['Parent or guardian', student.parent_name], ['Mobile', student.contact_number],
          ['Gender', student.gender], ['Date of birth', student.dob && showDate(student.dob)], ['Blood group', student.blood_group], ['House', student.house], ['Address', student.address]
        ]} /></div>
      </div></Card>}
      {tab === 'Attendance' && <><Stats items={[{ label: 'Attendance', value: summary.percentage == null ? '—' : `${summary.percentage}%`, tone: 'brand' }, { label: 'Present', value: summary.present, tone: 'good' }, { label: 'Absent', value: summary.absent, tone: 'bad' }, { label: 'Half days', value: summary.halfDay, tone: 'warn' }]} />
        <Card title="Period records" flush><DataTable rows={records as any[]} rowKey={(row) => row.id} message="No attendance recorded yet." columns={attendanceColumns} /></Card></>}
      {tab === 'Results' && (results.length ? <div className="grid items-start gap-5 lg:grid-cols-2">{results.map((result: any) => <ResultCard key={result.id} result={result} />)}</div> : <Card><Empty>No results entered yet.</Empty></Card>)}
      {tab === 'Assignments' && (assignments.length ? <AssignmentList items={assignments} /> : <Card><Empty>No assignments for this class yet.</Empty></Card>)}
    </div>
    {editing && <StudentForm student={student} onClose={() => setEditing(false)} />}
  </>;
}
