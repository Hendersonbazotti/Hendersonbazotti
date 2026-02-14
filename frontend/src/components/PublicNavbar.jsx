import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Componente do Logo NR-1 SOCIAL reutilizável
const NR1Logo = ({ size = 'default' }) => {
  const sizes = {
    small: { box: 'w-6 h-6', text: 'text-xs', brand: 'text-base' },
    default: { box: 'w-8 h-8', text: 'text-sm', brand: 'text-lg' },
    large: { box: 'w-10 h-10', text: 'text-base', brand: 'text-xl' }
  };
  const s = sizes[size] || sizes.default;
  
  return (
    <div className="flex items-center gap-2 notranslate">
      <div className={`${s.box} bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center`}>
        <span className={`text-white font-bold ${s.text}`}>NR</span>
      </div>
      <span className={`${s.brand} font-bold text-white`} translate="no">NR-1 SOCIAL</span>
    </div>
  );
};

function PublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { href: '/empresas', label: 'Empresas' },
    { href: '/telemedicina', label: 'Telemedicina' },
    { href: '/nr1', label: 'NR-1' },
    { href: '/trilha-evidencias', label: 'Evidências' },
    { href: '/privacidade-lgpd', label: 'LGPD' },
    { href: '/periodicidade', label: 'Ciclos' },
    { href: '/precos', label: 'Preços' },
    { href: '/so-nr1', label: 'Só NR-1' },
  ];

  const isActive = (href) => location.pathname === href;

  return (
    <header className="fixed top-0 left-0 right-0 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/empresas" className="flex items-center">
            <NR1Logo />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`px-2 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive(link.href)
                    ? 'text-teal-400 bg-teal-500/10'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* CTA Buttons - Desktop */}
          <div className="hidden lg:flex items-center gap-2">
            <Link to="/login">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-slate-300 hover:text-white flex items-center gap-1"
                data-testid="navbar-login-btn"
              >
                <LogIn className="w-4 h-4" />
                Login
              </Button>
            </Link>
            
            <Link to="/registrar">
              <Button size="sm" className="bg-teal-600 hover:bg-teal-700">
                Criar Conta
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 text-slate-300"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-800">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`px-4 py-2 text-sm font-medium rounded-md ${
                    isActive(link.href)
                      ? 'text-teal-400 bg-teal-500/10'
                      : 'text-slate-300'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              
              {/* Mobile Login */}
              <div className="border-t border-slate-700 mt-2 pt-2">
                <Link 
                  to="/login" 
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </Link>
              </div>
              
              <div className="px-4 mt-2">
                <Link to="/registrar" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm" className="w-full bg-teal-600 hover:bg-teal-700">
                    Criar Conta
                  </Button>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

export default PublicNavbar;
