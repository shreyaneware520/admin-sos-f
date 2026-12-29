import { Link } from 'react-router-dom';
import { Badge, Banner, Card, DataTable, Empty, Loaded, NoticeCard, PageHeader, Photo, showDate, showDateTime, showTime, Stats, today, useApi, useLiveAttendance, weekday } from '@sos/shared';
import { SyncNote } from './Live';

const more = 'text-sm font-medium text-brand hover:underline';

export function Dashboard() {
  const query = useApi('/admin/dashboard');
  const alerts = useApi('/admin/notifications');
  const live = useLiveAttendance(8);
  const kpis = query.data?.kpis;
  const staff = live.data?.summary;
  const waiting = alerts.data && [
    { to: '/admin/leaves', count: alerts.data.pendingLeaves.length, text: 'leave requests to decide' },
    { to: '/admin/substitutions', count: alerts.data.pendingSubstitutions.length, text: 'periods without a substitute' }
  ].filter((item) => item.count > 0);

  return <>
    <PageHeader title="Dashboard" detail={`${weekday(today())}, ${showDate(today())}`}><SyncNote lastSync={live.lastSync} error={live.error} /></PageHeader>
    <div className="grid gap-5">
      <Banner onRetry={query.reload}>{query.error}</Banner>
      <Stats items={[
        { label: 'Students', value: kpis?.totalStudents, note: 'enrolled' },
        { label: 'Teachers', value: staff?.totalTeachers, note: kpis && `${kpis.totalStaff} staff in all` },
        { label: 'Teachers present', value: staff?.present, tone: 'good', note: staff && `${staff.notMarked} not marked yet` },
        { label: 'Teachers absent', value: staff?.absent, tone: 'bad', note: kpis && `${kpis.pendingSubstitutions} periods need a substitute` },
        { label: 'Students present', value: kpis?.studentsPresentToday, tone: 'good', note: 'from today’s roll calls' },
        { label: 'Students absent', value: kpis?.studentsAbsentToday, tone: 'bad', note: 'from today’s roll calls' }
      ]} />
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <Card title="Latest teacher photos" className="xl:col-span-2" action={<Link className={more} to="/admin/attendance/live">Open Live System</Link>}>
          {live.data?.events.length ? <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">{live.data.events.map((event) => (
            <li key={event.id} className="min-w-0">
              <Photo src={event.photo_url} alt={`${event.teacher_name} ${event.attendance_type} photo`} className="aspect-square w-full" />
              <p className="mt-1.5 truncate text-sm font-medium">{event.teacher_name}</p>
              <p className="text-xs text-muted">{event.attendance_type}, {showDateTime(event.captured_at)}</p>
            </li>
          ))}</ul> : <Empty>{live.data ? 'No check-in photos yet.' : live.error || 'Loading…'}</Empty>}
        </Card>
        <Card title="Needs attention" action={<Link className={more} to="/admin/notifications">All notifications</Link>}>
          <Loaded query={alerts} empty={!waiting?.length} message="Nothing is waiting for you.">
            <ul className="grid gap-2">{waiting?.map((item: { to: string; count: number; text: string }) => <li key={item.to}><Link to={item.to} className="flex items-center gap-3 rounded-lg bg-warn-soft px-3.5 py-3 text-warn hover:underline"><b className="text-lg tabular-nums">{item.count}</b>{item.text}</Link></li>)}</ul>
          </Loaded>
        </Card>
        <Card title="Recent attendance activity" className="xl:col-span-2" flush>
          {live.data?.events.length ? <ul>{live.data.events.slice(0, 6).map((event) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line px-5 py-3 last:border-0">
              <span className="min-w-0"><span className="font-medium">{event.teacher_name}</span> <span className="text-muted">{event.attendance_type === 'Check-In' ? 'checked in' : 'checked out'}</span><span className="block truncate text-sm text-muted">{event.address}</span></span>
              <span className="text-sm text-muted">{showDate(event.captured_at)}, {showTime(event.captured_at)}</span>
            </li>
          ))}</ul> : <Empty>{live.data ? 'No activity yet.' : 'Loading…'}</Empty>}
        </Card>
        <Card title="Classes" flush>
          <Loaded query={query} empty={!query.data?.classOverview.length}>
            <DataTable rows={(query.data?.classOverview || []) as any[]} rowKey={(row) => row.id} columns={[
              { label: 'Class', render: (row) => row.name },
              { label: 'Students', render: (row) => row.studentCount },
              { label: 'Today', render: (row) => (row.attendanceRate == null ? <Badge>Not marked</Badge> : <Badge tone="good">{row.attendanceRate}%</Badge>) }
            ]} />
          </Loaded>
        </Card>
      </div>
      {!!query.data?.notices.length && <section className="grid gap-3">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Latest notices</h2><Link className={more} to="/admin/notices">Notice board</Link></div>
        {query.data.notices.slice(0, 3).map((notice: any) => <NoticeCard key={notice.id} notice={notice} />)}
      </section>}
    </div>
  </>;
}
