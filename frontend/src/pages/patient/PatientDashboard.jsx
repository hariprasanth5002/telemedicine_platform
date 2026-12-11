import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import WelcomeCard from '../../components/dashboard/WelcomeCard';
import ServiceCarousel from '../../components/dashboard/ServiceCarousel';
import HealthRecordTable from '../../components/dashboard/HealthRecordTable';
import ConsultationCard from '../../components/dashboard/ConsultationCard';
import PrescriptionTable from '../../components/dashboard/PrescriptionTable';
import QuickServiceCard from '../../components/dashboard/QuickServiceCard';
import { Stethoscope, Activity, UserPlus, ShoppingBag, Phone, MapPin } from 'lucide-react';
import api from '../../services/api';
import MedicalAssistantModal from '../../components/ai/MedicalAssistantModal';
import { Watch, ChevronRight } from 'lucide-react';

const DashboardContainer = styled('div')({
  padding: theme.spacing.xl,
  maxWidth: '1280px',
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.xl,
});

const GridRow = styled('div')({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.xl,
  [theme.breakpoints.laptop]: {
    gridTemplateColumns: '1fr 360px',
  },
});

const SectionHeader = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: theme.spacing.md,
});

const SectionTitle = styled('h3')({
  margin: 0,
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h5.fontSize,
  fontWeight: 700,
});

const QuickServicesGrid = styled('div')({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: theme.spacing.md,
  [theme.breakpoints.tablet]: {
    gridTemplateColumns: 'repeat(3, 1fr)',
  },
});

// ─── Quick-service route mapping uses the canonical /patient/* routes
//     that are registered in AppRouter. Unimplemented ones render ComingSoon.
const QUICK_SERVICES = [
  { title: 'Book Doctor',     icon: <Stethoscope size={22} />, path: '/patient/consultations'  },
  { title: 'AI Assistant',    icon: <Activity size={22} />,    path: '/patient/ai-assistant'   },
  { title: 'Health Worker',   icon: <UserPlus size={22} />,    path: '/patient/health-worker'  },
  { title: 'Pharmacy',        icon: <ShoppingBag size={22} />, path: '/patient/pharmacy'       },
  { title: 'Emergency',       icon: <Phone size={22} />,       path: '/patient/emergency'      },
  { title: 'Nearby Centres',  icon: <MapPin size={22} />,      path: '/patient/centers'        },
];

const PatientDashboard = () => {
  const navigate = useNavigate();

  // Seed user instantly from localStorage so the navbar shows the name
  // while the real API call is still in flight.
  const cachedUser = (() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); }
    catch { return null; }
  })();

  const [user, setUser]               = useState(cachedUser);
  const [summary, setSummary]         = useState(null);
  const [records, setRecords]         = useState([]);
  const [consultation, setConsultation] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);

        const cachedData = cachedUser?.data || cachedUser;
        let patientId = cachedData?.id || cachedData?.patientId || cachedData?.userId;
        let currentUser = cachedData;

        if (!patientId) {
          const userRes = await api.get('/users/me');
          if (userRes.data) {
            currentUser = userRes.data.data || userRes.data;
            setUser(currentUser);
            localStorage.setItem('user', JSON.stringify(currentUser));
            patientId = currentUser.id || currentUser.patientId || currentUser.userId;
          }
        }

        if (!patientId) {
          setLoading(false);
          return;
        }

        const results = await Promise.allSettled([
          api.get('/users/me'),
          api.get('/dashboard/patient'),
          api.get(`/health-records/patient/${patientId}`),
          api.get('/consultations/my'),
          api.get(`/prescriptions/patient/${patientId}`),
        ]);

        const [userRes, summaryRes, recordsRes, consultRes, prescRes] = results;

        if (userRes.status === 'fulfilled' && userRes.value.data) {
          const fetchedUser = userRes.value.data.data || userRes.value.data;
          if (fetchedUser && fetchedUser.role) {
            setUser(fetchedUser);
            localStorage.setItem('user', JSON.stringify(fetchedUser));
          }
        }

        if (summaryRes.status === 'fulfilled' && summaryRes.value.data) {
          setSummary(summaryRes.value.data);
        }

        if (recordsRes.status === 'fulfilled' && recordsRes.value.data) {
          const recData = Array.isArray(recordsRes.value.data) ? recordsRes.value.data : (recordsRes.value.data.data || []);
          setRecords(recData);
        }

        if (consultRes.status === 'fulfilled' && consultRes.value.data) {
          const cData = Array.isArray(consultRes.value.data) ? consultRes.value.data : (consultRes.value.data.data || []);
          const completedConsultations = cData.filter(c => c.status === 'COMPLETED');
          if (completedConsultations.length > 0) {
            setConsultation(completedConsultations[0]);
          }
        }

        if (prescRes.status === 'fulfilled' && prescRes.value.data) {
          const pData = Array.isArray(prescRes.value.data) ? prescRes.value.data : (prescRes.value.data.data || []);
          setPrescriptions(pData);
        }

      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [navigate]);

  return (
    <DashboardLayout user={user}>
      <DashboardContainer>

        {/* Welcome Banner */}
        <WelcomeCard summary={summary} user={user} loading={loading} />

        <button type="button" onClick={() => navigate('/patient/wearables')} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:16,width:'100%',padding:'20px 22px',border:'1px solid #dce9e4',borderRadius:16,background:'#fff',cursor:'pointer',textAlign:'left',boxShadow:'0 3px 14px rgba(15,23,42,.04)'}}>
          <span style={{display:'flex',alignItems:'center',gap:14}}><span style={{width:46,height:46,borderRadius:13,background:'#e8f3ef',color:'#176b57',display:'grid',placeItems:'center'}}><Watch size={24}/></span><span><strong style={{display:'block',fontSize:18,color:'#172b26'}}>Wearable Management</strong><span style={{display:'block',fontSize:13,color:'#64748b',marginTop:4}}>Pair your Android gateway and monitor vital readings.</span></span></span><ChevronRight color="#176b57"/>
        </button>

        {/* Services Carousel */}
        <section aria-label="Available healthcare services">
          <SectionHeader>
            <SectionTitle>Our Services</SectionTitle>
          </SectionHeader>
          <ServiceCarousel />
        </section>

        <GridRow>
          {/* ── Main column ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.xl }}>
            <section aria-label="Health Records">
              <HealthRecordTable records={records} loading={loading} />
            </section>

            <section aria-label="Prescriptions">
              <PrescriptionTable prescriptions={prescriptions} loading={loading} />
            </section>
          </div>

          {/* ── Sidebar column ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.xl }}>
            <section aria-label="Latest Doctor Consultation">
              <SectionHeader>
                <SectionTitle>Latest Consultation</SectionTitle>
              </SectionHeader>
              <ConsultationCard consultation={consultation} loading={loading} />
            </section>

            <section aria-label="Quick Services">
              <SectionHeader>
                <SectionTitle>Quick Services</SectionTitle>
              </SectionHeader>
              <QuickServicesGrid>
                {QUICK_SERVICES.map((svc) => (
                  <QuickServiceCard
                    key={svc.path}
                    icon={svc.icon}
                    title={svc.title}
                    path={svc.path}
                  />
                ))}
              </QuickServicesGrid>
            </section>
          </div>
        </GridRow>

        <MedicalAssistantModal />
      </DashboardContainer>
    </DashboardLayout>
  );
};

export default PatientDashboard;
