import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Lightbulb, FileText, Users, Clock, CheckCircle, AlertTriangle, Search, Filter, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

// Mapeamento de categorias para badges
const CATEGORIAS_MAP = {
  sobrecarga_trabalho: { label: 'Sobrecarga de Trabalho', color: 'bg-red-600' },
  assedio_moral: { label: 'Assédio Moral', color: 'bg-orange-600' },
  falta_reconhecimento: { label: 'Falta de Reconhecimento', color: 'bg-pink-600' },
  conflitos_interpessoais: { label: 'Conflitos Interpessoais', color: 'bg-purple-600' },
  falta_autonomia: { label: 'Falta de Autonomia', color: 'bg-indigo-600' },
  comunicacao_deficiente: { label: 'Comunicação Deficiente', color: 'bg-blue-600' },
  inseguranca_emprego: { label: 'Insegurança no Emprego', color: 'bg-amber-600' },
  condicoes_fisicas: { label: 'Condições Físicas', color: 'bg-slate-600' },
  jornada_excessiva: { label: 'Jornada Excessiva', color: 'bg-red-500' },
  pressao_metas: { label: 'Pressão por Metas', color: 'bg-orange-500' },
  saude_mental: { label: 'Saúde Mental', color: 'bg-teal-600' },
  lideranca_inadequada: { label: 'Liderança Inadequada', color: 'bg-violet-600' },
  geral: { label: 'Geral', color: 'bg-slate-600' },
  lideranca: { label: 'Liderança', color: 'bg-violet-600' },
  comunicacao: { label: 'Comunicação', color: 'bg-cyan-600' },
  organizacao_trabalho: { label: 'Organização do Trabalho', color: 'bg-blue-600' },
  bem_estar: { label: 'Bem-estar', color: 'bg-green-600' },
  processos: { label: 'Processos', color: 'bg-indigo-600' },
  capacitacao: { label: 'Capacitação', color: 'bg-amber-600' },
  saude: { label: 'Saúde', color: 'bg-rose-600' },
  qualidade_vida: { label: 'Qualidade de Vida', color: 'bg-emerald-600' },
  gestao: { label: 'Gestão', color: 'bg-slate-600' },
};

const getPrioridadeBadge = (prioridade) => {
  switch (prioridade) {
    case 'alta':
      return <Badge className="bg-red-600">Alta</Badge>;
    case 'media':
      return <Badge className="bg-amber-600">Média</Badge>;
    case 'baixa':
      return <Badge className="bg-green-600">Baixa</Badge>;
    default:
      return <Badge className="bg-slate-600">{prioridade}</Badge>;
  }
};

export default function BibliotecaAcoes() {
  const [acoes, setAcoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ total: 0, fase_atual: 1, total_no_sistema: 0 });

  useEffect(() => {
    fetchAcoes();
  }, []);

  const fetchAcoes = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(`${API}/api/nr1/biblioteca-acoes`);
      const data = res.data;
      setAcoes(data.acoes || []);
      setStats({
        total: data.total || 0,
        fase_atual: data.fase_atual || 1,
        total_no_sistema: data.total_no_sistema || 0
      });
    } catch (err) {
      console.error('Erro ao carregar ações:', err);
      setError('Não foi possível carregar as ações. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar ações pelo texto de busca
  const acoesFiltradas = acoes.filter(acao => {
    if (!search) return true;
    const termo = search.toLowerCase();
    return (
      acao.titulo?.toLowerCase().includes(termo) ||
      acao.descricao?.toLowerCase().includes(termo) ||
      acao.categoria_risco?.toLowerCase().includes(termo)
    );
  });

  const getCategoriaInfo = (categoria) => {
    return CATEGORIAS_MAP[categoria] || { label: categoria, color: 'bg-slate-600' };
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="biblioteca-acoes">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Lightbulb className="h-6 w-6 text-amber-400" />
                Biblioteca de Ações
              </h1>
              <p className="text-slate-400 text-sm">Ações recomendadas para melhoria do clima organizacional</p>
            </div>
          </div>
          <NR1Logo size="sm" />
        </div>
      </header>

      {/* Stats Banner */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-teal-400" />
            <div>
              <p className="text-teal-400 font-medium">Fase {stats.fase_atual} - Ações Ativas</p>
              <p className="text-slate-300 text-sm">
                Exibindo {stats.total} de {stats.total} ações ativas para esta fase
              </p>
            </div>
          </div>
          <Badge className="bg-teal-600 text-lg px-4 py-1">
            {stats.total} ações
          </Badge>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-7xl mx-auto px-6 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar ações por título, descrição ou categoria..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto p-6 pt-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
            <span className="ml-3 text-slate-400">Carregando ações...</span>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
            <p className="text-red-400 font-medium">{error}</p>
            <button 
              onClick={fetchAcoes}
              className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white text-sm"
            >
              Tentar novamente
            </button>
          </div>
        ) : acoesFiltradas.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">Nenhuma ação encontrada</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {acoesFiltradas.map((acao) => {
              const catInfo = getCategoriaInfo(acao.categoria_risco);
              return (
                <Card key={acao.id} className="bg-slate-800 border-slate-700 hover:border-teal-500/50 transition-colors">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <Badge className={`${catInfo.color} mb-2`}>{catInfo.label}</Badge>
                        <CardTitle className="text-white text-lg">{acao.titulo}</CardTitle>
                      </div>
                      {getPrioridadeBadge(acao.prioridade)}
                    </div>
                    <CardDescription className="text-slate-400 line-clamp-3">
                      {acao.descricao}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400 flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          Prazo sugerido
                        </span>
                        <span className="text-white">{acao.prazo_sugerido_dias} dias</span>
                      </div>
                      {acao.evidencias_necessarias && acao.evidencias_necessarias.length > 0 && (
                        <div className="pt-2 border-t border-slate-700">
                          <p className="text-slate-400 text-xs mb-2">Evidências necessárias:</p>
                          <div className="flex flex-wrap gap-1">
                            {acao.evidencias_necessarias.slice(0, 3).map((ev, i) => (
                              <Badge key={i} variant="outline" className="text-xs border-slate-600 text-slate-300">
                                {ev}
                              </Badge>
                            ))}
                            {acao.evidencias_necessarias.length > 3 && (
                              <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                                +{acao.evidencias_necessarias.length - 3}
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
