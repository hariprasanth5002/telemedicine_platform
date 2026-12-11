import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { FileText, Download, Eye } from 'lucide-react';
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
  minWidth: '600px',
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

const ActionButton = styled('button')({
  background: 'none',
  border: 'none',
  color: theme.colors.primary.main,
  cursor: 'pointer',
  padding: '4px',
  borderRadius: theme.radius.sm,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginRight: theme.spacing.sm,
  transition: 'all 0.2s',
  '&:hover': {
    backgroundColor: theme.colors.primary.light + '20',
  }
});

const HealthRecordTable = ({ records, loading }) => {
  // Wearable samples have their own compact, timestamped history in Health Records.
  // Keep this general document list focused on clinical documents and summaries.
  const clinicalRecords = (records || []).filter(record => record.type !== 'WEARABLE_VITAL');

  return (
    <TableContainer>
      <Header>
        <Title>
          <FileText size={20} color={theme.colors.primary.main} />
          Previous Health Records
        </Title>
      </Header>
      
      {loading ? (
        <div style={{ padding: theme.spacing.lg }}>
          <TableSkeleton rows={4} />
        </div>
      ) : clinicalRecords.length > 0 ? (
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <Th>Record Title</Th>
                <Th>Recorded Date</Th>
                <Th>Vitals</Th>
                <Th>Source</Th>
                <Th align="center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {clinicalRecords.map((record, index) => (
                <Tr key={index}>
                  <Td style={{ fontWeight: 500 }}>{record.title || record.category || 'Health Record'}</Td>
                  <Td>{(record.recordDate || record.createdDate || record.createdAt) ? new Date(record.recordDate || record.createdDate || record.createdAt).toLocaleString() : 'Recent'}</Td>
                  <Td>{record.type === 'WEARABLE_VITAL' ? [
                    record.vitals?.pulse != null ? 'HR ' + record.vitals.pulse + ' bpm' : null,
                    record.vitals?.oxygenSaturation != null ? 'SpO₂ ' + record.vitals.oxygenSaturation + '%' : null,
                    record.vitals?.temperature != null ? 'Temp ' + Number(record.vitals.temperature).toFixed(1) + '°F' : null,
                    record.vitals?.respiratoryRate != null ? 'RR ' + record.vitals.respiratoryRate : null,
                    record.vitals?.steps != null ? 'Steps ' + record.vitals.steps : null,
                  ].filter(Boolean).join(' · ') || 'Wearable sample' : '—'}</Td>
                  <Td>{record.source === 'WEARABLE_GATEWAY' ? (record.uploaderName || 'Wearable Gateway') : (record.updatedBy || record.uploaderName || record.doctorId || 'Patient')}</Td>
                  <Td align="center">
                    <ActionButton title="View Record">
                      <Eye size={18} />
                    </ActionButton>
                    <ActionButton title="Download PDF">
                      <Download size={18} />
                    </ActionButton>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrapper>
      ) : (
        <div style={{ padding: theme.spacing.xl }}>
          <EmptyState 
            icon={<FileText size={48} />}
            title="No health records found."
            message="You don't have any medical records uploaded or created yet."
          />
        </div>
      )}
    </TableContainer>
  );
};

export default HealthRecordTable;
