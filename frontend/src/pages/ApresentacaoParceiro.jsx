import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  FileText, Gift, CheckCircle, ArrowRight, Building2, 
  Phone, Loader2, Mail, MessageCircle, Send, ChevronDown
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
  const [sendingContact, setSendingContact] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  
  const pdfSectionRef = useRef(null);
  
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
        setParceiroInfo({ nome_empresa: 'Parceiro Autorizado' });
      } finally {
        setLoading(false);
      }
    };

    fetchParceiroInfo();
  }, [parceiroCode]);

  // Detectar scroll para esconder header
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setHeaderVisible(scrollY < 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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

  const scrollToPdf = () => {
    pdfSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-teal-500 mx-auto mb-4" />
          <p className="text-slate-400">Carregando apresentação...</p>
        </div>
      </div>
    );
  }

  if (error && !parceiroInfo) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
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
    <div className="bg-slate-900">
      {/* Header flutuante - aparece apenas quando não rolou */}
      <div 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          headerVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        }`}
      >
        {/* Barra de indicação */}
        <div className="bg-gradient-to-r from-teal-600 to-emerald-600 py-3">
          <div className="max-w-6xl mx-auto px-4 text-center">
            <p className="text-white text-sm md:text-base">
              <Gift className="w-4 h-4 inline mr-2" />
              Você foi indicado por <strong>{parceiroInfo?.nome_empresa || 'um parceiro autorizado'}</strong>
              <span className="hidden sm:inline"> — </span>
              <span className="block sm:inline">Cadastre-se e ganhe <strong>7 dias grátis</strong>!</span>
            </p>
          </div>
        </div>
        
        {/* Barra do título */}
        <div className="bg-slate-800/95 backdrop-blur border-b border-slate-700 py-2">
          <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-400" />
              <span className="text-white font-medium">Apresentação Completa - NR-1 SOCIAL</span>
            </div>
            <div className="flex items-center gap-3">
              <a 
                href={PDF_URL} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-teal-400 hover:text-teal-300 text-sm hidden sm:flex items-center gap-1"
              >
                Abrir PDF
                <ArrowRight className="w-4 h-4" />
              </a>
              <Button 
                onClick={handleCadastrar}
                size="sm"
                className="bg-teal-600 hover:bg-teal-700"
              >
                <Gift className="w-4 h-4 mr-1" />
                Cadastrar
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Indicador de scroll */}
      <div 
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-40 transition-all duration-300 ${
          headerVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button 
          onClick={scrollToPdf}
          className="bg-slate-800/80 backdrop-blur border border-slate-600 rounded-full p-3 text-slate-400 hover:text-white hover:bg-slate-700 transition-all animate-bounce"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
      </div>

      {/* PDF Fullscreen */}
      <div ref={pdfSectionRef} className="w-full h-screen">
        <iframe
          src={`https://docs.google.com/viewer?url=${encodeURIComponent(PDF_URL)}&embedded=true`}
          className="w-full h-full"
          title="Apresentação NR-1 SOCIAL"
          style={{ border: 'none' }}
          allow="autoplay"
        />
      </div>

      {/* Seção de Contato e CTA */}
      <div className="bg-slate-900 py-16">
        <div className="max-w-4xl mx-auto px-4">
          
          {/* Card de Contato - Agendar Demonstração */}
          <Card className="bg-slate-800/50 border-slate-700 mb-8">
            <CardContent className="py-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="w-8 h-8 text-teal-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Agende uma Demonstração</h2>
                <p className="text-slate-400">
                  Solicite que um especialista entre em contato para agendar uma videochamada de demonstração da plataforma
                </p>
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
                  size="lg"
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

              {/* Contatos diretos */}
              <div className="flex justify-center gap-8 mt-6 pt-6 border-t border-slate-700">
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

          {/* Botão de Cadastro Grande */}
          <Card className="bg-gradient-to-r from-teal-600 to-emerald-600 border-0">
            <CardContent className="py-8 text-center">
              <Gift className="w-12 h-12 text-white mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Cadastre sua Empresa Grátis</h2>
              <p className="text-teal-100 mb-6 max-w-lg mx-auto">
                Experimente todas as funcionalidades da plataforma por 7 dias sem compromisso. 
                Sem cartão de crédito. Cancele quando quiser.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={handleCadastrar}
                  size="lg"
                  className="bg-white text-teal-700 hover:bg-teal-50 px-8 h-14 text-lg"
                >
                  <Gift className="w-5 h-5 mr-2" />
                  Cadastrar Minha Empresa
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
              
              <div className="mt-6 flex flex-wrap justify-center gap-4 text-teal-100 text-sm">
                {['Sem cartão de crédito', 'Acesso completo', 'Suporte incluso', 'Cancele quando quiser'].map((item, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    {item}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>

      {/* Botão flutuante de cadastro (aparece ao rolar) */}
      <div 
        className={`fixed bottom-6 right-6 z-50 transition-all duration-300 ${
          !headerVisible ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'
        }`}
      >
        <Button 
          onClick={handleCadastrar}
          size="lg"
          className="bg-teal-600 hover:bg-teal-700 shadow-lg shadow-teal-500/30 h-14 px-6"
        >
          <Gift className="w-5 h-5 mr-2" />
          Cadastrar Grátis
        </Button>
      </div>
    </div>
  );
}
