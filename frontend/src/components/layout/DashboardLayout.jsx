import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import TopNavbar from './TopNavbar';
import Footer from './Footer';

const LayoutContainer = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
  backgroundColor: theme.colors.background.default,
});

const MainContent = styled('main')({
  flex: 1,
  paddingTop: '70px', // Space for fixed TopNavbar
  paddingBottom: theme.spacing.xl,
});

const DashboardLayout = ({ children, user }) => {
  return (
    <LayoutContainer>
      <TopNavbar user={user} />
      <MainContent>
        {children}
      </MainContent>
      <Footer />
    </LayoutContainer>
  );
};

export default DashboardLayout;
