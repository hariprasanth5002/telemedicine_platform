import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Sparkles } from 'lucide-react';
import MedicalAssistantChat from './MedicalAssistantChat';

const MedicalAssistantModal = ({ patientId = null }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* ── FLOATING ACTION BUTTON ── */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        style={{
          position: 'fixed',
          bottom: '28px',
          right: '28px',
          zIndex: 9990,
          padding: '14px 22px',
          borderRadius: '30px',
          background: 'linear-gradient(135deg, #0057a0 0%, #0084c7 100%)',
          color: '#fff',
          border: 'none',
          boxShadow: '0 8px 24px rgba(0, 87, 160, 0.35)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontWeight: 700,
          fontSize: '0.95rem'
        }}
      >
        <Bot size={22} />
        <span>AI Medical Assistant</span>
        <Sparkles size={16} color="#fbbf24" />
      </motion.button>

      {/* ── MODAL DRAWER OVERLAY ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            style={{
              position: 'fixed',
              bottom: '90px',
              right: '28px',
              width: '440px',
              maxWidth: 'calc(100vw - 32px)',
              height: '620px',
              maxHeight: 'calc(100vh - 120px)',
              zIndex: 9999,
              borderRadius: '20px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Close Button top-right */}
            <button
              onClick={() => setIsOpen(false)}
              title="Close AI Assistant"
              style={{
                position: 'absolute',
                top: '14px',
                right: '16px',
                zIndex: 10000,
                background: 'rgba(255,255,255,0.2)',
                border: 'none',
                color: '#fff',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>

            <MedicalAssistantChat fullHeight={true} patientId={patientId} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default MedicalAssistantModal;
