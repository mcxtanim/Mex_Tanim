'use client';

import { useEffect, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';

// Single shared global beat (2500ms) matching Hunter Gadgets Autoplay delay
const tickSubscribers = new Set<() => void>();
let globalTickerId: ReturnType<typeof setInterval> | null = null;
const GLOBAL_INTERVAL_MS = 2500;

function subscribeGlobalTick(cb: () => void): () => void {
  tickSubscribers.add(cb);
  if (!globalTickerId && typeof window !== 'undefined') {
    globalTickerId = setInterval(() => {
      if (document.hidden) return;
      tickSubscribers.forEach((fn) => fn());
    }, GLOBAL_INTERVAL_MS);
  }
  return () => {
    tickSubscribers.delete(cb);
    if (tickSubscribers.size === 0 && globalTickerId) {
      clearInterval(globalTickerId);
      globalTickerId = null;
    }
  };
}

interface UseSynchronizedEmblaOptions {
  itemCount: number;
  resetKey?: string;
}

/**
 * Synchronized Embla Carousel hook matching Hunter Gadgets (loop: true, align: 'start', duration: 25)
 * on a single shared 2500ms beat so all category rows scroll together smoothly with zero shift-back.
 */
export function useSynchronizedEmbla({
  itemCount,
  resetKey = '',
}: UseSynchronizedEmblaOptions) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: itemCount > 1,
    align: 'start',
    duration: 25,
    dragFree: false,
    containScroll: false,
  });

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.reInit();
    emblaApi.scrollTo(0, true);
  }, [emblaApi, itemCount, resetKey]);

  useEffect(() => {
    if (!emblaApi || itemCount <= 1) return;

    const rootNode = emblaApi.rootNode();
    let isPaused = false;
    let resumeTimeout: ReturnType<typeof setTimeout>;

    const pause = () => {
      isPaused = true;
      clearTimeout(resumeTimeout);
    };

    const resumeWithDelay = (delayMs = 1500) => {
      clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(() => {
        isPaused = false;
      }, delayMs);
    };

    const onMouseEnter = () => pause();
    const onMouseLeave = () => resumeWithDelay(800);
    const onPointerDown = () => pause();
    const onPointerUp = () => resumeWithDelay(2000);

    rootNode.addEventListener('mouseenter', onMouseEnter);
    rootNode.addEventListener('mouseleave', onMouseLeave);
    emblaApi.on('pointerDown', onPointerDown);
    emblaApi.on('pointerUp', onPointerUp);

    const onTick = () => {
      if (isPaused) return;
      // Only scroll if slides actually overflow the viewport
      if (emblaApi.scrollSnapList().length <= 1) return;
      emblaApi.scrollNext();
    };

    const unsubscribe = subscribeGlobalTick(onTick);

    return () => {
      unsubscribe();
      clearTimeout(resumeTimeout);
      rootNode.removeEventListener('mouseenter', onMouseEnter);
      rootNode.removeEventListener('mouseleave', onMouseLeave);
      emblaApi.off('pointerDown', onPointerDown);
      emblaApi.off('pointerUp', onPointerUp);
    };
  }, [emblaApi, itemCount, resetKey]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  return { emblaRef, scrollPrev, scrollNext };
}
