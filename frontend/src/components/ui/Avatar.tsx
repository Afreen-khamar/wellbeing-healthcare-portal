import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { getInitials } from '../../utils/format';

interface AvatarProps {
  name: string;
  src?: string;
  status?: 'active' | 'inactive' | 'left';
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-lg',
};

const palette = [
  'bg-[#eee9fd] text-[#4d2bb8]',
  'bg-[#e6f5ec] text-[#1c6a40]',
  'bg-[#fbf3e0] text-[#7a5410]',
  'bg-[#e8f1fc] text-[#1d4e89]',
  'bg-[#f9eaf2] text-[#8f2d5e]',
];

function getPaletteClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % palette.length;
  }
  return palette[hash];
}

export function Avatar({ name, src, status = 'active', size = 'md' }: AvatarProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  if (src && !imageError) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setImageError(true)}
        className={`shrink-0 rounded-full border border-border object-cover ${sizeMap[size]}`}
      />
    );
  }

  if (status === 'inactive' || status === 'left') {
    return (
      <div
        className={`inline-flex shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand ${sizeMap[size]}`}
        aria-hidden="true"
      >
        <Users className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} strokeWidth={1.8} />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${sizeMap[size]} ${getPaletteClass(name)}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
