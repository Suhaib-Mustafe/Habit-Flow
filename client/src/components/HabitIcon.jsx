import { BookOpen, Check, Circle, Code2, Dumbbell, GraduationCap, Heart, MoonStar, Sparkles, Sun, Target } from 'lucide-react';

const icons = {
  'book-open': BookOpen,
  code: Code2,
  'graduation-cap': GraduationCap,
  'dumbbell': Dumbbell,
  heart: Heart,
  'heart-pulse': Heart,
  sun: Sun,
  'moon-star': MoonStar,
  sparkles: Sparkles,
  circle: Circle,
  target: Target,
  check: Check,
};

export default function HabitIcon({ name = 'sparkles', size = 18, className = '' }) {
  const Icon = icons[name] || Sparkles;
  return <Icon size={size} className={className} />;
}
