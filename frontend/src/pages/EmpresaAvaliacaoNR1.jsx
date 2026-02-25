import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ArrowLeft, Plus, LinkIcon, Copy, Brain, Users, BarChart3, 
  ChevronRight, Clipboard, CheckCircle, Clock, TrendingUp, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { NR1Logo } from '@/components/NR1Logo';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaAvaliacaoNR1() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState(null);
  const [linkAvaliacao, setLinkAvaliacao] = useState('');
  const [linkCopiado, setLinkCopiado] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAvaliacoes: 0,
    emAndamento: 0,
    concluidas: 0,
    riscoBaixo: 0,
    riscoModerado: 0,
    riscoAlto: 0
  });

  const empresaId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (empresaId) {
      fetchData();
    }
  }, [empresaId]);

  const fetchData = async () => {
    try {
      const [empresaRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`).catch(() => ({ data: null }))
      ]);

      setEmpresa(empresaRes.data);
      
      // Mock stats for now
      setStats({
        totalAvaliacoes: 0,
        emAndamento: 0,
        concluidas: 0,
        riscoBaixo: 0,
        riscoModerado: 0,
        riscoAlto: 0
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGerarLink = async () => {
    try {
      const baseUrl = window.location.origin;
      const link = `${baseUrl}/avaliacao/${empresaId}`;
      setLinkAvaliacao(link);
      toast.success('Link de avaliação anônima gerado!');
    } catch (error) {
      console.error('Error generating link:', error);
      toast.error('Erro ao gerar link');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(linkAvaliacao);
    setLinkCopiado(true);
    toast.success('Link copiado para a área de transferência!');
    setTimeout(() => setLinkCopiado(false), 3000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="empresa-avaliacao-nr1">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white">Módulo NR-1</h1>
              <p className="text-slate-400 text-sm">Gestão completa de avaliações psicossociais</p>
            </div>
          </div>
          <NR1Logo size="sm" />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Gerar Link Card - Featured */}
        <Card className="bg-gradient-to-r from-teal-600 to-teal-500 border-0 shadow-xl">
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-4 rounded-xl">
                  <LinkIcon className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Gerar Link de Avaliação Anônima</h2>
                  <p className="text-teal-100">
                    Compartilhe este link com seus colaboradores para que respondam a avaliação de forma anônima e segura.
                  </p>
                </div>
              </div>
              <Button 
                onClick={handleGerarLink}
                className="bg-white text-teal-600 hover:bg-teal-50 font-semibold px-6 py-3 text-lg"
                data-testid="btn-gerar-link"
              >
                <Plus className="h-5 w-5 mr-2" />
                Gerar Link
              </Button>
            </div>

            {/* Link Display */}
            {linkAvaliacao && (
              <div className="mt-6 bg-white/10 rounded-xl p-4 flex items-center gap-4">
                <input 
                  type="text" 
                  value={linkAvaliacao} 
                  readOnly 
                  className="flex-1 bg-white/20 rounded-lg px-4 py-3 text-white border-0 focus:outline-none"
                />
                <Button 
                  onClick={handleCopyLink}
                  variant="outline"
                  className={`${linkCopiado ? 'bg-green-500 border-green-500' : 'bg-white/20 border-white/30'} text-white hover:bg-white/30`}
                  data-testid="btn-copiar-link"
                >
                  {linkCopiado ? <CheckCircle className="h-5 w-5 mr-2" /> : <Copy className="h-5 w-5 mr-2" />}
                  {linkCopiado ? 'Copiado!' : 'Copiar'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Total de Avaliações</p>
                  <p className="text-3xl font-bold text-white">{stats.totalAvaliacoes}</p>
                </div>
                <div className="bg-teal-500/20 p-3 rounded-xl">
                  <Clipboard className="h-6 w-6 text-teal-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Em Andamento</p>
                  <p className="text-3xl font-bold text-amber-400">{stats.emAndamento}</p>
                </div>
                <div className="bg-amber-500/20 p-3 rounded-xl">
                  <Clock className="h-6 w-6 text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Concluídas</p>
                  <p className="text-3xl font-bold text-green-400">{stats.concluidas}</p>
                </div>
                <div className="bg-green-500/20 p-3 rounded-xl">
                  <CheckCircle className="h-6 w-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Risk Distribution */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-teal-400" />
              Distribuição de Risco
            </CardTitle>
            <CardDescription className="text-slate-400">
              Visão geral dos níveis de risco identificados nas avaliações
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <p className="text-green-400 text-sm font-medium">Risco Baixo</p>
                <p className="text-4xl font-bold text-green-400">{stats.riscoBaixo}</p>
                <p className="text-green-400/70 text-xs mt-1">colaboradores</p>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                <p className="text-amber-400 text-sm font-medium">Risco Moderado</p>
                <p className="text-4xl font-bold text-amber-400">{stats.riscoModerado}</p>
                <p className="text-amber-400/70 text-xs mt-1">colaboradores</p>
              </div>
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
                <p className="text-red-400 text-sm font-medium">Risco Alto</p>
                <p className="text-4xl font-bold text-red-400">{stats.riscoAlto}</p>
                <p className="text-red-400/70 text-xs mt-1">colaboradores</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-slate-800 border-slate-700 hover:border-teal-500/50 transition-colors cursor-pointer" onClick={() => navigate('/dashboard/empresa/plano-acao')}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-purple-500/20 p-3 rounded-xl">
                    <Brain className="h-6 w-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Plano de Ação</h3>
                    <p className="text-slate-400 text-sm">Gerenciar ações de melhoria por setor</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700 hover:border-teal-500/50 transition-colors cursor-pointer" onClick={() => navigate('/dashboard/empresa/historico-campanhas')}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-500/20 p-3 rounded-xl">
                    <BarChart3 className="h-6 w-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Histórico de Campanhas</h3>
                    <p className="text-slate-400 text-sm">Ver campanhas e resultados anteriores</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="h-6 w-6 text-blue-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-400">Como funciona a avaliação anônima?</h4>
              <p className="text-slate-300 text-sm mt-1">
                O link de avaliação pode ser compartilhado com seus colaboradores via email, WhatsApp ou qualquer outro meio. 
                As respostas são completamente anônimas - não coletamos dados que identifiquem o colaborador.
                Os resultados agregados são exibidos neste painel após a conclusão das avaliações.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default EmpresaAvaliacaoNR1;
