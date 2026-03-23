import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  MessageSquarePlus, Building2, Clock, CheckCircle2, AlertCircle,
  Search, Filter, RefreshCw, Send, XCircle
} from 'lucide-react';
import AdminSidebar from '@/components/AdminSidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";

const API = process.env.REACT_APP_BACKEND_URL;

export default function AdminSugestoesPage() {
  const [sugestoes, setSugestoes] = useState([]);
  const [porStatus, setPorStatus] = useState({});
  const [porEmpresa, setPorEmpresa] = useState({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [resposta, setResposta] = useState('');
  const [novoStatus, setNovoStatus] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [filtro, setFiltro] = useState('');

  const fetchSugestoes = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API}/api/tendencias/admin/sugestoes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSugestoes(res.data.sugestoes || []);
      setPorStatus(res.data.por_status || {});
      setPorEmpresa(res.data.por_empresa || {});
    } catch {
      toast.error('Erro ao carregar sugestoes');
    }
    setLoading(false);
  };

  useEffect(() => { fetchSugestoes(); }, []);

  const responderSugestao = async () => {
    if (!selected) return;
    setEnviando(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/api/tendencias/admin/sugestoes/${selected.id}?status=${novoStatus}${resposta ? '&resposta=' + encodeURIComponent(resposta) : ''}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Sugestao atualizada!');
      setSelected(null);
      setResposta('');
      setNovoStatus('');
      fetchSugestoes();
    } catch {
      toast.error('Erro ao atualizar');
    }
    setEnviando(false);
  };

  const statusColors = {
    recebida: 'bg-blue-100 text-blue-700 border-blue-200',
    em_analise: 'bg-amber-100 text-amber-700 border-amber-200',
    implementada: 'bg-green-100 text-green-700 border-green-200',
    recusada: 'bg-red-100 text-red-700 border-red-200',
  };
  const statusLabels = { recebida: 'Recebida', em_analise: 'Em Analise', implementada: 'Implementada', recusada: 'Recusada' };
  const prioridadeColors = { baixa: 'bg-slate-100 text-slate-600', media: 'bg-amber-100 text-amber-700', alta: 'bg-red-100 text-red-700' };

  const filtered = sugestoes.filter(s =>
    !filtro || s.titulo?.toLowerCase().includes(filtro.toLowerCase()) || s.empresa_nome?.toLowerCase().includes(filtro.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-100" data-testid="admin-sugestoes-page">
      <AdminSidebar />
      <div className="ml-64 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <MessageSquarePlus className="h-7 w-7 text-teal-600" />
                Sugestoes das Empresas
              </h1>
              <p className="text-sm text-slate-500 mt-1">Sugestoes enviadas pelo RH das empresas clientes</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchSugestoes} disabled={loading} data-testid="refresh-sugestoes">
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Atualizar
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{porStatus.recebida || 0}</p>
              <p className="text-xs text-slate-500">Recebidas</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-amber-600">{porStatus.em_analise || 0}</p>
              <p className="text-xs text-slate-500">Em Analise</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{porStatus.implementada || 0}</p>
              <p className="text-xs text-slate-500">Implementadas</p>
            </CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-red-600">{porStatus.recusada || 0}</p>
              <p className="text-xs text-slate-500">Recusadas</p>
            </CardContent></Card>
          </div>

          <Card className="border-0 shadow-md">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Todas as Sugestoes ({sugestoes.length})</CardTitle>
                <div className="w-64">
                  <Input placeholder="Filtrar por titulo ou empresa..." value={filtro} onChange={e => setFiltro(e.target.value)} className="text-sm" data-testid="filtro-sugestoes" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-slate-400">Carregando...</div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquarePlus className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">Nenhuma sugestao encontrada</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map((s, i) => (
                    <div key={s.id || i} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => { setSelected(s); setNovoStatus(s.status); setResposta(s.resposta || ''); }} data-testid={`admin-sugestao-${i}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Building2 className="h-4 w-4 text-slate-400" />
                            <span className="text-xs font-medium text-teal-600">{s.empresa_nome}</span>
                          </div>
                          <p className="font-medium text-slate-700">{s.titulo}</p>
                          <p className="text-sm text-slate-500 mt-1 line-clamp-1">{s.descricao}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge className={statusColors[s.status]}>{statusLabels[s.status] || s.status}</Badge>
                          <Badge className={prioridadeColors[s.prioridade] || 'bg-slate-100'}>{s.prioridade}</Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(s.data_envio).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        <Badge variant="outline" className="text-xs">{s.categoria}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-lg" data-testid="dialog-sugestao">
          <DialogHeader>
            <DialogTitle>Responder Sugestao</DialogTitle>
            <DialogDescription>De: {selected?.empresa_nome}</DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="font-medium text-slate-700">{selected.titulo}</p>
                <p className="text-sm text-slate-500 mt-1">{selected.descricao}</p>
                <div className="flex gap-2 mt-2">
                  <Badge className={prioridadeColors[selected.prioridade]}>{selected.prioridade}</Badge>
                  <Badge variant="outline">{selected.categoria}</Badge>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 mb-1 block">Status</label>
                <div className="flex gap-2">
                  {['em_analise', 'implementada', 'recusada'].map(st => (
                    <Button key={st} variant={novoStatus === st ? 'default' : 'outline'} size="sm" onClick={() => setNovoStatus(st)}
                      className={novoStatus === st ? (st === 'implementada' ? 'bg-green-600' : st === 'recusada' ? 'bg-red-600' : 'bg-amber-600') : ''}>
                      {statusLabels[st]}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 mb-1 block">Resposta</label>
                <Textarea placeholder="Agradecemos a sugestao! Vamos analisar a possibilidade de implementacao..." value={resposta} onChange={e => setResposta(e.target.value)} rows={3} data-testid="resposta-sugestao" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancelar</Button>
            <Button onClick={responderSugestao} disabled={!novoStatus || enviando} className="bg-teal-600 hover:bg-teal-700" data-testid="enviar-resposta">
              {enviando ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Enviar Resposta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
