import { duration, easing, distance, scale } from './tokens';

export const fadeIn = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { duration: duration.normal, ease: easing.smooth }
    },
    exit: {
        opacity: 0,
        transition: { duration: duration.fast, ease: easing.exit }
    }
};

export const fadeUp = {
    hidden: { opacity: 0, y: distance.md },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: duration.normal, ease: easing.enter }
    },
    exit: {
        opacity: 0,
        y: -distance.sm,
        transition: { duration: duration.fast, ease: easing.exit }
    }
};

export const fadeDown = {
    hidden: { opacity: 0, y: -distance.md },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: duration.normal, ease: easing.enter }
    },
    exit: {
        opacity: 0,
        y: distance.sm,
        transition: { duration: duration.fast, ease: easing.exit }
    }
};

export const fadeLeft = {
    hidden: { opacity: 0, x: distance.md },
    visible: {
        opacity: 1,
        x: 0,
        transition: { duration: duration.normal, ease: easing.enter }
    },
    exit: {
        opacity: 0,
        x: -distance.sm,
        transition: { duration: duration.fast, ease: easing.exit }
    }
};

export const fadeRight = {
    hidden: { opacity: 0, x: -distance.md },
    visible: {
        opacity: 1,
        x: 0,
        transition: { duration: duration.normal, ease: easing.enter }
    },
    exit: {
        opacity: 0,
        x: distance.sm,
        transition: { duration: duration.fast, ease: easing.exit }
    }
};

export const scaleIn = {
    hidden: { opacity: 0, scale: scale.normal },
    visible: {
        opacity: 1,
        scale: 1,
        transition: { duration: duration.normal, ease: easing.enter }
    },
    exit: {
        opacity: 0,
        scale: scale.subtle,
        transition: { duration: duration.fast, ease: easing.exit }
    }
};

export const pop = {
    hidden: { opacity: 0, scale: scale.pronounced },
    visible: {
        opacity: 1,
        scale: 1,
        transition: easing.spring
    },
    exit: {
        opacity: 0,
        scale: scale.normal,
        transition: { duration: duration.fast }
    }
};

export const slideUp = {
    hidden: { y: '100%' },
    visible: {
        y: 0,
        transition: { duration: duration.slow, ease: easing.enter }
    },
    exit: {
        y: '100%',
        transition: { duration: duration.normal, ease: easing.exit }
    }
};

export const slideDown = {
    hidden: { y: '-100%' },
    visible: {
        y: 0,
        transition: { duration: duration.slow, ease: easing.enter }
    },
    exit: {
        y: '-100%',
        transition: { duration: duration.normal, ease: easing.exit }
    }
};

export const page = {
    hidden: { opacity: 0, y: distance.md },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: duration.page,
            ease: easing.enter,
            when: 'beforeChildren'
        }
    },
    exit: {
        opacity: 0,
        y: -distance.sm,
        transition: {
            duration: duration.fast,
            ease: easing.exit,
            when: 'afterChildren'
        }
    }
};

export const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05,
            delayChildren: 0.1
        }
    },
    exit: {
        opacity: 0,
        transition: {
            staggerChildren: 0.03,
            staggerDirection: -1
        }
    }
};

export const staggerItem = {
    hidden: { opacity: 0, y: distance.sm },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: duration.normal, ease: easing.enter }
    },
    exit: {
        opacity: 0,
        y: -distance.sm,
        transition: { duration: duration.fast }
    }
};

export const buttonTap = {
    scale: scale.subtle,
    transition: { duration: duration.instant }
};

export const buttonHover = {
    scale: 1.02,
    transition: { duration: duration.fast }
};

export const pulse = {
    scale: [1, 1.05, 1],
    transition: {
        duration: duration.slow,
        repeat: Infinity,
        repeatDelay: 1
    }
};

export const shake = {
    x: [0, -10, 10, -10, 10, 0],
    transition: { duration: duration.slow }
};
