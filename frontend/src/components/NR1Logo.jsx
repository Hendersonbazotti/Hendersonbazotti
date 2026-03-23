import React from 'react';

/**
 * Componente do Logo NR-1 SOCIAL
 * Ícone azul com gradiente teal->blue com as letras "NR" dentro
 * 
 * Props:
 * - size: 'small' | 'default' | 'large' | 'xlarge'
 * - showText: boolean - mostrar ou não o texto "NR-1 SOCIAL"
 * - textColor: string - cor do texto (default: 'text-white')
 * - className: string - classes adicionais
 */
export const NR1Logo = ({ 
  size = 'default', 
  showText = true, 
  textColor = 'text-white',
  className = '' 
}) => {
  const sizes = {
    small: { box: 'w-6 h-6', text: 'text-xs', brand: 'text-sm' },
    default: { box: 'w-8 h-8', text: 'text-sm', brand: 'text-lg' },
    large: { box: 'w-10 h-10', text: 'text-base', brand: 'text-xl' },
    xlarge: { box: 'w-12 h-12', text: 'text-lg', brand: 'text-2xl' }
  };
  const s = sizes[size] || sizes.default;
  
  return (
    <div className={`flex items-center gap-2 notranslate ${className}`}>
      <div className={`${s.box} bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0`}>
        <span className={`text-white font-bold ${s.text}`}>NR</span>
      </div>
      {showText && (
        <span className={`${s.brand} font-bold ${textColor}`} translate="no">NR-1 SOCIAL</span>
      )}
    </div>
  );
};

/**
 * Apenas o ícone NR (sem texto)
 */
export const NR1Icon = ({ size = 'default', className = '' }) => {
  const sizes = {
    small: { box: 'w-6 h-6', text: 'text-xs' },
    default: { box: 'w-8 h-8', text: 'text-sm' },
    large: { box: 'w-10 h-10', text: 'text-base' },
    xlarge: { box: 'w-12 h-12', text: 'text-lg' }
  };
  const s = sizes[size] || sizes.default;
  
  return (
    <div className={`${s.box} bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 ${className}`}>
      <span className={`text-white font-bold ${s.text}`}>NR</span>
    </div>
  );
};

export default NR1Logo;
