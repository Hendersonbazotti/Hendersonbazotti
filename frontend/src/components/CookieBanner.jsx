import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X, Shield } from 'lucide-react';

function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has already accepted cookies
    const cookieConsent = localStorage.getItem('nr1social_cookie_consent');
    if (!cookieConsent) {
      // Small delay to avoid flash on page load
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('nr1social_cookie_consent', JSON.stringify({
      accepted: true,
      timestamp: new Date().toISOString()
    }));
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('nr1social_cookie_consent', JSON.stringify({
      accepted: false,
      timestamp: new Date().toISOString()
    }));
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div 
      className="fixed bottom-0 left-0 right-0 z-[9999] p-4 animate-slide-up pointer-events-none"
      data-testid="cookie-banner"
    >
      <div className="max-w-4xl mx-auto bg-slate-900 rounded-xl shadow-2xl border border-slate-700 overflow-hidden pointer-events-auto">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {/* Icon and Text */}
            <div className="flex items-start gap-3 flex-1">
              <div className="flex-shrink-0 w-10 h-10 bg-teal-500/20 rounded-lg flex items-center justify-center">
                <Cookie className="w-5 h-5 text-teal-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-semibold text-sm sm:text-base mb-1">
                  Utilizamos cookies 🍪
                </h3>
                <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                  Usamos cookies para melhorar sua experiência, funcionalidades essenciais e análises de uso. 
                  Ao continuar navegando, você concorda com nossa{' '}
                  <Link 
                    to="/politica-privacidade" 
                    className="text-teal-400 hover:text-teal-300 underline"
                  >
                    Política de Privacidade
                  </Link>{' '}
                  e{' '}
                  <Link 
                    to="/conformidade-lgpd" 
                    className="text-teal-400 hover:text-teal-300 underline"
                  >
                    Conformidade LGPD
                  </Link>.
                </p>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleDecline}
                className="flex-1 sm:flex-none px-4 py-2 text-sm text-slate-400 hover:text-white border border-slate-600 hover:border-slate-500 rounded-lg transition-colors"
                data-testid="cookie-decline-btn"
              >
                Recusar
              </button>
              <button
                onClick={handleAccept}
                className="flex-1 sm:flex-none px-6 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-500 rounded-lg transition-colors flex items-center justify-center gap-2"
                data-testid="cookie-accept-btn"
              >
                <Shield className="w-4 h-4" />
                Aceitar
              </button>
            </div>
          </div>
        </div>

        {/* LGPD Compliance Badge */}
        <div className="px-4 sm:px-6 py-2 bg-slate-800/50 border-t border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Shield className="w-3 h-3 text-green-500" />
            <span>Em conformidade com a LGPD (Lei nº 13.709/2018)</span>
          </div>
          <button
            onClick={handleDecline}
            className="text-slate-500 hover:text-slate-300 transition-colors p-1"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slide-up {
          animation: slide-up 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}

export default CookieBanner;
