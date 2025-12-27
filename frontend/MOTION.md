# Motion System Documentation

> **Version**: 1.0.0  
> **Status**: 🔒 FROZEN  
> **Locked**: 2025-12-27  
> **Do not modify without justification**

## Philosophy

Motion in GameChanger is **purposeful communication**, not decoration.

### Core Principles

1. **Motion is Feedback** - Every animation tells the user something happened
2. **Motion is Hierarchy** - Stagger reveals importance
3. **Motion is Continuity** - Transitions connect states
4. **Motion is Respectful** - Reduced motion preferences honored

### Never Animate For Its Own Sake

- ❌ Spinning logos
- ❌ Bouncing elements without interaction
- ❌ Continuous looping without purpose
- ✓ Entrance reveals content arrival
- ✓ Exit confirms departure
- ✓ State change confirms action

---

## Animation Stack

| Library | Purpose |
|---------|---------|
| **Framer Motion** | Primary animation library |

Framer Motion was chosen for:
- Declarative animation API
- Built-in `AnimatePresence` for exit animations
- `useReducedMotion` hook
- Spring physics
- Layout animations

---

## Motion Tokens

### Durations
```javascript
instant: 0      // No animation
fast: 0.15      // Micro-interactions
normal: 0.25    // Standard transitions
slow: 0.4       // Emphasized motion
slower: 0.6     // Dramatic reveals
page: 0.3       // Page transitions
```

### Easing Curves
```javascript
smooth: [0.4, 0, 0.2, 1]     // Material standard
enter: [0, 0, 0.2, 1]        // Deceleration
exit: [0.4, 0, 1, 1]         // Acceleration
bounce: [0.68, -0.55, 0.265, 1.55]  // Overshoot
spring: { stiffness: 400, damping: 30 }
```

### Stagger Delays
```javascript
fast: 0.03      // Rapid list items
normal: 0.05    // Standard lists
slow: 0.08      // Emphasized sequences
```

---

## Animation Variants

### Page Transitions
- `page` - Standard page entrance/exit

### Element Entrances
- `fadeIn` - Simple opacity
- `fadeUp/fadeDown/fadeLeft/fadeRight` - Directional fade
- `scaleIn` - Scale from smaller
- `pop` - Spring scale with overshoot

### Slides
- `slideUp/slideDown` - Full-height slides

### Lists
- `staggerContainer` - Parent for staggered children
- `staggerItem` - Individual staggered item

### Interactive States
- `buttonTap` - Press feedback
- `buttonHover` - Hover feedback
- `pulse` - Attention getter
- `shake` - Error indication

---

## Components

### PageWrapper
Wrap page content for automatic page transitions.
```jsx
<PageWrapper>
  <h1>Page Content</h1>
</PageWrapper>
```

### AnimatedList + AnimatedItem
Stagger list item entrances.
```jsx
<AnimatedList>
  {items.map(item => (
    <AnimatedItem key={item.id}>
      {item.content}
    </AnimatedItem>
  ))}
</AnimatedList>
```

### FadeIn / ScaleIn
Simple entrance animations with optional delay.
```jsx
<FadeIn delay={0.2}>Content</FadeIn>
```

### StateTransition
Animate between state changes.
```jsx
<StateTransition state={isLoading ? 'loading' : 'done'}>
  {isLoading ? <Spinner /> : <Content />}
</StateTransition>
```

### AnimatedValue
Animate numeric/text value changes.
```jsx
<AnimatedValue value={score} />
```

### MotionButton
Button with tap/hover feedback.
```jsx
<MotionButton onClick={handle}>Click Me</MotionButton>
```

---

## Hooks

### useMotionSafe()
Respects reduced motion preferences.
```jsx
const { isReduced, duration, animate } = useMotionSafe();
```

### usePageTransition()
Get standard page transition props.
```jsx
const transitionProps = usePageTransition();
// Returns: { initial, animate, exit }
```

### useStaggerDelay(index)
Calculate stagger delay for list item.
```jsx
const delay = useStaggerDelay(index);
```

### useAnimateOnView(options)
Trigger animation when element enters viewport.
```jsx
const { ref, isInView } = useAnimateOnView();
<div ref={ref}>{isInView && <Content />}</div>
```

### useDataDrivenAnimation(data)
Re-animate when data changes.
```jsx
const { animate } = useDataDrivenAnimation(fetchedData);
```

---

## Integration Pattern

### Page Level
```jsx
import { PageWrapper, AnimatedList, AnimatedItem } from '@/lib/motion';

export default function SquadsPage({ squads }) {
  return (
    <PageWrapper>
      <h1>My Squads</h1>
      <AnimatedList>
        {squads.map(squad => (
          <AnimatedItem key={squad.id}>
            <SquadCard squad={squad} />
          </AnimatedItem>
        ))}
      </AnimatedList>
    </PageWrapper>
  );
}
```

### Component Level
```jsx
import { motion } from 'framer-motion';
import { fadeUp, buttonTap } from '@/lib/motion';

function SquadCard({ squad }) {
  return (
    <motion.div variants={fadeUp}>
      <h2>{squad.name}</h2>
      <motion.button whileTap={buttonTap}>
        View
      </motion.button>
    </motion.div>
  );
}
```

---

## Reduced Motion

All motion respects `prefers-reduced-motion: reduce`.

When reduced motion is enabled:
- Durations become 0
- `initial` states are skipped
- Content appears instantly
- Functionality is unchanged

---

## Rules

1. **Never block rendering** - Data appears immediately, then animates
2. **Always interruptible** - User can navigate mid-animation
3. **Purpose over polish** - Remove animations that don't communicate
4. **Consistent tokens** - Use defined durations and easings
5. **Test reduced motion** - Verify UX without animation
