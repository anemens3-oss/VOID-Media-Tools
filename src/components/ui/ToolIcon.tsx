import {
  AudioLines,
  Crop,
  Download,
  Film,
  Frame,
  Image as ImageIcon,
  Info,
  Maximize2,
  Minimize2,
  Music,
  Repeat,
  Scissors,
} from 'lucide-react';
import type { ToolDefinition } from '@/data/tools';

export function ToolIcon({
  name,
  className = 'h-4 w-4',
}: {
  name: ToolDefinition['icon'];
  className?: string;
}) {
  switch (name) {
    case 'download':
      return <Download className={className} strokeWidth={1.65} />;
    case 'repeat':
      return <Repeat className={className} strokeWidth={1.65} />;
    case 'minimize':
      return <Minimize2 className={className} strokeWidth={1.65} />;
    case 'film':
      return <Film className={className} strokeWidth={1.65} />;
    case 'scissors':
      return <Scissors className={className} strokeWidth={1.65} />;
    case 'info':
      return <Info className={className} strokeWidth={1.65} />;
    case 'music':
      return <Music className={className} strokeWidth={1.65} />;
    case 'audio-lines':
      return <AudioLines className={className} strokeWidth={1.65} />;
    case 'image':
      return <ImageIcon className={className} strokeWidth={1.65} />;
    case 'crop':
      return <Crop className={className} strokeWidth={1.65} />;
    case 'maximize':
      return <Maximize2 className={className} strokeWidth={1.65} />;
    case 'frame':
      return <Frame className={className} strokeWidth={1.65} />;
    default:
      return <Repeat className={className} strokeWidth={1.65} />;
  }
}
