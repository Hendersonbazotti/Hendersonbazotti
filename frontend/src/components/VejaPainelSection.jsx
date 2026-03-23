import React from 'react';
import { Link } from 'react-router-dom';
import { Monitor, ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Seção "Veja o painel por dentro" para páginas B2B
 * Exibe screenshots/imagens do painel com descrições
 * 
 * Props:
 * - screenshots: Array de { src, alt, title, description }
 * - accentColor: cor de destaque (ex: 'blue', 'teal', 'purple', 'amber')
 * - ctaLink: link do CTA (default: /demo)
 * - ctaText: texto do CTA (default: "Experimentar Demonstração")
 */
function VejaPainelSection({ 
  screenshots = [], 
  accentColor = 'teal',
  ctaLink = '/demo',
  ctaText = 'Experimentar Demonstração'
}) {
  const [currentSlide, setCurrentSlide] = React.useState(0);
  
  // Cores por accent
  const colors = {
    blue: {
      badge: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
      button: 'bg-blue-600 hover:bg-blue-700',
      dot: 'bg-blue-500',
      dotInactive: 'bg-blue-500/30',
      icon: 'text-blue-400'
    },
    teal: {
      badge: 'bg-teal-500/10 text-teal-400 border-teal-500/30',
      button: 'bg-teal-600 hover:bg-teal-700',
      dot: 'bg-teal-500',
      dotInactive: 'bg-teal-500/30',
      icon: 'text-teal-400'
    },
    purple: {
      badge: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
      button: 'bg-purple-600 hover:bg-purple-700',
      dot: 'bg-purple-500',
      dotInactive: 'bg-purple-500/30',
      icon: 'text-purple-400'
    },
    amber: {
      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      button: 'bg-amber-600 hover:bg-amber-700',
      dot: 'bg-amber-500',
      dotInactive: 'bg-amber-500/30',
      icon: 'text-amber-400'
    }
  };
  
  const theme = colors[accentColor] || colors.teal;
  
  // Placeholders se não houver screenshots
  const defaultScreenshots = [
    {
      src: null,
      alt: 'Dashboard principal',
      title: 'Dashboard em Tempo Real',
      description: 'Acompanhe taxa de respostas, distribuição de riscos e status das campanhas em um único lugar.'
    },
    {
      src: null,
      alt: 'Relatório de riscos',
      title: 'Ranking de Riscos por Área',
      description: 'Identifique rapidamente os setores, cargos e turnos que precisam de atenção prioritária.'
    },
    {
      src: null,
      alt: 'Plano de ação',
      title: 'Plano de Ação Automático',
      description: 'Recomendações personalizadas com responsáveis e prazos para cada nível de risco identificado.'
    }
  ];
  
  const slides = screenshots.length > 0 ? screenshots : defaultScreenshots;
  
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };
  
  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };
  
  return (
    <section className="py-16 bg-slate-900" data-testid="veja-painel-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className={`inline-flex items-center gap-2 px-4 py-2 ${theme.badge} border rounded-full text-sm font-medium mb-4`}>
            <Monitor className={`h-4 w-4 ${theme.icon}`} />
            Preview do Painel
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">
            Veja o painel por dentro
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Conheça as principais telas e funcionalidades da plataforma antes de criar sua conta
          </p>
        </div>
        
        {/* Carousel Container */}
        <div className="relative max-w-5xl mx-auto">
          {/* Main Slide */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
            {/* Image Area */}
            <div className="aspect-video bg-gradient-to-br from-slate-700 to-slate-800 relative flex items-center justify-center">
              {slides[currentSlide].src ? (
                <img 
                  src={slides[currentSlide].src} 
                  alt={slides[currentSlide].alt}
                  className="w-full h-full object-cover"
                />
              ) : (
                // Placeholder
                <div className="text-center p-8">
                  <Monitor className={`h-16 w-16 ${theme.icon} mx-auto mb-4 opacity-50`} />
                  <p className="text-slate-500 text-sm">
                    Imagem ilustrativa: {slides[currentSlide].alt}
                  </p>
                  <p className="text-slate-600 text-xs mt-2">
                    (Screenshots reais serão adicionados em breve)
                  </p>
                </div>
              )}
              
              {/* Navigation Arrows */}
              {slides.length > 1 && (
                <>
                  <button
                    onClick={prevSlide}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center transition-colors"
                    aria-label="Anterior"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={nextSlide}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center transition-colors"
                    aria-label="Próximo"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            
            {/* Caption Area */}
            <div className="p-6">
              <h3 className="text-xl font-semibold text-white mb-2">
                {slides[currentSlide].title}
              </h3>
              <p className="text-slate-400">
                {slides[currentSlide].description}
              </p>
            </div>
          </div>
          
          {/* Dots Navigation */}
          {slides.length > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    index === currentSlide ? theme.dot : theme.dotInactive
                  }`}
                  aria-label={`Slide ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>
        
        {/* CTA */}
        <div className="text-center mt-10">
          <Link to={ctaLink}>
            <Button size="lg" className={theme.button}>
              {ctaText}
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default VejaPainelSection;
