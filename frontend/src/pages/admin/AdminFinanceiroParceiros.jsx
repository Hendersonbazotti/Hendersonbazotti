import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, Users, DollarSign, TrendingUp, Link as LinkIcon,
  Search, Filter, Eye, Ban, Mail, ChevronDown, ChevronUp,
  AlertTriangle, CheckCircle, Calendar, Percent, Wallet,
  UserX, Send, Building, Briefcase
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const API = process.env.REACT_APP_BACKEND_URL;

// Valor por funcionário com telemedicina
const VALOR_POR_FUNCIONARIO = 29.90;
// Comissão padrão 25%
const COMISSAO_PADRAO = 0.25;
// Comissão com pagamento até dia 5: 23%
const COMISSAO_PONTUALIDADE = 0.23;

function AdminFinanceiroParceiros() {
  const { token } = useAuth();
  const [parceiros, setParceiros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState('all');
  const [expandedParceiro, setExpandedParceiro] = useState(null);
  const [selectedParceiro, setSelectedParceiro] = useState(null);
  const [showDescadastrarModal, setShowDescadastrarModal] = useState(false);
  const [showDetalhesModal, setShowDetalhesModal] = useState(false);
  const [mesReferencia, setMesReferencia] = useState(new Date().toISOString().slice(0, 7));
  const [stats, setStats] = useState({
    totalParceiros: 0,
    totalComissoes: 0,
    totalEmpresasIndicadas: 0,
    totalFuncionarios: 0
  });

  useEffect(() => {
    fetchParceiros();
  }, [tipoFilter, searchTerm, mesReferencia]);

  const fetchParceiros = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        ...(tipoFilter !== 'all' && { tipo: tipoFilter }),
        ...(searchTerm && { search: searchTerm }),
        mes: mesReferencia
      });

      const res = await axios.get(`${API}/api/admin/financeiro-parceiros?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setParceiros(res.data.parceiros || []);
      setStats(res.data.stats || stats);
    } catch (error) {
      console.error('Erro ao buscar parceiros:', error);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
    }
  };

  const handleDescadastrar = async () => {
    try {
      await axios.post(`${API}/api/admin/parceiros/${selectedParceiro._id}/descadastrar`, 
        { tipo: selectedParceiro.tipo },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      toast.success('Parceiro descadastrado e email enviado');
      setShowDescadastrarModal(false);
      fetchParceiros();
    } catch (error) {
      toast.error('Erro ao descadastrar parceiro');
    }
  };

  const calcularComissao = (empresa) => {
    const valorMensalidade = (empresa.num_funcionarios || 0) * VALOR_POR_FUNCIONARIO;
    const taxa = empresa.pagou_ate_dia_5 ? COMISSAO_PONTUALIDADE : COMISSAO_PADRAO;
    return valorMensalidade * taxa;
  };

  const getTipoBadge = (tipo) => {
    const config = {
      contabilidade: { color: 'bg-blue-100 text-blue-800', icon: Building, label: 'Contabilidade' },
      empresa_parceira: { color: 'bg-purple-100 text-purple-800', icon: Building2, label: 'Empresa Parceira' },
      representante: { color: 'bg-emerald-100 text-emerald-800', icon: Briefcase, label: 'Representante' }
    };
    const c = config[tipo] || config.empresa_parceira;
    const Icon = c.icon;
    return (
      <Badge className={`${c.color} flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {c.label}
      </Badge>
    );
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const getStatusIndicacao = (parceiro) => {
    const linksGerados = parceiro.links_gerados_mes || 0;
    const empresasAtivas = parceiro.empresas_ativas || 0;
    
    if (linksGerados === 0 && empresasAtivas === 0) {
      return { status: 'inativo', color: 'text-red-600', label: 'Inativo - Sem atividade' };
    } else if (linksGerados > 0 && empresasAtivas === 0) {
      return { status: 'gerando', color: 'text-yellow-600', label: 'Gerando links, sem conversões' };
    } else {
      return { status: 'ativo', color: 'text-green-600', label: 'Ativo' };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Financeiro - Parceiros e Comissões</h1>
            <p className="text-slate-500">Gerencie comissões de Contabilidades, Empresas Parceiras e Representantes</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Mês de referência:</span>
            <Input
              type="month"
              value={mesReferencia}
              onChange={(e) => setMesReferencia(e.target.value)}
              className="w-40"
            />
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stats.totalParceiros}</p>
                <p className="text-sm text-slate-500">Parceiros Ativos</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-600">{formatCurrency(stats.totalComissoes)}</p>
                <p className="text-sm text-slate-500">Total Comissões</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Building2 className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stats.totalEmpresasIndicadas}</p>
                <p className="text-sm text-slate-500">Empresas Indicadas</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Users className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stats.totalFuncionarios}</p>
                <p className="text-sm text-slate-500">Funcionários Total</p>
              </div>
            </div>
          </div>
        </div>

        {/* Info Box - Regras de Comissão */}
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-emerald-800 flex items-center gap-2 mb-2">
            <Percent className="w-5 h-5" />
            Regras de Comissão
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span><strong>25%</strong> sobre R$ 29,90/funcionário/mês (pagamento padrão)</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span><strong>23%</strong> se empresa indicada pagar até o dia 5 (desconto pontualidade)</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Buscar por nome, CNPJ ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={tipoFilter} onValueChange={setTipoFilter}>
              <SelectTrigger className="w-56">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="contabilidade">Contabilidades</SelectItem>
                <SelectItem value="empresa_parceira">Empresas Parceiras</SelectItem>
                <SelectItem value="representante">Representantes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Parceiros List */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white p-8 rounded-lg shadow-sm border text-center text-slate-500">
              Carregando...
            </div>
          ) : parceiros.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-sm border text-center text-slate-500">
              Nenhum parceiro encontrado
            </div>
          ) : (
            parceiros.map((parceiro) => {
              const statusIndicacao = getStatusIndicacao(parceiro);
              const isExpanded = expandedParceiro === parceiro._id;
              
              return (
                <Collapsible
                  key={parceiro._id}
                  open={isExpanded}
                  onOpenChange={() => setExpandedParceiro(isExpanded ? null : parceiro._id)}
                >
                  <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                    {/* Header do Parceiro */}
                    <CollapsibleTrigger className="w-full">
                      <div className="p-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                            {parceiro.tipo === 'representante' ? (
                              <Briefcase className="w-6 h-6 text-slate-600" />
                            ) : (
                              <Building2 className="w-6 h-6 text-slate-600" />
                            )}
                          </div>
                          <div className="text-left">
                            <p className="font-semibold text-slate-900">{parceiro.nome || parceiro.razao_social}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {getTipoBadge(parceiro.tipo)}
                              <span className={`text-sm ${statusIndicacao.color}`}>
                                {statusIndicacao.label}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className="text-sm text-slate-500">Links/Mês</p>
                            <p className="font-semibold flex items-center gap-1">
                              <LinkIcon className="w-4 h-4 text-slate-400" />
                              {parceiro.links_gerados_mes || 0}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-slate-500">Empresas Ativas</p>
                            <p className="font-semibold text-emerald-600">{parceiro.empresas_ativas || 0}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-slate-500">Comissão a Pagar</p>
                            <p className="font-bold text-lg text-emerald-600">
                              {formatCurrency(parceiro.comissao_total || 0)}
                            </p>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </div>
                    </CollapsibleTrigger>

                    {/* Conteúdo Expandido */}
                    <CollapsibleContent>
                      <div className="border-t bg-slate-50 p-4">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-semibold text-slate-700">
                            Empresas Indicadas Ativas ({parceiro.empresas_indicadas?.length || 0})
                          </h4>
                          <div className="flex gap-2">
                            {statusIndicacao.status === 'inativo' && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setSelectedParceiro(parceiro);
                                  setShowDescadastrarModal(true);
                                }}
                              >
                                <UserX className="w-4 h-4 mr-2" />
                                Descadastrar
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedParceiro(parceiro);
                                setShowDetalhesModal(true);
                              }}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Detalhes
                            </Button>
                          </div>
                        </div>

                        {parceiro.empresas_indicadas && parceiro.empresas_indicadas.length > 0 ? (
                          <div className="bg-white rounded-lg border overflow-hidden">
                            <table className="w-full text-sm">
                              <thead className="bg-slate-100">
                                <tr>
                                  <th className="text-left p-3 font-medium text-slate-600">Empresa</th>
                                  <th className="text-center p-3 font-medium text-slate-600">Funcionários</th>
                                  <th className="text-center p-3 font-medium text-slate-600">Mensalidade</th>
                                  <th className="text-center p-3 font-medium text-slate-600">Pagou até dia 5?</th>
                                  <th className="text-center p-3 font-medium text-slate-600">Taxa</th>
                                  <th className="text-right p-3 font-medium text-slate-600">Comissão</th>
                                </tr>
                              </thead>
                              <tbody>
                                {parceiro.empresas_indicadas.map((empresa, idx) => {
                                  const comissao = calcularComissao(empresa);
                                  const taxa = empresa.pagou_ate_dia_5 ? '23%' : '25%';
                                  return (
                                    <tr key={idx} className="border-t">
                                      <td className="p-3">
                                        <p className="font-medium text-slate-900">{empresa.nome}</p>
                                        <p className="text-slate-500 text-xs">{empresa.cnpj}</p>
                                      </td>
                                      <td className="p-3 text-center">{empresa.num_funcionarios || 0}</td>
                                      <td className="p-3 text-center">
                                        {formatCurrency((empresa.num_funcionarios || 0) * VALOR_POR_FUNCIONARIO)}
                                      </td>
                                      <td className="p-3 text-center">
                                        {empresa.pagou_ate_dia_5 ? (
                                          <Badge className="bg-green-100 text-green-800">Sim</Badge>
                                        ) : (
                                          <Badge className="bg-slate-100 text-slate-600">Não</Badge>
                                        )}
                                      </td>
                                      <td className="p-3 text-center font-medium">{taxa}</td>
                                      <td className="p-3 text-right font-semibold text-emerald-600">
                                        {formatCurrency(comissao)}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                              <tfoot className="bg-emerald-50">
                                <tr>
                                  <td colSpan={5} className="p-3 text-right font-semibold text-slate-700">
                                    Total a Depositar:
                                  </td>
                                  <td className="p-3 text-right font-bold text-lg text-emerald-600">
                                    {formatCurrency(parceiro.comissao_total || 0)}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        ) : (
                          <div className="bg-white rounded-lg border p-8 text-center text-slate-500">
                            <Building2 className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                            <p>Nenhuma empresa indicada ativa</p>
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Descadastrar */}
      <Dialog open={showDescadastrarModal} onOpenChange={setShowDescadastrarModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <UserX className="w-5 h-5" />
              Descadastrar Parceiro
            </DialogTitle>
            <DialogDescription>
              Esta ação irá bloquear o acesso do parceiro e enviar um email de notificação.
            </DialogDescription>
          </DialogHeader>
          {selectedParceiro && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="font-medium">{selectedParceiro.nome || selectedParceiro.razao_social}</p>
                <p className="text-sm text-slate-500">{selectedParceiro.email}</p>
              </div>
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Email que será enviado:</strong>
                </p>
                <p className="text-sm text-yellow-700 mt-2">
                  "Prezado(a) parceiro(a), constatamos que seu sistema de indicações está há um longo período inativo. 
                  Estaremos realizando o descadastramento em 48h, bem como a exclusão do quadro de empresas parceiras. 
                  Caso haja interesse em continuar, entre em contato através do email contato@nr1.social.br"
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDescadastrarModal(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDescadastrar}>
              <Send className="w-4 h-4 mr-2" />
              Descadastrar e Enviar Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Detalhes */}
      <Dialog open={showDetalhesModal} onOpenChange={setShowDetalhesModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do Parceiro</DialogTitle>
          </DialogHeader>
          {selectedParceiro && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-slate-500">Nome/Razão Social</label>
                  <p className="font-medium">{selectedParceiro.nome || selectedParceiro.razao_social}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Tipo</label>
                  <div className="mt-1">{getTipoBadge(selectedParceiro.tipo)}</div>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Email</label>
                  <p className="font-medium">{selectedParceiro.email}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Telefone</label>
                  <p className="font-medium">{selectedParceiro.telefone || '-'}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">CNPJ/CPF</label>
                  <p className="font-medium">{selectedParceiro.cnpj || selectedParceiro.cpf || '-'}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Código de Indicação</label>
                  <p className="font-medium font-mono bg-slate-100 px-2 py-1 rounded">
                    {selectedParceiro.codigo_indicacao || '-'}
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Métricas do Mês</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg text-center">
                    <p className="text-2xl font-bold text-slate-900">{selectedParceiro.links_gerados_mes || 0}</p>
                    <p className="text-sm text-slate-500">Links Gerados</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg text-center">
                    <p className="text-2xl font-bold text-emerald-600">{selectedParceiro.empresas_ativas || 0}</p>
                    <p className="text-sm text-slate-500">Empresas Ativas</p>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-lg text-center">
                    <p className="text-2xl font-bold text-emerald-600">
                      {formatCurrency(selectedParceiro.comissao_total || 0)}
                    </p>
                    <p className="text-sm text-slate-500">Comissão Total</p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Dados Bancários</h4>
                {selectedParceiro.dados_bancarios ? (
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p><strong>Banco:</strong> {selectedParceiro.dados_bancarios.banco}</p>
                    <p><strong>Agência:</strong> {selectedParceiro.dados_bancarios.agencia}</p>
                    <p><strong>Conta:</strong> {selectedParceiro.dados_bancarios.conta}</p>
                    <p><strong>PIX:</strong> {selectedParceiro.dados_bancarios.pix || '-'}</p>
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">Dados bancários não cadastrados</p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetalhesModal(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminFinanceiroParceiros;
