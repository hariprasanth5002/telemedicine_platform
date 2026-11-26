import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Lock, Briefcase, Camera, ShieldCheck, CheckCircle2, AlertCircle, MapPin } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LocationPicker from '../../components/location/LocationPicker';
import { saveHomeLocation } from '../../services/locationService';

const Container = styled('div')({
  maxWidth: '900px',
  margin: '0 auto',
  padding: theme.spacing.xl,
});

const Header = styled('div')({
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.spacing.xl,
  marginBottom: theme.spacing.xxl,
  padding: theme.spacing.xl,
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.xl,
  boxShadow: theme.shadows.sm,
});

const AvatarWrapper = styled('div')({
  position: 'relative',
  width: '100px',
  height: '100px',
  borderRadius: '50%',
  backgroundColor: theme.colors.primary.light,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '2.5rem',
  color: theme.colors.primary.contrastText,
  fontWeight: 'bold',
});

const UploadButton = styled('button')({
  position: 'absolute',
  bottom: 0,
  right: 0,
  width: '32px',
  height: '32px',
  borderRadius: '50%',
  backgroundColor: theme.colors.secondary.main,
  color: '#fff',
  border: `2px solid ${theme.colors.background.paper}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'transform 0.2s',
  '&:hover': {
    transform: 'scale(1.1)',
  }
});

const UserInfo = styled('div')({
  flex: 1,
});

const UserName = styled('h1')({
  margin: '0 0 8px 0',
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h3.fontSize,
});

const RoleBadge = styled('span')({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '6px 12px',
  backgroundColor: `${theme.colors.primary.main}15`,
  color: theme.colors.primary.main,
  borderRadius: '20px',
  fontSize: '0.85rem',
  fontWeight: 600,
  textTransform: 'uppercase',
});

const TabsWrapper = styled('div')({
  display: 'flex',
  gap: theme.spacing.md,
  marginBottom: theme.spacing.xl,
  borderBottom: `1px solid ${theme.colors.divider}`,
  paddingBottom: theme.spacing.sm,
});

const Tab = styled('button')(({ active }) => ({
  background: 'none',
  border: 'none',
  padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
  fontSize: '1rem',
  fontWeight: active ? 600 : 500,
  color: active ? theme.colors.primary.main : theme.colors.text.secondary,
  cursor: 'pointer',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  transition: 'color 0.2s',
  '&::after': {
    content: '""',
    position: 'absolute',
    bottom: `-${theme.spacing.sm}`,
    left: 0,
    right: 0,
    height: '3px',
    backgroundColor: theme.colors.primary.main,
    borderRadius: '3px 3px 0 0',
    opacity: active ? 1 : 0,
    transition: 'opacity 0.2s',
  }
}));

const FormCard = styled(motion.div)({
  backgroundColor: theme.colors.background.paper,
  padding: theme.spacing.xl,
  borderRadius: theme.radius.xl,
  boxShadow: theme.shadows.sm,
});

const FormGroup = styled('div')({
  marginBottom: theme.spacing.lg,
});

const Label = styled('label')({
  display: 'block',
  marginBottom: theme.spacing.xs,
  color: theme.colors.text.secondary,
  fontSize: '0.9rem',
  fontWeight: 500,
});

const Input = styled('input')({
  width: '100%',
  padding: '12px 16px',
  borderRadius: theme.radius.md,
  border: `1px solid ${theme.colors.divider}`,
  fontSize: '1rem',
  transition: 'border-color 0.2s',
  '&:focus': {
    outline: 'none',
    borderColor: theme.colors.primary.main,
  },
  '&:disabled': {
    backgroundColor: theme.colors.background.subtle,
    cursor: 'not-allowed',
  }
});

const Button = styled('button')(({ variant }) => ({
  padding: '12px 24px',
  borderRadius: theme.radius.md,
  border: 'none',
  fontSize: '1rem',
  fontWeight: 600,
  cursor: 'pointer',
  backgroundColor: variant === 'primary' ? theme.colors.primary.main : 'transparent',
  color: variant === 'primary' ? '#fff' : theme.colors.primary.main,
  transition: 'all 0.2s',
  '&:hover': {
    transform: 'translateY(-1px)',
    boxShadow: variant === 'primary' ? theme.colors.shadows?.sm : 'none',
  }
}));

const Alert = styled(motion.div)(({ type }) => ({
  padding: '12px 16px',
  borderRadius: theme.radius.md,
  marginBottom: theme.spacing.lg,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  backgroundColor: type === 'success' ? `${theme.colors.success.main}15` : `${theme.colors.error.main}15`,
  color: type === 'success' ? theme.colors.success.main : theme.colors.error.main,
  fontSize: '0.95rem',
}));

const ProfileSettings = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Form States
  const [personalForm, setPersonalForm] = useState({ fullName: '', mobile: '' });
  const [profForm, setProfForm] = useState({});
  const [pwdForm, setPwdForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });

  // Home Location state (Patient only)
  const [homeLocation, setHomeLocation] = useState(null);
  const [savingLocation, setSavingLocation] = useState(false);
  
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/profile');
      if (res.data.success) {
        const u = res.data.data;
        setUser(u);
        setPersonalForm({ fullName: u.fullName || '', mobile: u.mobile || '' });
        const details = u.roleSpecificDetails || {};
        setProfForm(details);
        // Pre-load home location for PATIENT
        if (u.role === 'PATIENT' && details.homeLocation) {
          setHomeLocation(details.homeLocation);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setAlert({ type, text });
    setTimeout(() => setAlert(null), 5000);
  };

  const handlePersonalSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/profile', personalForm);
      if (res.data.success) {
        showMessage('success', 'Personal details updated successfully');
        setUser(res.data.data);
        // update localstorage so navbar updates
        const local = JSON.parse(localStorage.getItem('user'));
        localStorage.setItem('user', JSON.stringify({ ...local, fullName: res.data.data.fullName }));
      }
    } catch (err) {
      showMessage('error', 'Failed to update profile');
    }
  };

  const handleProfSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/profile', { roleSpecificDetails: profForm });
      if (res.data.success) {
        showMessage('success', 'Professional details updated successfully');
        setUser(res.data.data);
      }
    } catch (err) {
      showMessage('error', 'Failed to update professional details');
    }
  };

  const handlePwdSubmit = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirm) {
      return showMessage('error', 'New passwords do not match');
    }
    try {
      const res = await api.put('/profile/password', {
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword
      });
      if (res.data.success) {
        showMessage('success', 'Password changed successfully');
        setPwdForm({ oldPassword: '', newPassword: '', confirm: '' });
      } else {
        showMessage('error', res.data.message);
      }
    } catch (err) {
      showMessage('error', 'Failed to change password');
    }
  };

  const handleSaveHomeLocation = async () => {
    if (!homeLocation || (!homeLocation.fullAddress && !homeLocation.latitude)) {
      return showMessage('error', 'Please provide a valid location before saving.');
    }
    setSavingLocation(true);
    try {
      const res = await saveHomeLocation(homeLocation, user?.roleSpecificDetails || {});
      if (res.success) {
        showMessage('success', 'Home location saved successfully!');
        setUser(res.data);
        setProfForm(res.data?.roleSpecificDetails || {});
      } else {
        showMessage('error', res.message || 'Failed to save location.');
      }
    } catch {
      showMessage('error', 'Failed to save home location.');
    } finally {
      setSavingLocation(false);
    }
  };

  if (loading) return <DashboardLayout><Container>Loading...</Container></DashboardLayout>;

  return (
    <DashboardLayout user={user}>
      <Container>
        <Header>
          <AvatarWrapper>
            {user?.fullName?.charAt(0) || 'U'}
            <UploadButton>
              <Camera size={16} />
            </UploadButton>
          </AvatarWrapper>
          <UserInfo>
            <UserName>{user?.fullName}</UserName>
            <p style={{ color: theme.colors.text.secondary, margin: '0 0 12px 0' }}>{user?.email}</p>
            <RoleBadge>
              <ShieldCheck size={16} />
              {user?.role} ACCOUNT
            </RoleBadge>
          </UserInfo>
        </Header>

        <TabsWrapper>
          <Tab active={activeTab === 'personal'} onClick={() => setActiveTab('personal')}>
            <User size={18} /> Personal Info
          </Tab>
          {user?.role !== 'PATIENT' && user?.role !== 'ADMIN' && (
            <Tab active={activeTab === 'professional'} onClick={() => setActiveTab('professional')}>
              <Briefcase size={18} /> Professional Details
            </Tab>
          )}
          {/* Home Location tab — only for patients */}
          {user?.role === 'PATIENT' && (
            <Tab active={activeTab === 'location'} onClick={() => setActiveTab('location')}>
              <MapPin size={18} /> Home Location
            </Tab>
          )}
          <Tab active={activeTab === 'security'} onClick={() => setActiveTab('security')}>
            <Lock size={18} /> Security
          </Tab>
        </TabsWrapper>

        <AnimatePresence mode="wait">
          {alert && (
            <Alert
              key="alert"
              type={alert.type}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {alert.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              {alert.text}
            </Alert>
          )}

          {activeTab === 'personal' && (
            <FormCard
              key="personal"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <form onSubmit={handlePersonalSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <FormGroup>
                    <Label>Full Name</Label>
                    <Input 
                      value={personalForm.fullName} 
                      onChange={e => setPersonalForm({...personalForm, fullName: e.target.value})} 
                    />
                  </FormGroup>
                  <FormGroup>
                    <Label>Email (Cannot be changed)</Label>
                    <Input value={user?.email} disabled />
                  </FormGroup>
                  <FormGroup>
                    <Label>Mobile Number</Label>
                    <Input 
                      value={personalForm.mobile} 
                      onChange={e => setPersonalForm({...personalForm, mobile: e.target.value})} 
                    />
                  </FormGroup>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                  <Button variant="primary" type="submit">Save Changes</Button>
                </div>
              </form>
            </FormCard>
          )}

          {activeTab === 'professional' && (
            <FormCard
              key="professional"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <form onSubmit={handleProfSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  {user?.role === 'DOCTOR' && (
                    <>
                      <FormGroup>
                        <Label>Specialization</Label>
                        <Input 
                          value={profForm.specialization || ''} 
                          onChange={e => setProfForm({...profForm, specialization: e.target.value})} 
                        />
                      </FormGroup>
                      <FormGroup>
                        <Label>Hospital / Clinic</Label>
                        <Input 
                          value={profForm.hospital || ''} 
                          onChange={e => setProfForm({...profForm, hospital: e.target.value})} 
                        />
                      </FormGroup>
                      <FormGroup>
                        <Label>Medical Council Registration</Label>
                        <Input 
                          value={profForm.medicalRegistrationNumber || ''} 
                          onChange={e => setProfForm({...profForm, medicalRegistrationNumber: e.target.value})} 
                        />
                      </FormGroup>
                      <FormGroup>
                        <Label>Years of Experience</Label>
                        <Input 
                          type="number"
                          value={profForm.experience || ''} 
                          onChange={e => setProfForm({...profForm, experience: e.target.value})} 
                        />
                      </FormGroup>
                    </>
                  )}
                  {user?.role === 'HEALTH_WORKER' && (
                    <>
                      <FormGroup>
                        <Label>Employee ID</Label>
                        <Input 
                          value={profForm.employeeId || ''} 
                          onChange={e => setProfForm({...profForm, employeeId: e.target.value})} 
                        />
                      </FormGroup>
                      <FormGroup>
                        <Label>Designation</Label>
                        <Input 
                          value={profForm.designation || ''} 
                          onChange={e => setProfForm({...profForm, designation: e.target.value})} 
                        />
                      </FormGroup>
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                  <Button variant="primary" type="submit">Update Professional Details</Button>
                </div>
              </form>
            </FormCard>
          )}

          {/* Home Location tab content */}
          {activeTab === 'location' && user?.role === 'PATIENT' && (
            <FormCard
              key="location"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '1.1rem', fontWeight: 700 }}>
                  Your Home Address
                </h3>
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.875rem', lineHeight: 1.5 }}>
                  This address will be automatically pre-filled when you request a Doctor Home Visit
                  or Health Worker Visit. You can still change the address for individual visits.
                </p>
              </div>
              <LocationPicker
                label="Home Location"
                value={homeLocation}
                onChange={setHomeLocation}
                onSave={handleSaveHomeLocation}
                saving={savingLocation}
              />
            </FormCard>
          )}

          {activeTab === 'security' && (
            <FormCard
              key="security"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <form onSubmit={handlePwdSubmit} style={{ maxWidth: '400px' }}>
                <FormGroup>
                  <Label>Current Password</Label>
                  <Input 
                    type="password"
                    value={pwdForm.oldPassword} 
                    onChange={e => setPwdForm({...pwdForm, oldPassword: e.target.value})} 
                    required
                  />
                </FormGroup>
                <FormGroup>
                  <Label>New Password</Label>
                  <Input 
                    type="password"
                    value={pwdForm.newPassword} 
                    onChange={e => setPwdForm({...pwdForm, newPassword: e.target.value})} 
                    required
                  />
                </FormGroup>
                <FormGroup>
                  <Label>Confirm New Password</Label>
                  <Input 
                    type="password"
                    value={pwdForm.confirm} 
                    onChange={e => setPwdForm({...pwdForm, confirm: e.target.value})} 
                    required
                  />
                </FormGroup>
                <div style={{ marginTop: '30px' }}>
                  <Button variant="primary" type="submit">Change Password</Button>
                </div>
              </form>
            </FormCard>
          )}
        </AnimatePresence>
      </Container>
    </DashboardLayout>
  );
};

export default ProfileSettings;
