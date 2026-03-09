import React from 'react';
import { 
  Camera, Image, Calendar, ChevronRight, 
  Play, Users, MapPin
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PortalGaleria({ fotos = [], eventos = [] }) {
  const hasContent = fotos.length > 0 || eventos.length > 0;

  return (
    <Card data-testid="galeria-section">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Camera className="w-5 h-5 text-cyan-600" />
            Galeria e Eventos
          </CardTitle>
          {hasContent && (
            <Button variant="ghost" size="sm" className="text-cyan-600 text-xs">
              Ver todos
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {!hasContent ? (
          <>
            {/* Placeholder grid */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[1,2,3,4,5,6,7,8].map(i => (
                <div 
                  key={i} 
                  className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center"
                >
                  <Image className="w-6 h-6 text-slate-300" />
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-slate-500">
              Em breve fotos dos eventos da empresa
            </p>
          </>
        ) : (
          <>
            {/* Photos Grid */}
            {fotos.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mb-4">
                {fotos.slice(0, 8).map((foto, idx) => (
                  <div 
                    key={idx}
                    className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity relative group"
                  >
                    <img 
                      src={foto.url} 
                      alt={foto.descricao || 'Foto do evento'}
                      className="w-full h-full object-cover"
                    />
                    {idx === 7 && fotos.length > 8 && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-semibold">
                        +{fotos.length - 8}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Upcoming Events */}
            {eventos.length > 0 && (
              <div className="space-y-2 mt-4">
                <h5 className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Próximos Eventos
                </h5>
                {eventos.slice(0, 2).map((evento, idx) => (
                  <div 
                    key={idx}
                    className="p-3 bg-cyan-50 rounded-lg border border-cyan-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-center justify-center w-12 h-12 bg-white rounded-lg border border-cyan-200">
                        <span className="text-lg font-bold text-cyan-600">
                          {new Date(evento.data).getDate()}
                        </span>
                        <span className="text-xs text-slate-500">
                          {new Date(evento.data).toLocaleDateString('pt-BR', { month: 'short' })}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900 text-sm">{evento.nome}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {evento.local}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
