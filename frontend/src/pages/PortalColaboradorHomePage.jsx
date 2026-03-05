import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  User, LogOut, Heart, Bell, AlertTriangle, Calendar, 
  Phone, Mail, CheckCircle2, Clock, ChevronRight, 
  UserPlus, Building2, Image, MessageSquare, Shield,
  Loader2, X, Camera, Award, GraduationCap, FileText,
  BarChart3, Lightbulb, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

// Imagens de trabalhadores diversos (placeholder - usar unsplash)
const BANNER_IMAGES = [
  'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1920&h=400&fit=crop', // Equipe escritório
];

// Graus de parentesco para familiares
const PARENTESCOS = [
  'Cônjuge',
  'Companheiro(a)',
  'Filho(a)',
  'Pai',
  'Mãe',
  'Enteado(a)',
  'Dependente Legal'
];

export default function PortalColaboradorHomePage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notificacoes, setNotificacoes] = useState([]);
  const [campanhas, setCampanhas] = useState([]);
  const [familiares, setFamiliares] = useState([]);
  const [certificados, setCertificados] = useState([]);
  const [publicacoes, setPublicacoes] = useState([]);
  const [enquetes, setEnquetes] = useState([]);
  const [showFamiliarModal, setShowFamiliarModal] = useState(false);
  const [showDenunciaModal, setShowDenunciaModal] = useState(false);
  const [showPublicacaoModal, setShowPublicacaoModal] = useState(false);
  const [showEnqueteModal, setShowEnqueteModal] = useState(false);
  const [showSugestaoModal, setShowSugestaoModal] = useState(false);
  const [selectedPublicacao, setSelectedPublicacao] = useState(null);
  const [selectedEnquete, setSelectedEnquete] = useState(null);
  const [enqueteRespostas, setEnqueteRespostas] = useState({});
  const [savingFamiliar, setSavingFamiliar] = useState(false);
  const [savingSugestao, setSavingSugestao] = useState(false);
  const [sugestaoTexto, setSugestaoTexto] = useState('');
  
  // Form familiar
  const [familiarData, setFamiliarData] = useState({
    nome_completo: '',
    cpf: '',
    data_nascimento: '',
    parentesco: '',
    email: '',
    telefone: ''
  });
  
  // Form denuncia
  const [denunciaData, setDenunciaData] = useState({
    tipo: '',
    descricao: '',
    anonima: true
  });

  useEffect(() => {
    // Verificar se está logado
    const storedData = localStorage.getItem('portal_colaborador');
    const token = localStorage.getItem('portal_token');
    const mustChangePassword = localStorage.getItem('portal_must_change_password');
    
    if (!storedData || !token) {
      navigate('/portal-colaborador');
      return;
    }
    
    // Se deve trocar senha, redirecionar
    if (mustChangePassword === 'true') {
      navigate('/portal-colaborador/alterar-senha');
      return;
    }
    
    try {
      const data = JSON.parse(storedData);
      setColaborador(data);
      loadDashboardData(data, token);
    } catch (e) {
      navigate('/portal-colaborador');
    }
  }, [navigate]);

  const loadDashboardData = async (colab, token) => {
    try {
      // Carregar notificações, campanhas, familiares, certificados, publicações e enquetes
      const headers = { Authorization: `Bearer ${token}` };
      
      const [notifsRes, campRes, famRes, certRes, pubRes, enquRes] = await Promise.all([
        axios.get(`${API}/api/portal-colaborador/notificacoes/${colab.id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/campanhas/${colab.empresa_id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/familiares/${colab.id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/treinamentos/gestores/colaborador/${colab.id}/certificados`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/publicacoes/${colab.empresa_id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/enquetes-ativas/${colab.empresa_id}`, { headers }).catch(() => ({ data: [] }))
      ]);
      
      setNotificacoes(notifsRes.data || []);
      setCampanhas(campRes.data || []);
      setFamiliares(famRes.data || []);
      setCertificados(certRes.data || []);
      setPublicacoes(pubRes.data || []);
      setEnquetes(enquRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('portal_colaborador');
    localStorage.removeItem('portal_token');
    localStorage.removeItem('portal_must_change_password');
    localStorage.removeItem('portal_temp_password');
    toast.success('Logout realizado com sucesso');
    navigate('/portal-colaborador');
  };

  const handleSaveFamiliar = async (e) => {
    e.preventDefault();
    
    if (!familiarData.nome_completo || !familiarData.cpf || !familiarData.data_nascimento || 
        !familiarData.parentesco || !familiarData.email || !familiarData.telefone) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    setSavingFamiliar(true);
    try {
      const token = localStorage.getItem('portal_token');
      const response = await axios.post(
        `${API}/api/portal-colaborador/familiares`,
        {
          ...familiarData,
          colaborador_id: colaborador.id,
          empresa_id: colaborador.empresa_id
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        toast.success('Familiar cadastrado! Aguarde a aprovação do RH.');
        setShowFamiliarModal(false);
        setFamiliarData({
          nome_completo: '',
          cpf: '',
          data_nascimento: '',
          parentesco: '',
          email: '',
          telefone: ''
        });
        // Recarregar familiares
        const famRes = await axios.get(
          `${API}/api/portal-colaborador/familiares/${colaborador.id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setFamiliares(famRes.data || []);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar familiar');
    } finally {
      setSavingFamiliar(false);
    }
  };

  const handleEnviarDenuncia = async (e) => {
    e.preventDefault();
    
    if (!denunciaData.tipo || !denunciaData.descricao) {
      toast.error('Preencha o tipo e a descrição da denúncia');
      return;
    }
    
    try {
      const token = localStorage.getItem('portal_token');
      await axios.post(
        `${API}/api/portal-colaborador/denuncia`,
        {
          ...denunciaData,
          colaborador_id: denunciaData.anonima ? null : colaborador.id,
          empresa_id: colaborador.empresa_id
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Denúncia enviada com sucesso. Ela será analisada pela ouvidoria.');
      setShowDenunciaModal(false);
      setDenunciaData({ tipo: '', descricao: '', anonima: true });
    } catch (error) {
      toast.error('Erro ao enviar denúncia');
    }
  };

  // Abrir publicação completa
  const handleVerPublicacao = (pub) => {
    setSelectedPublicacao(pub);
    setShowPublicacaoModal(true);
  };

  // Abrir enquete para responder
  const handleAbrirEnquete = (enq) => {
    setSelectedEnquete(enq);
    setEnqueteRespostas({});
    setShowEnqueteModal(true);
  };

  // Responder enquete
  const handleResponderEnquete = async () => {
    if (!selectedEnquete) return;
    
    // Verificar se respondeu todas as obrigatórias
    const obrigatorias = selectedEnquete.perguntas?.filter(p => p.obrigatoria) || [];
    for (const p of obrigatorias) {
      if (!enqueteRespostas[p.id]) {
        toast.error(`Por favor, responda a pergunta: "${p.texto}"`);
        return;
      }
    }
    
    try {
      const token = localStorage.getItem('portal_token');
      await axios.post(
        `${API}/api/portal-colaborador/enquete/${selectedEnquete.id}/responder`,
        {
          respostas: enqueteRespostas,
          colaborador_id: colaborador.id,
          colaborador_nome: colaborador.nome_completo
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Obrigado por participar da enquete!');
      setShowEnqueteModal(false);
      setSelectedEnquete(null);
      // Recarregar enquetes
      const enquRes = await axios.get(
        `${API}/api/portal-colaborador/enquetes-ativas/${colaborador.empresa_id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEnquetes(enquRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar respostas');
    }
  };

  // Enviar sugestão
  const handleEnviarSugestao = async () => {
    if (!sugestaoTexto.trim()) {
      toast.error('Digite sua sugestão');
      return;
    }
    
    setSavingSugestao(true);
    try {
      const token = localStorage.getItem('portal_token');
      await axios.post(
        `${API}/api/portal-colaborador/sugestao`,
        {
          empresa_id: colaborador.empresa_id,
          colaborador_id: colaborador.id,
          colaborador_nome: colaborador.nome_completo,
          mensagem: sugestaoTexto,
          categoria: 'geral'
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Sugestão enviada com sucesso! Obrigado pela contribuição.');
      setShowSugestaoModal(false);
      setSugestaoTexto('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar sugestão');
    } finally {
      setSavingSugestao(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Link to="/empresas" className="flex items-center">
              <NR1Logo textColor="text-slate-900" />
            </Link>
            
            <div className="flex items-center gap-4">
              {/* Notificações */}
              <button className="relative p-2 text-slate-600 hover:text-slate-900">
                <Bell className="w-5 h-5" />
                {notificacoes.length > 0 && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notificacoes.length}
                  </span>
                )}
              </button>
              
              {/* User info */}
              <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-slate-900">{colaborador?.nome_completo}</p>
                  <p className="text-xs text-slate-500">{colaborador?.empresa} • {colaborador?.cidade}</p>
                </div>
                <Link to="/portal-colaborador/meu-cadastro">
                  <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center cursor-pointer hover:bg-teal-200 transition-colors" title="Meu Cadastro">
                    <User className="w-5 h-5 text-teal-600" />
                  </div>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="text-slate-500">
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Banner com imagem de trabalhadores */}
      <div className="relative h-48 md:h-64 overflow-hidden">
        <img 
          src={BANNER_IMAGES[0]}
          alt="Equipe de trabalho"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/70 to-transparent">
          <div className="max-w-7xl mx-auto px-4 h-full flex items-center">
            <div className="text-white">
              <h1 className="text-2xl md:text-3xl font-bold">
                Bem-vindo(a), {colaborador?.nome_completo?.split(' ')[0]}!
              </h1>
              <p className="text-slate-200 mt-1">
                <Building2 className="w-4 h-4 inline mr-1" />
                {colaborador?.empresa} • {colaborador?.cidade}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Notificações */}
        {notificacoes.length > 0 && (
          <div className="mb-6 space-y-2">
            {notificacoes.map((notif, idx) => (
              <Alert key={idx} className={`${notif.tipo === 'aprovado' ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
                {notif.tipo === 'aprovado' ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                ) : (
                  <Bell className="w-4 h-4 text-blue-600" />
                )}
                <AlertDescription className={notif.tipo === 'aprovado' ? 'text-green-800' : 'text-blue-800'}>
                  {notif.mensagem}
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Coluna Principal */}
          <div className="lg:col-span-2 space-y-6">
            {/* Informações do RH / Campanhas */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-600" />
                  Campanhas e Eventos do RH
                </CardTitle>
                <CardDescription>Avaliações e eventos da sua empresa</CardDescription>
              </CardHeader>
              <CardContent>
                {campanhas.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Calendar className="w-12 h-12 mx-auto mb-2 opacity-30" />
                    <p>Nenhuma campanha ativa no momento</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {campanhas.map((camp, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-teal-300 transition-colors">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-medium text-slate-900">{camp.nome}</h4>
                            <p className="text-sm text-slate-500 mt-1">{camp.descricao}</p>
                          </div>
                          <Badge variant={camp.status === 'ativa' ? 'default' : 'secondary'}>
                            {camp.status === 'ativa' ? 'Participar' : 'Em breve'}
                          </Badge>
                        </div>
                        {camp.status === 'ativa' && (
                          <Button size="sm" className="mt-3 bg-teal-600 hover:bg-teal-700">
                            Responder Avaliação
                            <ChevronRight className="w-4 h-4 ml-1" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ============ PUBLICAÇÕES / NOTÍCIAS DO RH ============ */}
            {publicacoes.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Notícias e Comunicados
                  </CardTitle>
                  <CardDescription>Fique por dentro das novidades da empresa</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {publicacoes.slice(0, 3).map((pub) => (
                      <div key={pub.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors">
                        {pub.imagem_url && (
                          <img 
                            src={pub.imagem_url} 
                            alt={pub.titulo}
                            className="w-full h-32 object-cover rounded mb-3"
                          />
                        )}
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <Badge variant="outline" className="mb-2 text-xs">
                              {pub.tipo === 'noticia' ? 'Notícia' : pub.tipo === 'comunicado' ? 'Comunicado' : pub.tipo}
                            </Badge>
                            <h4 className="font-medium text-slate-900">{pub.titulo}</h4>
                            <p className="text-sm text-slate-500 mt-1 line-clamp-2">{pub.resumo || pub.conteudo?.substring(0, 150)}</p>
                          </div>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="mt-3"
                          onClick={() => handleVerPublicacao(pub)}
                          data-testid={`btn-ver-mais-${pub.id}`}
                        >
                          Ver mais
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ============ ENQUETES ATIVAS ============ */}
            {enquetes.length > 0 && (
              <Card className="border-purple-200 bg-purple-50/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-purple-600" />
                    Enquetes Ativas
                  </CardTitle>
                  <CardDescription>Participe e ajude a melhorar nosso ambiente de trabalho</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {enquetes.map((enq) => (
                      <div key={enq.id} className="p-4 bg-white rounded-lg border border-purple-200 hover:border-purple-400 transition-colors">
                        <h4 className="font-medium text-slate-900">{enq.titulo}</h4>
                        <p className="text-sm text-slate-500 mt-1">{enq.descricao}</p>
                        <div className="flex items-center justify-between mt-3">
                          <span className="text-xs text-slate-400">
                            {enq.perguntas?.length || 0} pergunta(s)
                          </span>
                          <Button 
                            size="sm" 
                            className="bg-purple-600 hover:bg-purple-700"
                            onClick={() => handleAbrirEnquete(enq)}
                            data-testid={`btn-responder-enquete-${enq.id}`}
                          >
                            Responder
                            <ChevronRight className="w-4 h-4 ml-1" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Cadastrar Familiar - Destaque */}
            <Card className="bg-gradient-to-r from-rose-50 to-pink-50 border-rose-200">
              <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row gap-6 items-center">
                  <div className="flex-shrink-0">
                    <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center">
                      <Heart className="w-10 h-10 text-rose-500" />
                    </div>
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <h3 className="text-xl font-bold text-slate-900">
                      Cadastre seu familiar na Telemedicina
                    </h3>
                    <p className="text-slate-600 mt-2">
                      <strong>Desconto em folha</strong> • Consultas <strong>24h</strong>, <strong>7 dias por semana</strong>, <strong>ilimitadas</strong>, 
                      sem a necessidade de agendamento. Tenha um consultório médico em seu celular 24h - e seu familiar também!
                    </p>
                    <ul className="flex flex-wrap gap-4 mt-3 justify-center md:justify-start text-sm text-slate-500">
                      <li className="flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        Consultas ilimitadas
                      </li>
                      <li className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-blue-500" />
                        24 horas por dia
                      </li>
                      <li className="flex items-center gap-1">
                        <Phone className="w-4 h-4 text-purple-500" />
                        Sem agendamento
                      </li>
                    </ul>
                  </div>
                  <div className="flex-shrink-0">
                    <Button 
                      size="lg" 
                      className="bg-rose-500 hover:bg-rose-600"
                      onClick={() => setShowFamiliarModal(true)}
                      data-testid="btn-cadastrar-familiar"
                    >
                      <UserPlus className="w-5 h-5 mr-2" />
                      Cadastrar Familiar
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Galeria de Fotos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="w-5 h-5 text-teal-600" />
                  Galeria de Fotos
                </CardTitle>
                <CardDescription>Eventos e momentos da empresa</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                  {[1,2,3,4,5,6,7,8].map(i => (
                    <div key={i} className="aspect-square bg-slate-200 rounded-lg flex items-center justify-center text-slate-400">
                      <Image className="w-8 h-8" />
                    </div>
                  ))}
                </div>
                <p className="text-center text-slate-500 text-sm mt-4">
                  Em breve fotos dos eventos da empresa
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Meus Familiares */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-500" />
                  Meus Familiares
                </CardTitle>
              </CardHeader>
              <CardContent>
                {familiares.length === 0 ? (
                  <div className="text-center py-4 text-slate-500 text-sm">
                    <p>Nenhum familiar cadastrado</p>
                    <Button 
                      variant="link" 
                      className="text-teal-600 mt-2"
                      onClick={() => setShowFamiliarModal(true)}
                    >
                      Cadastrar agora
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {familiares.map((fam, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-900 text-sm">{fam.nome_completo}</p>
                            <p className="text-xs text-slate-500">{fam.parentesco}</p>
                          </div>
                          <Badge variant={fam.status === 'aprovado' ? 'default' : 'secondary'} className="text-xs">
                            {fam.status === 'aprovado' ? 'Ativo' : 'Pendente'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Meus Certificados */}
            <Card className="border-purple-200 bg-purple-50/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  Meus Certificados
                </CardTitle>
              </CardHeader>
              <CardContent>
                {certificados.length === 0 ? (
                  <div className="text-center py-4 text-slate-500 text-sm">
                    <GraduationCap className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p>Nenhum certificado emitido</p>
                    <p className="text-xs mt-1">Complete seus treinamentos para obter certificados</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {certificados.map((cert, idx) => (
                      <Link 
                        key={idx} 
                        to={`/certificado/${cert.treinamento_id}`}
                        className="block p-3 bg-white rounded-lg border border-purple-200 hover:border-purple-400 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-900 text-sm">{cert.curso}</p>
                            <p className="text-xs text-slate-500">
                              {new Date(cert.data_conclusao).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 text-purple-600">
                            <Award className="w-4 h-4" />
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Denúncias */}
            <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  Canal de Denúncias
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600 mb-4">
                  Relate situações de assédio, discriminação ou outras irregularidades de forma segura.
                </p>
                <Button 
                  variant="outline" 
                  className="w-full border-amber-300 text-amber-700 hover:bg-amber-100"
                  onClick={() => setShowDenunciaModal(true)}
                  data-testid="btn-denuncia"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Fazer Denúncia
                </Button>
                <p className="text-xs text-slate-500 mt-2 text-center">
                  Pode ser anônima
                </p>
              </CardContent>
            </Card>

            {/* Contato RH */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Contato do RH</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4" />
                  rh@{colaborador?.empresa?.toLowerCase().replace(/\s/g, '')}.com.br
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4" />
                  (49) 9 9914-2474
                </div>
              </CardContent>
            </Card>

            {/* Caixa de Sugestões */}
            <Card className="border-green-200 bg-green-50/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-green-600" />
                  Caixa de Sugestões
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600 mb-4">
                  Tem uma ideia para melhorar nosso ambiente de trabalho? Compartilhe conosco!
                </p>
                <Button 
                  variant="outline" 
                  className="w-full border-green-300 text-green-700 hover:bg-green-100"
                  onClick={() => setShowSugestaoModal(true)}
                  data-testid="btn-sugestao"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Enviar Sugestão
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Modal Cadastrar Familiar */}
      <Dialog open={showFamiliarModal} onOpenChange={setShowFamiliarModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-500" />
              Cadastrar Familiar
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do familiar para acesso à telemedicina (desconto em folha)
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSaveFamiliar} className="space-y-4">
            <div>
              <Label>Nome Completo *</Label>
              <Input
                value={familiarData.nome_completo}
                onChange={(e) => setFamiliarData({...familiarData, nome_completo: e.target.value})}
                placeholder="Maria da Silva"
                data-testid="familiar-nome"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>CPF *</Label>
                <Input
                  value={familiarData.cpf}
                  onChange={(e) => setFamiliarData({...familiarData, cpf: e.target.value})}
                  placeholder="123.456.789-00"
                  data-testid="familiar-cpf"
                />
              </div>
              <div>
                <Label>Data de Nascimento *</Label>
                <Input
                  type="date"
                  value={familiarData.data_nascimento}
                  onChange={(e) => setFamiliarData({...familiarData, data_nascimento: e.target.value})}
                  data-testid="familiar-nascimento"
                />
              </div>
            </div>
            
            <div>
              <Label>Parentesco *</Label>
              <Select 
                value={familiarData.parentesco} 
                onValueChange={(v) => setFamiliarData({...familiarData, parentesco: v})}
              >
                <SelectTrigger data-testid="familiar-parentesco">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {PARENTESCOS.map(p => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>E-mail do Familiar *</Label>
              <Input
                type="email"
                value={familiarData.email}
                onChange={(e) => setFamiliarData({...familiarData, email: e.target.value})}
                placeholder="familiar@email.com"
                data-testid="familiar-email"
              />
            </div>
            
            <div>
              <Label>Telefone/Celular *</Label>
              <Input
                value={familiarData.telefone}
                onChange={(e) => setFamiliarData({...familiarData, telefone: e.target.value})}
                placeholder="(11) 99999-8888"
                data-testid="familiar-telefone"
              />
            </div>
            
            <Alert className="bg-blue-50 border-blue-200">
              <AlertDescription className="text-blue-800 text-sm">
                Assim que o RH aprovar, o familiar receberá uma notificação. 
                Em até <strong>48h</strong>, o email cadastrado receberá o link, login e senha 
                para acessar a plataforma de telemedicina.
              </AlertDescription>
            </Alert>
            
            <div className="flex gap-3 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowFamiliarModal(false)}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="flex-1 bg-teal-600 hover:bg-teal-700"
                disabled={savingFamiliar}
                data-testid="btn-salvar-familiar"
              >
                {savingFamiliar ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Salvar e Enviar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Denúncia */}
      <Dialog open={showDenunciaModal} onOpenChange={setShowDenunciaModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Canal de Denúncias
            </DialogTitle>
            <DialogDescription>
              Sua denúncia será tratada com sigilo pela ouvidoria
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleEnviarDenuncia} className="space-y-4">
            <div>
              <Label>Tipo de Denúncia *</Label>
              <Select 
                value={denunciaData.tipo} 
                onValueChange={(v) => setDenunciaData({...denunciaData, tipo: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="assedio_moral">Assédio Moral</SelectItem>
                  <SelectItem value="assedio_sexual">Assédio Sexual</SelectItem>
                  <SelectItem value="discriminacao">Discriminação</SelectItem>
                  <SelectItem value="fraude">Fraude/Corrupção</SelectItem>
                  <SelectItem value="seguranca">Risco de Segurança</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Descrição *</Label>
              <textarea
                value={denunciaData.descricao}
                onChange={(e) => setDenunciaData({...denunciaData, descricao: e.target.value})}
                placeholder="Descreva a situação com o máximo de detalhes possível..."
                className="w-full h-32 px-3 py-2 border border-slate-200 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="anonima"
                checked={denunciaData.anonima}
                onChange={(e) => setDenunciaData({...denunciaData, anonima: e.target.checked})}
                className="rounded border-slate-300"
              />
              <Label htmlFor="anonima" className="text-sm font-normal">
                Desejo fazer esta denúncia de forma anônima
              </Label>
            </div>
            
            <div className="flex gap-3 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowDenunciaModal(false)}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="flex-1 bg-amber-600 hover:bg-amber-700"
              >
                Enviar Denúncia
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ver Publicação Completa */}
      <Dialog open={showPublicacaoModal} onOpenChange={setShowPublicacaoModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              {selectedPublicacao?.titulo}
            </DialogTitle>
          </DialogHeader>
          
          {selectedPublicacao?.imagem_url && (
            <img 
              src={selectedPublicacao.imagem_url} 
              alt={selectedPublicacao.titulo}
              className="w-full h-48 object-cover rounded-lg"
            />
          )}
          
          <div className="prose prose-sm max-w-none">
            <div className="text-slate-700 whitespace-pre-wrap">
              {selectedPublicacao?.conteudo}
            </div>
          </div>
          
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setShowPublicacaoModal(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Responder Enquete */}
      <Dialog open={showEnqueteModal} onOpenChange={setShowEnqueteModal}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              {selectedEnquete?.titulo}
            </DialogTitle>
            <DialogDescription>
              {selectedEnquete?.descricao}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {selectedEnquete?.perguntas?.map((pergunta, idx) => (
              <div key={pergunta.id} className="space-y-3">
                <Label className="text-sm font-medium">
                  {idx + 1}. {pergunta.texto}
                  {pergunta.obrigatoria && <span className="text-red-500 ml-1">*</span>}
                </Label>
                <RadioGroup
                  value={enqueteRespostas[pergunta.id] || ''}
                  onValueChange={(value) => setEnqueteRespostas({...enqueteRespostas, [pergunta.id]: value})}
                >
                  {pergunta.opcoes?.map((opcao, optIdx) => (
                    <div key={optIdx} className="flex items-center space-x-2">
                      <RadioGroupItem value={opcao} id={`${pergunta.id}-${optIdx}`} />
                      <Label htmlFor={`${pergunta.id}-${optIdx}`} className="font-normal cursor-pointer">
                        {opcao}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            ))}
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowEnqueteModal(false)}>
              Cancelar
            </Button>
            <Button 
              className="bg-purple-600 hover:bg-purple-700"
              onClick={handleResponderEnquete}
            >
              Enviar Respostas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Enviar Sugestão */}
      <Dialog open={showSugestaoModal} onOpenChange={setShowSugestaoModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-green-600" />
              Enviar Sugestão
            </DialogTitle>
            <DialogDescription>
              Compartilhe suas ideias para melhorar nosso ambiente de trabalho
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Sua sugestão *</Label>
              <Textarea
                value={sugestaoTexto}
                onChange={(e) => setSugestaoTexto(e.target.value)}
                placeholder="Descreva sua sugestão aqui..."
                className="h-32 resize-none"
                data-testid="sugestao-texto"
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowSugestaoModal(false)}>
              Cancelar
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={handleEnviarSugestao}
              disabled={savingSugestao}
              data-testid="btn-enviar-sugestao"
            >
              {savingSugestao ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
              Enviar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="bg-white border-t mt-12 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© 2026 NR-1 SOCIAL - Portal do Colaborador</p>
          <p className="mt-1">
            <Link to="/privacidade-lgpd" className="hover:text-teal-600">Privacidade</Link>
            {' • '}
            <Link to="/ajuda" className="hover:text-teal-600">Ajuda</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
