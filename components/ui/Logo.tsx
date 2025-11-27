import React from 'react';

export const Logo = ({ className = "h-12" }: { className?: string }) => (
  <div className={`flex items-center gap-2 ${className}`}>
    {/* Increased viewBox width to 380 to accommodate text comfortably */}
    <svg viewBox="0 0 380 60" className="h-full w-auto">
      {/* Eye Icon Circle - Blue */}
      <circle cx="30" cy="30" r="20" fill="#0277B6" />
      {/* Eye Shape - White Outline */}
      <path d="M16 30 C20 20, 40 20, 44 30 C40 40, 20 40, 16 30 Z" fill="none" stroke="white" strokeWidth="2.5" />
      <circle cx="30" cy="30" r="4" fill="none" stroke="white" strokeWidth="2.5" />
      
      {/* Green Segment */}
      <rect x="55" y="10" width="35" height="40" rx="4" fill="#008001" />
      
      {/* Orange Play Triangle */}
      <path d="M95 10 L135 30 L95 50 Z" fill="#FF7518" strokeLinejoin="round" />
      
      {/* Text */}
      <text x="150" y="39" fontFamily="sans-serif" fontSize="32" fontWeight="700" fill="#000" letterSpacing="-0.5">
        Unified<tspan fontWeight="300">Praxis</tspan>
      </text>
    </svg>
  </div>
);