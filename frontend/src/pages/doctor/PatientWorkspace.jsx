import React from 'react';
import { useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PatientWorkspacePanel from '../../components/doctor/PatientWorkspacePanel';
import MedicalAssistantModal from '../../components/ai/MedicalAssistantModal';

const PatientWorkspace = () => {
  const { id } = useParams();
  const localUser = JSON.parse(localStorage.getItem('user'));

  return (
    <DashboardLayout user={localUser}>
      <PatientWorkspacePanel patientId={id} />
      <MedicalAssistantModal patientId={id} />
    </DashboardLayout>
  );
};

export default PatientWorkspace;
