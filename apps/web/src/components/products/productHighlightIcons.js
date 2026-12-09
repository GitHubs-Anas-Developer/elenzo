import {
  Award,
  BatteryCharging,
  Bluetooth,
  Camera,
  CheckCircle2,
  Cpu,
  Headphones,
  Package,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  Wifi,
  Zap,
} from "lucide-react";

export const PRODUCT_HIGHLIGHT_ICONS = [
  { key: "CheckCircle2", label: "Checkmark", Icon: CheckCircle2 },
  { key: "Zap", label: "Fast Performance", Icon: Zap },
  { key: "BatteryCharging", label: "Battery / Charging", Icon: BatteryCharging },
  { key: "Bluetooth", label: "Bluetooth / Wireless", Icon: Bluetooth },
  { key: "Wifi", label: "Wi-Fi / Network", Icon: Wifi },
  { key: "Cpu", label: "Chipset / Processor", Icon: Cpu },
  { key: "Headphones", label: "Audio / Sound", Icon: Headphones },
  { key: "Camera", label: "Camera / Optics", Icon: Camera },
  { key: "Smartphone", label: "Display / Compatibility", Icon: Smartphone },
  { key: "ShieldCheck", label: "Warranty / Protection", Icon: ShieldCheck },
  { key: "Award", label: "Premium Build", Icon: Award },
  { key: "Sparkles", label: "Key Feature", Icon: Sparkles },
  { key: "Truck", label: "Delivery", Icon: Truck },
  { key: "Package", label: "In the Box", Icon: Package },
];

export const getHighlightIconComponent = (iconKey) => {
  const found = PRODUCT_HIGHLIGHT_ICONS.find((item) => item.key === iconKey);
  return found ? found.Icon : CheckCircle2;
};
