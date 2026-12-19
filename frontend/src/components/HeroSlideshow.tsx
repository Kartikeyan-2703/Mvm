import { useEffect, useRef, useState, type CSSProperties } from 'react';

// Horizontal focal points account for the different crops at each breakpoint.
const slides = [
  { file: '79273212-4f7d-4fae-b38e-10e740d311db.webp', name: 'Yellow food truck', desktop: '66%', tablet: '87%', mobile: '84%' },
  { file: '890a85fb-df3e-4a0f-806f-447819062a78.webp', name: 'Custom food trailer', desktop: '31%', tablet: '29%', mobile: '68%' },
  { file: 'fd34c815-46a8-4309-8e22-4759e03e2969.webp', name: 'Workshop food cart', desktop: '44%', tablet: '49%', mobile: '82%' },
  { file: '12243d8c-6c61-4068-8f97-d07e6a6c1489.webp', name: 'Crave Grill cart', desktop: '52%', tablet: '60%', mobile: '79%' },
  { file: '393518fe-1591-41e0-a92a-61a5de1a7594.webp', name: 'Coffee kiosk', desktop: '55%', tablet: '60%', mobile: '85%' },
  { file: 'c311cf34-b9ad-45a9-89ce-7f07c7ff95eb.webp', name: 'Illuminated food truck', highSign: true, desktop: '43%', tablet: '48%', mobile: '76%' },
  { file: 'ee94a3e9-3cb5-4cbd-9131-07bc598ce95e.webp', name: 'The Spark Infinity', highSign: true, desktop: '48%', tablet: '50%', mobile: '68%' },
  { file: '453e3264-6bfa-4c77-80d8-9a20babe4227.webp', name: 'Sweet Tooth', highSign: true, desktop: '93%', tablet: '100%', mobile: '100%' },
  { file: 'dca8c353-cd62-44d4-85cb-2b30b56dab37.webp', name: 'Kulfi Korner', highSign: true, desktop: '42%', tablet: '45%', mobile: '57%' },
  { file: '28261729-f32b-465a-b7b4-21c4ccb1c366.webp', name: '11:11 Waffle and DreamyD', desktop: '92%', tablet: '98%', mobile: '98%' },
  { file: 'c824b127-e160-4c5b-8afc-1196d11b55f2.webp', name: 'Chickz', desktop: '52%', tablet: '58%', mobile: '74%' },
  { file: '75ff7164-a48f-4518-89cb-8a67b62f14a5.webp', name: 'Rotormans', desktop: '47%', tablet: '50%', mobile: '68%' },
  { file: '7f7d3043-ac8f-43a2-adfe-31f9b42f4bd8.webp', name: 'Bora Barista', desktop: '68%', tablet: '76%', mobile: '89%' },
].map(slide => ({ ...slide, src: '/images/homepage-hero/' + slide.file }));

const motionQuery = '(prefers-reduced-motion: reduce)';

const interval = 6500;
const fadeDuration = 1350;

export function HeroSlideshow({image}:{image?:string}) {
  const [active, setActive] = useState(0);
  const [offset, setOffset] = useState(1);
  const [paused, setPaused] = useState(() => window.matchMedia(motionQuery).matches);
  const incoming = useRef<HTMLDivElement>(null);
  const hold = useRef(interval);
  const next = (active + offset) % slides.length;
  const canAdvance = !paused && offset < slides.length;

  useEffect(() => {
    const preference = window.matchMedia(motionQuery);
    const update = () => setPaused(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const frame = incoming.current;
    if (!canAdvance || !frame) return;

    let cancelled = false;
    let fade: Animation | undefined;
    let timer: number | undefined;
    const delay = new Promise<void>(resolve => {
      timer = window.setTimeout(resolve, hold.current);
    });

    // Decode both layers before fading the entire frame over the opaque current slide.
    const ready = Array.from(frame.querySelectorAll('img'), image => image.decode());
    void Promise.all([...ready, delay]).then(() => {
      if (cancelled) return;
      fade = frame.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: fadeDuration, easing: 'ease-in-out', fill: 'forwards',
      });
      fade.onfinish = () => {
        if (cancelled) return;
        hold.current = interval - fadeDuration;
        setActive(next);
        setOffset(1);
      };
    }, () => {
      if (!cancelled) setOffset(offset + 1);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      fade?.cancel();
    };
  }, [canAdvance, next, offset]);

  return (
    <div aria-hidden="true" className="hero-photos absolute inset-0 pointer-events-none overflow-hidden">
      {(canAdvance ? [active, next] : [active]).map(index => {
        const { src, desktop, tablet, mobile, highSign } = slides[index];
        return (
          <div className="hero-frame" key={src} ref={index === active ? null : incoming}
            style={{
              '--desktop-focus': desktop,
              '--tablet-focus': tablet,
              '--mobile-focus': mobile,
            } as CSSProperties}>
            <img className="hero-extension" data-high-sign={highSign} src={index===0&&image?image:src} alt="" />
            <img className="hero-photo" src={index===0&&image?image:src} alt=""
              fetchPriority={index === active ? 'high' : 'low'}
              onError={index === active && active < slides.length - 1
                ? () => setActive(active + 1) : undefined}
            />
          </div>
        );
      })}
      <div className="hero-overlay" />
      <div className="hero-indicators hidden">
        {slides.map(({ src }, index) => (
          <span key={src} data-active={index === active} />
        ))}
      </div>
    </div>
  );
}
