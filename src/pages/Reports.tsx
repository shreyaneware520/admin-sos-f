import React from 'react';
import { flushSync } from 'react-dom';
import { Download, Printer } from 'lucide-react';
import { addDays, Banner, Button, byMonth, Card, countStatus, dayKey, DataTable, downloadCsv, Field, Input, Loaded, PageHeader, Select, showDate, showMonth, Stats, StatusBadge, toCsv, today, useApi } from '@sos/shared';
import { PercentLine, StatusBars } from '@sos/shared/charts';

type Col = { label: string; key: string; kind?: 'date' | 'status' | 'number' };
const REPORTS: Record<string, { label: string; dated: boolean; columns: Col[] }> = {
  'staff-attendance': { label: 'Staff attendance', dated: true, columns: [{ label: 'Name', key: 'name' }, { label: 'Employee ID', key: 'employee_id' }, { label: 'Department', key: 'department' }, { label: 'Date', key: 'date', kind: 'date' }, { label: 'Check-in', key: 'check_in_time' }, { label: 'Check-out', key: 'check_out_time' }, { label: 'Method', key: 'method' }, { label: 'Location', key: 'location_details' }, { label: 'Status', key: 'status', kind: 'status' }] },
  'student-attendance': { label: 'Student attendance', dated: true, columns: [{ label: 'Student', key: 'student_name' }, { label: 'Class', key: 'class_name' }, { label: 'Section', key: 'section' }, { label: 'Roll', key: 'roll_no' }, { label: 'Date', key: 'date', kind: 'date' }, { label: 'Period', key: 'period_number', kind: 'number' }, { label: 'Subject', key: 'subject' }, { label: 'Marked by', key: 'marked_by' }, { label: 'Status', key: 'status', kind: 'status' }] },
  leave: { label: 'Leave', dated: true, columns: [{ label: 'Name', key: 'employee_name' }, { label: 'Type', key: 'leave_type' }, { label: 'From', key: 'from_date', kind: 'date' }, { label: 'To', key: 'to_date', kind: 'date' }, { label: 'Reason', key: 'reason' }, { label: 'Status', key: 'status', kind: 'status' }] },
  results: { label: 'Exam results', dated: false, columns: [{ label: 'Student', key: 'student_name' }, { label: 'Exam', key: 'exam_name' }, { label: 'Class', key: 'class_name' }, { label: 'Section', key: 'section' }, { label: 'Roll', key: 'roll_no' }, { label: 'Marks', key: 'total_obtained', kind: 'number' }, { label: 'Out of', key: 'total_max', kind: 'number' }, { label: 'Percent', key: 'percentage', kind: 'number' }, { label: 'Grade', key: 'grade' }] },
  staff: { label: 'Staff list', dated: false, columns: [{ label: 'Name', key: 'name' }, { label: 'Employee ID', key: 'employee_id' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'role_title' }, { label: 'Email', key: 'email' }, { label: 'Mobile', key: 'phone' }, { label: 'Joined', key: 'joining_date', kind: 'date' }, { label: 'Status', key: 'status', kind: 'status' }] },
  students: { label: 'Student list', dated: false, columns: [{ label: 'Name', key: 'name' }, { label: 'Admission no.', key: 'admission_no' }, { label: 'Class', key: 'class_name' }, { label: 'Section', key: 'section' }, { label: 'Roll', key: 'roll_no' }, { label: 'Gender', key: 'gender' }, { label: 'Parent', key: 'parent_name' }, { label: 'Mobile', key: 'contact_number' }, { label: 'Status', key: 'status', kind: 'status' }] }
};
const cell = (row: any, { key, kind }: Col) => (kind === 'date' ? (row[key] ? showDate(row[key]) : '') : kind === 'number' && row[key] != null ? Number(row[key]) : row[key]);

const groupBy = (rows: any[], key: (row: any) => string) => {
  const groups = new Map<string, any[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) || []), row]);
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
};

function Analytics({ type, rows, days }: { type: string; rows: any[]; days: number }) {
  const totals = countStatus(rows);
  // Short ranges read best per day, longer ones per month.
  const trend = days <= 31
    ? groupBy(rows, (row) => dayKey(row.date)).map(([day, items]) => ({ name: showDate(day).slice(0, 6), Attendance: countStatus(items).percent ?? 0 }))
    : byMonth(rows).map((month) => ({ name: showMonth(`${month.month}-01`), Attendance: month.percent ?? 0 }));
  const groups = groupBy(rows, (row) => (type === 'staff-attendance' ? row.department : `${row.class_name.replace('Class ', '')}-${row.section}`)).map(([name, items]) => ({ name, ...countStatus(items) }));
  return <div className="grid gap-5">
    <Stats items={[{ label: 'Attendance', value: `${totals.percent}%`, tone: 'brand' }, { label: 'Present', value: totals.Present, tone: 'good' }, { label: 'Absent', value: totals.Absent, tone: 'bad' }, { label: 'Half days', value: totals['Half Day'], tone: 'warn' }]} />
    <div className="no-print grid gap-5 xl:grid-cols-2">
      <Card title="Attendance over time"><PercentLine data={trend} /></Card>
      <Card title={type === 'staff-attendance' ? 'By department' : 'By class'}><StatusBars data={groups} /></Card>
    </div>
  </div>;
}

export default function Reports() {
  const [type, setType] = React.useState('staff-attendance');
  const [range, setRange] = React.useState({ from: `${today().slice(0, 8)}01`, to: today() });
  const report = REPORTS[type];
  const valid = !!range.from && !!range.to && range.from <= range.to;
  const query = useApi(!report.dated || valid ? `/admin/reports/data?${new URLSearchParams(report.dated ? { type, ...range } : { type })}` : null);
  const rows: any[] = query.data?.rows || [];
  const title = report.dated ? `${report.label}, ${showDate(range.from)} to ${showDate(range.to)}` : `${report.label}, ${showDate(today())}`;
  const month = today().slice(0, 8);
  const lastMonthEnd = addDays(`${month}01`, -1);
  return <>
    <PageHeader title="Reports" detail="Built from the school's live records.">
      <Button kind="outline" icon={Printer} disabled={!rows.length} onClick={() => window.print()}>Print or save PDF</Button>
      <Button icon={Download} disabled={!rows.length} onClick={() => downloadCsv(title, toCsv(rows, report.columns.map((column) => ({ label: column.label, value: (row) => cell(row, column) }))))}>Download CSV</Button>
    </PageHeader>
    <div className="grid gap-5">
      <div className="no-print flex flex-wrap items-end gap-3">
        <Field label="Report"><Select value={type} onChange={(event) => setType(event.target.value)} options={Object.entries(REPORTS).map(([value, item]) => ({ value, label: item.label }))} /></Field>
        {report.dated && <>
          <Field label="From"><Input type="date" value={range.from} onChange={(event) => setRange({ ...range, from: event.target.value })} /></Field>
          <Field label="To"><Input type="date" value={range.to} onChange={(event) => setRange({ ...range, to: event.target.value })} /></Field>
          <Button kind="ghost" onClick={() => setRange({ from: today(), to: today() })}>Today</Button>
          <Button kind="ghost" onClick={() => setRange({ from: `${month}01`, to: today() })}>This month</Button>
          <Button kind="ghost" onClick={() => setRange({ from: `${lastMonthEnd.slice(0, 8)}01`, to: lastMonthEnd })}>Last month</Button>
          <Button kind="ghost" onClick={() => setRange({ from: `${today().slice(0, 4)}-01-01`, to: today() })}>This year</Button>
        </>}
      </div>
      {report.dated && !valid ? <Banner>Choose a start date that is not after the end date.</Banner> : <Loaded query={query} empty={!rows.length} message="No records for this report.">
        {query.data?.truncated && <Banner tone="warn">Only the first 5,000 records are included. Choose a shorter period to see the rest.</Banner>}
        {type.endsWith('-attendance') && <Analytics type={type} rows={rows} days={(Date.parse(range.to) - Date.parse(range.from)) / 86_400_000 + 1} />}
        <PrintableTable title={title} rows={rows} columns={report.columns} key={title} />
      </Loaded>}
    </div>
  </>;
}

/** Shows pages on screen, but prints every row. */
function PrintableTable({ title, rows, columns }: { title: string; rows: any[]; columns: Col[] }) {
  const [printing, setPrinting] = React.useState(false);
  React.useEffect(() => {
    // The page is printed as soon as this returns, so the full table must be ready by then.
    const before = () => flushSync(() => setPrinting(true)), after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);
  return <Card className="print-area" title={title} action={<span className="text-sm text-muted">{rows.length} {rows.length === 1 ? 'record' : 'records'}</span>} flush>
    <DataTable printAll={printing} rows={rows} rowKey={(_, index) => String(index)} columns={columns.map((column) => ({ label: column.label, render: (row: any) => (column.kind === 'status' ? <StatusBadge status={row[column.key]} /> : cell(row, column) ?? '—') }))} />
  </Card>;
}
