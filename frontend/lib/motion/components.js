'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { page, staggerContainer, staggerItem, fadeUp, scaleIn } from './variants';
import { useMotionSafe, usePageTransition } from './hooks';

export function PageWrapper({ children, className = '' }) {
    const transitionProps = usePageTransition();

    return (
        <motion.div
            variants={page}
            {...transitionProps}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function AnimatedList({ children, className = '' }) {
    const transitionProps = usePageTransition();

    return (
        <motion.div
            variants={staggerContainer}
            {...transitionProps}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function AnimatedItem({ children, className = '', custom }) {
    return (
        <motion.div
            variants={staggerItem}
            custom={custom}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function FadeIn({ children, className = '', delay = 0 }) {
    const { isReduced } = useMotionSafe();

    return (
        <motion.div
            initial={isReduced ? false : 'hidden'}
            animate="visible"
            exit="exit"
            variants={fadeUp}
            transition={{ delay: isReduced ? 0 : delay }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function ScaleIn({ children, className = '', delay = 0 }) {
    const { isReduced } = useMotionSafe();

    return (
        <motion.div
            initial={isReduced ? false : 'hidden'}
            animate="visible"
            exit="exit"
            variants={scaleIn}
            transition={{ delay: isReduced ? 0 : delay }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function Presence({ children, mode = 'wait' }) {
    return (
        <AnimatePresence mode={mode}>
            {children}
        </AnimatePresence>
    );
}

export function AnimatedValue({ value, className = '' }) {
    const { isReduced } = useMotionSafe();

    return (
        <AnimatePresence mode="wait">
            <motion.span
                key={value}
                initial={isReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isReduced ? false : { opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className={className}
            >
                {value}
            </motion.span>
        </AnimatePresence>
    );
}

export function LoadingPulse({ children, isLoading, className = '' }) {
    const { isReduced } = useMotionSafe();

    if (isReduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            animate={isLoading ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }}
            transition={isLoading ? {
                duration: 1.5,
                repeat: Infinity,
                ease: 'easeInOut'
            } : {}}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function MotionButton({ children, onClick, disabled, className = '' }) {
    const { isReduced } = useMotionSafe();

    return (
        <motion.button
            onClick={onClick}
            disabled={disabled}
            whileHover={isReduced ? {} : { scale: 1.02 }}
            whileTap={isReduced ? {} : { scale: 0.98 }}
            transition={{ duration: 0.1 }}
            className={className}
        >
            {children}
        </motion.button>
    );
}

export function StateTransition({ state, children, className = '' }) {
    const { isReduced } = useMotionSafe();

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={state}
                initial={isReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={isReduced ? false : { opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={className}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
}
