import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, FileText, Plus, Download, CheckCircle2, Video, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaDetalhes() {
  const { empresaId } = useParams();
  const { user, logout } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [treinamentos, setTreinamentos] = useState([]);
  const [progress, setProgress] = useState([]);
  const [origemInfo, setOrigemInfo] = useState({ rep: null, cont: null });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAvaliacao, setNewAvaliacao] = useState({
    title: '',
    description: '',
    status: 'pendente'
  });

  useEffect(() => {
    fetchData();
  }, [empresaId]);

  const fetchData = async () => {
    try {
      const [empresaRes, avaliacoesRes, treinamentosRes, progressRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`),
        axios.get(`${API}/avaliacoes/${empresaId}`),
        axios.get(`${API}/treinamentos`),
        axios.get(`${API}/treinamentos/progress/${empresaId}`)
      ]);

      setEmpresa(empresaRes.data);
      setAvaliacoes(avaliacoesRes.data);
      setTreinamentos(treinamentosRes.data);
      setProgress(progressRes.data);
      
      // Buscar informações de origem
      const emp = empresaRes.data;
      if (emp.rep_id || emp.cont_id) {
        const origemRes = await axios.get(`${API}/origem-info`, {
          params: { rep_id: emp.rep_id, cont_id: emp.cont_id }
        });
        setOrigemInfo(origemRes.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAvaliacao = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/avaliacoes`, {
        ...newAvaliacao,
        empresa_id: empresaId
      });
      toast.success('Avaliação criada com sucesso!');
      setShowAddModal(false);
      setNewAvaliacao({ title: '', description: '', status: 'pendente' });
      fetchData();
    } catch (error) {
      console.error('Error adding avaliacao:', error);
      toast.error('Erro ao criar avaliação');
    }
  };

  const handleDownloadPDF = async (avaliacaoId) => {
    try {
      const response = await axios.get(`${API}/avaliacoes/${avaliacaoId}/pdf`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `avaliacao_${avaliacaoId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('PDF baixado com sucesso!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error('Erro ao baixar PDF');
    }
  };

  const handleToggleProgress = async (treinamentoId, completed) => {
    try {
      await axios.post(`${API}/treinamentos/progress`, {
        empresa_id: empresaId,
        treinamento_id: treinamentoId,
        completed: !completed
      });
      toast.success('Progresso atualizado!');
      fetchData();
    } catch (error) {
      console.error('Error updating progress:', error);
      toast.error('Erro ao atualizar progresso');
    }
  };

  const isCompleted = (treinamentoId) => {
    return progress.some(p => p.treinamento_id === treinamentoId && p.completed);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  const treinamentosGestores = treinamentos.filter(t => t.tipo === 'gestores');
  const treinamentosColaboradores = treinamentos.filter(t => t.tipo === 'colaboradores');

  return (
    <div className="min-h-screen bg-slate-50" data-testid="empresa-detalhes">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8" data-testid="sidebar-title">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            {user?.role === 'admin' && (
              <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded" data-testid="sidebar-dashboard">
                Dashboard
              </Link>
            )}
            {user?.role === 'representante' && (
              <Link to="/dashboard/representante" className="block px-4 py-2 hover:bg-slate-800 rounded" data-testid="sidebar-dashboard">
                Dashboard
              </Link>
            )}
            {user?.role === 'contabilidade' && (
              <Link to="/dashboard/contabilidade" className="block px-4 py-2 hover:bg-slate-800 rounded" data-testid="sidebar-dashboard">
                Dashboard
              </Link>
            )}
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded" data-testid="sidebar-home">Home Pública</Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
          <Button
            onClick={logout}
            variant="outline"
            className="w-full text-white border-slate-700 hover:bg-slate-800"
            data-testid="logout-btn"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-6">
          <Link
            to={user?.role === 'contabilidade' ? '/dashboard/contabilidade' : '/dashboard/admin'}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4"
            data-testid="back-link"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Link>
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-semibold text-slate-900" data-testid="empresa-name">{empresa?.name}</h2>
              <p className="text-slate-600">{empresa?.cnpj} - {empresa?.city}/{empresa?.state}</p>
              <p className="text-sm text-slate-500 mt-2">Colaboradores: {empresa?.employees_count}</p>
              
              {/* Origem da Empresa */}
              {(origemInfo.rep || origemInfo.cont) && (
                <div className="mt-3 flex flex-wrap gap-2" data-testid="origem-info">
                  {origemInfo.cont && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Contabilidade: {origemInfo.cont.name}
                    </span>
                  )}
                  {origemInfo.rep && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      Representante: {origemInfo.rep.name}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Link to={`/empresa/${empresaId}/treinamentos`}>
                <Button variant="outline" data-testid="treinamentos-btn">
                  Treinamentos
                </Button>
              </Link>
              <Link to={`/empresa/${empresaId}/financeiro`}>
                <Button variant="outline" data-testid="financeiro-btn">
                  Financeiro
                </Button>
              </Link>
              <Link to={`/empresa/${empresaId}/nr1`}>
                <Button className="bg-green-600 hover:bg-green-700" data-testid="modulo-nr1-btn">
                  Módulo NR-1 Completo
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <Tabs defaultValue="avaliacoes" className="w-full">
          <TabsList data-testid="tabs-list">
            <TabsTrigger value="avaliacoes" data-testid="tab-avaliacoes">Avaliações NR-1</TabsTrigger>
            <TabsTrigger value="treinamentos" data-testid="tab-treinamentos">Treinamentos</TabsTrigger>
          </TabsList>

          {/* Avaliações Tab */}
          <TabsContent value="avaliacoes" data-testid="avaliacoes-content">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-slate-900">Histórico de Avaliações</h3>
                <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
                  <DialogTrigger asChild>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="add-avaliacao-btn">
                      <Plus className="h-4 w-4 mr-2" />
                      Nova Avaliação
                    </Button>
                  </DialogTrigger>
                  <DialogContent data-testid="add-avaliacao-modal">
                    <DialogHeader>
                      <DialogTitle>Nova Avaliação NR-1</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleAddAvaliacao} className="space-y-4">
                      <div>
                        <Label htmlFor="title">Título *</Label>
                        <Input
                          id="title"
                          value={newAvaliacao.title}
                          onChange={(e) => setNewAvaliacao({...newAvaliacao, title: e.target.value})}
                          required
                          placeholder="Ex: Avaliação Psicossocial Q1 2025"
                          data-testid="avaliacao-title-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="description">Descrição</Label>
                        <Textarea
                          id="description"
                          value={newAvaliacao.description}
                          onChange={(e) => setNewAvaliacao({...newAvaliacao, description: e.target.value})}
                          placeholder="Descreva os detalhes da avaliação..."
                          data-testid="avaliacao-description-textarea"
                        />
                      </div>
                      <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="avaliacao-submit-btn">
                        Criar Avaliação
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {avaliacoes.length > 0 ? (
                <div className="space-y-3">
                  {avaliacoes.map((aval, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-4 bg-slate-50 rounded"
                      data-testid={`avaliacao-${index}`}
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{aval.title}</p>
                        <p className="text-sm text-slate-600">{aval.description}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Criada em: {new Date(aval.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          aval.status === 'concluida' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {aval.status}
                        </span>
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
                  Nenhuma avaliação criada. Clique em "Nova Avaliação" para começar.
                </p>
              )}
            </div>
          </TabsContent>

          {/* Treinamentos Tab */}
          <TabsContent value="treinamentos" data-testid="treinamentos-content">
            <div className="space-y-6">
              {/* Treinamentos Gestores */}
              <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <Video className="h-6 w-6 text-blue-600" />
                  <h3 className="text-xl font-semibold text-slate-900">Treinamento para Gestores</h3>
                </div>
                {treinamentosGestores.length > 0 ? (
                  <div className="space-y-3">
                    {treinamentosGestores.map((treino, index) => {
                      const completed = isCompleted(treino.id);
                      return (
                        <div
                          key={index}
                          className="flex items-center gap-4 p-4 bg-slate-50 rounded"
                          data-testid={`treino-gestor-${index}`}
                        >
                          <Checkbox
                            checked={completed}
                            onCheckedChange={() => handleToggleProgress(treino.id, completed)}
                            data-testid={`checkbox-gestor-${index}`}
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-slate-900">{treino.title}</p>
                            <a
                              href={treino.video_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:text-blue-700"
                            >
                              Assistir vídeo
                            </a>
                          </div>
                          {completed && (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-500">Nenhum treinamento disponível ainda.</p>
                )}
              </div>

              {/* Treinamentos Colaboradores */}
              <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <Video className="h-6 w-6 text-green-600" />
                  <h3 className="text-xl font-semibold text-slate-900">Treinamento para Colaboradores</h3>
                </div>
                {treinamentosColaboradores.length > 0 ? (
                  <div className="space-y-3">
                    {treinamentosColaboradores.map((treino, index) => {
                      const completed = isCompleted(treino.id);
                      return (
                        <div
                          key={index}
                          className="flex items-center gap-4 p-4 bg-slate-50 rounded"
                          data-testid={`treino-colab-${index}`}
                        >
                          <Checkbox
                            checked={completed}
                            onCheckedChange={() => handleToggleProgress(treino.id, completed)}
                            data-testid={`checkbox-colab-${index}`}
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-slate-900">{treino.title}</p>
                            <a
                              href={treino.video_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:text-blue-700"
                            >
                              Assistir vídeo
                            </a>
                          </div>
                          {completed && (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-500">Nenhum treinamento disponível ainda.</p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default EmpresaDetalhes;
