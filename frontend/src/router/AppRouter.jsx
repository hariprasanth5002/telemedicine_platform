import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

import LandingPage from '../pages/LandingPage';
import RoleSelection from '../pages/RoleSelection';
import Login from '../pages/auth/Login';
import PendingVerification from '../pages/auth/PendingVerification';
import PatientRegistration from '../pages/auth/PatientRegistration';
import DoctorRegistration from '../pages/auth/DoctorRegistration';
import HealthWorkerRegistration from '../pages/auth/HealthWorkerRegistration';
import PharmacyRegistration from '../pages/auth/PharmacyRegistration';

import PatientDashboard from '../pages/patient/PatientDashboard';
import PatientWearables from '../pages/patient/PatientWearables';
import PatientConsultations from '../pages/patient/PatientConsultations';
import PatientHealthRecords from '../pages/patient/PatientHealthRecords';
import PatientDoctorDiscovery from '../pages/patient/PatientDoctorDiscovery';
import PatientHealthWorker from '../pages/patient/PatientHealthWorker';
import PatientPrescriptions from '../pages/patient/PatientPrescriptions';
import PatientInvoices from '../pages/patient/PatientInvoices';
import PatientPharmacy from '../pages/patient/PatientPharmacy';
import NotificationsPage from '../pages/patient/NotificationsPage';
import PatientAppointments from '../pages/patient/PatientAppointments';
import PatientAiAssistant from '../pages/patient/PatientAiAssistant';

import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import PatientWorkspace from '../pages/doctor/PatientWorkspace';
import ActiveConsultation from '../pages/doctor/ActiveConsultation';
import AuditLogPage from '../pages/doctor/AuditLogPage';
import DoctorAppointmentRequests from '../pages/doctor/DoctorAppointmentRequests';
import DoctorSchedule from '../pages/doctor/DoctorSchedule';

import HealthWorkerDashboard from '../pages/healthworker/HealthWorkerDashboard';
import HWVisitRequests from '../pages/healthworker/HWVisitRequests';
import HWDailyPlanner from '../pages/healthworker/HWDailyPlanner';
import HealthWorkerVisitRequests from '../pages/healthworker/HealthWorkerVisitRequests';
import HealthWorkerDailyPlanner from '../pages/healthworker/HealthWorkerDailyPlanner';
import PharmacyDashboard from '../pages/pharmacy/PharmacyDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';

import ProfileSettings from '../pages/profile/ProfileSettings';
import ComingSoon from '../pages/ComingSoon';
import PrintablePrescription from '../pages/shared/PrintablePrescription';
import VideoRoom from '../pages/shared/VideoRoom';

const P = ({ role, children }) => (
  <ProtectedRoute allowedRole={role}>{children}</ProtectedRoute>
);

const AppRouter = () => (
  <Routes>
    {/* ── Public ── */}
    <Route path="/"                       element={<LandingPage />} />
    <Route path="/get-started"            element={<RoleSelection />} />
    <Route path="/login"                  element={<Login />} />
    <Route path="/pending-verification"   element={<PendingVerification />} />
    <Route path="/register/patient"       element={<PatientRegistration />} />
    <Route path="/register/doctor"        element={<DoctorRegistration />} />
    <Route path="/register/healthworker"  element={<HealthWorkerRegistration />} />
    <Route path="/register/pharmacy"      element={<PharmacyRegistration />} />

    {/* ── Patient ── */}
    <Route path="/patient/dashboard"      element={<P role="PATIENT"><PatientDashboard /></P>} />
    <Route path="/patient/wearables"       element={<P role="PATIENT"><PatientWearables /></P>} />
    <Route path="/patient/consultations"  element={<P role="PATIENT"><PatientConsultations /></P>} />
    <Route path="/patient/health-records" element={<P role="PATIENT"><PatientHealthRecords /></P>} />
    <Route path="/patient/prescriptions"  element={<P role="PATIENT"><PatientPrescriptions /></P>} />
    <Route path="/patient/invoices"       element={<P role="PATIENT"><PatientInvoices /></P>} />
    <Route path="/patient/doctors"        element={<P role="PATIENT"><PatientDoctorDiscovery /></P>} />
    <Route path="/patient/health-worker"  element={<P role="PATIENT"><PatientHealthWorker /></P>} />
    <Route path="/patient/ai-assistant"   element={<P role="PATIENT"><PatientAiAssistant /></P>} />
    <Route path="/patient/pharmacy"       element={<P role="PATIENT"><PatientPharmacy /></P>} />
    <Route path="/patient/emergency"      element={<P role="PATIENT"><ComingSoon /></P>} />
    <Route path="/patient/centers"        element={<P role="PATIENT"><ComingSoon /></P>} />
    <Route path="/patient/profile"        element={<P role="PATIENT"><ProfileSettings /></P>} />
    <Route path="/patient/notifications"  element={<P role="PATIENT"><NotificationsPage /></P>} />
    <Route path="/patient/appointments"   element={<P role="PATIENT"><PatientAppointments /></P>} />

    {/* ── Doctor ── */}
    <Route path="/doctor/dashboard"       element={<P role="DOCTOR"><DoctorDashboard /></P>} />
    <Route path="/doctor/patient/:id"     element={<P role="DOCTOR"><PatientWorkspace /></P>} />
    <Route path="/doctor/consultation/:consultationId" element={<P role="DOCTOR"><ActiveConsultation /></P>} />
    <Route path="/doctor/audit-logs"      element={<P role="DOCTOR"><AuditLogPage /></P>} />
    <Route path="/doctor/appointments"    element={<P role="DOCTOR"><DoctorAppointmentRequests /></P>} />
    <Route path="/doctor/schedule"        element={<P role="DOCTOR"><DoctorSchedule /></P>} />
    <Route path="/doctor/profile"         element={<P role="DOCTOR"><ProfileSettings /></P>} />

    {/* ── Health Worker ── */}
    <Route path="/health-worker/dashboard"      element={<P role="HEALTH_WORKER"><HealthWorkerDashboard /></P>} />
    <Route path="/health-worker/visit-requests" element={<P role="HEALTH_WORKER"><HWVisitRequests /></P>} />
    <Route path="/health-worker/daily-planner"  element={<P role="HEALTH_WORKER"><HWDailyPlanner /></P>} />
    <Route path="/health-worker/patient/:id"    element={<P role="HEALTH_WORKER"><PatientWorkspace /></P>} />
    <Route path="/health-worker/profile"        element={<P role="HEALTH_WORKER"><ProfileSettings /></P>} />

    {/* ── Pharmacy ── */}
    <Route path="/pharmacy/dashboard"     element={<P role="PHARMACY"><PharmacyDashboard /></P>} />
    <Route path="/pharmacy/profile"       element={<P role="PHARMACY"><ProfileSettings /></P>} />

    {/* ── Admin ── */}
    <Route path="/admin/dashboard"        element={<P role="ADMIN"><AdminDashboard /></P>} />
    <Route path="/admin/profile"          element={<P role="ADMIN"><ProfileSettings /></P>} />

    {/* ── Shared ── */}
    <Route path="/prescription/:id/print" element={<PrintablePrescription />} />
    <Route path="/video/:roomName"        element={<ProtectedRoute><VideoRoom /></ProtectedRoute>} />

    {/* ── Fallback ── */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AppRouter;