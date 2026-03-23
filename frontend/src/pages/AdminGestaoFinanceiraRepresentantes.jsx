import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  DollarSign, CheckCircle, Clock, Building, Users, 
  RefreshCw, Loader2, Search, XCircle, ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminGestaoFinanceiraRepresentantes() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/representantes-empresas/admin/empresas-ativas`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmarPagamento = async (indicacaoId, empresaNome) => {
    setActionLoading(indicacaoId);
    try {
      await axios.post(`${API}/representantes-empresas/admin/confirmar-pagamento/${indicacaoId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Pagamento de ${empresaNome} confirmado!`);
      fetchData();
    } catch (error) {
      console.error('Erro ao confirmar pagamento:', error);
      toast.error('Erro ao confirmar pagamento');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDesfazerConfirmacao = async (indicacaoId, empresaNome) => {
    setActionLoading(indicacaoId);
    try {
      await axios.post(`${API}/representantes-empresas/admin/desfazer-confirmacao/${indicacaoId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Confirmação de ${empresaNome} desfeita`);
      fetchData();
    } catch (error) {
      console.error('Erro ao desfazer confirmação:', error);
      toast.error('Erro ao desfazer confirmação');
    } finally {
      setActionLoading(null);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const filteredData = data?.por_representante?.filter(rep => 
    rep.representante_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rep.empresas?.some(e => e.empresa_nome?.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  // Calcular totais
  const totalAReceber = filteredData.reduce((acc, rep) => acc + (rep.total_a_receber || 0), 0);
  const totalConfirmado = filteredData.reduce((acc, rep) => acc + (rep.total_confirmado || 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className="text-white">Carregando dados financeiros...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate(-1)} className="text-white">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="bg-green-600 p-2 rounded-lg">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Gestão Financeira - Representantes</h1>
              <p className="text-sm text-slate-400">Confirme pagamentos das empresas indicadas</p>
            </div>
          </div>
          
          <Button onClick={fetchData} variant="outline" className="border-slate-600 text-white">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Total Empresas Ativas</p>
                  <p className="text-3xl font-bold text-white">{data?.total_empresas_ativas || 0}</p>
                </div>
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <Building className="h-6 w-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Pendente Confirmação</p>
                  <p className="text-3xl font-bold text-yellow-400">{formatCurrency(totalAReceber)}</p>
                </div>
                <div className="bg-yellow-500/20 p-3 rounded-lg">
                  <Clock className="h-6 w-6 text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Confirmado (a pagar)</p>
                  <p className="text-3xl font-bold text-green-400">{formatCurrency(totalConfirmado)}</p>
                </div>
                <div className="bg-green-500/20 p-3 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por representante ou empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
        </div>

        {/* Lista por Representante */}
        <div className="space-y-6">
          {filteredData.length > 0 ? (
            filteredData.map((rep) => (
              <Card key={rep.representante_id} className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-indigo-500/20 p-2 rounded-lg">
                        <Users className="h-5 w-5 text-indigo-400" />
                      </div>
                      <div>
                        <CardTitle className="text-white">{rep.representante_nome}</CardTitle>
                        <CardDescription className="text-slate-400">
                          {rep.empresas?.length || 0} empresa(s) ativa(s)
                        </CardDescription>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-400">A receber</p>
                      <p className="text-lg font-bold text-yellow-400">{formatCurrency(rep.total_a_receber || 0)}</p>
                      <p className="text-sm text-slate-400 mt-1">Confirmado</p>
                      <p className="text-lg font-bold text-green-400">{formatCurrency(rep.total_confirmado || 0)}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Empresa</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Funcionários</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Valor Mensal</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Comissão (25%)</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Status</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rep.empresas?.map((empresa) => (
                          <tr key={empresa.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                            <td className="py-3 px-4">
                              <p className="font-medium text-white">{empresa.empresa_nome}</p>
                              <p className="text-sm text-slate-400">
                                Ativa desde: {empresa.data_ativacao ? new Date(empresa.data_ativacao).toLocaleDateString('pt-BR') : '-'}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-white">{empresa.num_funcionarios || 0}</td>
                            <td className="py-3 px-4 text-white">{formatCurrency(empresa.valor_mensal || 0)}</td>
                            <td className="py-3 px-4 text-green-400 font-bold">{formatCurrency(empresa.comissao_mensal || 0)}</td>
                            <td className="py-3 px-4">
                              {empresa.pagamento_confirmado ? (
                                <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Confirmado
                                </Badge>
                              ) : (
                                <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Pendente
                                </Badge>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {empresa.pagamento_confirmado ? (
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  onClick={() => handleDesfazerConfirmacao(empresa.id, empresa.empresa_nome)}
                                  disabled={actionLoading === empresa.id}
                                  className="text-red-400 hover:text-red-300"
                                >
                                  {actionLoading === empresa.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <XCircle className="h-4 w-4 mr-1" />
                                      Desfazer
                                    </>
                                  )}
                                </Button>
                              ) : (
                                <Button 
                                  size="sm" 
                                  onClick={() => handleConfirmarPagamento(empresa.id, empresa.empresa_nome)}
                                  disabled={actionLoading === empresa.id}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  {actionLoading === empresa.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <CheckCircle className="h-4 w-4 mr-1" />
                                      Confirmar
                                    </>
                                  )}
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="py-12">
                <div className="text-center text-slate-400">
                  <Building className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg text-white mb-2">Nenhuma empresa ativa encontrada</p>
                  <p className="text-sm">Quando representantes indicarem empresas que se tornarem clientes, aparecerão aqui.</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminGestaoFinanceiraRepresentantes;
