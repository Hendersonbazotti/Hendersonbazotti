import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  TrendingUp, TrendingDown, BarChart3, Activity, MessageSquarePlus,
  Send, Clock, CheckCircle2, AlertTriangle, Info, RefreshCw,
  ChevronDown, ChevronUp, Users, FileText, Target, Lightbulb,
  Bell, ShieldAlert, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

const COLORS = ['#0d9488', '#2563eb', '#d97706', '#dc2626', '#7c3aed', '#059669', '#e11d48', '#0891b2', '#ca8a04', '#6366f1'];

function MetricCard({ title, value, subtitle, icon: Icon, trend, trendLabel, color = 'teal' }) {
  const colorMap = {
    teal: 'from-teal-500 to-teal-600',
    blue: 'from-blue-500 to-blue-600',
    amber: 'from-amber-500 to-amber-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    red: 'from-red-500 to-red-600',
  };
  return (
    <Card className="border-0 shadow-md" data-testid={`metric-${title.toLowerCase().replace(/\s/g, '-')}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorMap[color]} flex items-center justify-center`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 mt-2 text-xs ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            <span className="font-medium">{trend >= 0 ? '+' : ''}{trend}%</span>
            {trendLabel && <span className="text-slate-400 ml-1">{trendLabel}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AnalyticalComment({ text }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;
  const lines = text.trim().split('\n').filter(l => l.trim());
  const preview = lines.slice(0, 3).join('\n');
  const full = lines.join('\n');
  return (
    <Card className="border border-teal-200 bg-teal-50/50 mt-4" data-testid="analytical-comment">
      <CardContent className="p-4">
        <div className="flex items-start gap-2">
          <Lightbulb className="h-4 w-4 text-teal-600 mt-1 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-teal-700 uppercase tracking-wide mb-2">Comentario Analitico</p>
            <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {expanded ? full : preview}
            </div>
            {lines.length > 3 && (
              <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)} className="text-teal-600 mt-1 p-0 h-auto">
                {expanded ? <><ChevronUp className="h-3 w-3 mr-1" /> Menos</> : <><ChevronDown className="h-3 w-3 mr-1" /> Ver mais</>}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CampanhasTab({ data }) {
  if (!data) return <div className="text-center py-8 text-slate-400">Carregando...</div>;
  const { historico, riscos_por_setor, metricas, comentario_analitico } = data;
  const riskChartData = riscos_por_setor.map(r => ({
    name: r.setor.length > 15 ? r.setor.substring(0, 15) + '...' : r.setor,
    fullName: r.setor,
    'Set/25': r.set_2025,
    'Dez/25': r.dez_2025,
    'Mar/26': r.mar_2026,
  }));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard title="Participacao" value={`${historico[historico.length - 1]?.participacao}%`} subtitle="Ultima campanha" icon={Users} trend={metricas.melhoria_participacao} trendLabel="vs primeira" color="teal" />
        <MetricCard title="Indice de Risco" value={historico[historico.length - 1]?.risco_medio} subtitle="Score medio" icon={AlertTriangle} trend={-metricas.reducao_risco_medio} trendLabel="reducao" color="amber" />
        <MetricCard title="Setores Alto Risco" value={historico[historico.length - 1]?.setores_alto_risco} subtitle={`de 10 setores`} icon={Target} trend={-metricas.reducao_setores_alto_risco} trendLabel="reducao" color="red" />
      </div>
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-700">Evolucao da Participacao e Risco</CardTitle>
          <CardDescription>Historico das 3 ultimas campanhas NR-1</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={historico}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="periodo" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="participacao" name="Participacao (%)" stroke="#0d9488" strokeWidth={3} dot={{ r: 6 }} />
              <Line type="monotone" dataKey="risco_medio" name="Risco Medio" stroke="#dc2626" strokeWidth={3} dot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-700">Risco por Setor ao Longo do Tempo</CardTitle>
          <CardDescription>Evolucao do indice de risco psicossocial por setor</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={riskChartData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={130} />
              <Tooltip formatter={(v, n, p) => [v, n]} labelFormatter={(v, payload) => payload?.[0]?.payload?.fullName || v} />
              <Legend />
              <Bar dataKey="Set/25" fill="#94a3b8" radius={[0, 2, 2, 0]} />
              <Bar dataKey="Dez/25" fill="#2563eb" radius={[0, 2, 2, 0]} />
              <Bar dataKey="Mar/26" fill="#0d9488" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <AnalyticalComment text={comentario_analitico} />
    </div>
  );
}

function PortalTab({ data }) {
  if (!data) return <div className="text-center py-8 text-slate-400">Carregando...</div>;
  const { acessos_mensais, sugestoes_mensais, comunicados, metricas, comentario_analitico } = data;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard title="Crescimento Acessos" value={`${metricas.crescimento_acessos}%`} icon={TrendingUp} color="blue" />
        <MetricCard title="Penetracao Portal" value={`${metricas.penetracao_portal}%`} subtitle="dos 210 colaboradores" icon={Users} color="purple" />
        <MetricCard title="Sugestoes Recebidas" value={metricas.total_sugestoes} icon={MessageSquarePlus} color="amber" />
        <MetricCard title="Taxa Resolucao" value={`${metricas.taxa_resolucao}%`} icon={CheckCircle2} color="green" />
      </div>
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-700">Acessos ao Portal</CardTitle>
          <CardDescription>Acessos totais e usuarios unicos por mes</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={acessos_mensais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="acessos" name="Acessos Totais" stroke="#2563eb" strokeWidth={3} dot={{ r: 5 }} />
              <Line type="monotone" dataKey="usuarios_unicos" name="Usuarios Unicos" stroke="#7c3aed" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-slate-700">Sugestoes Recebidas</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={sugestoes_mensais}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="quantidade" name="Recebidas" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolvidas" name="Resolvidas" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-slate-700">Taxa de Visualizacao de Comunicados</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={comunicados}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="taxa_visualizacao" name="Visualizacao (%)" stroke="#0d9488" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      <AnalyticalComment text={comentario_analitico} />
    </div>
  );
}

function PlanosAcaoTab({ data }) {
  if (!data) return <div className="text-center py-8 text-slate-400">Carregando...</div>;
  const { acoes_mais_frequentes, progresso_por_setor, participacao_avaliacoes, participacao_campanhas_acao, metricas, comentario_analitico } = data;
  const progressoData = progresso_por_setor.map(p => ({
    name: p.setor.length > 18 ? p.setor.substring(0, 18) + '...' : p.setor,
    fullName: p.setor,
    progresso: p.progresso,
    concluidas: p.concluidas,
    em_andamento: p.em_andamento,
  }));
  const participacaoData = participacao_avaliacoes.map(p => ({
    name: p.setor.length > 15 ? p.setor.substring(0, 15) + '...' : p.setor,
    fullName: p.setor,
    'Set/25': p.set_2025,
    'Dez/25': p.dez_2025,
    'Mar/26': p.mar_2026,
  }));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard title="Progresso Geral" value={`${metricas.progresso_geral}%`} subtitle={`${metricas.total_concluidas} de ${metricas.total_acoes} acoes`} icon={Target} color="teal" />
        <MetricCard title="Setores 100%" value={metricas.setores_100_porcento} subtitle="setores completos" icon={CheckCircle2} color="green" />
        <MetricCard title="Setores Atencao" value={metricas.setores_atencao} subtitle="abaixo de 50%" icon={AlertTriangle} color="red" />
      </div>
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-700">Acoes Mais Frequentes por Setor</CardTitle>
          <CardDescription>Acoes que mais se repetem na organizacao</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {acoes_mais_frequentes.map((a, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg" data-testid={`acao-frequente-${i}`}>
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {a.ocorrencias}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700">{a.acao}</p>
                  <p className="text-xs text-slate-400 truncate">{a.setores.join(', ')}</p>
                </div>
                <Badge variant="outline" className="text-xs flex-shrink-0">{a.ocorrencias} setores</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-700">Progresso por Setor</CardTitle>
          <CardDescription>Percentual de conclusao dos planos de acao</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={progressoData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={140} />
              <Tooltip labelFormatter={(v, payload) => payload?.[0]?.payload?.fullName || v} />
              <Bar dataKey="progresso" name="Progresso (%)" radius={[0, 4, 4, 0]}>
                {progressoData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.progresso >= 80 ? '#059669' : entry.progresso >= 50 ? '#d97706' : '#dc2626'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-700">Participacao nas Avaliacoes por Setor</CardTitle>
          <CardDescription>Evolucao trimestral da participacao</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={participacaoData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" domain={[50, 100]} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={130} />
              <Tooltip labelFormatter={(v, payload) => payload?.[0]?.payload?.fullName || v} />
              <Legend />
              <Bar dataKey="Set/25" fill="#94a3b8" radius={[0, 2, 2, 0]} />
              <Bar dataKey="Dez/25" fill="#2563eb" radius={[0, 2, 2, 0]} />
              <Bar dataKey="Mar/26" fill="#0d9488" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <AnalyticalComment text={comentario_analitico} />
    </div>
  );
}

function SugestoesTab() {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState('geral');
  const [prioridade, setPrioridade] = useState('media');
  const [enviando, setEnviando] = useState(false);
  const [sugestoes, setSugestoes] = useState([]);
  const [loadingSugestoes, setLoadingSugestoes] = useState(true);

  useEffect(() => { fetchSugestoes(); }, []);

  const fetchSugestoes = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API}/api/tendencias/sugestoes-rh?empresa_id=lar-cooperativa-demo`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSugestoes(res.data.sugestoes || []);
    } catch { /* ignore */ }
    setLoadingSugestoes(false);
  };

  const enviarSugestao = async () => {
    if (!titulo.trim() || !descricao.trim()) {
      toast.error('Preencha titulo e descricao');
      return;
    }
    setEnviando(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API}/api/tendencias/sugestoes-rh`, {
        titulo, descricao, categoria, prioridade
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Sugestao enviada com sucesso!');
      setTitulo(''); setDescricao(''); setCategoria('geral'); setPrioridade('media');
      fetchSugestoes();
    } catch {
      toast.error('Erro ao enviar sugestao');
    }
    setEnviando(false);
  };

  const statusColors = {
    recebida: 'bg-blue-100 text-blue-700',
    em_analise: 'bg-amber-100 text-amber-700',
    implementada: 'bg-green-100 text-green-700',
    recusada: 'bg-red-100 text-red-700',
  };
  const statusLabels = {
    recebida: 'Recebida',
    em_analise: 'Em Analise',
    implementada: 'Implementada',
    recusada: 'Recusada',
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-md" data-testid="sugestao-form">
        <CardHeader>
          <CardTitle className="text-base text-slate-700 flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-teal-600" />
            Enviar Sugestao para NR-1 Social
          </CardTitle>
          <CardDescription>Sua sugestao sera analisada pela equipe NR-1 Social. Voce recebera uma confirmacao automatica.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-600 mb-1 block">Titulo</label>
            <Input placeholder="Ex: Adicionar relatorio de bem-estar mensal" value={titulo} onChange={e => setTitulo(e.target.value)} data-testid="sugestao-titulo" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-600 mb-1 block">Descricao detalhada</label>
            <Textarea placeholder="Descreva sua sugestao em detalhes..." value={descricao} onChange={e => setDescricao(e.target.value)} rows={4} data-testid="sugestao-descricao" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-600 mb-1 block">Categoria</label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger data-testid="sugestao-categoria"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="geral">Geral</SelectItem>
                  <SelectItem value="funcionalidade">Nova Funcionalidade</SelectItem>
                  <SelectItem value="melhoria">Melhoria</SelectItem>
                  <SelectItem value="integracao">Integracao</SelectItem>
                  <SelectItem value="relatorio">Relatorio</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 mb-1 block">Prioridade</label>
              <Select value={prioridade} onValueChange={setPrioridade}>
                <SelectTrigger data-testid="sugestao-prioridade"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="baixa">Baixa</SelectItem>
                  <SelectItem value="media">Media</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={enviarSugestao} disabled={enviando} className="bg-teal-600 hover:bg-teal-700 text-white" data-testid="sugestao-enviar">
            {enviando ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Enviando...</> : <><Send className="h-4 w-4 mr-2" /> Enviar Sugestao</>}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md" data-testid="sugestoes-lista">
        <CardHeader>
          <CardTitle className="text-base text-slate-700">Sugestoes Enviadas</CardTitle>
          <CardDescription>{sugestoes.length} sugestao(oes) enviada(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingSugestoes ? (
            <div className="text-center py-6 text-slate-400">Carregando...</div>
          ) : sugestoes.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquarePlus className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">Nenhuma sugestao enviada ainda</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sugestoes.map((s, i) => (
                <div key={s.id || i} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors" data-testid={`sugestao-item-${i}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="font-medium text-slate-700">{s.titulo}</p>
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">{s.descricao}</p>
                    </div>
                    <Badge className={statusColors[s.status] || 'bg-slate-100 text-slate-600'}>
                      {statusLabels[s.status] || s.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(s.data_envio).toLocaleDateString('pt-BR')}</span>
                    <Badge variant="outline" className="text-xs">{s.categoria}</Badge>
                    <Badge variant="outline" className="text-xs">{s.prioridade}</Badge>
                  </div>
                  {s.resposta && (
                    <div className="mt-3 p-3 bg-teal-50 rounded-lg border border-teal-100">
                      <p className="text-xs font-semibold text-teal-700 mb-1">Resposta NR-1 Social:</p>
                      <p className="text-sm text-slate-600">{s.resposta}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function TendenciasPage() {
  const [activeTab, setActiveTab] = useState('campanhas');
  const [campanhasData, setCampanhasData] = useState(null);
  const [portalData, setPortalData] = useState(null);
  const [planosData, setPlanosData] = useState(null);
  const [alertasData, setAlertasData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAlerts, setShowAlerts] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [c, p, a, al] = await Promise.all([
        axios.get(`${API}/api/tendencias/campanhas-nr1`, { headers }),
        axios.get(`${API}/api/tendencias/portal-colaborador`, { headers }),
        axios.get(`${API}/api/tendencias/planos-acao`, { headers }),
        axios.get(`${API}/api/tendencias/alertas`, { headers }),
      ]);
      setCampanhasData(c.data);
      setPortalData(p.data);
      setPlanosData(a.data);
      setAlertasData(al.data);
    } catch (err) {
      toast.error('Erro ao carregar dados de tendencias');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const sevColors = {
    critico: { bg: 'bg-red-50 border-red-200', text: 'text-red-700', icon: <ShieldAlert className="h-5 w-5 text-red-500" />, badge: 'bg-red-100 text-red-700' },
    alto: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', icon: <AlertTriangle className="h-5 w-5 text-amber-500" />, badge: 'bg-amber-100 text-amber-700' },
    medio: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', icon: <Bell className="h-5 w-5 text-blue-500" />, badge: 'bg-blue-100 text-blue-700' },
    positivo: { bg: 'bg-green-50 border-green-200', text: 'text-green-700', icon: <Award className="h-5 w-5 text-green-500" />, badge: 'bg-green-100 text-green-700' },
  };

  const totalCritical = alertasData ? (alertasData.contagem?.critico || 0) + (alertasData.contagem?.alto || 0) : 0;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="tendencias-page">
      <EmpresaSidebar />
      <div className="pl-64">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <BarChart3 className="h-7 w-7 text-teal-600" />
              Tendencias e Analises
            </h1>
            <p className="text-sm text-slate-500 mt-1">Graficos de tendencia com dados coletados automaticamente pela plataforma</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} data-testid="refresh-tendencias">
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {/* Early Warning Alerts */}
        {alertasData && alertasData.total > 0 && (
          <div className="mb-6" data-testid="alertas-section">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-red-500" />
                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Alertas Automaticos</h2>
                {totalCritical > 0 && (
                  <Badge className="bg-red-100 text-red-700 text-xs">{totalCritical} critico(s)</Badge>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowAlerts(!showAlerts)} className="text-slate-500">
                {showAlerts ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {showAlerts ? 'Ocultar' : 'Mostrar'}
              </Button>
            </div>
            {showAlerts && (
              <div className="space-y-2">
                {alertasData.alertas.map((alerta, i) => {
                  const sev = sevColors[alerta.severidade] || sevColors.medio;
                  return (
                    <div key={i} className={`p-3 border rounded-lg ${sev.bg} flex items-start gap-3`} data-testid={`alerta-${i}`}>
                      <div className="flex-shrink-0 mt-0.5">{sev.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={`${sev.badge} text-xs`}>{alerta.severidade}</Badge>
                          <span className="text-xs text-slate-500">{alerta.setor}</span>
                        </div>
                        <p className={`text-sm font-medium ${sev.text}`}>{alerta.mensagem}</p>
                        <p className="text-xs text-slate-500 mt-1">{alerta.recomendacao}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white border shadow-sm">
            <TabsTrigger value="campanhas" className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700" data-testid="tab-campanhas">
              <Activity className="h-4 w-4 mr-2" /> Campanhas NR-1
            </TabsTrigger>
            <TabsTrigger value="portal" className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700" data-testid="tab-portal">
              <Users className="h-4 w-4 mr-2" /> Portal Colaborador
            </TabsTrigger>
            <TabsTrigger value="planos" className="data-[state=active]:bg-amber-50 data-[state=active]:text-amber-700" data-testid="tab-planos">
              <FileText className="h-4 w-4 mr-2" /> Planos de Acao
            </TabsTrigger>
            <TabsTrigger value="sugestoes" className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700" data-testid="tab-sugestoes">
              <MessageSquarePlus className="h-4 w-4 mr-2" /> Sugestoes ao NR-1
            </TabsTrigger>
          </TabsList>

          <TabsContent value="campanhas"><CampanhasTab data={campanhasData} /></TabsContent>
          <TabsContent value="portal"><PortalTab data={portalData} /></TabsContent>
          <TabsContent value="planos"><PlanosAcaoTab data={planosData} /></TabsContent>
          <TabsContent value="sugestoes"><SugestoesTab /></TabsContent>
        </Tabs>
      </div>
      </div>
    </div>
  );
}
