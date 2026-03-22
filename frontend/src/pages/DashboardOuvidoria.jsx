import React, { useState, useEffect } from 'react';
import { 
  Shield, AlertTriangle, Eye, FileText, Send, Loader2, CheckCircle2,
  Clock, MessageSquare, Filter, Search, ChevronRight, X, User, Lock,
  Download, Archive, KeyRound, ScrollText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { TutorialButton } from '@/components/Tutorial';

const API = process.env.REACT_APP_BACKEND_URL;

// Texto jurídico obrigatório do ouvidor
const TEXTO_JURIDICO_OUVIDOR = `**DECLARAÇÃO JURÍDICA E ÉTICA DO OUVIDOR - PORTAL COLABORADORES**

Eu, na qualidade de Ouvidor designado, declaro sob as penas da lei (art. 299 CP - Falso Testemunho; Lei 13.460/2017 - Ouvidoria Pública; LGPD - Lei 13.709/2018; CLT art. 482; CF/88 art. 5º, X e XXXIII) que:

1. **Dever de Sigilo Absoluto (LGPD art. 7º e 18):** Manterei absoluta confidencialidade sobre todas as denúncias, relatos, identidades (denunciante/denunciado) e investigações, sob pena de responsabilização civil/penal. Dados pessoais só serão tratados para fins exclusivos desta ouvidoria, com registro de acesso logado.

2. **Procedimento Passo a Passo para Cada Denúncia (Lei 13.460/2017 e Instrução Normativa 01/2021):**
   a) **Recebimento:** Registrar denúncia anonimamente ou identificada (com consentimento expresso do denunciante - art. 7º LGPD).
   b) **Análise Inicial (48h):** Avaliar gravidade (assédio, corrupção, fraude, discriminação, etc.). Priorizar urgentes (risco iminente).
   c) **Investigação Ética e Imparcial (art. 5º CF - Igualdade):** 
      - Coletar provas (documentos, depoimentos preservando sigilo).
      - Ouvir partes sem pré-julgamento (presunção de inocência - CF art. 5º LVII).
      - Prazo: 30 dias prorrogáveis por igual período, com registro motivado.
   d) **Resumo da Investigação:** Em cada denúncia, preencher campo obrigatório: "Resumo dos Fatos Investigados; Provas Coletadas; Conclusão (comprovada/não comprovada); Recomendações".
   e) **Encaminhamentos com Base na Conclusão:**
      - **Transgressão Comprovada (leve):** Instrução verbal/escrita + advertência registrada (CLT art. 2º, §3º; NR-1 Anexo III).
      - **Grave (comprovações robustas):** Encaminhar relatório completo à Administração Superior para providências disciplinares (suspensão, demissão por justa causa - CLT art. 482), judiciais ou reparação à vítima (indenização moral/material - CC art. 186/927).
      - **Denúncia Identificada:** Proceder com proteção ao denunciante (não retaliação - Lei 13.608/2018); notificar via email seguro.
      - **Casos Especiais:** Abuso sexual (notificar MPF imediato - ECA/CP); corrupção (CGU/TCU); discriminação (MPT). Sempre registrar em log auditável.
   f) **Registro Integral:** Toda ação em log imutável (data/hora/ação/usuário). Arquivar em pasta "Evidências Ouvidoria" após finalização.

3. **Responsabilidades:** Analisar imparcialmente, sem favoritismos. Caso não comprove, arquivar com justificativa. Reparação à vítima quando cabível (ex: danos morais comprovados). Violações sujeitas a remoção do cargo e processos.

Assinalando o checkbox abaixo, concordo e me comprometo juridicamente com todos os termos acima.`;

const STATUS_COLORS = {
  recebida: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  em_analise: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  em_apuracao: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  concluida: 'bg-green-500/20 text-green-400 border-green-500/30',
  arquivada: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

const URGENCY_COLORS = {
  baixa: 'bg-slate-500/20 text-slate-400',
  media: 'bg-amber-500/20 text-amber-400',
  alta: 'bg-red-500/20 text-red-400',
};

const STATUS_OPTIONS = [
  { value: 'recebida', label: 'Recebida' },
  { value: 'em_analise', label: 'Em análise' },
  { value: 'em_apuracao', label: 'Em apuração' },
  { value: 'concluida', label: 'Concluída' },
  { value: 'arquivada', label: 'Arquivada' },
];

function DashboardOuvidoria({ token }) {
  // Autenticação do Ouvidor
  const [ouvidorAutenticado, setOuvidorAutenticado] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(true);
  const [showTrocaSenhaModal, setShowTrocaSenhaModal] = useState(false);
  const [showTermoModal, setShowTermoModal] = useState(false);
  const [termoAceito, setTermoAceito] = useState(false);
  
  // Login form
  const [loginForm, setLoginForm] = useState({ usuario: '', senha: '' });
  const [trocaSenhaForm, setTrocaSenhaForm] = useState({ 
    nova_senha: '', 
    confirmar_senha: '' 
  });
  const [loginLoading, setLoginLoading] = useState(false);
  
  // Dados do ouvidor logado
  const [ouvidorInfo, setOuvidorInfo] = useState(null);
  
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  
  // Filters
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    urgency: '',
    search: ''
  });
  
  // Message form
  const [messageContent, setMessageContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  
  // Status update
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [resumoInvestigacao, setResumoInvestigacao] = useState('');
  
  const headers = { Authorization: `Bearer ${token}` };
  
  // Verificar se ouvidor já está autenticado na sessão
  useEffect(() => {
    const ouvidorSession = sessionStorage.getItem('ouvidor_session');
    if (ouvidorSession) {
      const session = JSON.parse(ouvidorSession);
      setOuvidorInfo(session);
      setOuvidorAutenticado(true);
      setShowLoginModal(false);
    }
  }, []);
  
  useEffect(() => {
    if (ouvidorAutenticado) {
      fetchComplaints();
      fetchStats();
    }
  }, [filters.status, filters.category, filters.urgency, ouvidorAutenticado]);
  
  // Login do ouvidor
  const handleLoginOuvidor = async () => {
    if (!loginForm.usuario || !loginForm.senha) {
      toast.error('Preencha usuário e senha');
      return;
    }
    
    setLoginLoading(true);
    try {
      const res = await axios.post(`${API}/api/ouvidoria/login`, {
        usuario: loginForm.usuario,
        senha: loginForm.senha
      }, { headers });
      
      setOuvidorInfo(res.data.ouvidor);
      
      // Verificar se precisa trocar senha (primeira vez)
      if (res.data.deve_trocar_senha) {
        setShowLoginModal(false);
        setShowTrocaSenhaModal(true);
      } else {
        // Mostrar termo jurídico obrigatório
        setShowLoginModal(false);
        setShowTermoModal(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Credenciais inválidas');
    } finally {
      setLoginLoading(false);
    }
  };
  
  // Trocar senha do ouvidor
  const handleTrocarSenha = async () => {
    if (trocaSenhaForm.nova_senha.length < 8) {
      toast.error('Senha deve ter no mínimo 8 caracteres');
      return;
    }
    
    if (trocaSenhaForm.nova_senha !== trocaSenhaForm.confirmar_senha) {
      toast.error('As senhas não conferem');
      return;
    }
    
    // Validar força da senha
    const senhaRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!senhaRegex.test(trocaSenhaForm.nova_senha)) {
      toast.error('Senha deve conter: maiúscula, minúscula, número e caractere especial');
      return;
    }
    
    setLoginLoading(true);
    try {
      await axios.post(`${API}/api/ouvidoria/trocar-senha`, {
        ouvidor_id: ouvidorInfo.id,
        nova_senha: trocaSenhaForm.nova_senha
      }, { headers });
      
      toast.success('Senha alterada com sucesso!');
      setShowTrocaSenhaModal(false);
      setShowTermoModal(true);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao trocar senha');
    } finally {
      setLoginLoading(false);
    }
  };
  
  // Aceitar termo jurídico
  const handleAceitarTermo = async () => {
    if (!termoAceito) {
      toast.error('Você deve aceitar os termos para prosseguir');
      return;
    }
    
    try {
      // Registrar aceite do termo
      await axios.post(`${API}/api/ouvidoria/aceitar-termo`, {
        ouvidor_id: ouvidorInfo.id,
        aceite: true
      }, { headers });
      
      // Salvar sessão do ouvidor
      sessionStorage.setItem('ouvidor_session', JSON.stringify(ouvidorInfo));
      
      setOuvidorAutenticado(true);
      setShowTermoModal(false);
      toast.success('Bem-vindo(a), Ouvidor(a)!');
    } catch (error) {
      toast.error('Erro ao registrar aceite');
    }
  };
  
  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.category) params.append('category', filters.category);
      if (filters.urgency) params.append('urgency', filters.urgency);
      
      const res = await axios.get(`${API}/api/ouvidoria/complaints?${params}`, { headers });
      setComplaints(res.data);
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao carregar denúncias');
    } finally {
      setLoading(false);
    }
  };
  
  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API}/api/ouvidoria/stats`, { headers });
      setStats(res.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };
  
  const fetchComplaintDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await axios.get(`${API}/api/ouvidoria/complaints/${id}`, { headers });
      setSelectedComplaint(res.data);
      setNewStatus(res.data.status);
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao carregar detalhes');
    } finally {
      setDetailLoading(false);
    }
  };
  
  const handleStatusUpdate = async () => {
    if (!newStatus || newStatus === selectedComplaint.status) return;
    
    try {
      await axios.put(`${API}/api/ouvidoria/complaints/${selectedComplaint.id}/status`, {
        status: newStatus,
        note: statusNote
      }, { headers });
      
      toast.success('Status atualizado!');
      setStatusNote('');
      fetchComplaintDetail(selectedComplaint.id);
      fetchComplaints();
      fetchStats();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao atualizar status');
    }
  };
  
  const handleSendMessage = async () => {
    if (!messageContent.trim()) return;
    
    setSendingMessage(true);
    try {
      await axios.post(`${API}/api/ouvidoria/complaints/${selectedComplaint.id}/message`, {
        content: messageContent,
        is_internal: isInternalNote
      }, { headers });
      
      toast.success(isInternalNote ? 'Nota interna adicionada!' : 'Resposta enviada!');
      setMessageContent('');
      setIsInternalNote(false);
      fetchComplaintDetail(selectedComplaint.id);
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao enviar mensagem');
    } finally {
      setSendingMessage(false);
    }
  };
  
  const filteredComplaints = complaints.filter(c => {
    if (filters.search) {
      const search = filters.search.toLowerCase();
      return c.protocol.toLowerCase().includes(search) || 
             c.sector.toLowerCase().includes(search);
    }
    return true;
  });
  
  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Shield className="h-7 w-7 text-red-400" />
              Painel da Ouvidoria
            </h1>
            <p className="text-slate-400 mt-1">Gerenciamento de denúncias</p>
          </div>
          <TutorialButton dashboardType="ouvidoria" variant="default" />
        </div>
        
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p className="text-sm text-slate-400">Total</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4 border border-blue-500/30">
              <p className="text-sm text-blue-400">Recebidas</p>
              <p className="text-2xl font-bold text-blue-400">{stats.by_status?.recebida || 0}</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4 border border-yellow-500/30">
              <p className="text-sm text-yellow-400">Em Análise</p>
              <p className="text-2xl font-bold text-yellow-400">{stats.by_status?.em_analise || 0}</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4 border border-purple-500/30">
              <p className="text-sm text-purple-400">Em Apuração</p>
              <p className="text-2xl font-bold text-purple-400">{stats.by_status?.em_apuracao || 0}</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4 border border-green-500/30">
              <p className="text-sm text-green-400">Concluídas</p>
              <p className="text-2xl font-bold text-green-400">{stats.by_status?.concluida || 0}</p>
            </div>
          </div>
        )}
        
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Complaints List */}
          <div className="lg:col-span-1">
            {/* Filters */}
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="h-4 w-4 text-slate-400" />
                <span className="text-sm text-slate-400">Filtros</span>
              </div>
              <div className="space-y-3">
                <Input
                  placeholder="Buscar protocolo ou setor..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white text-sm"
                />
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                  className="w-full bg-slate-700 border border-slate-600 text-white text-sm rounded-md px-3 py-2"
                >
                  <option value="">Todos os status</option>
                  {STATUS_OPTIONS.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <select
                  value={filters.urgency}
                  onChange={(e) => setFilters({...filters, urgency: e.target.value})}
                  className="w-full bg-slate-700 border border-slate-600 text-white text-sm rounded-md px-3 py-2"
                >
                  <option value="">Todas as urgências</option>
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                </select>
              </div>
            </div>
            
            {/* List */}
            <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
              <div className="p-4 border-b border-slate-700">
                <h3 className="text-sm font-medium text-white">
                  Denúncias ({filteredComplaints.length})
                </h3>
              </div>
              
              {loading ? (
                <div className="p-8 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400 mx-auto" />
                </div>
              ) : filteredComplaints.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  Nenhuma denúncia encontrada
                </div>
              ) : (
                <div className="divide-y divide-slate-700 max-h-[600px] overflow-y-auto">
                  {filteredComplaints.map(c => (
                    <button
                      key={c.id}
                      onClick={() => fetchComplaintDetail(c.id)}
                      className={`w-full p-4 text-left hover:bg-slate-700/50 transition-colors ${
                        selectedComplaint?.id === c.id ? 'bg-slate-700/50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <span className="font-mono text-sm text-white">{c.protocol}</span>
                        {c.has_unread_supplements && (
                          <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-0.5 text-xs rounded-full border ${STATUS_COLORS[c.status]}`}>
                          {c.status_label}
                        </span>
                        <span className={`px-2 py-0.5 text-xs rounded-full ${URGENCY_COLORS[c.urgency]}`}>
                          {c.urgency}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{c.category_label}</p>
                      <p className="text-xs text-slate-500 mt-1">{c.sector}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Detail View */}
          <div className="lg:col-span-2">
            {detailLoading ? (
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400 mx-auto" />
              </div>
            ) : selectedComplaint ? (
              <div className="space-y-4">
                {/* Header */}
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-mono font-bold text-white">{selectedComplaint.protocol}</h2>
                      <p className="text-sm text-slate-400 mt-1">
                        Registrada em {new Date(selectedComplaint.created_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedComplaint(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  
                  <div className="grid md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-slate-400">Tipo</p>
                      <p className="text-white capitalize flex items-center gap-2">
                        {selectedComplaint.complaint_type === 'anonimo' ? (
                          <><Lock className="h-4 w-4 text-red-400" /> Anônima</>
                        ) : (
                          <><User className="h-4 w-4 text-blue-400" /> Identificada</>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Categoria</p>
                      <p className="text-white">{selectedComplaint.category_label}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Urgência</p>
                      <span className={`px-2 py-1 text-sm rounded-full ${URGENCY_COLORS[selectedComplaint.urgency]}`}>
                        {selectedComplaint.urgency}
                      </span>
                    </div>
                  </div>
                  
                  {selectedComplaint.complaint_type === 'identificado' && selectedComplaint.name && (
                    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-4">
                      <h4 className="text-sm font-medium text-blue-400 mb-2">Dados do Denunciante</h4>
                      <div className="grid md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-slate-400">Nome</p>
                          <p className="text-white">{selectedComplaint.name}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">E-mail</p>
                          <p className="text-white">{selectedComplaint.email}</p>
                        </div>
                        {selectedComplaint.phone && (
                          <div>
                            <p className="text-slate-400">Telefone</p>
                            <p className="text-white">{selectedComplaint.phone}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  <div className="mb-4">
                    <p className="text-xs text-slate-400 mb-1">Setor/Local</p>
                    <p className="text-white">{selectedComplaint.sector}</p>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-xs text-slate-400 mb-1">Descrição</p>
                    <div className="bg-slate-900/50 rounded-lg p-4 text-slate-300 whitespace-pre-wrap">
                      {selectedComplaint.description}
                    </div>
                  </div>
                  
                  {selectedComplaint.involved_parties && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Pessoas Envolvidas</p>
                      <p className="text-slate-300">{selectedComplaint.involved_parties}</p>
                    </div>
                  )}
                </div>
                
                {/* Status Update */}
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                  <h3 className="text-sm font-medium text-white mb-4">Alterar Status</h3>
                  <div className="flex gap-3">
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="flex-1 bg-slate-700 border border-slate-600 text-white rounded-md px-3 py-2"
                    >
                      {STATUS_OPTIONS.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    <Button
                      onClick={handleStatusUpdate}
                      disabled={newStatus === selectedComplaint.status}
                      className="bg-teal-600 hover:bg-teal-700"
                    >
                      Atualizar
                    </Button>
                  </div>
                  {newStatus !== selectedComplaint.status && (
                    <div className="mt-3">
                      <Input
                        placeholder="Observação sobre a mudança (opcional)"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                  )}
                </div>
                
                {/* Messages Timeline */}
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                  <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-teal-400" />
                    Linha do Tempo
                  </h3>
                  
                  {selectedComplaint.messages && selectedComplaint.messages.length > 0 ? (
                    <div className="space-y-4 mb-6 max-h-[400px] overflow-y-auto">
                      {selectedComplaint.messages.map((msg, i) => (
                        <div 
                          key={i} 
                          className={`p-4 rounded-xl ${
                            msg.is_internal 
                              ? 'bg-amber-500/10 border border-amber-500/30' 
                              : msg.sender_type === 'ouvidoria'
                                ? 'bg-teal-500/10 border border-teal-500/30'
                                : 'bg-slate-700/50 border border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-sm font-medium ${
                              msg.is_internal ? 'text-amber-400' :
                              msg.sender_type === 'ouvidoria' ? 'text-teal-400' : 'text-slate-400'
                            }`}>
                              {msg.is_internal ? '🔒 Nota Interna' : 
                               msg.sender_type === 'ouvidoria' ? 'Ouvidoria' : 'Denunciante'}
                            </span>
                            <span className="text-xs text-slate-500">
                              {new Date(msg.created_at).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <p className="text-slate-300">{msg.content}</p>
                          {msg.author_email && (
                            <p className="text-xs text-slate-500 mt-2">Por: {msg.author_email}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-sm mb-6">Nenhuma mensagem ainda</p>
                  )}
                  
                  {/* Add Message */}
                  <div className="border-t border-slate-700 pt-4">
                    <Textarea
                      value={messageContent}
                      onChange={(e) => setMessageContent(e.target.value)}
                      placeholder={isInternalNote ? 'Escreva uma nota interna (não visível ao denunciante)...' : 'Escreva uma resposta ao denunciante...'}
                      className="bg-slate-700 border-slate-600 text-white mb-3"
                      rows={3}
                    />
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isInternalNote}
                          onChange={(e) => setIsInternalNote(e.target.checked)}
                          className="rounded border-slate-600"
                        />
                        Nota interna (não visível ao denunciante)
                      </label>
                      <Button
                        onClick={handleSendMessage}
                        disabled={sendingMessage || !messageContent.trim()}
                        className={isInternalNote ? 'bg-amber-600 hover:bg-amber-700' : 'bg-teal-600 hover:bg-teal-700'}
                      >
                        {sendingMessage ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <><Send className="h-4 w-4 mr-2" /> {isInternalNote ? 'Salvar Nota' : 'Enviar Resposta'}</>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                
                {/* Audit Log */}
                {selectedComplaint.audit_log && selectedComplaint.audit_log.length > 0 && (
                  <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                    <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      Log de Auditoria
                    </h3>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {selectedComplaint.audit_log.map((log, i) => (
                        <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-slate-700/50 last:border-0">
                          <div>
                            <span className="text-slate-300">{log.action}</span>
                            {log.details && <span className="text-slate-500 ml-2">- {log.details}</span>}
                          </div>
                          <div className="text-right">
                            {log.user_email && <p className="text-xs text-slate-500">{log.user_email}</p>}
                            <p className="text-xs text-slate-600">{new Date(log.created_at).toLocaleString('pt-BR')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-12 text-center">
                <Shield className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">Selecione uma denúncia para ver os detalhes</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Login do Ouvidor */}
      <Dialog open={showLoginModal && !ouvidorAutenticado} onOpenChange={setShowLoginModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Shield className="h-5 w-5 text-teal-400" />
              Acesso Restrito - Ouvidoria
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Área exclusiva para ouvidor(a) autorizado(a) pelo RH
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-slate-300">Usuário</Label>
              <Input
                value={loginForm.usuario}
                onChange={(e) => setLoginForm({...loginForm, usuario: e.target.value})}
                placeholder="Digite seu usuário"
                className="bg-slate-900 border-slate-600 text-white"
                data-testid="ouvidor-usuario"
              />
            </div>
            <div>
              <Label className="text-slate-300">Senha</Label>
              <Input
                type="password"
                value={loginForm.senha}
                onChange={(e) => setLoginForm({...loginForm, senha: e.target.value})}
                placeholder="Digite sua senha"
                className="bg-slate-900 border-slate-600 text-white"
                onKeyDown={(e) => e.key === 'Enter' && handleLoginOuvidor()}
                data-testid="ouvidor-senha"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              onClick={handleLoginOuvidor}
              disabled={loginLoading}
              className="bg-teal-600 hover:bg-teal-700 w-full"
              data-testid="ouvidor-entrar"
            >
              {loginLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Lock className="h-4 w-4 mr-2" />}
              Entrar na Ouvidoria
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Troca de Senha (Primeira vez) */}
      <Dialog open={showTrocaSenhaModal} onOpenChange={setShowTrocaSenhaModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-400" />
              Troca de Senha Obrigatória
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Por segurança, você deve criar uma nova senha no primeiro acesso
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-slate-300">Nova Senha</Label>
              <Input
                type="password"
                value={trocaSenhaForm.nova_senha}
                onChange={(e) => setTrocaSenhaForm({...trocaSenhaForm, nova_senha: e.target.value})}
                placeholder="Mínimo 8 caracteres"
                className="bg-slate-900 border-slate-600 text-white"
              />
              <p className="text-xs text-slate-500 mt-1">
                Deve conter: maiúscula, minúscula, número e caractere especial (@$!%*?&)
              </p>
            </div>
            <div>
              <Label className="text-slate-300">Confirmar Senha</Label>
              <Input
                type="password"
                value={trocaSenhaForm.confirmar_senha}
                onChange={(e) => setTrocaSenhaForm({...trocaSenhaForm, confirmar_senha: e.target.value})}
                placeholder="Repita a nova senha"
                className="bg-slate-900 border-slate-600 text-white"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              onClick={handleTrocarSenha}
              disabled={loginLoading}
              className="bg-amber-600 hover:bg-amber-700 w-full"
            >
              {loginLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Alterar Senha e Continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Termo Jurídico */}
      <Dialog open={showTermoModal} onOpenChange={() => {}}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <ScrollText className="h-5 w-5 text-red-400" />
              Declaração Jurídica e Ética - OBRIGATÓRIA
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Leia atentamente todos os termos antes de prosseguir
            </DialogDescription>
          </DialogHeader>
          
          <div className="bg-slate-900 rounded-lg p-4 max-h-[50vh] overflow-y-auto border border-slate-700">
            <pre className="whitespace-pre-wrap text-sm text-slate-300 font-sans leading-relaxed">
              {TEXTO_JURIDICO_OUVIDOR}
            </pre>
          </div>
          
          <div className="border-t border-slate-700 pt-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={termoAceito}
                onChange={(e) => setTermoAceito(e.target.checked)}
                className="mt-1 rounded border-slate-600 bg-slate-900"
                data-testid="aceitar-termo-ouvidor"
              />
              <span className="text-sm text-slate-300">
                <strong className="text-white">Li e concordo com todos os deveres éticos e legais descritos acima.</strong>
                <br />
                <span className="text-slate-500">
                  Declaro que estou ciente das responsabilidades civis, penais e trabalhistas decorrentes do não cumprimento.
                </span>
              </span>
            </label>
          </div>
          
          <DialogFooter>
            <Button
              onClick={handleAceitarTermo}
              disabled={!termoAceito}
              className={`w-full ${termoAceito ? 'bg-teal-600 hover:bg-teal-700' : 'bg-slate-600 cursor-not-allowed'}`}
              data-testid="confirmar-termo-ouvidor"
            >
              <Shield className="h-4 w-4 mr-2" />
              Aceitar Termos e Acessar Ouvidoria
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardOuvidoria;
