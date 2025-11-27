import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', className = '', children, ...props }) => {
  const baseStyle = "px-6 py-2 rounded-full font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none";
  
  const variants = {
    primary: "bg-up-blue hover:bg-blue-700 text-white shadow-md hover:shadow-lg",
    secondary: "bg-up-orange hover:bg-orange-600 text-white shadow-md",
    outline: "border-2 border-up-blue text-up-blue hover:bg-up-blue-light"
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};