import { appConfig } from '../../config/appConfig';

interface AppLogoProps {
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function AppLogo({
  src,
  alt = appConfig.appName,
  size = 'md',
  className = '',
}: AppLogoProps) {
  const sizes = {
    sm: 'h-9 w-9 rounded-[10px] p-0.5',
    md: 'h-11 w-11 rounded-[12px] p-0.5',
    lg: 'h-14 w-14 rounded-[14px] p-1',
    xl: 'h-20 w-20 rounded-[16px] p-1',
  };

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-border bg-white shadow-xs ${sizes[size]} ${className}`}
    >
      <img
        src={src || appConfig.logoPath}
        alt={alt}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
