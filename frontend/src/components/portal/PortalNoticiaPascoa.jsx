import React from 'react';
import { Sparkles, Heart } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Banner de Páscoa - Mensagem festiva da empresa
 */
export default function PortalNoticiaPascoa({ empresaNome = "LAR" }) {
  return (
    <Card className="relative overflow-hidden bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-200 shadow-lg">
      {/* Decoração de fundo */}
      <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
        <svg viewBox="0 0 100 100" className="w-full h-full text-amber-600">
          <ellipse cx="50" cy="60" rx="30" ry="40" fill="currentColor" />
        </svg>
      </div>
      <div className="absolute bottom-0 left-0 w-24 h-24 opacity-10">
        <svg viewBox="0 0 100 100" className="w-full h-full text-amber-600">
          <ellipse cx="50" cy="60" rx="25" ry="35" fill="currentColor" />
        </svg>
      </div>
      
      <CardContent className="relative py-6 px-6">
        <div className="flex items-start gap-4">
          {/* Ícone de Páscoa */}
          <div className="flex-shrink-0">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg transform -rotate-6">
              <span className="text-3xl">🐰</span>
            </div>
          </div>
          
          {/* Conteúdo */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span className="text-amber-700 font-semibold text-sm uppercase tracking-wide">
                Mensagem Especial
              </span>
            </div>
            
            <h3 className="text-2xl font-bold text-slate-800 mb-2">
              Feliz Páscoa! 🌷
            </h3>
            
            <p className="text-slate-600 leading-relaxed">
              A <span className="font-semibold text-red-600">{empresaNome}</span> deseja a você e sua família uma Páscoa repleta de amor, paz e renovação. 
              Que este momento especial fortaleça os laços de união e traga muita alegria ao seu lar.
            </p>
            
            <div className="mt-4 flex items-center gap-2 text-amber-700">
              <Heart className="w-4 h-4 fill-current" />
              <span className="text-sm font-medium">
                Com carinho, sua família {empresaNome}
              </span>
            </div>
          </div>
          
          {/* Decoração de ovos */}
          <div className="hidden md:flex flex-col gap-2 items-center">
            <span className="text-4xl transform rotate-12">🥚</span>
            <span className="text-3xl transform -rotate-6">🥚</span>
            <span className="text-2xl transform rotate-3">🥚</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
