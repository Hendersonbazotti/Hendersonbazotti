import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import axios from 'axios';

// Importar componentes modulares do Portal
import {
  PortalHeader,
  PortalBanner,
  PortalQuickActions,
  PortalComunicados,
  PortalCampanhas,
  PortalTelemedicina,
  PortalCertificados,
  PortalGaleria,
  PortalSidebar,
  // BLOCO 14 - NR1 Social Components
  PortalCampanhasNR1,
  PortalAvaliacoes,
  PortalNoticiasNR1,
  PortalGaleriaNR1,
  PortalSocial,
  // Avaliação NR-1 Psicossocial
  PortalAvaliacaoNR1,
  // Históricos do Colaborador
  PortalHistoricos
} from '@/components/portal';

// Hook de notificações em tempo real
import usePortalNotifications from '@/hooks/usePortalNotifications';
import { NewDocumentBanner } from '@/components/portal/NotificationComponents';

// Documentos Pendentes de Assinatura
import PortalDocumentosPendentes from '@/components/portal/PortalDocumentosPendentes';

// Mobile Navigation
import PortalMobileNav from '@/components/portal/PortalMobileNav';

// Hook para detectar mobile
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  return isMobile;
};

const API = process.env.REACT_APP_BACKEND_URL;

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
  const isMobile = useIsMobile();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNewDocsBanner, setShowNewDocsBanner] = useState(false);
  
  // Estados de dados
  const [notificacoes, setNotificacoes] = useState([]);
  const [campanhas, setCampanhas] = useState([]);
  const [familiares, setFamiliares] = useState([]);
  const [certificados, setCertificados] = useState([]);
  const [publicacoes, setPublicacoes] = useState([]);
  const [enquetes, setEnquetes] = useState([]);
  const [historicos, setHistoricos] = useState({ treinamentos: [], politicas_aceitas: [], avaliacoes: [] });
  
  // Hook de notificações em tempo real (polling a cada 30s)
  const { 
    documentosPendentes, 
    totalNotificacoes, 
    forceCheck,
    isChecking 
  } = usePortalNotifications(
    colaborador?.id, 
    colaborador?.empresa_id, 
    !!colaborador, // enabled only when logged in
    30000 // 30 seconds
  );
  
  // Estados de modais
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
      const headers = { Authorization: `Bearer ${token}` };
      
      const [notifsRes, campRes, famRes, certRes, pubRes, enquRes, histRes] = await Promise.all([
        axios.get(`${API}/api/portal-colaborador/notificacoes/${colab.id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/campanhas/${colab.empresa_id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/familiares/${colab.id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/treinamentos/gestores/colaborador/${colab.id}/certificados`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/publicacoes/${colab.empresa_id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/enquetes-ativas/${colab.empresa_id}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal/colaborador/${colab.id}/historicos`, { headers }).catch(() => ({ data: { treinamentos: [], politicas_aceitas: [], avaliacoes: [] } }))
      ]);
      
      setNotificacoes(notifsRes.data?.notificacoes || notifsRes.data || []);
      setCampanhas(campRes.data?.campanhas || campRes.data || []);
      setFamiliares(famRes.data?.familiares || famRes.data || []);
      setCertificados(certRes.data?.certificados || certRes.data || []);
      setPublicacoes(pubRes.data?.publicacoes || pubRes.data || []);
      setEnquetes(enquRes.data?.enquetes || enquRes.data || []);
      setHistoricos(histRes.data || { treinamentos: [], politicas_aceitas: [], avaliacoes: [] });
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  // ============ HANDLERS ============
  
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
          nome_completo: '', cpf: '', data_nascimento: '',
          parentesco: '', email: '', telefone: ''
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

  const handleVerPublicacao = (pub) => {
    setSelectedPublicacao(pub);
    setShowPublicacaoModal(true);
  };

  const handleAbrirEnquete = (enq) => {
    setSelectedEnquete(enq);
    setEnqueteRespostas({});
    setShowEnqueteModal(true);
  };

  const handleResponderEnquete = async () => {
    if (!selectedEnquete) return;
    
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

  const handleQuickAction = (action) => {
    if (action === 'familiares') {
      setShowFamiliarModal(true);
    }
  };

  // Verificar se cadastro está completo para telemedicina
  const verificarCadastroCompleto = () => {
    if (!colaborador) return false;
    const camposObrigatorios = [
      'nome_completo',
      'cpf',
      'celular',
      'data_nascimento',
      'cep',
      'rua',
      'numero',
      'cidade_residencia',
      'estado'
    ];
    return camposObrigatorios.every(campo => {
      const valor = colaborador[campo];
      return valor && String(valor).trim() !== '';
    });
  };

  // ============ LOADING ============
  
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-teal-600 mx-auto mb-4" />
          <p className="text-slate-600">Carregando seu portal...</p>
        </div>
      </div>
    );
  }

  // ============ MOBILE RENDER ============
  
  if (isMobile) {
    return (
      <PortalMobileNav 
        colaborador={colaborador}
        onNavigate={(path) => navigate(path)}
      />
    );
  }

  // ============ DESKTOP RENDER ============
  
  return (
    <div className="min-h-screen bg-slate-50" data-testid="portal-colaborador-home">
      {/* Header com notificações em tempo real */}
      <PortalHeader 
        colaborador={colaborador} 
        notificacoesCount={notificacoes.length}
        documentosPendentes={documentosPendentes}
        onRefreshNotifications={forceCheck}
      />

      {/* Banner flutuante de novos documentos */}
      <NewDocumentBanner
        count={showNewDocsBanner ? documentosPendentes : 0}
        onView={() => {
          setShowNewDocsBanner(false);
          navigate('/portal-colaborador/documentos');
        }}
        onDismiss={() => setShowNewDocsBanner(false)}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Banner Principal */}
        <section className="mb-6">
          <PortalBanner 
            colaborador={colaborador}
            avisos={notificacoes.filter(n => n.tipo === 'aviso')}
          />
        </section>

        {/* Quick Actions */}
        <section className="mb-8">
          <PortalQuickActions onAction={handleQuickAction} />
        </section>

        {/* DOCUMENTOS PENDENTES DE ASSINATURA - PRIORIDADE ALTA */}
        <section className="mb-6">
          <PortalDocumentosPendentes 
            colaboradorId={colaborador?.id}
            colaboradorEmail={colaborador?.email}
            colaboradorCpf={colaborador?.cpf}
          />
        </section>

        {/* Main Grid - 3 colunas */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Coluna Principal - 8 colunas */}
          <div className="lg:col-span-8 space-y-6">
            {/* AVALIAÇÃO NR-1 PSICOSSOCIAL - PRIORIDADE */}
            <PortalAvaliacaoNR1 
              colaboradorId={colaborador?.id}
              empresaId={colaborador?.empresa_id}
              setorId={colaborador?.setor}
            />

            {/* BLOCO 14: Campanhas NR1 Social */}
            <PortalCampanhasNR1 colaboradorId={colaborador?.id} />

            {/* BLOCO 14: Avaliacoes */}
            <PortalAvaliacoes colaboradorId={colaborador?.id} />

            {/* BLOCO 14: Noticias */}
            <PortalNoticiasNR1 colaboradorId={colaborador?.id} />

            {/* BLOCO 14: Galeria */}
            <PortalGaleriaNR1 
              colaboradorId={colaborador?.id} 
              empresaId={colaborador?.empresa_id}
            />

            {/* BLOCO 14: Espaco Social */}
            <PortalSocial 
              colaboradorId={colaborador?.id}
              empresaId={colaborador?.empresa_id}
              colaboradorNome={colaborador?.nome_completo}
            />
          </div>

          {/* Sidebar - 4 colunas */}
          <div className="lg:col-span-4 space-y-6">
            {/* Telemedicina */}
            <PortalTelemedicina 
              familiares={familiares}
              onCadastrarFamiliar={() => setShowFamiliarModal(true)}
              colaboradorId={colaborador?.id}
              cadastroCompleto={verificarCadastroCompleto()}
            />

            {/* Certificados */}
            <PortalCertificados certificados={certificados} />

            {/* Históricos - Treinamentos, Políticas, Avaliações */}
            <PortalHistoricos 
              treinamentos={historicos.treinamentos}
              politicasAceitas={historicos.politicas_aceitas}
              avaliacoes={historicos.avaliacoes}
              onVerCertificado={(id) => navigate(`/certificado-treinamento/${id}`)}
              onVerDocumento={(doc) => window.open(doc.documento_url, '_blank')}
            />

            {/* Sidebar com Denúncias, Sugestões e Contato */}
            <PortalSidebar 
              colaborador={colaborador}
              onDenuncia={() => setShowDenunciaModal(true)}
              onSugestao={() => setShowSugestaoModal(true)}
            />
          </div>
        </div>
      </main>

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

      {/* ============ MODAIS ============ */}
      
      {/* Modal Cadastrar Familiar */}
      <Dialog open={showFamiliarModal} onOpenChange={setShowFamiliarModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cadastrar Familiar</DialogTitle>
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
                {savingFamiliar && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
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
            <DialogTitle>Canal de Denúncias</DialogTitle>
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
              <Textarea
                value={denunciaData.descricao}
                onChange={(e) => setDenunciaData({...denunciaData, descricao: e.target.value})}
                placeholder="Descreva a situação com o máximo de detalhes possível..."
                className="h-32 resize-none"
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

      {/* Modal Ver Publicação */}
      <Dialog open={showPublicacaoModal} onOpenChange={setShowPublicacaoModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedPublicacao?.titulo}</DialogTitle>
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
          
          <DialogFooter>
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
            <DialogTitle>{selectedEnquete?.titulo}</DialogTitle>
            <DialogDescription>{selectedEnquete?.descricao}</DialogDescription>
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
            <DialogTitle>Enviar Sugestão</DialogTitle>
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
              {savingSugestao && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Enviar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
