import React, { useState } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import SectionTitle from '../common/SectionTitle';
import { motion } from 'framer-motion';
import { Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { ChevronDown } from 'lucide-react';

const SectionWrapper = styled('section')({
  padding: `60px 0`, // Reduced padding
  backgroundColor: theme.colors.background.subtle,
});

const FAQContainer = styled(motion.div)({
  maxWidth: '800px',
  margin: '0 auto',
  marginTop: theme.spacing.lg,
});

const StyledAccordion = styled(Accordion)({
  backgroundColor: theme.colors.background.paper,
  boxShadow: theme.shadows.sm,
  marginBottom: theme.spacing.sm, // Reduced margin
  borderRadius: `${theme.radius.md} !important`,
  border: `1px solid ${theme.colors.divider}`,
  '&:before': {
    display: 'none',
  },
  '&.Mui-expanded': {
    margin: `0 0 ${theme.spacing.sm} 0`,
    borderLeft: `4px solid ${theme.colors.primary.main}`,
  },
});

const StyledSummary = styled(AccordionSummary)({
  padding: `${theme.spacing.sm} ${theme.spacing.lg}`, // Tighter padding
  color: theme.colors.primary.dark,
  fontWeight: theme.typography.subtitle2.fontWeight,
  fontSize: theme.typography.subtitle1.fontSize,
});

const StyledDetails = styled(AccordionDetails)({
  padding: `0 ${theme.spacing.lg} ${theme.spacing.md}`,
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body2.fontSize,
  lineHeight: 1.5,
});

const faqs = [
  {
    question: 'Who can use this platform?',
    answer: 'The platform is open to rural patients seeking medical care, certified doctors providing consultations, authorized community health workers, and registered local pharmacies.',
  },
  {
    question: 'How do I register?',
    answer: 'Simply click on the "Get Started" button, select your appropriate role, and follow the simple step-by-step official registration process.',
  },
  {
    question: 'How are healthcare professionals verified?',
    answer: 'All healthcare professionals undergo a strict verification process where their medical licenses and credentials are authenticated before they can offer services on the platform.',
  },
  {
    question: 'Can I access healthcare from rural areas?',
    answer: 'Yes. The platform is designed specifically to operate efficiently in rural settings, connecting you to urban healthcare experts with the support of local health workers.',
  },
  {
    question: 'How do I get started?',
    answer: 'Navigate to the "Get Started" page, choose whether you are a Patient, Doctor, Health Worker, or Pharmacy, and follow the guided setup.',
  },
];

const FAQSection = () => {
  const [expanded, setExpanded] = useState(false);

  const handleChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  return (
    <SectionWrapper id="faq">
      <Container>
        <SectionTitle 
          title="Frequently Asked Questions" 
          subtitle="Clear answers to common questions about our platform and services."
        />
        
        <FAQContainer
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.6 }}
        >
          {faqs.map((faq, index) => (
            <StyledAccordion 
              key={index} 
              expanded={expanded === `panel${index}`} 
              onChange={handleChange(`panel${index}`)}
            >
              <StyledSummary expandIcon={<ChevronDown color={theme.colors.primary.main} />}>
                {faq.question}
              </StyledSummary>
              <StyledDetails>
                {faq.answer}
              </StyledDetails>
            </StyledAccordion>
          ))}
        </FAQContainer>
      </Container>
    </SectionWrapper>
  );
};

export default FAQSection;
