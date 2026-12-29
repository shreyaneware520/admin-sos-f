import React from 'react';
import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Button, Card, DataTable, Loaded, PageHeader, SearchBox, Select, StatusBadge, useApi, useDebounced } from '@sos/shared';
import { StudentForm } from './StudentForm';

export function Students() {
  const setup = useApi('/admin/classes');
  const [filter, setFilter] = React.useState({ className: 'All', section: 'All' });
  const [search, setSearch] = React.useState('');
  const settled = useDebounced(search.trim());
  const [adding, setAdding] = React.useState(false);
  const params = new URLSearchParams({ ...filter, search: settled }).toString();
  const query = useApi(`/admin/students?${params}`);
  const rows: any[] = query.data?.students || [];
  const classes: any[] = setup.data?.classes || [];
  const sections: string[] = filter.className === 'All' ? [...new Set<string>(classes.flatMap((item) => item.sections))].sort() : classes.find((item) => item.name === filter.className)?.sections || [];
  return <>
    <PageHeader title="Students" detail={query.data ? `${rows.length} ${rows.length === 1 ? 'student' : 'students'}` : undefined}><Button icon={UserPlus} onClick={() => setAdding(true)}>Add student</Button></PageHeader>
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox label="Search name, roll or admission number" value={search} onChange={setSearch} />
        <Select aria-label="Class" className="w-auto" value={filter.className} onChange={(event) => setFilter({ className: event.target.value, section: 'All' })} options={[{ value: 'All', label: 'All classes' }, ...classes.map((item) => item.name)]} />
        <Select aria-label="Section" className="w-auto" value={filter.section} onChange={(event) => setFilter({ ...filter, section: event.target.value })} options={[{ value: 'All', label: 'All sections' }, ...sections]} />
      </div>
      <Card flush><Loaded query={query} empty={!rows.length} message="No students match your filters.">
        <DataTable key={params} rows={rows} rowKey={(row) => row.id} columns={[
          { label: 'Name', render: (row) => <Link to={`/admin/students/${row.id}`} className="flex items-center gap-3 font-medium hover:text-brand"><Avatar name={row.name} />{row.name}</Link> },
          { label: 'Class', render: (row) => `${row.class_name}-${row.section}` }, { label: 'Roll', render: (row) => row.roll_no },
          { label: 'Admission no.', render: (row) => row.admission_no }, { label: 'Parent', render: (row) => row.parent_name || '—' },
          { label: 'Mobile', render: (row) => row.contact_number || '—' }, { label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
        ]} />
      </Loaded></Card>
    </div>
    {adding && <StudentForm onClose={() => setAdding(false)} />}
  </>;
}
