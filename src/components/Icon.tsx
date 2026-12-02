import {
  Sparkles, Home, CookingPot, Wheat, Shirt, Cpu, Car, Cog, Boxes, Package, Sofa, PawPrint, Baby, Dumbbell,
  Building2, LayoutGrid, Factory, PackageCheck, Lightbulb, Search, FileSearch, Ship, Wrench, PackageOpen,
  Handshake, Layers, ClipboardCheck, CalendarCheck, Network, type LucideProps,
} from "lucide-react";

const MAP = {
  Sparkles, Home, CookingPot, Wheat, Shirt, Cpu, Car, Cog, Boxes, Package, Sofa, PawPrint, Baby, Dumbbell,
  Building2, LayoutGrid, Factory, PackageCheck, Lightbulb, Search, FileSearch, Ship, Wrench, PackageOpen,
  Handshake, Layers, ClipboardCheck, CalendarCheck, Network,
};

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name as keyof typeof MAP] ?? LayoutGrid;
  return <C aria-hidden="true" {...props} />;
}
