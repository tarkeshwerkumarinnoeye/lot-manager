import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  Car,
  LayoutDashboard,
  User,
} from "lucide-react";
import type { NavigationItem } from "@/lib/constants/routes";

interface NavIconProps {
  name: NavigationItem["icon"];
  className?: string;
}

export function NavIcon({ name, className = "h-4 w-4" }: NavIconProps) {
  switch (name) {
    case "layout-dashboard":
      return <LayoutDashboard className={className} />;
    case "car":
      return <Car className={className} />;
    case "building-2":
      return <Building2 className={className} />;
    case "calendar-check":
      return <CalendarCheck className={className} />;
    case "calendar-days":
      return <CalendarDays className={className} />;
    case "bell":
      return <Bell className={className} />;
    case "user":
      return <User className={className} />;
  }
}
