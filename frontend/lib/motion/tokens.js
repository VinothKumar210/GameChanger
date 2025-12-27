export const duration = {
    instant: 0,
    fast: 0.15,
    normal: 0.25,
    slow: 0.4,
    slower: 0.6,
    page: 0.3
};

export const easing = {
    smooth: [0.4, 0, 0.2, 1],

    enter: [0, 0, 0.2, 1],

    exit: [0.4, 0, 1, 1],

    bounce: [0.68, -0.55, 0.265, 1.55],

    spring: { type: 'spring', stiffness: 400, damping: 30 }
};

export const stagger = {
    fast: 0.03,
    normal: 0.05,
    slow: 0.08
};

export const distance = {
    sm: 8,
    md: 16,
    lg: 24,
    xl: 40
};

export const scale = {
    subtle: 0.98,
    normal: 0.95,
    pronounced: 0.9
};
