import React from 'react';
import { AssignmentList, Badge, Button, Card, ClassSectionManager, DataTable, Empty, fileUrl, Loaded, MapPoint, PageHeader, Photo, ResultCard, showDate, Tabs, useApi } from '@sos/shared';
import { AllocationForm } from './staff';

const parseMarks = (row: any) => { try { return { ...row, marks: JSON.parse(row.marks_json) }; } catch { return row; } };

export function Classes() {
  const [tab, setTab] = React.useState<'Classes' | 'Assignments' | 'Results' | 'Campus photos'>('Classes');
  const [assigning, setAssigning] = React.useState(false);
  const setup = useApi('/admin/classes');
  const assignments = useApi(tab === 'Assignments' ? '/admin/assignments' : null);
  const results = useApi(tab === 'Results' ? '/admin/results' : null);
  const photos = useApi(tab === 'Campus photos' ? '/admin/photos' : null);
  return <>
    <PageHeader title="Classes and academics" detail="Who teaches what, and what teachers have submitted."><Button onClick={() => setAssigning(true)}>Assign class and subject</Button></PageHeader>
    <div className="grid gap-5">
      <Tabs label="Section" value={tab} onChange={setTab} options={['Classes', 'Assignments', 'Results', 'Campus photos']} />
      {tab === 'Classes' && <>
        <ClassSectionManager catalogPath="/admin/classes" createPath="/admin/classes/sections" title="Manage class sections" />
        <Loaded query={setup} empty={!setup.data?.classes.length}>
          <div className="grid gap-5 lg:grid-cols-2">{setup.data?.classes.map((item: any) => {
            const rows = setup.data.allocations.filter((row: any) => (item.storageNames || [item.name]).includes(row.class_name)).sort((a: any, b: any) => `${a.section}${a.subject_name}`.localeCompare(`${b.section}${b.subject_name}`));
            return <Card key={item.id} title={item.name} flush action={<span className="flex gap-1.5">{item.sections.map((section: string) => <Badge key={section} tone="brand">Section {section}</Badge>)}</span>}>
              <DataTable rows={rows as any[]} rowKey={(row) => row.id} message="No subjects assigned yet." columns={[
                { label: 'Subject', render: (row) => row.subject_name }, { label: 'Section', render: (row) => row.section }, { label: 'Teacher', render: (row) => row.teacher_name }
              ]} />
            </Card>;
          })}</div>
        </Loaded>
      </>}
      {tab === 'Assignments' && <Loaded query={assignments} empty={!assignments.data?.assignments.length} message="No assignments yet."><AssignmentList showClass items={assignments.data?.assignments || []} /></Loaded>}
      {tab === 'Results' && <Loaded query={results} empty={!results.data?.results.length} message="No results yet."><div className="grid items-start gap-5 lg:grid-cols-2">{results.data?.results.map((row: any) => <ResultCard named key={row.id} result={parseMarks(row)} />)}</div></Loaded>}
      {tab === 'Campus photos' && <Loaded query={photos}>{photos.data?.photos.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{photos.data.photos.map((photo: any) => (
        <li key={photo.id} className="rounded-xl border border-line bg-white p-4">
          <Photo src={fileUrl(photo.image_url)} alt={photo.title} className="aspect-video w-full" />
          <p className="mt-3 font-medium">{photo.title}</p><p className="text-sm text-muted">{photo.uploaded_by_name}, {/^\d{4}-/.test(photo.captured_date) ? showDate(photo.captured_date) : photo.captured_date}, {photo.captured_time}</p>
          <p className="text-sm text-muted">{photo.location_details}</p><p className="text-sm"><MapPoint latitude={photo.latitude} longitude={photo.longitude} /></p>
        </li>
      ))}</ul> : <Card><Empty>No campus photos yet.</Empty></Card>}</Loaded>}
    </div>
    {assigning && <AllocationForm onClose={() => setAssigning(false)} />}
  </>;
}
