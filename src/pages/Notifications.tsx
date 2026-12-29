import { Link } from 'react-router-dom';
import { Badge, Card, DataTable, Loaded, PageHeader, showDate, showDateTime, useApi } from '@sos/shared';

const sentence = (action = '') => { const words = action.replace(/_/g, ' ').toLowerCase(); return words.charAt(0).toUpperCase() + words.slice(1); };
const link = 'text-sm font-medium text-brand hover:underline';

export function Notifications() {
  const query = useApi('/admin/notifications');
  const { pendingLeaves = [], pendingSubstitutions = [], auditLogs = [] } = query.data || {};
  return <>
    <PageHeader title="Notifications" detail="What needs a decision, and what changed recently." />
    <Loaded query={query}><div className="grid items-start gap-5 xl:grid-cols-2">
      <Card title={`Leave requests (${pendingLeaves.length})`} flush action={<Link className={link} to="/admin/leaves">Decide</Link>}><DataTable rows={pendingLeaves as any[]} rowKey={(row) => row.id} message="No requests are waiting." columns={[
        { label: 'Teacher', render: (row) => row.employee_name }, { label: 'Type', render: (row) => row.leave_type }, { label: 'From', render: (row) => showDate(row.from_date) }, { label: 'To', render: (row) => showDate(row.to_date) }
      ]} /></Card>
      <Card title={`Periods without a substitute (${pendingSubstitutions.length})`} flush action={<Link className={link} to="/admin/substitutions">Assign</Link>}><DataTable rows={pendingSubstitutions as any[]} rowKey={(row) => row.id} message="Every period is covered." columns={[
        { label: 'Class', render: (row) => `${row.class_name}-${row.section}` }, { label: 'Period', render: (row) => `${row.day_of_week}, period ${row.period_number}` }, { label: 'Subject', render: (row) => row.subject }, { label: 'Absent teacher', render: (row) => row.teacher_name }
      ]} /></Card>
      <Card title="Recent activity" flush className="xl:col-span-2"><DataTable rows={auditLogs as any[]} rowKey={(row) => row.id} message="No activity yet." columns={[
        { label: 'What happened', render: (row) => <>{sentence(row.action)}<span className="block text-sm font-normal text-muted">{row.details}</span></> }, { label: 'By', render: (row) => <Badge>{sentence(row.actor_role)}</Badge> }, { label: 'When', render: (row) => showDateTime(row.created_at) }
      ]} /></Card>
    </div></Loaded>
  </>;
}
