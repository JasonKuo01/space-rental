import {
  Accessibility, AirVent, Armchair, Bath, BookOpen, Camera, Car, ChefHat, Coffee, GlassWater, GraduationCap, Image as ImageIcon,
  Lamp, Mic, Monitor, Palette, PartyPopper, Presentation, Projector, Radio, Refrigerator, Sparkles, Speaker, SquarePen, Sun,
  TrainFront, Video, Wifi, Check, type LucideIcon,
} from 'lucide-react'

const MAP: Record<string, LucideIcon> = {
  accessibility: Accessibility, 'air-vent': AirVent, armchair: Armchair, bath: Bath, 'book-open': BookOpen, camera: Camera,
  car: Car, 'chef-hot-pot': ChefHat, coffee: Coffee, 'glass-water': GlassWater, 'graduation-cap': GraduationCap, image: ImageIcon,
  lamp: Lamp, mic: Mic, monitor: Monitor, palette: Palette, 'party-popper': PartyPopper, presentation: Presentation,
  projector: Projector, radio: Radio, refrigerator: Refrigerator, sparkles: Sparkles, speaker: Speaker, 'square-pen': SquarePen,
  sun: Sun, 'train-front': TrainFront, video: Video, wifi: Wifi,
}

export function DynIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && MAP[name]) || Check
  return <Icon className={className} aria-hidden />
}
