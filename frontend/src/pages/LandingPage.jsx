import React, { useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import HeroSection from '../components/landing/HeroSection';
import AboutSection from '../components/landing/AboutSection';
import ServicesSection from '../components/landing/ServicesSection';
import WhyChooseUs from '../components/landing/WhyChooseUs';
import WorkflowSection from '../components/landing/WorkflowSection';
import StatisticsSection from '../components/landing/StatisticsSection';
import FAQSection from '../components/landing/FAQSection';
import CTASection from '../components/landing/CTASection';
import { motion } from 'framer-motion';

const LandingPage = () => {
  // Smooth scroll for anchor links
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash) {
        const element = document.querySelector(hash);
        if (element) {
          window.scrollTo({
            top: element.offsetTop - 80, // Offset for sticky navbar
            behavior: 'smooth'
          });
        }
      }
    };
    
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <ServicesSection />
        <WhyChooseUs />
        <WorkflowSection />
        <StatisticsSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </motion.div>
  );
};

export default LandingPage;
