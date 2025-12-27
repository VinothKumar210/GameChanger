'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { duration, stagger as staggerTokens } from './tokens';

export function useMotionSafe() {
    const prefersReduced = useReducedMotion();
    const [isReduced, setIsReduced] = useState(false);

    useEffect(() => {
        setIsReduced(prefersReduced || false);
    }, [prefersReduced]);

    return {
        isReduced,
        duration: isReduced ? 0 : undefined,
        animate: isReduced ? false : undefined
    };
}

export function useStaggerDelay(index, baseDelay = staggerTokens.normal) {
    const { isReduced } = useMotionSafe();
    return isReduced ? 0 : index * baseDelay;
}

export function useAnimateOnMount(delay = 0) {
    const [shouldAnimate, setShouldAnimate] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setShouldAnimate(true), delay * 1000);
        return () => clearTimeout(timer);
    }, [delay]);

    return shouldAnimate;
}

export function useAnimateOnView(options = {}) {
    const { threshold = 0.1, triggerOnce = true, rootMargin = '0px' } = options;
    const ref = useRef(null);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    if (triggerOnce) {
                        observer.unobserve(element);
                    }
                } else if (!triggerOnce) {
                    setIsInView(false);
                }
            },
            { threshold, rootMargin }
        );

        observer.observe(element);
        return () => observer.disconnect();
    }, [threshold, triggerOnce, rootMargin]);

    return { ref, isInView };
}

export function useInterruptibleAnimation() {
    const controlsRef = useRef(null);

    const interrupt = useCallback(() => {
        if (controlsRef.current?.stop) {
            controlsRef.current.stop();
        }
    }, []);

    return { controlsRef, interrupt };
}

export function useDataDrivenAnimation(data, options = {}) {
    const {
        delay = duration.fast,
        staggerDelay = staggerTokens.normal
    } = options;

    const [animationState, setAnimationState] = useState('hidden');
    const prevDataRef = useRef(data);

    useEffect(() => {
        if (data !== prevDataRef.current) {
            setAnimationState('hidden');
            const timer = setTimeout(() => {
                setAnimationState('visible');
            }, delay * 1000);
            prevDataRef.current = data;
            return () => clearTimeout(timer);
        } else if (data && animationState === 'hidden') {
            setAnimationState('visible');
        }
    }, [data, delay, animationState]);

    return {
        animate: animationState,
        staggerDelay
    };
}

export function useListAnimation(items, options = {}) {
    const { staggerDelay = staggerTokens.normal } = options;
    const { isReduced } = useMotionSafe();

    const getItemProps = useCallback((index) => ({
        initial: 'hidden',
        animate: 'visible',
        exit: 'exit',
        transition: {
            delay: isReduced ? 0 : index * staggerDelay
        }
    }), [isReduced, staggerDelay]);

    return { getItemProps, itemCount: items?.length || 0 };
}

export function usePageTransition() {
    const { isReduced } = useMotionSafe();

    return {
        initial: isReduced ? false : 'hidden',
        animate: 'visible',
        exit: isReduced ? false : 'exit'
    };
}
