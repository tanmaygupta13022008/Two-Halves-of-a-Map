import {
  Anchor,
  Bell,
  Castle,
  Compass,
  Droplets,
  Flame,
  Landmark,
  Moon,
  Mountain,
  Shell,
  Snowflake,
  Sparkles,
  Sun,
  Triangle,
  Waves,
  Wind,
} from 'lucide-react';

export function LandmarkIcon({
  icon,
  className = 'h-4 w-4',
}: {
  icon: string;
  className?: string;
}) {
  switch (icon) {
    case 'bridge':
      return <Landmark className={className} aria-hidden="true" />;
    case 'lantern':
      return <Flame className={className} aria-hidden="true" />;
    case 'well':
    case 'pool':
      return <Droplets className={className} aria-hidden="true" />;
    case 'shrine':
    case 'altar':
    case 'gate':
      return <Castle className={className} aria-hidden="true" />;
    case 'tea':
    case 'vault':
    case 'arch':
    case 'tower':
      return <Anchor className={className} aria-hidden="true" />;
    case 'bell':
      return <Bell className={className} aria-hidden="true" />;
    case 'obelisk':
    case 'cairn':
      return <Triangle className={className} aria-hidden="true" />;
    case 'crest':
    case 'peak':
    case 'cave':
      return <Mountain className={className} aria-hidden="true" />;
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
}

export function CipherSymbolIcon({
  symbol,
  className = 'h-4 w-4',
}: {
  symbol: string;
  className?: string;
}) {
  switch (symbol.toLowerCase()) {
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} aria-hidden="true" />;
    case 'star':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'rook':
      return <Castle className={className} aria-hidden="true" />;
    case 'wave':
      return <Waves className={className} aria-hidden="true" />;
    case 'shell':
      return <Shell className={className} aria-hidden="true" />;
    case 'trident':
      return <Anchor className={className} aria-hidden="true" />;
    case 'pearl':
      return <Droplets className={className} aria-hidden="true" />;
    case 'summit':
      return <Mountain className={className} aria-hidden="true" />;
    case 'gorge':
      return <Triangle className={className} aria-hidden="true" />;
    case 'gale':
      return <Wind className={className} aria-hidden="true" />;
    case 'frost':
      return <Snowflake className={className} aria-hidden="true" />;
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
}
