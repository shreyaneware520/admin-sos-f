import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Banner, Button, Card, DataTable, Empty, Field, Input, LiveEvent, Loading, MapPoint, PageHeader, Photo, SearchBox, Select, showDate, showSeconds, showTime, Stats, StatusBadge, schoolDay, today, useLiveAttendance } from '@sos/shared';

export const SyncNote = ({ lastSync, error }: { lastSync?: string; error: string }) => (
  <span role="status" className="inline-flex items-center gap-2 text-sm text-muted">
    <span aria-hidden className={`size-2.5 rounded-full ${error ? 'bg-bad' : lastSync ? 'bg-emerald-500' : 'bg-line'}`} />
    {error ? 'Reconnecting' : 'Live'}{lastSync && `, last synced ${showSeconds(lastSync)}`}
  </span>
);

function Entry({ event, isNew, lastSync }: { event: LiveEvent; isNew: boolean; lastSync?: string }) {
  const facts: [string, React.ReactNode][] = [
    ['Teacher ID', event.teacher_id],
    ['Teacher email', event.teacher_email || '—'],
    ['Date', showDate(schoolDay(event.captured_at))],
    ['Time', showTime(event.captured_at)],
    ['Latitude', Number(event.latitude).toFixed(6)],
    ['Longitude', Number(event.longitude).toFixed(6)],
    ['Image upload', <StatusBadge status={event.upload_status} />],
    ['Image link', <StatusBadge status={event.photo_link_status} />],
    ['Record sync', <StatusBadge status={event.record_sync_status} />],
    ['Received', showTime(event.submitted_at)],
    ['Last synced', lastSync ? showSeconds(lastSync) : '—']
  ];
  return (
    <article className={`flex flex-col gap-4 rounded-xl border bg-white p-4 sm:flex-row ${isNew ? 'border-brand-bright ring-2 ring-brand-soft' : 'border-line'}`}>
      <Photo src={event.photo_url} alt={`${event.teacher_name} ${event.attendance_type} photo`} className="aspect-[4/3] w-full shrink-0 sm:aspect-auto sm:h-52 sm:w-44" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-semibold"><Link to={`/admin/teachers/${event.teacher_key}`} className="hover:underline">{event.teacher_name}</Link></h2>
          {isNew && <Badge tone="brand">New</Badge>}<Badge tone="plain">{event.attendance_type}</Badge><StatusBadge status={event.attendance_status} />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {facts.map(([label, value]) => <div key={label} className="flex flex-wrap items-center gap-x-1.5"><dt className="text-muted">{label}</dt><dd className="font-medium tabular-nums">{value}</dd></div>)}
        </dl>
        <p className="mt-2 text-sm break-words">{event.address}</p>
        <p className="mt-1 text-sm"><MapPoint latitude={event.latitude} longitude={event.longitude} /></p>
        {event.storage_path && <p className="mt-1 text-xs break-all text-muted">Storage: {event.storage_path}</p>}
      </div>
    </article>
  );
}

export function Live() {
  const [date, setDate] = React.useState('');
  const [limit, setLimit] = React.useState('50');
  const [search, setSearch] = React.useState('');
  const [type, setType] = React.useState('');
  const { data, lastSync, error, fresh, reload } = useLiveAttendance(Number(limit), date);
  const wanted = search.trim().toLowerCase();
  const events = (data?.events || []).filter((event) =>
    (!type || event.attendance_type === type) && (!wanted || `${event.teacher_name} ${event.teacher_id} ${event.address}`.toLowerCase().includes(wanted)));

  return <>
    <PageHeader title="Live System" detail="Staff check-ins from the mobile app and the website, as they arrive.">
      <SyncNote lastSync={lastSync} error={error} />
      <Button kind="outline" icon={RefreshCw} onClick={reload}>Refresh</Button>
    </PageHeader>
    <div className="grid gap-5">
      <Banner onRetry={reload}>{error}</Banner>
      {!data ? !error && <Loading /> : <>
        <Stats items={[
          { label: 'Teachers', value: data.summary.totalTeachers }, { label: 'Present today', value: data.summary.present, tone: 'good' },
          { label: 'Absent today', value: data.summary.absent, tone: 'bad' }, { label: 'Not marked yet', value: data.summary.notMarked, tone: 'warn' }
        ]} />
        <div className="flex flex-wrap items-end gap-3">
          <SearchBox label="Search teacher, ID or place" value={search} onChange={setSearch} />
          <Field label="Date"><Input type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} /></Field>
          <Field label="Type"><Select value={type} onChange={(event) => setType(event.target.value)} options={[{ value: '', label: 'All' }, 'Check-In', 'Check-Out']} /></Field>
          <Field label="Show"><Select value={limit} onChange={(event) => setLimit(event.target.value)} options={[{ value: '25', label: 'Latest 25' }, { value: '50', label: 'Latest 50' }, { value: '100', label: 'Latest 100' }]} /></Field>
          {date && <Button kind="ghost" onClick={() => setDate('')}>All dates</Button>}
        </div>
        {events.length ? <div className="grid gap-4 xl:grid-cols-2">{events.map((event) => <Entry key={event.id} event={event} isNew={fresh.has(event.id)} lastSync={lastSync} />)}</div>
          : <Card><Empty>{data.events.length ? 'No check-ins match your filters.' : 'No geotagged check-ins yet.'}</Empty></Card>}
        <Card title={`Teachers today, ${showDate(data.date)}`} flush>
          <DataTable rows={data.teachers} rowKey={(row) => row.id} columns={[
            { label: 'Teacher', render: (row) => <Link className="text-brand hover:underline" to={`/admin/teachers/${row.id}`}>{row.name}</Link> },
            { label: 'Teacher ID', render: (row) => row.employee_id },
            { label: 'Check-in', render: (row) => row.check_in_time || '—' },
            { label: 'Check-out', render: (row) => row.check_out_time || '—' },
            { label: 'Status', render: (row) => <StatusBadge status={row.status} /> }
          ]} />
        </Card>
      </>}
    </div>
  </>;
}
