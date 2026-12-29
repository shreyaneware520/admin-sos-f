import React from 'react';
import { Link } from 'react-router-dom';
import { Banner, Button, Card, DataTable, dayKey, Field, Input, Loaded, PageHeader, save, SearchBox, Select, showDate, Stats, StatusBadge, Tabs, today, Toggle, useAction, useApi, useConfirm } from '@sos/shared';

function Processing({ data }: { data: any }) {
  const { busy, error, run } = useAction();
  const confirm = useConfirm();
  const { settings, processingSummary: summary } = data;
  const change = (body: object) => void run(() => save('POST', '/admin/attendance/processing/settings', body));
  const approve = async (type: 'overtime' | 'fines', count: number) => {
    if (await confirm({ title: `Approve ${type}`, detail: `All ${count} pending ${type === 'overtime' ? 'overtime entries' : 'fines'} will be approved.`, action: 'Approve all' })) void run(() => save('POST', '/admin/attendance/processing/bulk-approve', { type }), type);
  };
  return <div className="grid gap-5">
    <Banner>{error}</Banner>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card title="Rules">
        <Toggle label="Manual attendance override" detail="Lets the office correct attendance by hand." checked={settings.manualAttendanceOverride} disabled={!!busy} onChange={(manualAttendanceOverride) => change({ manualAttendanceOverride })} />
        <Toggle label="Attendance on holidays" detail="Accept attendance on declared holidays." checked={settings.attendanceOnHolidays} disabled={!!busy} onChange={(attendanceOnHolidays) => change({ attendanceOnHolidays })} />
      </Card>
      <Card title="Pending approvals"><ul className="grid gap-4">
        {([['overtime', 'Overtime entries', summary.pendingOvertime], ['fines', 'Fines', summary.pendingFines]] as const).map(([type, label, count]) => (
          <li key={type} className="flex items-center justify-between gap-3"><span><span className="font-medium">{label}</span><span className="block text-sm text-muted">{count} pending</span></span><Button kind="outline" disabled={!count} busy={busy === type} onClick={() => void approve(type, count)}>Approve all</Button></li>
        ))}
      </ul></Card>
    </div>
  </div>;
}

export function Attendance() {
  const query = useApi('/admin/attendance/system');
  const [tab, setTab] = React.useState<'Staff' | 'Students' | 'Processing'>('Staff');
  const [filter, setFilter] = React.useState({ search: '', date: '', status: '' });
  const wanted = filter.search.trim().toLowerCase();
  const rows: any[] = ((tab === 'Staff' ? query.data?.allTeacherLogs : query.data?.studentLogs) || []).filter((row: any) =>
    (!filter.date || dayKey(row.date) === filter.date) && (!filter.status || row.status === filter.status) &&
    (!wanted || `${row.employee_name || row.student_name} ${row.class_name || ''} ${row.subject || ''}`.toLowerCase().includes(wanted)));
  const summary = query.data?.processingSummary;
  return <>
    <PageHeader title="Attendance records" detail="Staff check-ins and student roll calls."><Link to="/admin/attendance/live" className="font-medium text-brand hover:underline">Open Live System</Link></PageHeader>
    <Loaded query={query}><div className="grid gap-5">
      {summary && <Stats items={[
        { label: 'Staff present today', value: summary.present, tone: 'good' }, { label: 'Staff absent today', value: summary.absent, tone: 'bad' },
        { label: 'Half days today', value: summary.halfDay, tone: 'warn' }, { label: 'Flagged today', value: query.data.fraudAlerts.length, note: 'suspicious check-ins' }
      ]} />}
      <Tabs label="Records" value={tab} onChange={setTab} options={['Staff', 'Students', 'Processing']} />
      {tab === 'Processing' ? <Processing data={query.data} /> : <>
        <div className="flex flex-wrap items-end gap-3">
          <SearchBox label={tab === 'Staff' ? 'Search staff' : 'Search student, class or subject'} value={filter.search} onChange={(search) => setFilter({ ...filter, search })} />
          <Field label="Date"><Input type="date" max={today()} value={filter.date} onChange={(event) => setFilter({ ...filter, date: event.target.value })} /></Field>
          <Field label="Status"><Select value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value })} options={[{ value: '', label: 'All' }, 'Present', 'Absent', 'Half Day']} /></Field>
        </div>
        <Card flush>
          {tab === 'Staff' ? <DataTable key="staff" rows={rows} rowKey={(row) => row.id} message="No records match your filters." columns={[
            { label: 'Name', render: (row) => <Link className="text-brand hover:underline" to={`/admin/teachers/${row.employee_id}`}>{row.employee_name}</Link> }, { label: 'Date', render: (row) => showDate(row.date) },
            { label: 'In', render: (row) => row.check_in_time || '—' }, { label: 'Out', render: (row) => row.check_out_time || '—' }, { label: 'Method', render: (row) => row.method }, { label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
          ]} /> : <DataTable key="students" rows={rows} rowKey={(row) => row.id} message="No records match your filters." columns={[
            { label: 'Student', render: (row) => <Link className="text-brand hover:underline" to={`/admin/students/${row.student_id}`}>{row.student_name}</Link> }, { label: 'Class', render: (row) => `${row.class_name}-${row.section}` },
            { label: 'Date', render: (row) => showDate(row.date) }, { label: 'Subject', render: (row) => `${row.subject} (Period ${row.period_number})` }, { label: 'Marked by', render: (row) => row.marked_by }, { label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
          ]} />}
        </Card>
        {tab === 'Students' && <p className="text-sm text-muted">Shows the latest 200 entries. For older ones, use the student attendance report under <Link to="/admin/reports" className="text-brand hover:underline">Reports</Link>.</p>}
      </>}
    </div></Loaded>
  </>;
}
