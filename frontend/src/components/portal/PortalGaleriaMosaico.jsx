import React, { useState, useEffect } from 'react';
import { Image, Calendar, MapPin, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// 24 fotos de pessoas da LAR - Cooperativa Agroindustrial
// Usando crop=faces para enquadrar rostos corretamente
const FOTOS_LAR = [
  // Página 1
  {
    id: '1',
    url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Diretor Administrativo em reunião',
    local: 'Sede Administrativa - Medianeira',
    data: '2026-03-20',
    evento: 'Reunião de Diretoria'
  },
  {
    id: '2',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Gestora de RH apresentando resultados',
    local: 'Auditório Principal',
    data: '2026-03-18',
    evento: 'Apresentação NR-1'
  },
  {
    id: '3',
    url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Coordenador de Logística',
    local: 'Centro de Distribuição',
    data: '2026-03-15',
    evento: 'Visita Técnica'
  },
  {
    id: '4',
    url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Analista de Qualidade',
    local: 'Laboratório',
    data: '2026-03-14',
    evento: 'Controle de Qualidade'
  },
  {
    id: '5',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Técnico Agrícola em campo',
    local: 'Fazenda Modelo',
    data: '2026-03-12',
    evento: 'Assistência Técnica'
  },
  {
    id: '6',
    url: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Supervisora de Produção',
    local: 'Unidade Industrial',
    data: '2026-03-10',
    evento: 'Linha de Produção'
  },
  // Página 2
  {
    id: '7',
    url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Gerente Comercial',
    local: 'Escritório Comercial',
    data: '2026-03-08',
    evento: 'Negociação com Parceiros'
  },
  {
    id: '8',
    url: 'https://images.unsplash.com/photo-1598550874175-4d0ef436c909?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Equipe de Atendimento ao Cooperado',
    local: 'Central de Atendimento',
    data: '2026-03-06',
    evento: 'Dia do Cooperado'
  },
  {
    id: '9',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Engenheiro Agrônomo',
    local: 'Campo Experimental',
    data: '2026-03-04',
    evento: 'Pesquisa de Cultivares'
  },
  {
    id: '10',
    url: 'https://images.unsplash.com/photo-1614644147798-f8c0fc9da7f6?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Coordenadora Financeira',
    local: 'Departamento Financeiro',
    data: '2026-03-02',
    evento: 'Fechamento Mensal'
  },
  {
    id: '11',
    url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Operador de Máquinas',
    local: 'Armazém de Grãos',
    data: '2026-02-28',
    evento: 'Colheita de Soja'
  },
  {
    id: '12',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Assistente Administrativa',
    local: 'Recepção Principal',
    data: '2026-02-26',
    evento: 'Atendimento Cooperados'
  },
  // Página 3
  {
    id: '13',
    url: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Técnico de TI',
    local: 'Data Center',
    data: '2026-02-24',
    evento: 'Manutenção de Sistemas'
  },
  {
    id: '14',
    url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Nutricionista do Refeitório',
    local: 'Refeitório Central',
    data: '2026-02-22',
    evento: 'Programa Alimentação Saudável'
  },
  {
    id: '15',
    url: 'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Motorista de Transporte',
    local: 'Frota LAR',
    data: '2026-02-20',
    evento: 'Entrega de Insumos'
  },
  {
    id: '16',
    url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Analista de Marketing',
    local: 'Departamento de Comunicação',
    data: '2026-02-18',
    evento: 'Campanha Institucional'
  },
  {
    id: '17',
    url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Veterinário',
    local: 'Unidade Leiteira',
    data: '2026-02-16',
    evento: 'Saúde Animal'
  },
  {
    id: '18',
    url: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Contadora',
    local: 'Departamento Contábil',
    data: '2026-02-14',
    evento: 'Auditoria Interna'
  },
  // Página 4
  {
    id: '19',
    url: 'https://images.unsplash.com/photo-1463453091185-61582044d556?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Segurança do Trabalho',
    local: 'CIPA',
    data: '2026-02-12',
    evento: 'Treinamento de Segurança'
  },
  {
    id: '20',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Psicóloga Organizacional',
    local: 'Sala de Apoio',
    data: '2026-02-10',
    evento: 'Programa NR-1 Psicossocial'
  },
  {
    id: '21',
    url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Presidente da Cooperativa',
    local: 'Assembleia Geral',
    data: '2026-02-08',
    evento: 'Prestação de Contas'
  },
  {
    id: '22',
    url: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Gerente de Supermercado LAR',
    local: 'Supermercado LAR',
    data: '2026-02-06',
    evento: 'Gestão de Loja'
  },
  {
    id: '23',
    url: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Agrônomo de Campo',
    local: 'Propriedade Rural',
    data: '2026-02-04',
    evento: 'Dia de Campo'
  },
  {
    id: '24',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&h=450&fit=crop&crop=faces',
    descricao: 'Equipe de Gestores LAR',
    local: 'Centro de Convenções',
    data: '2026-02-01',
    evento: 'Planejamento Estratégico 2026'
  }
];

export default function PortalGaleriaMosaico({ empresaId }) {
  const [fotos, setFotos] = useState(FOTOS_LAR);
  const [paginaAtual, setPaginaAtual] = useState(0);
  const [fotoExpandida, setFotoExpandida] = useState(null);
  const [loading, setLoading] = useState(false);

  const FOTOS_POR_PAGINA = 6;
  const totalPaginas = Math.ceil(fotos.length / FOTOS_POR_PAGINA);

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
    } catch (error) {
      console.log('Usando fotos de demonstração da LAR');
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

  const fotosAtuais = fotos.slice(
    paginaAtual * FOTOS_POR_PAGINA,
    (paginaAtual + 1) * FOTOS_POR_PAGINA
  );

  const irParaPaginaAnterior = () => {
    setPaginaAtual((prev) => (prev > 0 ? prev - 1 : totalPaginas - 1));
  };

  const irParaProximaPagina = () => {
    setPaginaAtual((prev) => (prev < totalPaginas - 1 ? prev + 1 : 0));
  };

  return (
    <>
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200 overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
              <Image className="w-5 h-5 text-red-600" />
              Nossa Gente LAR
              <Badge variant="outline" className="ml-2 bg-red-50 text-red-700 border-red-200">
                {fotos.length} fotos
              </Badge>
            </CardTitle>
            
            {/* Navegação */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">
                {paginaAtual + 1} / {totalPaginas}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={irParaPaginaAnterior}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={irParaProximaPagina}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {/* Grid de 6 fotos grandes (2 linhas x 3 colunas) */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {fotosAtuais.map((foto) => (
              <div
                key={foto.id}
                className="relative group cursor-pointer overflow-hidden rounded-xl aspect-[4/3] shadow-md hover:shadow-xl transition-all duration-300"
                onClick={() => setFotoExpandida(foto)}
              >
                <img
                  src={foto.url}
                  alt={foto.descricao}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                {/* Overlay com informações ao passar o mouse */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-4">
                  <p className="text-white text-sm font-semibold line-clamp-2">
                    {foto.descricao}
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
                  {foto.evento && (
                    <Badge className="mt-2 bg-red-600 text-white text-xs w-fit">
                      {foto.evento}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Indicadores de página (bolinhas) */}
          <div className="flex justify-center gap-2 mt-4">
            {Array.from({ length: totalPaginas }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setPaginaAtual(idx)}
                className={`w-2 h-2 rounded-full transition-all ${
                  idx === paginaAtual 
                    ? 'bg-red-600 w-6' 
                    : 'bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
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
          
          {/* Navegação no modal */}
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 bg-black/50 rounded-full p-2"
            onClick={(e) => { e.stopPropagation(); irParaPaginaAnterior(); }}
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 bg-black/50 rounded-full p-2"
            onClick={(e) => { e.stopPropagation(); irParaProximaPagina(); }}
          >
            <ChevronRight className="w-8 h-8" />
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
                {fotoExpandida.descricao}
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
              {fotoExpandida.evento && (
                <Badge className="mt-3 bg-red-600 text-white">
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
