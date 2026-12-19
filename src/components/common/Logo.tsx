import React from 'react';
import { useTheme } from '../../context/ThemeContext';

export interface LogoProps {
  variant?: 'full' | 'icon' | 'white';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
  showSubtitle?: boolean;
  /** V hlavičce: na mobilu menší logo a podtitul až od sm, jinak řádek přeteče. */
  compactOnMobile?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
  onClick,
  showSubtitle = true,
  compactOnMobile = false,
}) => {
  const isWhite = variant === 'white';
  
  const { branding } = useTheme();
  
  // Check if we are in dark mode to show dark logo if available
  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const customSvg = isDarkMode && branding?.darkLogoSvg ? branding.darkLogoSvg : branding?.primaryLogoSvg;

  if (customSvg) {
    const customClassName = `inline-flex items-center ${onClick ? 'cursor-pointer' : ''} ${className}`;
    const customStyle = { maxWidth: '100%', maxHeight: '48px' } as const;
    if (onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          aria-label={branding?.logoAlt || 'Táta má právo'}
          className={`${customClassName} bg-transparent border-0 p-0 text-left`}
          title={branding?.logoAlt || 'Táta má právo'}
          dangerouslySetInnerHTML={{ __html: customSvg }}
          style={customStyle}
        />
      );
    }
    return (
      <div
        className={customClassName}
        title={branding?.logoAlt || 'Táta má právo'}
        dangerouslySetInnerHTML={{ __html: customSvg }}
        style={customStyle}
      />
    );
  }

  const isIconOnly = variant === 'icon';

  // Size configurations
  const sizeClasses = {
    sm: {
      icon: 'w-8 h-8',
      title: 'text-sm',
      subtitle: 'text-[8px] sm:text-[9px]',
      gap: 'gap-2',
    },
    md: {
      icon: 'w-10 h-10',
      title: 'text-base sm:text-lg',
      subtitle: 'text-[9.5px] sm:text-[10.5px]',
      gap: 'gap-2.5',
    },
    lg: {
      icon: 'w-12 h-12',
      title: 'text-xl sm:text-2xl',
      subtitle: 'text-xs',
      gap: 'gap-3.5',
    },
  };

  const selectedSize = sizeClasses[size] || sizeClasses.md;

  const titleColor = isWhite ? 'text-white' : 'text-slate-900';
  const subtitleColor = isWhite ? 'text-teal-400 font-semibold' : 'text-teal-700 font-bold';

  const logoClassName = `inline-flex items-center ${selectedSize.gap} ${
    onClick ? 'cursor-pointer select-none' : ''
  } ${className}`;
  const logoContent = (
    <>
      <img src="/images/logo.webp" alt="" aria-hidden="true" className={`${compactOnMobile ? 'w-9 h-9 sm:w-10 sm:h-10' : selectedSize.icon} shrink-0 rounded-xl object-cover`} width={512} height={512} />

      {/* Typography */}
      {!isIconOnly && (
        <div className="flex flex-col justify-center leading-tight min-w-0">
          <span
            className={`font-black tracking-tight whitespace-nowrap ${compactOnMobile ? 'text-[15px] sm:text-lg' : selectedSize.title} ${titleColor} uppercase font-sans`}
          >
            TÁTA MÁ PRÁVO
          </span>
          {showSubtitle && (
            <span
              className={`${compactOnMobile ? 'hidden sm:block' : 'hidden min-[400px]:block'} tracking-wider uppercase whitespace-nowrap ${selectedSize.subtitle} ${subtitleColor} font-sans mt-0.5`}
            >
              PRO NEJLEPŠÍ ZÁJEM DÍTĚTE
            </span>
          )}
        </div>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Táta má právo"
        className={`${logoClassName} bg-transparent border-0 p-0 text-left`}
      >
        {logoContent}
      </button>
    );
  }

  return <div className={logoClassName}>{logoContent}</div>;
};

export default Logo;
