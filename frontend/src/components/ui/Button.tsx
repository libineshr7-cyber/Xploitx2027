import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  as?: 'button' | 'a';
  href?: string;
  target?: string;
  rel?: string;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'right',
  className = '',
  as = 'button',
  href,
  target,
  rel,
  ...props
}) => {
  const baseStyles = "inline-flex items-center justify-center font-mono font-semibold tracking-wider transition-all duration-200 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed group relative";

  const sizeStyles = {
    sm: "text-xs px-3.5 py-1.5 gap-1.5",
    md: "text-sm px-5 py-2.5 gap-2",
    lg: "text-base px-7 py-3.5 gap-2.5"
  };

  const variantStyles = {
    // Green primary brand CTA
    primary: "bg-[#36F58B] text-[#080A0D] hover:bg-[#36F58B]/90 hover:shadow-[0_0_25px_rgba(54,245,139,0.45)] border border-[#36F58B] active:translate-y-0.5",
    // Blue secondary CTA
    secondary: "bg-[#3985FF] text-[#080A0D] hover:bg-[#3985FF]/90 hover:shadow-[0_0_25px_rgba(57,133,255,0.45)] border border-[#3985FF] active:translate-y-0.5",
    // Dark outline with green accent
    outline: "bg-transparent text-[#F7F9FC] border border-[#36F58B]/50 hover:border-[#36F58B] hover:text-[#36F58B] hover:bg-[#36F58B]/5 active:translate-y-0.5",
    // Red danger/critical button
    danger: "bg-[#FF4057] text-[#F7F9FC] hover:bg-[#FF4057]/90 hover:shadow-[0_0_25px_rgba(255,64,87,0.45)] border border-[#FF4057] active:translate-y-0.5",
    // Ghost
    ghost: "bg-transparent text-[#8C9BB0] hover:text-[#F7F9FC] hover:bg-white/5"
  };

  const combinedClasses = `${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`;

  const content = (
    <>
      {icon && iconPosition === 'left' && (
        <span className="transition-transform duration-200 group-hover:-translate-x-0.5">{icon}</span>
      )}
      <span>{children}</span>
      {icon && iconPosition === 'right' && (
        <span className="transition-transform duration-200 group-hover:translate-x-0.5">{icon}</span>
      )}
    </>
  );

  if (as === 'a' && href) {
    return (
      <a href={href} target={target} rel={rel} className={combinedClasses}>
        {content}
      </a>
    );
  }

  return (
    <button className={combinedClasses} {...props}>
      {content}
    </button>
  );
};
