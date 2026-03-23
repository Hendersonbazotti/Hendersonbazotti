import React, { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { 
  Shield, AlertTriangle, Eye, EyeOff, FileText, Send, Loader2,
  CheckCircle2, Lock, Calendar, Upload, X, ArrowRight, MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

const CATEGORIES = [
  { value: 'assedio_moral', label: 'Assédio moral' },
  { value: 'assedio_sexual', label: 'Assédio sexual' },
  { value: 'discriminacao', label: 'Discriminação' },
  { value: 'conflito_grave', label: 'Conflito grave / risco psicossocial' },
  { value: 'conduta_antietica', label: 'Conduta antiética / fraude' },
  { value: 'seguranca_ameacas', label: 'Segurança / ameaças' },
  { value: 'outros', label: 'Outros' },
];

const URGENCY = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'media', label: 'Média' },
  { value: 'alta', label: 'Alta' },
];

const CONTACT_PREFERENCES = [
  { value: 'email', label: 'E-mail' },
  { value: 'telefone', label: 'Telefone' },
  { value: 'nao_contatar', label: 'Não contatar' },
];

function CanalDenunciasPage() {
  const { tenantId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const mode = searchParams.get('mode'); // 'anonimo' or 'identificado'
  
  // Check if we're on the tracking route
  const isTrackingRoute = location.pathname.includes('/acompanhar');
  
  const [step, setStep] = useState(isTrackingRoute ? 'track' : (mode ? 'form' : 'home'));
  const [complaintType, setComplaintType] = useState(mode || null);
  const [loading, setLoading] = useState(false);
  const [tenantInfo, setTenantInfo] = useState(null);
  const [result, setResult] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    category: '',
    sector: '',
    description: '',
    incident_date: '',
    incident_date_unknown: false,
    urgency: 'media',
    involved_parties: '',
    declaration_accepted: false,
    // Identified only
    name: '',
    email: '',
    phone: '',
    contact_preference: 'email',
  });
  
  // Tracking state
  const [trackProtocol, setTrackProtocol] = useState('');
  const [trackPassword, setTrackPassword] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [supplement, setSupplement] = useState('');
  
  // Fetch tenant info
  useEffect(() => {
    if (tenantId) {
      fetchTenantInfo();
    }
  }, [tenantId]);
  
  const fetchTenantInfo = async () => {
    try {
      const res = await axios.get(`${API}/api/complaints/tenant-info/${tenantId}`);
      setTenantInfo(res.data);
    } catch (error) {
      console.error('Error fetching tenant:', error);
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.category || !formData.sector || !formData.description) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    if (formData.description.length < 50) {
      toast.error('A descrição deve ter pelo menos 50 caracteres');
      return;
    }
    
    if (!formData.declaration_accepted) {
      toast.error('Você deve aceitar a declaração de responsabilidade');
      return;
    }
    
    if (complaintType === 'identificado' && (!formData.name || !formData.email)) {
      toast.error('Nome e e-mail são obrigatórios para denúncia identificada');
      return;
    }
    
    setLoading(true);
    try {
      const payload = {
        complaint_type: complaintType,
        category: formData.category,
        sector: formData.sector,
        description: formData.description,
        incident_date: formData.incident_date || null,
        incident_date_unknown: formData.incident_date_unknown,
        urgency: formData.urgency,
        involved_parties: formData.involved_parties || null,
        declaration_accepted: formData.declaration_accepted,
      };
      
      if (complaintType === 'identificado') {
        payload.name = formData.name;
        payload.email = formData.email;
        payload.phone = formData.phone || null;
        payload.contact_preference = formData.contact_preference;
      }
      
      const res = await axios.post(`${API}/api/complaints/create?tenant_id=${tenantId}`, payload, {
        headers: {
          'X-Session-ID': `session_${Date.now()}`,
        }
      });
      
      setResult(res.data);
      setStep('success');
      toast.success('Denúncia registrada com sucesso!');
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar denúncia');
    } finally {
      setLoading(false);
    }
  };
  
  const handleTrack = async (e) => {
    e.preventDefault();
    
    if (!trackProtocol || !trackPassword) {
      toast.error('Informe o protocolo e a senha');
      return;
    }
    
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/complaints/track`, null, {
        params: {
          protocol: trackProtocol,
          password: trackPassword
        }
      });
      setTrackResult(res.data);
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.response?.data?.detail || 'Protocolo ou senha inválidos');
    } finally {
      setLoading(false);
    }
  };
  
  const handleSupplement = async () => {
    if (!supplement.trim()) {
      toast.error('Digite a informação adicional');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/api/complaints/supplement`, 
        { content: supplement },
        { params: { protocol: trackProtocol, password: trackPassword } }
      );
      toast.success('Informação adicional enviada!');
      setSupplement('');
      // Refresh track result
      handleTrack({ preventDefault: () => {} });
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar');
    } finally {
      setLoading(false);
    }
  };
  
  // HOME VIEW
  if (step === 'home') {
    return (
      <div className="min-h-screen bg-slate-900">
        <PublicNavbar />
        
        <div className="pt-24 pb-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 mb-6">
                <Shield className="h-4 w-4 text-red-400" />
                <span className="text-sm text-red-300 font-medium">Canal Confidencial</span>
              </div>
              
              <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
                Canal de Denúncias
              </h1>
              
              {tenantInfo && (
                <p className="text-lg text-teal-400 mb-4">{tenantInfo.name}</p>
              )}
              
              <p className="text-lg text-slate-300 max-w-2xl mx-auto">
                Este canal existe para registrar situações que possam comprometer a integridade, 
                a segurança e o bem-estar no ambiente de trabalho. Você pode enviar a denúncia 
                de forma <strong className="text-white">anônima</strong> ou <strong className="text-white">identificada</strong>.
              </p>
              
              <p className="text-slate-400 mt-4 max-w-2xl mx-auto">
                Todas as informações são tratadas com confidencialidade e acessadas apenas 
                pela Ouvidoria autorizada. Use este canal com responsabilidade.
              </p>
            </div>
            
            {/* Action Cards */}
            <div className="grid md:grid-cols-2 gap-6 mb-10">
              <button
                onClick={() => { setComplaintType('anonimo'); setStep('form'); }}
                className="group bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8 text-left hover:border-red-500/50 transition-all"
              >
                <div className="w-14 h-14 bg-red-500/10 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <EyeOff className="h-7 w-7 text-red-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Denúncia Anônima</h3>
                <p className="text-slate-400 text-sm mb-4">
                  Sua identidade não será solicitada nem armazenada. Nenhum dado técnico 
                  como IP será registrado.
                </p>
                <span className="flex items-center text-red-400 text-sm font-medium group-hover:gap-2 transition-all">
                  Fazer denúncia anônima <ArrowRight className="ml-1 h-4 w-4" />
                </span>
              </button>
              
              <button
                onClick={() => { setComplaintType('identificado'); setStep('form'); }}
                className="group bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8 text-left hover:border-blue-500/50 transition-all"
              >
                <div className="w-14 h-14 bg-blue-500/10 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Eye className="h-7 w-7 text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Denúncia Identificada</h3>
                <p className="text-slate-400 text-sm mb-4">
                  Informe seus dados para que a Ouvidoria possa entrar em contato 
                  se necessário.
                </p>
                <span className="flex items-center text-blue-400 text-sm font-medium group-hover:gap-2 transition-all">
                  Fazer denúncia identificada <ArrowRight className="ml-1 h-4 w-4" />
                </span>
              </button>
            </div>
            
            {/* Track Link */}
            <div className="text-center">
              <button
                onClick={() => setStep('track')}
                className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
              >
                <FileText className="h-5 w-5" />
                Acompanhar denúncia (Protocolo + Senha)
              </button>
            </div>
            
            {/* LGPD Notice */}
            <div className="mt-12 bg-slate-800/30 rounded-xl p-6 border border-slate-700/50">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-slate-400">
                  <strong className="text-slate-300">Aviso LGPD:</strong> Os dados fornecidos serão tratados 
                  de forma confidencial, utilizados exclusivamente para apuração da denúncia e mantidos 
                  em conformidade com a Lei Geral de Proteção de Dados.
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <PublicFooter />
      </div>
    );
  }
  
  // SUCCESS VIEW
  if (step === 'success' && result) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-lg w-full">
          <div className="bg-slate-800/80 backdrop-blur border border-green-500/30 rounded-2xl p-10 text-center">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-3">Denúncia Enviada!</h2>
            <p className="text-slate-300 mb-8">
              Sua denúncia foi registrada com sucesso. Guarde as informações abaixo para acompanhamento.
            </p>
            
            <div className="bg-slate-900/50 rounded-xl p-6 mb-6 text-left">
              <div className="mb-4">
                <label className="text-sm text-slate-400">Seu Protocolo</label>
                <div className="text-2xl font-mono font-bold text-teal-400">{result.protocol}</div>
              </div>
              <div>
                <label className="text-sm text-slate-400">Senha de Acompanhamento</label>
                <div className="text-2xl font-mono font-bold text-amber-400">{result.tracking_password}</div>
              </div>
            </div>
            
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-8">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-amber-200 text-left">
                  <strong>Importante:</strong> Anote ou salve estas informações. Elas serão necessárias 
                  para acompanhar o andamento e receber respostas da Ouvidoria.
                </p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => { setStep('track'); setTrackProtocol(result.protocol); setTrackPassword(result.tracking_password); }}
                className="flex-1 bg-teal-600 hover:bg-teal-700"
              >
                Acompanhar Agora
              </Button>
              <Link to={`/canal-denuncias/${tenantId}`} className="flex-1">
                <Button variant="outline" className="w-full border-slate-600 text-white hover:bg-slate-700">
                  Voltar ao Início
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // TRACK VIEW
  if (step === 'track') {
    return (
      <div className="min-h-screen bg-slate-900">
        <PublicNavbar />
        
        <div className="pt-24 pb-20">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-white mb-2">Acompanhar Denúncia</h1>
              <p className="text-slate-400">Informe o protocolo e a senha para visualizar o status</p>
            </div>
            
            {!trackResult ? (
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
                <form onSubmit={handleTrack} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">Protocolo</Label>
                    <Input
                      value={trackProtocol}
                      onChange={(e) => setTrackProtocol(e.target.value.toUpperCase())}
                      placeholder="DL-2026-000001"
                      className="bg-slate-700 border-slate-600 text-white font-mono"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Senha de Acompanhamento</Label>
                    <Input
                      value={trackPassword}
                      onChange={(e) => setTrackPassword(e.target.value.toUpperCase())}
                      placeholder="XXXXXXXXXX"
                      className="bg-slate-700 border-slate-600 text-white font-mono"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
                    {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verificando...</> : 'Consultar'}
                  </Button>
                </form>
                
                <div className="mt-6 text-center">
                  <button
                    onClick={() => setStep('home')}
                    className="text-sm text-slate-400 hover:text-white"
                  >
                    ← Voltar ao Canal de Denúncias
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Status Card */}
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm text-slate-400">Protocolo</p>
                      <p className="text-xl font-mono font-bold text-white">{trackResult.protocol}</p>
                    </div>
                    <div className={`px-4 py-2 rounded-full text-sm font-medium ${
                      trackResult.status === 'recebida' ? 'bg-blue-500/20 text-blue-400' :
                      trackResult.status === 'em_analise' ? 'bg-yellow-500/20 text-yellow-400' :
                      trackResult.status === 'em_apuracao' ? 'bg-purple-500/20 text-purple-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>
                      {trackResult.status_label}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-400">Categoria</p>
                      <p className="text-white">{trackResult.category_label}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Urgência</p>
                      <p className="text-white capitalize">{trackResult.urgency}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Data de Registro</p>
                      <p className="text-white">{new Date(trackResult.created_at).toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                </div>
                
                {/* Messages */}
                {trackResult.messages && trackResult.messages.length > 0 && (
                  <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-teal-400" />
                      Mensagens
                    </h3>
                    <div className="space-y-4">
                      {trackResult.messages.map((msg, i) => (
                        <div key={i} className={`p-4 rounded-xl ${
                          msg.sender_type === 'ouvidoria' 
                            ? 'bg-teal-500/10 border border-teal-500/30' 
                            : 'bg-slate-700/50'
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-sm font-medium ${
                              msg.sender_type === 'ouvidoria' ? 'text-teal-400' : 'text-slate-400'
                            }`}>
                              {msg.sender_type === 'ouvidoria' ? 'Ouvidoria' : 'Você'}
                            </span>
                            <span className="text-xs text-slate-500">
                              {new Date(msg.created_at).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <p className="text-slate-300">{msg.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Add Supplement */}
                {trackResult.can_add_supplement && (
                  <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Enviar Complemento</h3>
                    <Textarea
                      value={supplement}
                      onChange={(e) => setSupplement(e.target.value)}
                      placeholder="Adicione mais informações sobre a denúncia..."
                      className="bg-slate-700 border-slate-600 text-white mb-4"
                      rows={4}
                    />
                    <Button onClick={handleSupplement} disabled={loading} className="bg-teal-600 hover:bg-teal-700">
                      {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                      Enviar Complemento
                    </Button>
                  </div>
                )}
                
                <div className="text-center">
                  <button
                    onClick={() => { setTrackResult(null); setStep('home'); }}
                    className="text-sm text-slate-400 hover:text-white"
                  >
                    ← Voltar ao Canal de Denúncias
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        
        <PublicFooter />
      </div>
    );
  }
  
  // FORM VIEW
  return (
    <div className="min-h-screen bg-slate-900">
      <PublicNavbar />
      
      <div className="pt-24 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4 ${
              complaintType === 'anonimo' 
                ? 'bg-red-500/10 border border-red-500/20' 
                : 'bg-blue-500/10 border border-blue-500/20'
            }`}>
              {complaintType === 'anonimo' ? (
                <><EyeOff className="h-4 w-4 text-red-400" /><span className="text-sm text-red-300">Denúncia Anônima</span></>
              ) : (
                <><Eye className="h-4 w-4 text-blue-400" /><span className="text-sm text-blue-300">Denúncia Identificada</span></>
              )}
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Registrar Denúncia</h1>
            {tenantInfo && (
              <p className="text-teal-400">{tenantInfo.name}</p>
            )}
          </div>
          
          {/* Form */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Identified fields */}
              {complaintType === 'identificado' && (
                <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-medium text-blue-400 mb-4">Seus Dados</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-300">Nome *</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">E-mail *</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-300">Telefone (opcional)</Label>
                      <Input
                        value={formData.phone}
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white"
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">Preferência de Contato</Label>
                      <select
                        value={formData.contact_preference}
                        onChange={(e) => setFormData({...formData, contact_preference: e.target.value})}
                        className="w-full bg-slate-700 border border-slate-600 text-white rounded-md px-3 py-2"
                      >
                        {CONTACT_PREFERENCES.map(p => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Category */}
              <div>
                <Label className="text-slate-300">Categoria *</Label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded-md px-3 py-2"
                  required
                >
                  <option value="">Selecione...</option>
                  {CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              
              {/* Sector */}
              <div>
                <Label className="text-slate-300">Setor / Local *</Label>
                <Input
                  value={formData.sector}
                  onChange={(e) => setFormData({...formData, sector: e.target.value})}
                  placeholder="Ex: Departamento Financeiro, Unidade Centro"
                  className="bg-slate-700 border-slate-600 text-white"
                  required
                />
              </div>
              
              {/* Description */}
              <div>
                <Label className="text-slate-300">Descrição Detalhada *</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Descreva a situação com o máximo de detalhes possível..."
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={6}
                  required
                />
                <p className={`text-xs mt-1 ${formData.description.length < 50 ? 'text-amber-400' : 'text-slate-500'}`}>
                  {formData.description.length} caracteres (mínimo recomendado: 120)
                </p>
              </div>
              
              {/* Date and Urgency */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-300">Data Aproximada do Ocorrido</Label>
                  <Input
                    type="date"
                    value={formData.incident_date}
                    onChange={(e) => setFormData({...formData, incident_date: e.target.value})}
                    className="bg-slate-700 border-slate-600 text-white"
                    disabled={formData.incident_date_unknown}
                  />
                  <label className="flex items-center gap-2 mt-2 text-sm text-slate-400">
                    <input
                      type="checkbox"
                      checked={formData.incident_date_unknown}
                      onChange={(e) => setFormData({...formData, incident_date_unknown: e.target.checked, incident_date: ''})}
                      className="rounded border-slate-600"
                    />
                    Não sei a data
                  </label>
                </div>
                <div>
                  <Label className="text-slate-300">Urgência *</Label>
                  <select
                    value={formData.urgency}
                    onChange={(e) => setFormData({...formData, urgency: e.target.value})}
                    className="w-full bg-slate-700 border border-slate-600 text-white rounded-md px-3 py-2"
                  >
                    {URGENCY.map(u => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* Involved parties */}
              <div>
                <Label className="text-slate-300">Pessoas Envolvidas (opcional)</Label>
                <Textarea
                  value={formData.involved_parties}
                  onChange={(e) => setFormData({...formData, involved_parties: e.target.value})}
                  placeholder="Nomes, cargos ou descrições das pessoas envolvidas..."
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={3}
                />
              </div>
              
              {/* Declaration */}
              <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.declaration_accepted}
                    onChange={(e) => setFormData({...formData, declaration_accepted: e.target.checked})}
                    className="mt-1 rounded border-slate-600"
                    required
                  />
                  <span className="text-sm text-slate-300">
                    <strong className="text-white">Declaro</strong> que estou usando este canal com responsabilidade 
                    e que as informações prestadas são verdadeiras conforme meu conhecimento.
                  </span>
                </label>
              </div>
              
              {/* Submit */}
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setStep('home'); setComplaintType(null); }}
                  className="border-slate-600 text-white hover:bg-slate-700"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1 bg-teal-600 hover:bg-teal-700" disabled={loading}>
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                  ) : (
                    <><Send className="mr-2 h-4 w-4" /> Enviar Denúncia</>
                  )}
                </Button>
              </div>
            </form>
          </div>
          
          {/* Privacy notice */}
          {complaintType === 'anonimo' && (
            <div className="mt-6 bg-red-500/5 border border-red-500/20 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-200">
                  <strong>Modo Anônimo:</strong> Nenhum dado pessoal ou técnico (como IP) será armazenado. 
                  Sua identidade permanecerá completamente protegida.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      
      <PublicFooter />
    </div>
  );
}

export default CanalDenunciasPage;
