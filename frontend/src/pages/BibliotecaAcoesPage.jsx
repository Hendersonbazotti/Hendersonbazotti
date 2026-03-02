import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, BookOpen, Search, Filter, AlertTriangle, Clock, CheckCircle,
  ChevronDown, ChevronUp, Building, Users, Brain, Shield, Heart, Briefcase
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = process.env.REACT_APP_BACKEND_URL;

// Categorias de risco com ícones e cores
const CATEGORIAS = {
  sobrecarga_trabalho: { label: 'Sobrecarga de Trabalho', icon: Clock, color: 'text-red-600 bg-red-50' },
  assedio_moral: { label: 'Assédio Moral', icon: AlertTriangle, color: 'text-orange-600 bg-orange-50' },
  falta_reconhecimento: { label: 'Falta de Reconhecimento', icon: Heart, color: 'text-pink-600 bg-pink-50' },
  conflitos_interpessoais: { label: 'Conflitos Interpessoais', icon: Users, color: 'text-purple-600 bg-purple-50' },
  falta_autonomia: { label: 'Falta de Autonomia', icon: Shield, color: 'text-indigo-600 bg-indigo-50' },
  comunicacao_deficiente: { label: 'Comunicação Deficiente', icon: Brain, color: 'text-blue-600 bg-blue-50' },
  inseguranca_emprego: { label: 'Insegurança no Emprego', icon: Briefcase, color: 'text-amber-600 bg-amber-50' },
  condicoes_fisicas: { label: 'Condições Físicas', icon: Building, color: 'text-slate-600 bg-slate-50' },
  jornada_excessiva: { label: 'Jornada Excessiva', icon: Clock, color: 'text-red-600 bg-red-50' },
  pressao_metas: { label: 'Pressão por Metas', icon: AlertTriangle, color: 'text-orange-600 bg-orange-50' },
  saude_mental: { label: 'Saúde Mental', icon: Heart, color: 'text-teal-600 bg-teal-50' },
  lideranca_inadequada: { label: 'Liderança Inadequada', icon: Users, color: 'text-violet-600 bg-violet-50' },
  geral: { label: 'Geral', icon: BookOpen, color: 'text-slate-600 bg-slate-50' },
  // Novas categorias - Bloco 6
  lideranca: { label: 'Liderança', icon: Users, color: 'text-violet-600 bg-violet-50' },
  comunicacao: { label: 'Comunicação', icon: Brain, color: 'text-cyan-600 bg-cyan-50' },
  organizacao_trabalho: { label: 'Organização do Trabalho', icon: Briefcase, color: 'text-blue-600 bg-blue-50' },
  bem_estar: { label: 'Bem-estar', icon: Heart, color: 'text-green-600 bg-green-50' },
  processos: { label: 'Processos', icon: Shield, color: 'text-indigo-600 bg-indigo-50' },
  capacitacao: { label: 'Capacitação', icon: BookOpen, color: 'text-amber-600 bg-amber-50' },
  saude: { label: 'Saúde', icon: Heart, color: 'text-rose-600 bg-rose-50' },
  qualidade_vida: { label: 'Qualidade de Vida', icon: Heart, color: 'text-emerald-600 bg-emerald-50' },
  gestao: { label: 'Gestão', icon: Building, color: 'text-slate-600 bg-slate-100' },
};

function BibliotecaAcoesPage() {
  const [acoes, setAcoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroPrioridade, setFiltroPrioridade] = useState('todas');
  const [categoriasDisponiveis, setCategoriasDisponiveis] = useState([]);
  const [modo, setModo] = useState('ativas'); // 'ativas' ou 'catalogo'
  const [stats, setStats] = useState({ total: 0, total_ativas: 0 });

  useEffect(() => {
    fetchAcoes();
  }, [modo]);

  const fetchAcoes = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1/biblioteca-acoes?modo=${modo}`);
      const acoesData = res.data?.acoes || [];
      setAcoes(acoesData);
      setStats({
        total: res.data?.total || 0,
        total_ativas: res.data?.total_ativas || res.data?.total || 0,
        modo: res.data?.modo || modo
      });
      
      // Extrair categorias únicas apenas das ações retornadas
      const cats = [...new Set(acoesData.map(a => a.categoria_risco))].sort();
      setCategoriasDisponiveis(cats);
    } catch (error) {
      console.error('Error fetching acoes:', error);
    } finally {
      setLoading(false);
    }
  };

  // Agrupar ações por categoria
  const acoesPorCategoria = acoes.reduce((acc, acao) => {
    const cat = acao.categoria_risco;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(acao);
    return acc;
  }, {});

  // Filtrar ações
  const acoesFiltradas = acoes.filter(acao => {
    const matchSearch = !search || 
      acao.titulo.toLowerCase().includes(search.toLowerCase()) ||
      acao.descricao.toLowerCase().includes(search.toLowerCase());
    const matchCategoria = filtroCategoria === 'todas' || acao.categoria_risco === filtroCategoria;
    const matchPrioridade = filtroPrioridade === 'todas' || acao.prioridade === filtroPrioridade;
    return matchSearch && matchCategoria && matchPrioridade;
  });

  const getPrioridadeBadge = (prioridade) => {
    const config = {
      alta: { color: 'bg-red-100 text-red-700 border-red-200', label: 'Alta' },
      media: { color: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Média' },
      baixa: { color: 'bg-green-100 text-green-700 border-green-200', label: 'Baixa' },
    };
    const cfg = config[prioridade] || config.baixa;
    return <Badge className={cfg.color}>{cfg.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-slate-600">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-teal-600" />
                Biblioteca de Ações NR-1
              </h1>
              <p className="text-slate-500 text-sm">
                {acoes.length} ações {modo === 'catalogo' ? '(catálogo completo)' : '(ativas na Fase 1)'}
              </p>
            </div>
          </div>
          {/* Toggle Modo */}
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
            <Button
              size="sm"
              variant={modo === 'ativas' ? 'default' : 'ghost'}
              onClick={() => setModo('ativas')}
              className={modo === 'ativas' ? 'bg-teal-600 hover:bg-teal-700' : ''}
            >
              Ativas (16)
            </Button>
            <Button
              size="sm"
              variant={modo === 'catalogo' ? 'default' : 'ghost'}
              onClick={() => setModo('catalogo')}
              className={modo === 'catalogo' ? 'bg-purple-600 hover:bg-purple-700' : ''}
            >
              Catálogo (30)
            </Button>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-64">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar ações..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Categoria de Risco" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as Categorias</SelectItem>
                  {categoriasDisponiveis.map((key) => {
                    const cat = CATEGORIAS[key] || { label: key };
                    return (
                      <SelectItem key={key} value={key}>{cat.label}</SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <Select value={filtroPrioridade} onValueChange={setFiltroPrioridade}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Prioridade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                  <SelectItem value="media">Média</SelectItem>
                  <SelectItem value="baixa">Baixa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Ações */}
      <div className="max-w-7xl mx-auto px-6 pb-8">
        <div className="text-sm text-slate-500 mb-4">
          Mostrando {acoesFiltradas.length} de {acoes.length} ações
        </div>

        <div className="space-y-4">
          {acoesFiltradas.map((acao) => {
            const categoria = CATEGORIAS[acao.categoria_risco] || CATEGORIAS.geral;
            const Icon = categoria.icon;
            
            return (
              <Card key={acao.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${categoria.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{acao.titulo}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {categoria.label}
                          </Badge>
                          {getPrioridadeBadge(acao.prioridade)}
                          <span className="text-xs text-slate-500">
                            Prazo: {acao.prazo_sugerido_dias} dias
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-600 mb-4">{acao.descricao}</p>
                  
                  <div className="bg-slate-50 rounded-lg p-4 mb-4">
                    <h4 className="font-medium text-sm text-slate-700 mb-2">Como Implementar:</h4>
                    <p className="text-sm text-slate-600 whitespace-pre-line">{acao.como_implementar}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-sm text-slate-700 mb-2">Evidências Necessárias:</h4>
                    <ul className="list-disc list-inside text-sm text-slate-600">
                      {acao.evidencias_necessarias?.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default BibliotecaAcoesPage;
