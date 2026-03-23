import React, { useState, useEffect } from 'react';
import { Image, Calendar, MapPin, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Fotos de exemplo para demonstração (quando não há fotos no banco)
const FOTOS_EXEMPLO = [
  {
    id: '1',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=300&fit=crop',
    descricao: 'Equipe reunida no escritório',
    local: 'Sede Administrativa',
    data: '2026-03-15',
    evento: 'Reunião de Planejamento'
  },
  {
    id: '2',
    url: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=300&fit=crop',
    descricao: 'Apresentação de resultados',
    local: 'Auditório Principal',
    data: '2026-03-10',
    evento: 'Assembleia Geral'
  },
  {
    id: '3',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&h=300&fit=crop',
    descricao: 'Novo espaço de convivência',
    local: 'Área de Lazer',
    data: '2026-03-01',
    evento: 'Inauguração'
  },
  {
    id: '4',
    url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
    descricao: 'Workshop de integração',
    local: 'Sala de Treinamento',
    data: '2026-02-28',
    evento: 'Treinamento NR-1'
  },
  {
    id: '5',
    url: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=400&h=300&fit=crop',
    descricao: 'Colaboradores no campo',
    local: 'Unidade Rural',
    data: '2026-02-20',
    evento: 'Visita Técnica'
  },
  {
    id: '6',
    url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&h=300&fit=crop',
    descricao: 'Confraternização da equipe',
    local: 'Clube da Empresa',
    data: '2026-02-14',
    evento: 'Happy Hour'
  }
];

export default function PortalGaleriaMosaico({ empresaId }) {
  const [fotos, setFotos] = useState(FOTOS_EXEMPLO);
  const [fotoExpandida, setFotoExpandida] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (empresaId) {
      carregarFotos();
    }
  }, [empresaId]);

  const carregarFotos = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/portal-colaborador/galeria-mosaico/${empresaId}`);
      if (res.data?.fotos && res.data.fotos.length > 0) {
        setFotos(res.data.fotos);
      }
      // Se não houver fotos, mantém as de exemplo
    } catch (error) {
      console.log('Usando fotos de demonstração');
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (data) => {
    if (!data) return '';
    return new Date(data).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <>
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200 overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
            <Image className="w-5 h-5 text-teal-600" />
            Nossa Galeria
            <Badge variant="outline" className="ml-2">{fotos.length} fotos</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {/* Grid em Mosaico */}
          <div className="grid grid-cols-3 md:grid-cols-4 gap-2 auto-rows-[100px] md:auto-rows-[120px]">
            {fotos.map((foto, index) => {
              // Definir tamanho variado para efeito mosaico
              const spanClass = index % 5 === 0 
                ? 'col-span-2 row-span-2' 
                : index % 3 === 0 
                  ? 'row-span-2' 
                  : '';
              
              return (
                <div
                  key={foto.id}
                  className={`relative group cursor-pointer overflow-hidden rounded-lg ${spanClass}`}
                  onClick={() => setFotoExpandida(foto)}
                >
                  <img
                    src={foto.url}
                    alt={foto.descricao}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {/* Overlay com informações ao passar o mouse */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-3">
                    <p className="text-white text-sm font-medium line-clamp-2">
                      {foto.descricao || foto.evento}
                    </p>
                    {foto.local && (
                      <p className="text-white/80 text-xs flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {foto.local}
                      </p>
                    )}
                    {foto.data && (
                      <p className="text-white/60 text-xs flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {formatarData(foto.data)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Modal de Foto Expandida */}
      {fotoExpandida && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setFotoExpandida(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
            onClick={() => setFotoExpandida(null)}
          >
            <X className="w-8 h-8" />
          </button>
          
          <div 
            className="max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={fotoExpandida.url}
              alt={fotoExpandida.descricao}
              className="w-full max-h-[70vh] object-contain rounded-lg"
            />
            <div className="mt-4 text-center">
              <h3 className="text-white text-xl font-semibold">
                {fotoExpandida.descricao || fotoExpandida.evento}
              </h3>
              <div className="flex items-center justify-center gap-4 mt-2 text-white/70">
                {fotoExpandida.local && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {fotoExpandida.local}
                  </span>
                )}
                {fotoExpandida.data && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatarData(fotoExpandida.data)}
                  </span>
                )}
              </div>
              {fotoExpandida.evento && fotoExpandida.evento !== fotoExpandida.descricao && (
                <Badge className="mt-3 bg-teal-600 text-white">
                  {fotoExpandida.evento}
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
