import React from 'react';
import { ArrowLeftRight, BarChart3, Bell, BookOpen, CalendarCheck, CalendarDays, CalendarOff, GraduationCap, LayoutDashboard, Megaphone, PartyPopper, Radio, Settings as SettingsIcon, Users } from 'lucide-react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage, NavGroup, RequireRole, Shell, useApi } from '@sos/shared';
import { Attendance } from './pages/Attendance';
import { Classes } from './pages/Classes';
import { Dashboard } from './pages/Dashboard';
import { Holidays } from './pages/Holidays';
import { Leaves } from './pages/Leaves';
import { Live } from './pages/Live';
import { Notices } from './pages/Notices';
import { Notifications } from './pages/Notifications';
import { Settings } from './pages/Settings';
import { StudentProfile } from './pages/StudentProfile';
import { Students } from './pages/Students';
import { Substitutions } from './pages/Substitutions';
import { TeacherProfile } from './pages/TeacherProfile';
import { Teachers } from './pages/Teachers';
import { Timetable } from './pages/Timetable';

// The charts are large, so they load only when this page opens.
const Reports = React.lazy(() => import('./pages/Reports'));

const groups: NavGroup[] = [
  { items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  { title: 'People', items: [
    { to: '/admin/teachers', label: 'Teachers and staff', icon: Users },
    { to: '/admin/students', label: 'Students', icon: GraduationCap },
    { to: '/admin/classes', label: 'Classes and academics', icon: BookOpen }
  ] },
  { title: 'Attendance', items: [
    { to: '/admin/attendance/live', label: 'Live System', icon: Radio },
    { to: '/admin/attendance', label: 'Attendance records', icon: CalendarCheck, end: true },
    { to: '/admin/leaves', label: 'Leave', icon: CalendarOff }
  ] },
  { title: 'Schedule', items: [
    { to: '/admin/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/admin/substitutions', label: 'Substitutions', icon: ArrowLeftRight },
    { to: '/admin/holidays', label: 'Holidays', icon: PartyPopper }
  ] },
  { title: 'School', items: [
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/notices', label: 'Notice board', icon: Megaphone },
    { to: '/admin/settings', label: 'Profile and settings', icon: SettingsIcon }
  ] }
];

function NotificationBell() {
  const { data } = useApi<{ pendingLeaves: unknown[]; pendingSubstitutions: unknown[] }>('/admin/notifications');
  const count = data ? data.pendingLeaves.length + data.pendingSubstitutions.length : 0;
  return (
    <Link to="/admin/notifications" aria-label={count ? `Notifications, ${count} waiting` : 'Notifications'} className="relative grid size-11 place-items-center rounded-lg text-muted hover:bg-tint hover:text-ink">
      <Bell className="size-5" aria-hidden />
      {count > 0 && <span aria-hidden className="absolute top-1 right-0.5 min-w-5 rounded-full bg-bad px-1 text-center text-xs font-semibold text-white">{count > 99 ? '99+' : count}</span>}
    </Link>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage role="admin" title="Administrator" detail="Manage teachers, students, attendance and timetables from one place." idLabel="Email" idHint="The same account as the Admin mobile app." forgot="Administrator passwords are reset by whoever manages the school server." />} />
      <Route element={<RequireRole role="admin" loginPath="/login" />}>
        <Route path="/admin" element={<Shell portal="Admin" groups={groups} home="/admin" account="/admin/settings" actions={<NotificationBell />} />}>
          <Route index element={<Dashboard />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="teachers/:id" element={<TeacherProfile />} />
          <Route path="students" element={<Students />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="classes" element={<Classes />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="attendance/live" element={<Live />} />
          <Route path="leaves" element={<Leaves />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="substitutions" element={<Substitutions />} />
          <Route path="holidays" element={<Holidays />} />
          <Route path="reports" element={<Reports />} />
          <Route path="notices" element={<Notices />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
