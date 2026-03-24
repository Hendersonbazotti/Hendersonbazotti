import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Stethoscope, Users, CheckCircle2, Clock, AlertTriangle, Send,
  RefreshCw, Calendar, FolderOpen, Bell, Search, ChevronDown, ChevronUp,
  FileText, UserCheck, Building
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

export default function TelemedicinaCadastrosPage() {
  const [status, setStatus] = useState(null);
  const [cadastros, setCadastros] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [search, setSearch] = useState('');
  const [showPrazoModal, setShowPrazoModal] = useState(false);
  const [prazoData, setPrazoData] = useState('');
  const [prazoMsg, setPrazoMsg] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');

  const companyId = 'lar-cooperativa-demo';

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [statusRes, cadastrosRes] = await Promise.all([
        axios.get(`${API}/api/telemedicina/status/${companyId}`, { headers }),
        axios.get(`${API}/api/telemedicina/rh/cadastros/${companyId}`, { headers }),
      ]);
      setStatus(statusRes.data);
      setCadastros(cadastrosRes.data);
    } catch {
      toast.error('Erro ao carregar dados');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const enviarCadastros = async () => {
    setEnviando(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API}/api/telemedicina/rh/enviar-cadastros/${companyId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(res.data.message);
      fetchData();
    } catch {
      toast.error('Erro ao enviar cadastros');
    }
    setEnviando(false);
  };

  const definirPrazo = async () => {
    if (!prazoData) { toast.error('Defina uma data limite'); return; }
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/api/telemedicina/rh/definir-prazo/${companyId}`,
        { data_limite: prazoData, mensagem: prazoMsg },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      toast.success('Prazo definido com sucesso!');
      setShowPrazoModal(false);
      fetchData();
    } catch {
      toast.error('Erro ao definir prazo');
    }
  };

  const filtered = cadastros?.colaboradores?.filter(c => {
    const matchSearch = !search || c.nome?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filtroStatus === 'todos' || (filtroStatus === 'completo' && c.cadastro_status === 'completo') || (filtroStatus === 'pendente' && c.cadastro_status !== 'completo');
    return matchSearch && matchStatus;
  }) || [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <EmpresaSidebar />
        <div className="pl-64 flex items-center justify-center min-h-screen">
          <RefreshCw className="h-8 w-8 text-rose-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="telemedicina-cadastros-page">
      <EmpresaSidebar />
      <div className="pl-64">
        <div className="max-w-6xl mx-auto px-6 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Stethoscope className="h-7 w-7 text-rose-600" />
                Telemedicina - Cadastros
              </h1>
              <p className="text-sm text-slate-500 mt-1">Acompanhamento dos cadastros de telemedicina dos colaboradores</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowPrazoModal(true)} data-testid="btn-definir-prazo">
                <Calendar className="h-4 w-4 mr-2" /> Definir Prazo
              </Button>
              <Button size="sm" onClick={enviarCadastros} disabled={enviando || (cadastros?.cadastrados || 0) === 0} className="bg-teal-600 hover:bg-teal-700" data-testid="btn-enviar-nr1">
                {enviando ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                Enviar Cadastros ao NR-1
              </Button>
            </div>
          </div>

          {/* Status Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <Users className="h-5 w-5 text-blue-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-slate-800">{status?.total_colaboradores || 0}</p>
              <p className="text-xs text-slate-500">Total</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <CheckCircle2 className="h-5 w-5 text-green-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-green-600">{status?.cadastros_completos || 0}</p>
              <p className="text-xs text-slate-500">Cadastrados</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <Clock className="h-5 w-5 text-amber-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-amber-600">{status?.cadastros_pendentes || 0}</p>
              <p className="text-xs text-slate-500">Pendentes</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <FolderOpen className="h-5 w-5 text-purple-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-purple-600">{status?.enviados_nr1 || 0}</p>
              <p className="text-xs text-slate-500">Enviados NR-1</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <UserCheck className="h-5 w-5 text-rose-500 mx-auto mb-1" />
              <p className="text-2xl font-bold text-rose-600">{status?.ativados || 0}</p>
              <p className="text-xs text-slate-500">Ativados</p>
            </CardContent></Card>
          </div>

          {/* Progress Bar */}
          <Card className="border-0 shadow-sm mb-6">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Progresso dos Cadastros</span>
                <span className="text-sm font-bold text-teal-600">{status?.percentual_cadastrado || 0}%</span>
              </div>
              <Progress value={status?.percentual_cadastrado || 0} className="h-3" />
              <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                <span>{status?.cadastros_completos || 0} de {status?.total_colaboradores || 0} colaboradores</span>
                {status?.data_limite && <span className="text-amber-600 font-medium">Prazo: {new Date(status.data_limite).toLocaleDateString('pt-BR')}</span>}
              </div>
            </CardContent>
          </Card>

          {/* Por Setor */}
          {cadastros?.por_setor && (
            <Card className="border-0 shadow-sm mb-6">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700">Cadastros por Setor</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {Object.entries(cadastros.por_setor).sort((a, b) => b[1].cadastrados - a[1].cadastrados).map(([setor, data]) => (
                    <div key={setor} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <p className="text-xs font-medium text-slate-700 truncate" title={setor}>{setor}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-sm font-bold text-green-600">{data.cadastrados}</span>
                        <span className="text-xs text-slate-400">/ {data.total}</span>
                      </div>
                      <Progress value={data.total > 0 ? (data.cadastrados / data.total * 100) : 0} className="h-1.5 mt-1" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Lista de Colaboradores */}
          <Card className="border-0 shadow-md" data-testid="lista-cadastros">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base text-slate-700">Colaboradores</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {['todos', 'completo', 'pendente'].map(f => (
                      <Button key={f} variant={filtroStatus === f ? 'default' : 'outline'} size="sm" onClick={() => setFiltroStatus(f)}
                        className={filtroStatus === f ? 'bg-teal-600 text-white' : ''}>
                        {f === 'todos' ? 'Todos' : f === 'completo' ? 'Cadastrados' : 'Pendentes'}
                      </Button>
                    ))}
                  </div>
                  <Input placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} className="w-48 text-sm" data-testid="search-cadastros" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase">Nome</th>
                      <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase">Email</th>
                      <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase">Setor</th>
                      <th className="text-center py-2 px-3 text-xs text-slate-500 uppercase">Cadastro</th>
                      <th className="text-center py-2 px-3 text-xs text-slate-500 uppercase">Enviado NR-1</th>
                      <th className="text-center py-2 px-3 text-xs text-slate-500 uppercase">Ativado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 50).map((c, i) => (
                      <tr key={c.id || i} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-2 px-3 font-medium text-slate-700">{c.nome}</td>
                        <td className="py-2 px-3 text-slate-500 text-xs">{c.email || '-'}</td>
                        <td className="py-2 px-3">
                          <Badge variant="outline" className="text-xs">{c.setor || '-'}</Badge>
                        </td>
                        <td className="py-2 px-3 text-center">
                          {c.cadastro_status === 'completo' ? (
                            <Badge className="bg-green-100 text-green-700"><CheckCircle2 className="h-3 w-3 mr-1" /> Completo</Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-700"><Clock className="h-3 w-3 mr-1" /> Pendente</Badge>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {c.enviado_nr1 ? <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" /> : <span className="text-slate-300">-</span>}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {c.ativado ? <CheckCircle2 className="h-4 w-4 text-rose-500 mx-auto" /> : <span className="text-slate-300">-</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length > 50 && (
                  <p className="text-center text-xs text-slate-400 mt-3">Mostrando 50 de {filtered.length} colaboradores</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Prazo Modal */}
      <Dialog open={showPrazoModal} onOpenChange={setShowPrazoModal}>
        <DialogContent className="max-w-md" data-testid="prazo-modal">
          <DialogHeader>
            <DialogTitle>Definir Prazo para Cadastro</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-600 mb-1 block">Data Limite</label>
              <Input type="date" value={prazoData} onChange={e => setPrazoData(e.target.value)} data-testid="prazo-data" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 mb-1 block">Mensagem para colaboradores (opcional)</label>
              <Input value={prazoMsg} onChange={e => setPrazoMsg(e.target.value)} placeholder="Ex: Complete seu cadastro de telemedicina ate o dia..." data-testid="prazo-msg" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPrazoModal(false)}>Cancelar</Button>
            <Button onClick={definirPrazo} className="bg-teal-600 hover:bg-teal-700" data-testid="confirmar-prazo">
              <Calendar className="h-4 w-4 mr-2" /> Confirmar Prazo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
