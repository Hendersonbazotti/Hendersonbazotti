import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, User, Building2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';

function PublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLoginMenu, setShowLoginMenu] = useState(false);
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
          <Link to="/empresas" className="flex items-center gap-2 notranslate">
            <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-8 w-auto" />
            <span className="text-lg font-bold text-white notranslate" translate="no">NR-1 SOCIAL</span>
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
            {/* Login Dropdown */}
            <div className="relative">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-slate-300 hover:text-white flex items-center gap-1"
                onClick={() => setShowLoginMenu(!showLoginMenu)}
                onBlur={() => setTimeout(() => setShowLoginMenu(false), 200)}
              >
                <Building2 className="w-4 h-4" />
                Login
                <ChevronDown className={`w-4 h-4 transition-transform ${showLoginMenu ? 'rotate-180' : ''}`} />
              </Button>
              
              {showLoginMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-2 z-50">
                  <Link 
                    to="/login" 
                    className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    <Building2 className="w-4 h-4" />
                    Empresa / Parceiro
                  </Link>
                  <Link 
                    to="/portal-colaborador" 
                    className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    <User className="w-4 h-4" />
                    Portal do Colaborador
                  </Link>
                </div>
              )}
            </div>
            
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
              
              {/* Mobile Login Options */}
              <div className="border-t border-slate-700 mt-2 pt-2">
                <p className="px-4 py-1 text-xs text-slate-500 uppercase">Acessar</p>
                <Link 
                  to="/login" 
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Building2 className="w-4 h-4" />
                  Empresa / Parceiro
                </Link>
                <Link 
                  to="/portal-colaborador" 
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <User className="w-4 h-4" />
                  Portal do Colaborador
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
