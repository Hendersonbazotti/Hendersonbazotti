import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Bell, Megaphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const DEFAULT_BANNERS = [
  {
    id: 1,
    tipo: 'aviso',
    titulo: 'Bem-vindo ao Portal do Colaborador',
    subtitulo: 'Acesse todos os seus serviços em um só lugar',
    imagem: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1920&h=400&fit=crop',
    cor_overlay: 'from-teal-900/80'
  }
];

export default function PortalBanner({ colaborador, avisos = [], noticias = [] }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // Combinar avisos prioritários com banner padrão
  const slides = avisos.length > 0 
    ? avisos.map(a => ({
        id: a.id,
        tipo: a.prioridade === 'alta' ? 'urgente' : 'aviso',
        titulo: a.titulo,
        subtitulo: a.mensagem,
        imagem: a.imagem_url || DEFAULT_BANNERS[0].imagem,
        cor_overlay: a.prioridade === 'alta' ? 'from-red-900/80' : 'from-blue-900/80'
      }))
    : DEFAULT_BANNERS;

  // Auto-rotate slides
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const currentBanner = slides[currentSlide];

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-lg" data-testid="portal-banner">
      {/* Banner Image */}
      <div className="relative h-48 sm:h-56 md:h-64">
        <img 
          src={currentBanner.imagem}
          alt={currentBanner.titulo}
          className="w-full h-full object-cover transition-opacity duration-500"
        />
        
        {/* Gradient Overlay */}
        <div className={`absolute inset-0 bg-gradient-to-r ${currentBanner.cor_overlay} to-transparent`}>
          <div className="h-full flex items-center px-6 md:px-10">
            <div className="text-white max-w-2xl">
              {/* Badge de tipo */}
              {currentBanner.tipo === 'urgente' && (
                <Badge className="bg-red-500 text-white mb-3 animate-pulse">
                  <Bell className="w-3 h-3 mr-1" />
                  URGENTE
                </Badge>
              )}
              {currentBanner.tipo === 'aviso' && avisos.length > 0 && (
                <Badge className="bg-amber-500 text-white mb-3">
                  <Megaphone className="w-3 h-3 mr-1" />
                  AVISO
                </Badge>
              )}
              
              {/* Saudação personalizada no banner padrão */}
              {slides === DEFAULT_BANNERS && colaborador && (
                <p className="text-teal-200 text-sm mb-1">
                  Olá, {colaborador.nome_completo?.split(' ')[0]}!
                </p>
              )}
              
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold leading-tight">
                {currentBanner.titulo}
              </h1>
              <p className="text-slate-200 mt-2 text-sm sm:text-base line-clamp-2">
                {currentBanner.subtitulo}
              </p>
            </div>
          </div>
        </div>
        
        {/* Navigation Arrows */}
        {slides.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white rounded-full"
              onClick={prevSlide}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white rounded-full"
              onClick={nextSlide}
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </>
        )}
        
        {/* Slide Indicators */}
        {slides.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentSlide ? 'bg-white w-6' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
