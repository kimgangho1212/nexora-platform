import {
  Sparkles, Home, CookingPot, Wheat, Shirt, Cpu, Car, Cog, Boxes, Package, Sofa, PawPrint, Baby, Dumbbell,
  Building2, LayoutGrid, Factory, PackageCheck, Lightbulb, Search, FileSearch, Ship, Wrench, PackageOpen,
  Handshake, Layers, ClipboardCheck, CalendarCheck, Network, Shapes, Lamp, Gem, ToyBrick, Gift, Store, Gamepad2, Watch, Bike, Leaf, Pill, Hammer, Plug, Flower2, CarFront, Stethoscope, Heart, Truck, GraduationCap, Laptop, BrainCircuit, Languages, Megaphone, Briefcase, Palette, Award, MessagesSquare, Plane, type LucideProps,
} from "lucide-react";

const MAP = {
  Sparkles, Home, CookingPot, Wheat, Shirt, Cpu, Car, Cog, Boxes, Package, Sofa, PawPrint, Baby, Dumbbell,
  Building2, LayoutGrid, Factory, PackageCheck, Lightbulb, Search, FileSearch, Ship, Wrench, PackageOpen,
  Handshake, Layers, ClipboardCheck, CalendarCheck, Network, Shapes, Lamp, Gem, ToyBrick, Gift, Store, Gamepad2, Watch, Bike, Leaf, Pill, Hammer, Plug, Flower2, CarFront, Stethoscope, Heart, Truck, GraduationCap, Laptop, BrainCircuit, Languages, Megaphone, Briefcase, Palette, Award, MessagesSquare, Plane,
};

export const ICON_NAMES = Object.keys(MAP).sort();

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name as keyof typeof MAP] ?? LayoutGrid;
  return <C aria-hidden="true" {...props} />;
}
