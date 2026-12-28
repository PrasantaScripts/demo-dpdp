import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge only knows Tailwind's default font sizes. Ours add `metric`
// (28px) and `display` (36px) (tailwind.config.js); without this, a later
// colour class such as `text-foreground` would wrongly remove them.
const mergeClasses = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['metric', 'display'] }]
    }
  }
});

/** Joins class names and lets later Tailwind classes override earlier ones. */
export function cn(...inputs) {
  return mergeClasses(clsx(inputs));
}
