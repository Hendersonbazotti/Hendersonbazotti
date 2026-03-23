import React from 'react';
import { NR1Logo } from '@/components/NR1Logo';

/**
 * Componente de Logo Personalizado por Empresa
 * Se a empresa tem logo e cores personalizadas, usa-as.
 * Senão, usa o logo padrão NR-1 SOCIAL.
 */
export default function LogoEmpresa({ 
  empresaInfo, 
  size = 'default',
  showText = true,
  className = '' 
}) {
  const { razao_social, cores_marca, logo_url } = empresaInfo || {};
  
  // Se não tem personalização, usa logo padrão
  if (!cores_marca && !logo_url) {
    return <NR1Logo size={size} showText={showText} textColor="text-slate-900" className={className} />;
  }

  const sizes = {
    small: { box: 'w-6 h-6', text: 'text-sm' },
    default: { box: 'w-8 h-8', text: 'text-lg' },
    large: { box: 'w-10 h-10', text: 'text-xl' },
    xlarge: { box: 'w-12 h-12', text: 'text-2xl' }
  };
  const s = sizes[size] || sizes.default;
  
  const primaryColor = cores_marca?.primaria || '#14B8A6';
  const secondaryColor = cores_marca?.secundaria || '#0F766E';
  
  return (
    <div className={`flex items-center gap-2 notranslate ${className}`}>
      {logo_url ? (
        <img 
          src={logo_url.startsWith('http') ? logo_url : `${process.env.REACT_APP_BACKEND_URL}${logo_url}`} 
          alt={razao_social || 'Logo da empresa'} 
          className={`${s.box} object-contain`}
          onError={(e) => {
            // Fallback para o ícone com iniciais se a imagem falhar
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
      ) : null}
      <div 
        className={`${s.box} rounded-lg items-center justify-center flex-shrink-0 ${logo_url ? 'hidden' : 'flex'}`}
        style={{ 
          background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` 
        }}
      >
        <span className="text-white font-bold text-sm">
          {razao_social?.substring(0, 2).toUpperCase() || 'NR'}
        </span>
      </div>
      {showText && razao_social && (
        <span 
          className={`${s.text} font-bold`}
          style={{ color: primaryColor }}
          translate="no"
        >
          {razao_social}
        </span>
      )}
    </div>
  );
}

/**
 * Logo SVG da Cooperativa LAR
 */
export function LogoLar({ size = 'default', showText = true, className = '' }) {
  const sizes = {
    small: { box: 'w-6 h-6', text: 'text-sm' },
    default: { box: 'w-8 h-8', text: 'text-lg' },
    large: { box: 'w-10 h-10', text: 'text-xl' },
    xlarge: { box: 'w-12 h-12', text: 'text-2xl' }
  };
  const s = sizes[size] || sizes.default;
  
  return (
    <div className={`flex items-center gap-2 notranslate ${className}`}>
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 100 100" 
        className={s.box}
      >
        <defs>
          <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: '#EF4444', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: '#DC2626', stopOpacity: 1 }} />
          </linearGradient>
        </defs>
        <path 
          fill="url(#heartGrad)" 
          d="M50 88.9c-1.4 0-2.8-.5-3.8-1.4C32.4 74.5 13 54.9 13 35.7 13 21.8 24.3 10.5 38.2 10.5c7.5 0 14.6 3.9 18.8 10.3 4.2-6.4 11.3-10.3 18.8-10.3C89.7 10.5 101 21.8 101 35.7c0 19.2-19.4 38.8-33.2 51.8-1 .9-2.4 1.4-3.8 1.4h-14z" 
          transform="translate(-6, -5) scale(0.95)"
        />
      </svg>
      {showText && (
        <span className={`${s.text} font-bold text-red-600`} translate="no">
          Cooperativa LAR
        </span>
      )}
    </div>
  );
}
