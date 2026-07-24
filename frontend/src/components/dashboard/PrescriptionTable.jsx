import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { Pill, AlertCircle } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import { TableSkeleton } from '../common/LoadingSkeleton';

const TableContainer = styled('div')({
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.lg,
  boxShadow: theme.shadows.sm,
  overflow: 'hidden',
  border: `1px solid ${theme.colors.divider}`,
});

const Header = styled('div')({
  padding: theme.spacing.lg,
  borderBottom: `1px solid ${theme.colors.divider}`,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
});

const Title = styled('h3')({
  margin: 0,
  fontSize: theme.typography.h6.fontSize,
  fontWeight: theme.typography.h6.fontWeight,
  color: theme.colors.primary.dark,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
});

const TableWrapper = styled('div')({
  width: '100%',
  overflowX: 'auto',
});

const Table = styled('table')({
  width: '100%',
  borderCollapse: 'collapse',
  minWidth: '800px',
});

const Th = styled('th')({
  textAlign: 'left',
  padding: theme.spacing.md,
  borderBottom: `1px solid ${theme.colors.divider}`,
  color: theme.colors.text.secondary,
  fontWeight: 600,
  fontSize: theme.typography.body2.fontSize,
  backgroundColor: theme.colors.background.subtle,
});

const Td = styled('td')({
  padding: theme.spacing.md,
  borderBottom: `1px solid ${theme.colors.divider}`,
  color: theme.colors.text.primary,
  fontSize: theme.typography.body2.fontSize,
});

const Tr = styled('tr')({
  transition: 'background-color 0.2s',
  '&:hover': {
    backgroundColor: theme.colors.background.subtle,
  }
});

const StatusBadge = styled('span')(({ active }) => ({
  backgroundColor: active ? `${theme.colors.success.main}1A` : `${theme.colors.text.disabled}1A`,
  color: active ? theme.colors.success.main : theme.colors.text.disabled,
  padding: '4px 8px',
  borderRadius: theme.radius.round,
  fontSize: '11px',
  fontWeight: 'bold',
  textTransform: 'uppercase',
}));

const Checkmark = styled('span')(({ active }) => ({
  color: active ? theme.colors.success.main : theme.colors.text.disabled,
  fontWeight: 'bold',
}));

const PrescriptionTable = ({ prescriptions, loading }) => {
  return (
    <TableContainer>
      <Header>
        <Title>
          <Pill size={20} color={theme.colors.warning.main} />
          Current Prescriptions
        </Title>
      </Header>
      
      {loading ? (
        <div style={{ padding: theme.spacing.lg }}>
          <TableSkeleton rows={3} />
        </div>
      ) : prescriptions && prescriptions.length > 0 ? (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Medicine Name</Th>
                <Th>Dosage</Th>
                <Th align="center">Morning</Th>
                <Th align="center">Afternoon</Th>
                <Th align="center">Night</Th>
                <Th>Duration</Th>
                <Th>Status</Th>
                <Th>Prescribed By</Th>
                <Th>Issued Date</Th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.map((med, index) => (
                <Tr key={index}>
                  <Td style={{ fontWeight: 600, color: theme.colors.primary.dark }}>{med.medicineName}</Td>
                  <Td>{med.dosage}</Td>
                  <Td align="center"><Checkmark active={med.morning ? 1 : 0}>{med.morning ? '✓' : '-'}</Checkmark></Td>
                  <Td align="center"><Checkmark active={med.afternoon ? 1 : 0}>{med.afternoon ? '✓' : '-'}</Checkmark></Td>
                  <Td align="center"><Checkmark active={med.night ? 1 : 0}>{med.night ? '✓' : '-'}</Checkmark></Td>
                  <Td>{med.duration}</Td>
                  <Td>
                    <StatusBadge active={med.status === 'Active' ? 1 : 0}>
                      {med.status}
                    </StatusBadge>
                  </Td>
                  <Td>{med.prescribedBy}</Td>
                  <Td>{new Date(med.issuedDate).toLocaleDateString()}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrapper>
      ) : (
        <div style={{ padding: theme.spacing.xl }}>
          <EmptyState 
            icon={<AlertCircle size={48} />}
            title="No active prescriptions."
            message="You don't have any ongoing medical prescriptions."
          />
        </div>
      )}
    </TableContainer>
  );
};

export default PrescriptionTable;
