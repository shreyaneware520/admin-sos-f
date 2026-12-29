import React from 'react';
import { Banner, Button, Card, DataTable, Loaded, PageHeader, save, showDate, StatusBadge, Tabs, useAction, useApi, useConfirm } from '@sos/shared';

export function Leaves() {
  const query = useApi('/admin/leaves');
  const confirm = useConfirm();
  const { busy, error, run } = useAction();
  const [status, setStatus] = React.useState('Pending');
  const all: any[] = query.data?.leaves || [];
  const rows = all.filter((leave) => status === 'All' || leave.status === status);
  const decide = async (leave: any, decision: 'Approved' | 'Rejected') => {
    const approve = decision === 'Approved';
    if (await confirm({ title: `${approve ? 'Approve' : 'Reject'} leave`, detail: `${leave.employee_name}: ${leave.leave_type}, ${showDate(leave.from_date)} to ${showDate(leave.to_date)}.`, action: approve ? 'Approve' : 'Reject', danger: !approve })) void run(() => save('PATCH', `/admin/leaves/${leave.id}`, { status: decision }), leave.id);
  };
  return <>
    <PageHeader title="Leave" detail="Requests from teachers." />
    <div className="grid gap-4">
      <Banner>{error}</Banner>
      <Tabs label="Status" value={status} onChange={setStatus} options={['Pending', 'Approved', 'Rejected', 'All'].map((value) => ({ value, label: `${value} (${value === 'All' ? all.length : all.filter((leave) => leave.status === value).length})` }))} />
      <Card flush><Loaded query={query}><DataTable key={status} rows={rows} rowKey={(row) => row.id} message={status === 'Pending' ? 'No requests are waiting.' : 'No requests here.'} columns={[
        { label: 'Teacher', render: (row) => row.employee_name }, { label: 'Type', render: (row) => row.leave_type },
        { label: 'Dates', render: (row) => `${showDate(row.from_date)} to ${showDate(row.to_date)}` }, { label: 'Reason', render: (row) => row.reason }, { label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
        { label: 'Decision', right: true, render: (row) => (row.status === 'Pending' ? <span className="inline-flex gap-2"><Button small busy={busy === row.id} onClick={() => void decide(row, 'Approved')}>Approve</Button><Button small kind="danger" disabled={!!busy} onClick={() => void decide(row, 'Rejected')}>Reject</Button></span> : '—') }
      ]} /></Loaded></Card>
    </div>
  </>;
}
