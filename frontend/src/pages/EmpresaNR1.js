import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Download, Link as LinkIcon, Copy, BarChart3, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaNR1() {
  const { empresaId } = useParams();
  const { user, logout } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [estatisticas, setEstatisticas] = useState(null);
  const [filtroMes, setFiltroMes] = useState('');
  const [filtroSetor, setFiltroSetor] = useState('');
  const [linkAvaliacao, setLinkAvaliacao] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [empresaId, filtroMes, filtroSetor]);

  const fetchData = async () => {
    try {
      const [empresaRes, historicoRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`),
        axios.get(`${API}/avaliacoes-nr1/empresa/${empresaId}/historico`, {
          params: { mes: filtroMes || undefined, setor: filtroSetor || undefined }
        })
      ]);

      setEmpresa(empresaRes.data);
      setHistorico(historicoRes.data.avaliacoes);
      setEstatisticas(historicoRes.data.estatisticas);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGerarLink = async () => {
    try {
      const response = await axios.get(`${API}/avaliacoes-nr1/empresa/${empresaId}/link`, {
        params: { setor: filtroSetor || undefined }
      });
      setLinkAvaliacao(response.data.link);
      toast.success('Link gerado com sucesso!');
    } catch (error) {
      console.error('Error generating link:', error);
      toast.error('Erro ao gerar link');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(linkAvaliacao);
    toast.success('Link copiado!');
  };

  const handleDownloadPDF = async (avaliacaoId) => {
    try {
      const response = await axios.get(`${API}/avaliacoes-nr1/${avaliacaoId}/pdf`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `nr1_avaliacao_${avaliacaoId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('PDF baixado com sucesso!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error('Erro ao baixar PDF');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="empresa-nr1-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link 
              to={`/empresa/${empresaId}`} 
              className="block px-4 py-2 hover:bg-slate-800 rounded"
            >
              Voltar para Empresa
            </Link>
            {user?.role === 'contabilidade' && (
              <Link to="/dashboard/contabilidade" className="block px-4 py-2 hover:bg-slate-800 rounded">
                Dashboard
              </Link>
            )}
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button
            onClick={logout}
            variant="outline"
            className="w-full text-white border-slate-700 hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-6">
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="page-title">
            Módulo NR-1 - {empresa?.name}
          </h2>
          <p className="text-slate-600">Gestão completa de avaliações psicossociais</p>
        </div>

        {/* Estatísticas */}
        {estatisticas && (
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-total">
              <div className="flex items-center gap-4">
                <BarChart3 className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="text-sm text-slate-600">Total Avaliações</p>
                  <p className="text-2xl font-bold text-slate-900">{estatisticas.total}</p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-baixo">
              <p className="text-sm text-slate-600">Baixo Risco</p>
              <p className="text-2xl font-bold text-green-600">{estatisticas.baixo_risco}</p>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-medio">
              <p className="text-sm text-slate-600">Médio Risco</p>
              <p className="text-2xl font-bold text-yellow-600">{estatisticas.medio_risco}</p>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-alto">
              <p className="text-sm text-slate-600">Alto Risco</p>
              <p className="text-2xl font-bold text-red-600">{estatisticas.alto_risco}</p>
            </div>
          </div>
        )}

        {/* Gerar Link */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8" data-testid="gerar-link-section">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Gerar Link de Avaliação Anônima</h3>
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <div>
              <Label>Setor (Opcional)</Label>
              <Input
                value={filtroSetor}
                onChange={(e) => setFiltroSetor(e.target.value)}
                placeholder="Ex: Produção"
                data-testid="setor-input"
              />
            </div>
          </div>
          <Button onClick={handleGerarLink} className="bg-blue-600 hover:bg-blue-700" data-testid="gerar-link-btn">
            <LinkIcon className="h-4 w-4 mr-2" />
            Gerar Link Público
          </Button>
          
          {linkAvaliacao && (
            <div className="mt-4 p-4 bg-slate-50 rounded border border-slate-200" data-testid="link-gerado">
              <p className="text-sm text-slate-600 mb-2">Link gerado:</p>
              <div className="flex gap-2">
                <Input value={linkAvaliacao} readOnly className="font-mono text-sm" />
                <Button onClick={handleCopyLink} variant="outline" data-testid="copy-link-btn">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Filtros */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Filtros do Histórico</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Filtrar por Mês</Label>
              <Input
                type="month"
                value={filtroMes}
                onChange={(e) => setFiltroMes(e.target.value)}
                data-testid="filtro-mes-input"
              />
            </div>
            <div>
              <Label>Filtrar por Setor</Label>
              <Input
                value={filtroSetor}
                onChange={(e) => setFiltroSetor(e.target.value)}
                placeholder="Ex: Produção"
                data-testid="filtro-setor-input"
              />
            </div>
          </div>
        </div>

        {/* Histórico */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="historico-section">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Histórico de Avaliações</h3>
          {historico.length > 0 ? (
            <div className="space-y-3">
              {historico.map((aval, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-4 bg-slate-50 rounded"
                  data-testid={`avaliacao-${index}`}
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {aval.tipo === 'colaborador_anonima' ? 'Colaborador (Anônima)' : 'Gestor'}
                      {aval.nome_gestor && ` - ${aval.nome_gestor}`}
                    </p>
                    <p className="text-sm text-slate-600">
                      {aval.setor && `Setor: ${aval.setor}`} 
                      {aval.turno && ` | Turno: ${aval.turno}`}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(aval.created_at).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-bold text-slate-900">{aval.pontuacao_total}/45</p>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        aval.classificacao === 'baixo' ? 'bg-green-100 text-green-700' :
                        aval.classificacao === 'medio' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {aval.classificacao.toUpperCase()}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownloadPDF(aval.id)}
                      data-testid={`download-pdf-${index}`}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      PDF
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">
              Nenhuma avaliação encontrada. Gere um link e compartilhe com os colaboradores.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default EmpresaNR1;
