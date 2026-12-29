import React from 'react';
import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Banner, Button, Card, DataTable, Loaded, PageHeader, SearchBox, StatusBadge, Tabs, useApi, useDebounced } from '@sos/shared';
import { StaffForm } from './staff';

export function Teachers() {
  const [department, setDepartment] = React.useState('Teaching');
  const [search, setSearch] = React.useState('');
  const settled = useDebounced(search.trim());
  const query = useApi(`/admin/employees?${new URLSearchParams({ department, search: settled })}`);
  const accounts = useApi('/admin/accounts');
  const [adding, setAdding] = React.useState(false);
  const [notice, setNotice] = React.useState<{ message: string; tone: 'good' | 'warn' } | null>(null);
  const login = (id: string) => {
    if (!accounts.data) return null;
    const account = accounts.data.accounts.find((item: any) => item.employee_id === id);
    return account ? (account.is_active ? 'Active' : 'Deactivated') : 'No login';
  };
  const rows: any[] = query.data?.employees || [];
  return <>
    <PageHeader title="Teachers and staff" detail="Profiles, classes and sign-in accounts."><Button icon={UserPlus} onClick={() => setAdding(true)}>Add staff member</Button></PageHeader>
    <div className="grid gap-4">
      {notice && <Banner tone={notice.tone}>{notice.message}</Banner>}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs label="Department" value={department} onChange={setDepartment} options={[{ value: 'Teaching', label: 'Teachers' }, 'Admin', 'Support', 'All']} />
        <SearchBox label="Search name, ID or designation" value={search} onChange={setSearch} />
      </div>
      <Card flush>
        <Loaded query={query} empty={!rows.length} message={settled ? 'No one matches your search.' : 'No staff in this department yet.'}>
          <DataTable key={department + settled} rows={rows} rowKey={(row) => row.id} columns={[
            { label: 'Name', render: (row) => <Link to={`/admin/teachers/${row.id}`} className="flex items-center gap-3 font-medium hover:text-brand"><Avatar name={row.name} /><span>{row.name}<span className="block text-sm font-normal text-muted">{row.role_title}</span></span></Link> },
            { label: 'Employee ID', render: (row) => row.employee_id },
            { label: 'Mobile', render: (row) => row.phone },
            { label: 'Subjects', render: (row) => row.subjects.join(', ') || '—' },
            { label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            { label: 'Login', render: (row) => (row.department === 'Teaching' ? <StatusBadge status={login(row.id) || '…'} /> : '—') }
          ]} />
        </Loaded>
      </Card>
    </div>
    {adding && <StaffForm onClose={() => setAdding(false)} onCreated={(_credentials, message) => { setAdding(false); setNotice({ message, tone: 'good' }); }} />}
  </>;
}
