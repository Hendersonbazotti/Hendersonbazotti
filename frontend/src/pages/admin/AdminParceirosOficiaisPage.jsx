import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle, XCircle, Clock, Search, Power, Eye,
  Mail, Phone, MapPin, Calendar, Star, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import AdminSidebar from '@/components/AdminSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AdminParceirosOficiaisPage() {
  const [loading, setLoading] = useState(true);
  const [parceiros, setParceiros] = useState([]);
  const [stats, setStats] = useState({});
  const [filtro, setFiltro] = useState('pendente');
  const [busca, setBusca] = useState('');
  const [selectedParceiro, setSelectedParceiro] = useState(null);
  const [showDetalhes, setShowDetalhes] = useState(false);

  useEffect(() => {
    fetchParceiros();
  }, [filtro]);

  const fetchParceiros = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/parceiros-oficiais-convite/admin/list`, {
        params: { status: filtro !== 'todos' ? filtro : undefined }
      });
      setParceiros(response.data.parceiros);
      setStats(response.data.stats);
    } catch (error) {
      console.error('Erro ao carregar parceiros:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleAprovar = async (parceiroId, aprovar) => {
    try {
      await axios.put(`${API}/api/parceiros-oficiais-convite/admin/${parceiroId}/aprovar?aprovar=${aprovar}`);
      toast.success(aprovar ? 'Parceiro aprovado com sucesso!' : 'Parceiro rejeitado');
      fetchParceiros();
      setShowDetalhes(false);
    } catch (error) {
      toast.error('Erro ao processar solicitação');
    }
  };

  const handleToggleAtivo = async (parceiroId) => {
    try {
      const response = await axios.put(`${API}/api/parceiros-oficiais-convite/admin/${parceiroId}/toggle-ativo`);
      toast.success(response.data.message);
      fetchParceiros();
    } catch (error) {
      toast.error('Erro ao alterar status');
    }
  };

  const parceirosFiltrados = parceiros.filter(p => {
    if (!busca) return true;
    const termo = busca.toLowerCase();
    return (
      p.nome?.toLowerCase().includes(termo) ||
      p.email?.toLowerCase().includes(termo) ||
      p.cidade?.toLowerCase().includes(termo)
    );
  });

  return (
    <div className="flex min-h-screen bg-slate-950">
      <AdminSidebar />
      
      <main className="flex-1 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Star className="w-7 h-7 text-purple-400" />
              Parceiros Oficiais por Convite
            </h1>
            <p className="text-slate-400 mt-1">
              Gerencie os cadastros de parceiros oficiais
            </p>
          </div>
          <Button onClick={fetchParceiros} variant="outline" className="border-slate-700 text-slate-300">
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.total || 0}</p>
                  <p className="text-slate-500 text-sm">Total</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-amber-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.pendentes || 0}</p>
                  <p className="text-amber-400 text-sm">Pendentes</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-green-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.aprovados || 0}</p>
                  <p className="text-green-400 text-sm">Aprovados</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-red-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.rejeitados || 0}</p>
                  <p className="text-red-400 text-sm">Rejeitados</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, email ou cidade..."
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
          <Tabs value={filtro} onValueChange={setFiltro}>
            <TabsList className="bg-slate-800 border border-slate-700">
              <TabsTrigger value="todos" className="data-[state=active]:bg-slate-700">
                Todos
              </TabsTrigger>
              <TabsTrigger value="pendente" className="data-[state=active]:bg-amber-600">
                Pendentes
              </TabsTrigger>
              <TabsTrigger value="aprovado" className="data-[state=active]:bg-green-600">
                Aprovados
              </TabsTrigger>
              <TabsTrigger value="rejeitado" className="data-[state=active]:bg-red-600">
                Rejeitados
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Lista */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-0">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500 mx-auto"></div>
              </div>
            ) : parceirosFiltrados.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Nenhum parceiro encontrado</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px]">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left p-4 text-slate-400 font-medium">Parceiro</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Contato</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Cidade</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Status</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Convites</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parceirosFiltrados.map((parceiro) => (
                      <tr key={parceiro.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center">
                              <span className="text-purple-400 font-bold">
                                {parceiro.nome?.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="text-white font-medium">{parceiro.nome}</p>
                              <p className="text-slate-500 text-sm">{parceiro.codigo}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-sm">
                            <p className="text-slate-300 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {parceiro.email}
                            </p>
                            <p className="text-slate-500 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {parceiro.telefone}
                            </p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="text-slate-300 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-500" />
                            {parceiro.cidade}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            parceiro.status === 'aprovado' ? 'bg-green-500/20 text-green-400' :
                            parceiro.status === 'rejeitado' ? 'bg-red-500/20 text-red-400' :
                            'bg-amber-500/20 text-amber-400'
                          }`}>
                            {parceiro.status === 'aprovado' ? 'Aprovado' :
                             parceiro.status === 'rejeitado' ? 'Rejeitado' : 'Pendente'}
                          </span>
                          {parceiro.status === 'aprovado' && (
                            <span className={`ml-2 px-2 py-1 rounded text-xs ${
                              parceiro.ativo ? 'bg-green-900/50 text-green-300' : 'bg-slate-700 text-slate-400'
                            }`}>
                              {parceiro.ativo ? 'Ativo' : 'Inativo'}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="text-sm text-slate-400">
                            <span className="text-white font-medium">{parceiro.stats?.total_enviados || 0}</span> enviados
                            <br />
                            <span className="text-green-400">{parceiro.stats?.total_ativos || 0}</span> ativos
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedParceiro(parceiro);
                                setShowDetalhes(true);
                              }}
                              className="text-slate-400 hover:text-white"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {parceiro.status === 'pendente' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleAprovar(parceiro.id, true)}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleAprovar(parceiro.id, false)}
                                  className="bg-red-600 hover:bg-red-700 text-white"
                                >
                                  <XCircle className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                            {parceiro.status === 'aprovado' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleToggleAtivo(parceiro.id)}
                                className={parceiro.ativo ? 'text-green-400' : 'text-slate-500'}
                              >
                                <Power className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Modal Detalhes */}
      <Dialog open={showDetalhes} onOpenChange={setShowDetalhes}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Detalhes do Parceiro</DialogTitle>
          </DialogHeader>
          {selectedParceiro && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center">
                  <span className="text-purple-400 font-bold text-2xl">
                    {selectedParceiro.nome?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedParceiro.nome}</h3>
                  <p className="text-purple-400">{selectedParceiro.codigo}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800 rounded-lg p-3">
                  <p className="text-slate-500 text-xs mb-1">Email</p>
                  <p className="text-white text-sm">{selectedParceiro.email}</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3">
                  <p className="text-slate-500 text-xs mb-1">Telefone</p>
                  <p className="text-white text-sm">{selectedParceiro.telefone}</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3">
                  <p className="text-slate-500 text-xs mb-1">Cidade</p>
                  <p className="text-white text-sm">{selectedParceiro.cidade}</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3">
                  <p className="text-slate-500 text-xs mb-1">Data Nascimento</p>
                  <p className="text-white text-sm">
                    {selectedParceiro.data_nascimento ? 
                      new Date(selectedParceiro.data_nascimento).toLocaleDateString('pt-BR') : 
                      'Não informada'}
                  </p>
                </div>
              </div>

              <div className="bg-slate-800 rounded-lg p-4">
                <p className="text-slate-500 text-xs mb-2">Estatísticas de Convites</p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p className="text-xl font-bold text-blue-400">{selectedParceiro.stats?.total_enviados || 0}</p>
                    <p className="text-slate-500 text-xs">Enviados</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-amber-400">{selectedParceiro.stats?.total_pendentes || 0}</p>
                    <p className="text-slate-500 text-xs">Pendentes</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-purple-400">{selectedParceiro.stats?.total_interessados || 0}</p>
                    <p className="text-slate-500 text-xs">Interessados</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-green-400">{selectedParceiro.stats?.total_ativos || 0}</p>
                    <p className="text-slate-500 text-xs">Ativos</p>
                  </div>
                </div>
              </div>

              <div className="text-sm text-slate-500">
                <p>Cadastrado em: {new Date(selectedParceiro.created_at).toLocaleString('pt-BR')}</p>
                {selectedParceiro.aprovado_em && (
                  <p>Aprovado em: {new Date(selectedParceiro.aprovado_em).toLocaleString('pt-BR')}</p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            {selectedParceiro?.status === 'pendente' && (
              <>
                <Button
                  onClick={() => handleAprovar(selectedParceiro.id, false)}
                  variant="outline"
                  className="border-red-500 text-red-400 hover:bg-red-500/20"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Rejeitar
                </Button>
                <Button
                  onClick={() => handleAprovar(selectedParceiro.id, true)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Aprovar
                </Button>
              </>
            )}
            {selectedParceiro?.status !== 'pendente' && (
              <Button variant="ghost" onClick={() => setShowDetalhes(false)} className="text-slate-400">
                Fechar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
