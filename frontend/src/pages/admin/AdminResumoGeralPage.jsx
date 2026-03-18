import React, { useState, useEffect } from 'react';
import { 
  Building2, Users, Handshake, Star, Eye, Download, Search, 
  CheckCircle, Clock, XCircle, Copy, RefreshCw, Filter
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
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import axios from 'axios';
import AdminSidebar from '@/components/AdminSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AdminResumoGeralPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [showCredenciais, setShowCredenciais] = useState(false);

  useEffect(() => {
    fetchResumo();
  }, []);

  const fetchResumo = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/admin/resumo-geral`);
      setData(response.data);
    } catch (error) {
      console.error('Erro ao carregar resumo:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado!');
  };

  const exportarCredenciais = () => {
    if (!data) return;
    
    let csv = 'Tipo,Empresa/Nome,Email,Senha,Status,Indicado Por\n';
    
    // Empresas Clientes
    data.empresas_clientes?.forEach(emp => {
      emp.usuarios?.forEach(u => {
        csv += `Empresa Cliente,${emp.nome},${u.email},${u.senha || 'N/A'},${emp.status},${emp.indicado_por || '-'}\n`;
      });
    });
    
    // Empresas Parceiras
    data.empresas_parceiras?.forEach(emp => {
      emp.usuarios?.forEach(u => {
        csv += `Empresa Parceira,${emp.nome},${u.email},${u.senha || 'N/A'},${emp.status},-\n`;
      });
    });
    
    // Representantes
    data.representantes?.forEach(rep => {
      csv += `Representante,${rep.nome},${rep.email},${rep.senha || 'N/A'},${rep.status},-\n`;
    });
    
    // Parceiros Oficiais
    data.parceiros_oficiais?.forEach(po => {
      csv += `Parceiro Oficial,${po.nome},${po.email},${po.senha || 'N/A'},${po.status},-\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'credenciais_nr1_social.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('CSV exportado com sucesso!');
  };

  const getStatusBadge = (status) => {
    const configs = {
      'ativo': { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Ativo' },
      'ativa': { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Ativa' },
      'aprovado': { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Aprovado' },
      'pendente': { bg: 'bg-amber-500/20', text: 'text-amber-400', label: 'Pendente' },
      'trial': { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'Trial' },
      'encerrado': { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Encerrado' },
      'encerrada': { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Encerrada' },
      'rejeitado': { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Rejeitado' },
    };
    const config = configs[status?.toLowerCase()] || { bg: 'bg-slate-500/20', text: 'text-slate-400', label: status };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <AdminSidebar />
        <main className="ml-64 p-8 flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <AdminSidebar />
      
      <main className="ml-64 p-8 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Building2 className="w-7 h-7 text-teal-400" />
              Resumo Geral - Empresas e Credenciais
            </h1>
            <p className="text-slate-400 mt-1">
              Visão completa de todas as empresas, parceiros e suas credenciais
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchResumo} variant="outline" className="border-slate-700 text-slate-300">
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
            <Button onClick={exportarCredenciais} className="bg-teal-600 hover:bg-teal-700 text-white">
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{data?.stats?.total_empresas || 0}</p>
                  <p className="text-slate-500 text-sm">Empresas Clientes</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{data?.stats?.empresas_ativas || 0}</p>
                  <p className="text-slate-500 text-sm">Empresas Ativas</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                  <Handshake className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{data?.stats?.total_parceiras || 0}</p>
                  <p className="text-slate-500 text-sm">Empresas Parceiras</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{data?.stats?.parceiras_aprovadas || 0}</p>
                  <p className="text-slate-500 text-sm">Parceiras Aprovadas</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{data?.stats?.total_representantes || 0}</p>
                  <p className="text-slate-500 text-sm">Representantes</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-pink-500/20 rounded-lg flex items-center justify-center">
                  <Star className="w-5 h-5 text-pink-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{data?.stats?.total_parceiros_oficiais || 0}</p>
                  <p className="text-slate-500 text-sm">Parceiros Oficiais</p>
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
              placeholder="Buscar por nome, email..."
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="empresas" className="w-full">
          <TabsList className="bg-slate-800 border border-slate-700 mb-6">
            <TabsTrigger value="empresas" className="data-[state=active]:bg-blue-600">
              Empresas Clientes ({data?.empresas_clientes?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="parceiras" className="data-[state=active]:bg-emerald-600">
              Empresas Parceiras ({data?.empresas_parceiras?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="representantes" className="data-[state=active]:bg-purple-600">
              Representantes ({data?.representantes?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="oficiais" className="data-[state=active]:bg-pink-600">
              Parceiros Oficiais ({data?.parceiros_oficiais?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="credenciais" className="data-[state=active]:bg-amber-600">
              Todas Credenciais
            </TabsTrigger>
          </TabsList>

          {/* Empresas Clientes */}
          <TabsContent value="empresas">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-700">
                      <TableHead className="text-slate-400">Empresa</TableHead>
                      <TableHead className="text-slate-400">CNPJ</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                      <TableHead className="text-slate-400">Colaboradores</TableHead>
                      <TableHead className="text-slate-400">Indicado Por</TableHead>
                      <TableHead className="text-slate-400">Usuários</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.empresas_clientes?.filter(e => 
                      !busca || e.nome?.toLowerCase().includes(busca.toLowerCase()) ||
                      e.cnpj?.includes(busca)
                    ).map((empresa, idx) => (
                      <TableRow key={idx} className="border-slate-700/50">
                        <TableCell className="text-white font-medium">{empresa.nome}</TableCell>
                        <TableCell className="text-slate-400">{empresa.cnpj}</TableCell>
                        <TableCell>{getStatusBadge(empresa.status)}</TableCell>
                        <TableCell className="text-slate-300">{empresa.total_colaboradores || 0}</TableCell>
                        <TableCell className="text-teal-400">{empresa.indicado_por || '-'}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {empresa.usuarios?.slice(0, 3).map((u, i) => (
                              <div key={i} className="text-xs">
                                <span className="text-slate-400">{u.cargo}:</span>{' '}
                                <span className="text-slate-300">{u.email}</span>
                                {u.senha && (
                                  <button 
                                    onClick={() => copyToClipboard(u.senha)}
                                    className="ml-2 text-teal-400 hover:text-teal-300"
                                  >
                                    <Copy className="w-3 h-3 inline" />
                                  </button>
                                )}
                              </div>
                            ))}
                            {empresa.usuarios?.length > 3 && (
                              <span className="text-xs text-slate-500">+{empresa.usuarios.length - 3} mais</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Empresas Parceiras */}
          <TabsContent value="parceiras">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-700">
                      <TableHead className="text-slate-400">Empresa Parceira</TableHead>
                      <TableHead className="text-slate-400">CNPJ</TableHead>
                      <TableHead className="text-slate-400">Segmento</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                      <TableHead className="text-slate-400">Empresas Indicadas</TableHead>
                      <TableHead className="text-slate-400">Credenciais</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.empresas_parceiras?.filter(e => 
                      !busca || e.nome?.toLowerCase().includes(busca.toLowerCase())
                    ).map((parceira, idx) => (
                      <TableRow key={idx} className="border-slate-700/50">
                        <TableCell className="text-white font-medium">{parceira.nome}</TableCell>
                        <TableCell className="text-slate-400">{parceira.cnpj}</TableCell>
                        <TableCell className="text-slate-300">{parceira.segmento}</TableCell>
                        <TableCell>{getStatusBadge(parceira.status)}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {parceira.empresas_indicadas?.map((emp, i) => (
                              <div key={i} className="text-xs flex items-center gap-2">
                                <span className="text-slate-300">{emp.nome}</span>
                                {getStatusBadge(emp.status)}
                              </div>
                            ))}
                            {!parceira.empresas_indicadas?.length && (
                              <span className="text-slate-500 text-xs">Nenhuma</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {parceira.usuarios?.map((u, i) => (
                            <div key={i} className="text-xs">
                              <span className="text-slate-300">{u.email}</span>
                              {u.senha && (
                                <button 
                                  onClick={() => copyToClipboard(u.senha)}
                                  className="ml-2 text-teal-400 hover:text-teal-300"
                                >
                                  <Copy className="w-3 h-3 inline" />
                                </button>
                              )}
                            </div>
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Representantes */}
          <TabsContent value="representantes">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-700">
                      <TableHead className="text-slate-400">Nome</TableHead>
                      <TableHead className="text-slate-400">Email</TableHead>
                      <TableHead className="text-slate-400">Telefone</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                      <TableHead className="text-slate-400">Empresas Indicadas</TableHead>
                      <TableHead className="text-slate-400">Senha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.representantes?.filter(r => 
                      !busca || r.nome?.toLowerCase().includes(busca.toLowerCase()) ||
                      r.email?.toLowerCase().includes(busca.toLowerCase())
                    ).map((rep, idx) => (
                      <TableRow key={idx} className="border-slate-700/50">
                        <TableCell className="text-white font-medium">{rep.nome}</TableCell>
                        <TableCell className="text-slate-300">{rep.email}</TableCell>
                        <TableCell className="text-slate-400">{rep.telefone}</TableCell>
                        <TableCell>{getStatusBadge(rep.status)}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {rep.empresas_indicadas?.map((emp, i) => (
                              <div key={i} className="text-xs flex items-center gap-2">
                                <span className="text-slate-300">{emp.nome}</span>
                                {getStatusBadge(emp.status)}
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          {rep.senha && (
                            <button 
                              onClick={() => copyToClipboard(rep.senha)}
                              className="text-teal-400 hover:text-teal-300 flex items-center gap-1"
                            >
                              <span className="text-xs">••••••</span>
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Parceiros Oficiais */}
          <TabsContent value="oficiais">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-700">
                      <TableHead className="text-slate-400">Nome</TableHead>
                      <TableHead className="text-slate-400">Email</TableHead>
                      <TableHead className="text-slate-400">Cidade</TableHead>
                      <TableHead className="text-slate-400">Código</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                      <TableHead className="text-slate-400">Convites</TableHead>
                      <TableHead className="text-slate-400">Senha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.parceiros_oficiais?.filter(p => 
                      !busca || p.nome?.toLowerCase().includes(busca.toLowerCase()) ||
                      p.email?.toLowerCase().includes(busca.toLowerCase())
                    ).map((po, idx) => (
                      <TableRow key={idx} className="border-slate-700/50">
                        <TableCell className="text-white font-medium">{po.nome}</TableCell>
                        <TableCell className="text-slate-300">{po.email}</TableCell>
                        <TableCell className="text-slate-400">{po.cidade}</TableCell>
                        <TableCell className="text-purple-400 font-mono text-xs">{po.codigo}</TableCell>
                        <TableCell>{getStatusBadge(po.status)}</TableCell>
                        <TableCell className="text-slate-300">
                          {po.stats?.total_enviados || 0} enviados
                        </TableCell>
                        <TableCell>
                          {po.senha && (
                            <button 
                              onClick={() => copyToClipboard(po.senha)}
                              className="text-teal-400 hover:text-teal-300 flex items-center gap-1"
                            >
                              <span className="text-xs">••••••</span>
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Todas Credenciais */}
          <TabsContent value="credenciais">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <span>Lista Completa de Credenciais</span>
                  <Button onClick={exportarCredenciais} size="sm" className="bg-teal-600 hover:bg-teal-700">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-700">
                      <TableHead className="text-slate-400">Tipo</TableHead>
                      <TableHead className="text-slate-400">Empresa/Nome</TableHead>
                      <TableHead className="text-slate-400">Cargo</TableHead>
                      <TableHead className="text-slate-400">Email</TableHead>
                      <TableHead className="text-slate-400">Senha</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* Empresas Clientes */}
                    {data?.empresas_clientes?.flatMap((emp, empIdx) => 
                      emp.usuarios?.map((u, uIdx) => (
                        <TableRow key={`emp-${empIdx}-${uIdx}`} className="border-slate-700/50">
                          <TableCell>
                            <span className="px-2 py-1 rounded bg-blue-500/20 text-blue-400 text-xs">Empresa</span>
                          </TableCell>
                          <TableCell className="text-white">{emp.nome}</TableCell>
                          <TableCell className="text-slate-400">{u.cargo}</TableCell>
                          <TableCell className="text-slate-300">{u.email}</TableCell>
                          <TableCell>
                            {u.senha && (
                              <button 
                                onClick={() => copyToClipboard(u.senha)}
                                className="text-teal-400 hover:text-teal-300 flex items-center gap-1"
                              >
                                <span className="font-mono text-xs">{u.senha}</span>
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </TableCell>
                          <TableCell>{getStatusBadge(emp.status)}</TableCell>
                        </TableRow>
                      ))
                    )}

                    {/* Empresas Parceiras */}
                    {data?.empresas_parceiras?.flatMap((emp, empIdx) => 
                      emp.usuarios?.map((u, uIdx) => (
                        <TableRow key={`parc-${empIdx}-${uIdx}`} className="border-slate-700/50 bg-emerald-500/5">
                          <TableCell>
                            <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-400 text-xs">Parceira</span>
                          </TableCell>
                          <TableCell className="text-white">{emp.nome}</TableCell>
                          <TableCell className="text-slate-400">{u.cargo || 'Responsável'}</TableCell>
                          <TableCell className="text-slate-300">{u.email}</TableCell>
                          <TableCell>
                            {u.senha && (
                              <button 
                                onClick={() => copyToClipboard(u.senha)}
                                className="text-teal-400 hover:text-teal-300 flex items-center gap-1"
                              >
                                <span className="font-mono text-xs">{u.senha}</span>
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </TableCell>
                          <TableCell>{getStatusBadge(emp.status)}</TableCell>
                        </TableRow>
                      ))
                    )}

                    {/* Representantes */}
                    {data?.representantes?.map((rep, idx) => (
                      <TableRow key={`rep-${idx}`} className="border-slate-700/50 bg-purple-500/5">
                        <TableCell>
                          <span className="px-2 py-1 rounded bg-purple-500/20 text-purple-400 text-xs">Representante</span>
                        </TableCell>
                        <TableCell className="text-white">{rep.nome}</TableCell>
                        <TableCell className="text-slate-400">Representante</TableCell>
                        <TableCell className="text-slate-300">{rep.email}</TableCell>
                        <TableCell>
                          {rep.senha && (
                            <button 
                              onClick={() => copyToClipboard(rep.senha)}
                              className="text-teal-400 hover:text-teal-300 flex items-center gap-1"
                            >
                              <span className="font-mono text-xs">{rep.senha}</span>
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </TableCell>
                        <TableCell>{getStatusBadge(rep.status)}</TableCell>
                      </TableRow>
                    ))}

                    {/* Parceiros Oficiais */}
                    {data?.parceiros_oficiais?.map((po, idx) => (
                      <TableRow key={`po-${idx}`} className="border-slate-700/50 bg-pink-500/5">
                        <TableCell>
                          <span className="px-2 py-1 rounded bg-pink-500/20 text-pink-400 text-xs">Parceiro Oficial</span>
                        </TableCell>
                        <TableCell className="text-white">{po.nome}</TableCell>
                        <TableCell className="text-slate-400">Parceiro Oficial</TableCell>
                        <TableCell className="text-slate-300">{po.email}</TableCell>
                        <TableCell>
                          {po.senha && (
                            <button 
                              onClick={() => copyToClipboard(po.senha)}
                              className="text-teal-400 hover:text-teal-300 flex items-center gap-1"
                            >
                              <span className="font-mono text-xs">{po.senha}</span>
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </TableCell>
                        <TableCell>{getStatusBadge(po.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
