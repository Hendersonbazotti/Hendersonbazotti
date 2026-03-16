import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  FileText, Gift, CheckCircle, ArrowRight, Building2, 
  Users, Shield, Clock, Phone, Loader2, Mail, MessageCircle,
  Play, BarChart3, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;
const WHATSAPP_NUMBER = '5549999142474';
const EMAIL_CONTACT = 'contato@nr1.social.br';
const PDF_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/4pdna8xb_NR-1_Social_Integrated_Governance.pdf';

export default function ApresentacaoParceiro() {
  const { codigo } = useParams();
  const [searchParams] = useSearchParams();
  const parceiroCode = codigo || searchParams.get('parceiro') || searchParams.get('ref');
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [parceiroInfo, setParceiroInfo] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('apresentacao'); // 'apresentacao' ou 'pdf'
  const [sendingContact, setSendingContact] = useState(false);
  
  // Formulário de contato
  const [contactForm, setContactForm] = useState({
    nome_empresa: '',
    whatsapp: '',
    cidade: '',
    responsavel: ''
  });

  useEffect(() => {
    const fetchParceiroInfo = async () => {
      if (!parceiroCode) {
        setError('Código do parceiro não informado');
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get(`${API}/api/empresas-parceiras/apresentacao/${parceiroCode}`);
        setParceiroInfo(res.data.parceiro);
      } catch (err) {
        console.error('Erro ao carregar apresentação:', err);
        // Mesmo com erro, permite visualizar a página
        setParceiroInfo({ nome_empresa: 'Parceiro Autorizado' });
      } finally {
        setLoading(false);
      }
    };

    fetchParceiroInfo();
  }, [parceiroCode]);

  const handleCadastrar = () => {
    navigate(`/empresa/cadastro?parceiro=${parceiroCode}`);
  };

  const openWhatsApp = (message) => {
    const defaultMsg = message || 'Olá! Gostaria de agendar uma demonstração da plataforma NR-1 SOCIAL.';
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(defaultMsg)}`, '_blank');
  };

  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, '').slice(0, 11);
    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d)/, '($1) $2-$3');
    }
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;
    if (name === 'whatsapp') {
      formattedValue = formatPhone(value);
    }
    setContactForm(prev => ({ ...prev, [name]: formattedValue }));
  };

  const handleContactSubmit = async () => {
    if (!contactForm.nome_empresa || !contactForm.whatsapp || !contactForm.responsavel) {
      toast.error('Por favor, preencha todos os campos obrigatórios');
      return;
    }

    setSendingContact(true);
    try {
      // Envia para o backend ou abre WhatsApp com os dados
      const message = `Olá! Solicito uma demonstração da plataforma NR-1 SOCIAL.\n\nEmpresa: ${contactForm.nome_empresa}\nResponsável: ${contactForm.responsavel}\nWhatsApp: ${contactForm.whatsapp}\nCidade: ${contactForm.cidade || 'Não informada'}\nIndicado por: ${parceiroInfo?.nome_empresa || 'Link direto'}`;
      
      openWhatsApp(message);
      toast.success('Redirecionando para WhatsApp...');
      setContactForm({ nome_empresa: '', whatsapp: '', cidade: '', responsavel: '' });
    } catch (error) {
      toast.error('Erro ao enviar. Tente novamente.');
    } finally {
      setSendingContact(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-teal-500 mx-auto mb-4" />
          <p className="text-slate-400">Carregando apresentação...</p>
        </div>
      </div>
    );
  }

  if (error && !parceiroInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <Card className="bg-slate-800 border-slate-700 max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Ops!</h2>
            <p className="text-slate-400 mb-6">{error}</p>
            <Button onClick={() => navigate('/')} variant="outline" className="border-slate-600">
              Ir para página inicial
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="bg-slate-900/80 backdrop-blur border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">NR-1 SOCIAL</h1>
              <p className="text-xs text-slate-400">Plataforma de Gestão em Saúde</p>
            </div>
          </div>
          <Button 
            onClick={handleCadastrar}
            className="bg-teal-600 hover:bg-teal-700"
          >
            <Gift className="w-4 h-4 mr-2" />
            Cadastrar Grátis
          </Button>
        </div>
      </div>

      {/* Banner de indicação */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 py-4">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-white text-sm md:text-base flex items-center justify-center gap-2">
            <Gift className="w-5 h-5" />
            Você foi indicado por <strong>{parceiroInfo?.nome_empresa || 'um parceiro autorizado'}</strong> 
            {' '} — Cadastre-se e ganhe <strong>7 dias grátis</strong>!
          </p>
        </div>
      </div>

      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Cuide dos seus colaboradores.<br />
            <span className="text-teal-400">Proteja sua empresa.</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto">
            Plataforma inteligente, automatizada e preparada para a realidade da NR-1
          </p>
        </div>

        {/* CTA Principal */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Button 
            onClick={handleCadastrar}
            size="lg"
            className="bg-teal-600 hover:bg-teal-700 h-14 px-8 text-lg"
          >
            <Gift className="w-5 h-5 mr-2" />
            Cadastrar Minha Empresa Grátis
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-slate-800 rounded-xl p-1 flex gap-1">
            <button
              onClick={() => setActiveTab('apresentacao')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                activeTab === 'apresentacao' 
                  ? 'bg-teal-600 text-white' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Play className="w-4 h-4 inline mr-2" />
              Apresentação
            </button>
            <button
              onClick={() => setActiveTab('pdf')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                activeTab === 'pdf' 
                  ? 'bg-teal-600 text-white' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              Ver PDF Completo
            </button>
          </div>
        </div>

        {/* Conteúdo baseado na tab */}
        {activeTab === 'apresentacao' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Coluna de texto - maior */}
            <div className="lg:col-span-2 space-y-6">
              {/* Sobre a plataforma */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-6">
                  <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Shield className="w-6 h-6 text-teal-400" />
                    Sobre a Plataforma
                  </h2>
                  <div className="prose prose-invert max-w-none">
                    <p className="text-slate-300 leading-relaxed mb-4">
                      A plataforma foi desenvolvida para operar de forma ampla, integrada e automatizada, em conformidade com a NR-1, reunindo recursos que ajudam a empresa a gerar <strong className="text-teal-400">evidências fiscais, trabalhistas, administrativas e jurídicas</strong>.
                    </p>
                    <p className="text-slate-300 leading-relaxed">
                      Mais do que centralizar processos, a solução fortalece a <strong className="text-teal-400">governança, o compliance, a rastreabilidade das ações</strong> e a construção de planos de ação personalizados.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Diferenciais */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-6">
                  <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <BarChart3 className="w-6 h-6 text-teal-400" />
                    Principais Recursos
                  </h2>
                  <div className="grid md:grid-cols-2 gap-4">
                    {[
                      { icon: Shield, title: 'Conformidade NR-1', desc: 'Gestão completa de riscos psicossociais' },
                      { icon: Users, title: 'Portal do Colaborador', desc: 'Comunicação individualizada e segura' },
                      { icon: Phone, title: 'Telemedicina 24h', desc: 'Consultas médicas para sua equipe' },
                      { icon: FileText, title: 'Evidências Digitais', desc: 'Assinaturas e comprovações automáticas' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3 bg-slate-700/30 rounded-lg p-4">
                        <div className="w-10 h-10 bg-teal-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                          <item.icon className="w-5 h-5 text-teal-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white">{item.title}</p>
                          <p className="text-sm text-slate-400">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Card de Contato - Agendar Demonstração */}
              <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-teal-500/30 overflow-hidden">
                <CardContent className="pt-6">
                  <div className="text-center mb-4">
                    <div className="w-14 h-14 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                      <MessageCircle className="w-7 h-7 text-teal-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Agende uma Demonstração</h3>
                    <p className="text-slate-400 text-sm">
                      Solicite que um especialista entre em contato para uma videochamada
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-slate-300 text-sm">Nome da Empresa *</Label>
                      <Input
                        name="nome_empresa"
                        value={contactForm.nome_empresa}
                        onChange={handleContactChange}
                        placeholder="Sua empresa"
                        className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300 text-sm">Responsável *</Label>
                      <Input
                        name="responsavel"
                        value={contactForm.responsavel}
                        onChange={handleContactChange}
                        placeholder="Seu nome"
                        className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300 text-sm">WhatsApp *</Label>
                      <Input
                        name="whatsapp"
                        value={contactForm.whatsapp}
                        onChange={handleContactChange}
                        placeholder="(00) 00000-0000"
                        className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300 text-sm">Cidade</Label>
                      <Input
                        name="cidade"
                        value={contactForm.cidade}
                        onChange={handleContactChange}
                        placeholder="Sua cidade"
                        className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>

                    <Button 
                      onClick={handleContactSubmit}
                      disabled={sendingContact}
                      className="w-full bg-teal-600 hover:bg-teal-700 mt-2"
                    >
                      {sendingContact ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Solicitar Demonstração
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Contatos diretos */}
                  <div className="mt-4 pt-4 border-t border-slate-700 space-y-2">
                    <a 
                      href={`mailto:${EMAIL_CONTACT}`}
                      className="flex items-center gap-2 text-slate-400 hover:text-teal-400 text-sm transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                      {EMAIL_CONTACT}
                    </a>
                    <button 
                      onClick={() => openWhatsApp()}
                      className="flex items-center gap-2 text-slate-400 hover:text-green-400 text-sm transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      (49) 9 9914-2474
                    </button>
                  </div>
                </CardContent>
              </Card>

              {/* CTA Cadastrar */}
              <Card className="bg-gradient-to-br from-teal-600 to-emerald-600 border-0">
                <CardContent className="pt-6 text-center">
                  <Gift className="w-10 h-10 text-white mx-auto mb-3" />
                  <h3 className="text-xl font-bold text-white mb-2">7 Dias Grátis!</h3>
                  <p className="text-teal-100 text-sm mb-4">
                    Sem cartão de crédito. Cancele quando quiser.
                  </p>
                  <Button 
                    onClick={handleCadastrar}
                    className="w-full bg-white text-teal-700 hover:bg-teal-50"
                  >
                    Cadastrar Minha Empresa
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          /* Tab PDF */
          <div className="space-y-6">
            {/* PDF Viewer */}
            <Card className="bg-slate-800/50 border-slate-700 overflow-hidden">
              <CardContent className="p-0">
                <div className="bg-slate-900 p-4 border-b border-slate-700 flex items-center justify-between">
                  <h3 className="text-white font-semibold flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-400" />
                    Apresentação Completa - NR-1 SOCIAL
                  </h3>
                  <a 
                    href={PDF_URL} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-teal-400 hover:text-teal-300 text-sm flex items-center gap-1"
                  >
                    Abrir em nova aba
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
                <div className="relative" style={{ height: '70vh' }}>
                  <iframe
                    src={`${PDF_URL}#view=FitH`}
                    className="w-full h-full"
                    title="Apresentação NR-1 SOCIAL"
                    style={{ border: 'none' }}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Botões abaixo do PDF */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="bg-gradient-to-br from-teal-600 to-emerald-600 border-0">
                <CardContent className="py-6 text-center">
                  <Gift className="w-8 h-8 text-white mx-auto mb-2" />
                  <h3 className="text-lg font-bold text-white mb-2">Cadastrar Empresa Grátis</h3>
                  <p className="text-teal-100 text-sm mb-4">7 dias de teste sem compromisso</p>
                  <Button 
                    onClick={handleCadastrar}
                    className="bg-white text-teal-700 hover:bg-teal-50"
                  >
                    Começar Agora
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="py-6 text-center">
                  <MessageCircle className="w-8 h-8 text-teal-400 mx-auto mb-2" />
                  <h3 className="text-lg font-bold text-white mb-2">Falar com Especialista</h3>
                  <p className="text-slate-400 text-sm mb-4">Agende uma demonstração por videochamada</p>
                  <Button 
                    onClick={() => openWhatsApp('Olá! Vi a apresentação e gostaria de agendar uma demonstração da plataforma NR-1 SOCIAL.')}
                    variant="outline"
                    className="border-green-500 text-green-400 hover:bg-green-500/20"
                  >
                    <Phone className="w-4 h-4 mr-2" />
                    WhatsApp (49) 9 9914-2474
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Card de Contato Completo */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="py-6">
                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold text-white">Solicite uma Demonstração</h3>
                  <p className="text-slate-400">Preencha o formulário e um especialista entrará em contato</p>
                </div>
                
                <div className="max-w-2xl mx-auto grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-300">Nome da Empresa *</Label>
                    <Input
                      name="nome_empresa"
                      value={contactForm.nome_empresa}
                      onChange={handleContactChange}
                      placeholder="Sua empresa"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Responsável *</Label>
                    <Input
                      name="responsavel"
                      value={contactForm.responsavel}
                      onChange={handleContactChange}
                      placeholder="Seu nome"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">WhatsApp *</Label>
                    <Input
                      name="whatsapp"
                      value={contactForm.whatsapp}
                      onChange={handleContactChange}
                      placeholder="(00) 00000-0000"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Cidade</Label>
                    <Input
                      name="cidade"
                      value={contactForm.cidade}
                      onChange={handleContactChange}
                      placeholder="Sua cidade"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="flex justify-center mt-6">
                  <Button 
                    onClick={handleContactSubmit}
                    disabled={sendingContact}
                    className="bg-teal-600 hover:bg-teal-700 px-8"
                  >
                    {sendingContact ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Solicitar Demonstração via WhatsApp
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex justify-center gap-6 mt-6 pt-4 border-t border-slate-700">
                  <a 
                    href={`mailto:${EMAIL_CONTACT}`}
                    className="flex items-center gap-2 text-slate-400 hover:text-teal-400 transition-colors"
                  >
                    <Mail className="w-5 h-5" />
                    {EMAIL_CONTACT}
                  </a>
                  <button 
                    onClick={() => openWhatsApp()}
                    className="flex items-center gap-2 text-slate-400 hover:text-green-400 transition-colors"
                  >
                    <Phone className="w-5 h-5" />
                    (49) 9 9914-2474
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Footer fixo mobile */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-slate-700 p-4 lg:hidden">
        <Button 
          onClick={handleCadastrar}
          className="w-full bg-teal-600 hover:bg-teal-700 h-12"
        >
          <Gift className="w-5 h-5 mr-2" />
          Começar 7 Dias Grátis
          <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
