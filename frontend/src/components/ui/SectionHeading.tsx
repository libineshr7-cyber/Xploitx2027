import React from 'react';

interface SectionHeadingProps {
  tag?: string;
  title: string;
  highlightText?: string;
  subtitle?: string;
  align?: 'left' | 'center';
  badgeColor?: 'green' | 'blue' | 'red';
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  tag,
  title,
  highlightText,
  subtitle,
  align = 'center',
  badgeColor = 'green',
  className = ''
}) => {
  const badgeColors = {
    green: "text-[#36F58B] border-[#36F58B]/30 bg-[#36F58B]/5",
    blue: "text-[#3985FF] border-[#3985FF]/30 bg-[#3985FF]/5",
    red: "text-[#FF4057] border-[#FF4057]/30 bg-[#FF4057]/5"
  };

  const alignStyles = align === 'center' ? 'text-center items-center' : 'text-left items-start';

  return (
    <div className={`flex flex-col ${alignStyles} mb-12 sm:mb-16 md:mb-20 ${className}`}>
      {tag && (
        <div className={`inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-xs border text-[11px] font-mono tracking-widest uppercase ${badgeColors[badgeColor]}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
          <span>{tag}</span>
        </div>
      )}

      <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#F7F9FC] leading-[1.08] max-w-4xl">
        {title}{' '}
        {highlightText && (
          <span className="text-[#36F58B] inline-block">
            {highlightText}
          </span>
        )}
      </h2>

      {subtitle && (
        <p className="mt-4 sm:mt-5 text-[#8C9BB0] text-base sm:text-lg md:text-xl max-w-2xl leading-relaxed font-sans font-normal">
          {subtitle}
        </p>
      )}

      <div className={`mt-6 flex items-center gap-2 ${align === 'center' ? 'justify-center' : 'justify-start'}`}>
        <div className="h-[2px] w-12 bg-[#36F58B]" />
        <div className="h-[2px] w-3 bg-[#3985FF]" />
        <div className="h-[2px] w-1.5 bg-[#FF4057]" />
      </div>
    </div>
  );
};
