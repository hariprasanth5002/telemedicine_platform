import React, { useCallback, useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { useNavigate } from 'react-router-dom';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

// ─── Local assets ──────────────────────────────────────────────────
import MedicalIllustration from '../../assets/images/MedicalIllustration.jpeg';
import DoctorBackground    from '../../assets/images/DoctorBackground.jpeg';
import HealthcareTeam      from '../../assets/images/HealthcareTeam.jpeg';
import HealthWorkerBackground from '../../assets/images/HealthWorkerBackground.jpg';
import PharmacyBackground  from '../../assets/images/PharmacyBackground.jpeg';
import PatientBackground   from '../../assets/images/PatientBackground.jpeg';
import AiSliderImage       from '../../assets/images/ai_slider_card_image.jpeg';

// ─── Slide data ────────────────────────────────────────────────────
const SLIDES = [
  {
    id: 1,
    title: 'Digital Health Records',
    description: 'Your complete medical history, prescriptions, lab reports, and imaging—securely stored and instantly accessible anytime, anywhere.',
    // Royalty-free Unsplash URL representing health records / data
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1200&q=80&auto=format&fit=crop',
    fallback: MedicalIllustration,
    cta: 'View Records',
    path: '/patient/health-records',
    accent: theme.colors.primary.main,
    tag: 'Health Records',
  },
  {
    id: 2,
    title: 'Doctor Consultation',
    description: 'Book verified specialist appointments online. Video and in-clinic consultations with top doctors, no waiting rooms required.',
    image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?w=1200&q=80&auto=format&fit=crop',
    fallback: DoctorBackground,
    cta: 'Book Now',
    path: '/patient/consultations',
    accent: '#0288D1',
    tag: 'Consultations',
  },
  {
    id: 3,
    title: 'AI Health Assistant',
    description: 'Get AI-powered symptom analysis, personalised health advice, and instant answers to your medical queries—24/7.',
    image: AiSliderImage,
    fallback: PatientBackground,
    cta: 'Try Now',
    path: '/patient/ai-assistant',
    accent: '#6A0DAD',
    tag: 'AI Assistant',
  },
  {
    id: 4,
    title: 'Health Worker Home Visit',
    description: 'Request a certified community health worker for blood pressure checks, wound dressings, injections and more—at your doorstep.',
    image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&q=80&auto=format&fit=crop',
    fallback: HealthWorkerBackground,
    cta: 'Request Visit',
    path: '/patient/health-worker',
    accent: theme.colors.secondary.main,
    tag: 'Home Visit',
  },
  {
    id: 5,
    title: 'Pharmacy Services',
    description: 'Upload your prescription, order genuine medicines, and get doorstep delivery. Track your order in real-time.',
    image: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=1200&q=80&auto=format&fit=crop',
    fallback: PharmacyBackground,
    cta: 'Order Medicines',
    path: '/patient/pharmacy',
    accent: '#E65100',
    tag: 'Pharmacy',
  },
  {
    id: 6,
    title: 'Emergency Assistance',
    description: 'One tap connects you to the nearest emergency services, ambulance dispatch, and hospitals—when every second matters.',
    image: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?w=1200&q=80&auto=format&fit=crop',
    fallback: HealthcareTeam,
    cta: 'Get Help Now',
    path: '/patient/emergency',
    accent: theme.colors.error.main,
    tag: 'Emergency',
  },
];

// ─── Styled components ─────────────────────────────────────────────
const Wrapper = styled('section')({
  position: 'relative',
  width: '100%',
  borderRadius: '20px',
  overflow: 'hidden',
  boxShadow: '0 8px 40px rgba(13, 71, 161, 0.18)',
  userSelect: 'none',
  backgroundColor: '#000',
});

const Viewport = styled('div')({
  overflow: 'hidden',
  width: '100%',
  // GPU-composited layer to avoid repaints
  willChange: 'transform',
});

const Container = styled('div')({
  display: 'flex',
  // Embla controls transform directly on this node
  willChange: 'transform',
});

const Slide = styled('div')({
  flex: '0 0 100%',
  minWidth: 0,
  position: 'relative',
  height: '340px',
  '@media (max-width: 600px)': {
    height: '240px',
  },
  '@media (min-width: 768px)': {
    height: '400px',
  },
  '@media (min-width: 1024px)': {
    height: '460px',
  },
});

const SlideImg = styled('img')({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  objectPosition: 'center',
  // hardware acceleration
  transform: 'translateZ(0)',
  willChange: 'opacity',
  transition: 'opacity 0.3s ease',
  display: 'block',
});

const Overlay = styled('div')(({ accent }) => ({
  position: 'absolute',
  inset: 0,
  // Two-layer gradient: strong left-to-right + subtle bottom shade
  background: `
    linear-gradient(
      105deg,
      rgba(0,0,0,0.82) 0%,
      rgba(0,0,0,0.55) 45%,
      rgba(0,0,0,0.15) 100%
    ),
    linear-gradient(
      to top,
      rgba(0,0,0,0.45) 0%,
      transparent 40%
    )
  `,
  display: 'flex',
  alignItems: 'center',
  padding: '0 6% 0 6%',
  '@media (max-width: 600px)': {
    alignItems: 'flex-end',
    paddingBottom: '40px',
  },
}));

const ContentBox = styled('div')({
  maxWidth: '560px',
  color: '#fff',
});

const TagBadge = styled('span')(({ accent }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '5px 14px',
  borderRadius: '999px',
  fontSize: '12px',
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  backgroundColor: accent ? `${accent}33` : 'rgba(255,255,255,0.15)',
  border: `1.5px solid ${accent || 'rgba(255,255,255,0.25)'}`,
  color: '#fff',
  backdropFilter: 'blur(6px)',
  marginBottom: '18px',
}));

const TagDot = styled('span')(({ accent }) => ({
  width: '7px',
  height: '7px',
  borderRadius: '50%',
  backgroundColor: accent || '#fff',
  flexShrink: 0,
}));

const SlideTitle = styled('h2')({
  margin: '0 0 16px',
  fontSize: 'clamp(1.4rem, 3.5vw, 2.2rem)',
  fontWeight: 800,
  lineHeight: 1.2,
  letterSpacing: '-0.02em',
  color: '#fff',
  textShadow: '0 2px 8px rgba(0,0,0,0.3)',
});

const SlideDesc = styled('p')({
  margin: '0 0 28px',
  fontSize: 'clamp(0.85rem, 1.8vw, 1rem)',
  lineHeight: 1.7,
  color: 'rgba(255,255,255,0.88)',
  maxWidth: '460px',
  '@media (max-width: 600px)': {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
});

const CtaButton = styled('button')(({ accent }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  padding: '13px 28px',
  borderRadius: '12px',
  border: 'none',
  backgroundColor: accent || theme.colors.secondary.main,
  color: '#fff',
  fontSize: '15px',
  fontWeight: 700,
  cursor: 'pointer',
  letterSpacing: '0.01em',
  transition: 'all 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
  boxShadow: `0 4px 20px ${accent ? accent + '66' : 'rgba(46,125,50,0.5)'}`,
  willChange: 'transform, box-shadow',
  '&:hover': {
    transform: 'translateY(-2px) scale(1.03)',
    boxShadow: `0 8px 28px ${accent ? accent + '88' : 'rgba(46,125,50,0.65)'}`,
    filter: 'brightness(1.08)',
  },
  '&:active': {
    transform: 'translateY(0px) scale(0.98)',
  },
  '@media (max-width: 600px)': {
    fontSize: '13px',
    padding: '10px 20px',
  },
}));

const ArrowBtn = styled('button')({
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  zIndex: 10,
  width: '46px',
  height: '46px',
  borderRadius: '50%',
  border: '1.5px solid rgba(255,255,255,0.35)',
  backgroundColor: 'rgba(255,255,255,0.12)',
  backdropFilter: 'blur(12px) saturate(1.4)',
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  '@media (max-width: 480px)': {
    width: '36px',
    height: '36px',
  },
  '&:hover': {
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderColor: 'rgba(255,255,255,0.7)',
    transform: 'translateY(-50%) scale(1.08)',
  },
  '&:active': {
    transform: 'translateY(-50%) scale(0.95)',
  },
  '&:disabled': {
    opacity: 0.3,
    cursor: 'not-allowed',
    transform: 'translateY(-50%)',
  },
});

const PrevBtn = styled(ArrowBtn)({
  left: '18px',
});

const NextBtn = styled(ArrowBtn)({
  right: '18px',
});

// Bottom-right pip indicators + progress bar
const ControlsRow = styled('div')({
  position: 'absolute',
  bottom: '22px',
  left: '6%',
  right: '6%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  zIndex: 10,
  gap: '12px',
});

const PipsGroup = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
});

const Pip = styled('button')(({ selected }) => ({
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  borderRadius: '999px',
  height: '5px',
  width: selected ? '28px' : '8px',
  backgroundColor: selected ? '#fff' : 'rgba(255,255,255,0.4)',
  transition: 'width 0.35s ease, background-color 0.25s ease',
  flexShrink: 0,
}));

const CounterLabel = styled('span')({
  fontSize: '13px',
  color: 'rgba(255,255,255,0.75)',
  fontWeight: 600,
  fontVariantNumeric: 'tabular-nums',
  letterSpacing: '0.04em',
  flexShrink: 0,
});

// Thin autoplay progress bar across the top
const ProgressTrack = styled('div')({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  height: '3px',
  zIndex: 11,
  backgroundColor: 'rgba(255,255,255,0.15)',
});

const ProgressFill = styled('div')(({ accent, duration }) => ({
  height: '100%',
  backgroundColor: accent || theme.colors.secondary.main,
  animation: `emblaProgress ${duration}ms linear forwards`,
  '@keyframes emblaProgress': {
    from: { width: '0%' },
    to: { width: '100%' },
  },
}));

// ─── Component ─────────────────────────────────────────────────────
const AUTOPLAY_DELAY = 5000;

const ServiceCarousel = () => {
  const navigate = useNavigate();

  const autoplay = useRef(
    Autoplay({ delay: AUTOPLAY_DELAY, stopOnInteraction: false, stopOnMouseEnter: true })
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      duration: 28,           // ≈ 0.48 s at 60 fps — silky smooth
      align: 'center',
      skipSnaps: false,
    },
    [autoplay.current]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [prevBtnEnabled, setPrevBtnEnabled] = useState(false);
  const [nextBtnEnabled, setNextBtnEnabled] = useState(false);
  const [progressKey, setProgressKey] = useState(0); // reset animation on slide change

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setPrevBtnEnabled(emblaApi.canScrollPrev());
    setNextBtnEnabled(emblaApi.canScrollNext());
    setProgressKey((k) => k + 1);
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo  = useCallback((i) => emblaApi?.scrollTo(i), [emblaApi]);

  const currentSlide = SLIDES[selectedIndex];

  return (
    <Wrapper
      role="region"
      aria-label="Healthcare services carousel"
    >
      {/* Autoplay progress bar */}
      <ProgressTrack>
        <ProgressFill
          key={progressKey}
          accent={currentSlide.accent}
          duration={AUTOPLAY_DELAY}
        />
      </ProgressTrack>

      {/* Embla viewport */}
      <Viewport ref={emblaRef}>
        <Container>
          {SLIDES.map((slide, i) => (
            <Slide key={slide.id} aria-label={slide.title}>
              <SlideImg
                src={slide.image}
                alt={slide.title}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchpriority={i === 0 ? 'high' : 'low'}
                onError={(e) => { e.currentTarget.src = slide.fallback; }}
              />
              <Overlay accent={slide.accent}>
                <ContentBox>
                  <TagBadge accent={slide.accent}>
                    <TagDot accent={slide.accent} />
                    {slide.tag}
                  </TagBadge>
                  <SlideTitle>{slide.title}</SlideTitle>
                  <SlideDesc>{slide.description}</SlideDesc>
                  <CtaButton
                    accent={slide.accent}
                    onClick={() => navigate(slide.path)}
                    aria-label={`${slide.cta} — ${slide.title}`}
                  >
                    {slide.cta}
                    <ArrowRight size={17} strokeWidth={2.5} />
                  </CtaButton>
                </ContentBox>
              </Overlay>
            </Slide>
          ))}
        </Container>
      </Viewport>

      {/* Prev / Next arrows */}
      <PrevBtn
        onClick={scrollPrev}
        aria-label="Previous slide"
      >
        <ChevronLeft size={22} strokeWidth={2.5} />
      </PrevBtn>
      <NextBtn
        onClick={scrollNext}
        aria-label="Next slide"
      >
        <ChevronRight size={22} strokeWidth={2.5} />
      </NextBtn>

      {/* Bottom controls */}
      <ControlsRow>
        <PipsGroup role="tablist" aria-label="Slide indicators">
          {SLIDES.map((_, i) => (
            <Pip
              key={i}
              selected={i === selectedIndex}
              onClick={() => scrollTo(i)}
              role="tab"
              aria-selected={i === selectedIndex}
              aria-label={`Slide ${i + 1} — ${SLIDES[i].title}`}
            />
          ))}
        </PipsGroup>
        <CounterLabel aria-live="polite" aria-atomic="true">
          {String(selectedIndex + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
        </CounterLabel>
      </ControlsRow>
    </Wrapper>
  );
};

export default ServiceCarousel;
