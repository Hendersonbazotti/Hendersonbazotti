import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Gift, CheckCircle, ArrowRight,
  Phone, Loader2, Mail, MessageCircle, Send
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
  const [scrolled, setScrolled] = useState(false);
  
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

  // Detectar scroll - sumir barras imediatamente
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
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
      {/* Barras do topo - somem instantaneamente ao rolar */}
      <div 
        className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-150 ${
          scrolled ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        {/* Barra de indicação */}
        <div className="bg-gradient-to-r from-teal-600 to-emerald-600 py-2 text-center">
          <p className="text-white text-sm px-4">
            <Gift className="w-4 h-4 inline mr-1" />
            Você foi indicado por <strong>{parceiroInfo?.nome_empresa || 'Parceiro'}</strong>
            <span className="mx-2">—</span>
            Cadastre-se e ganhe <strong>7 dias grátis</strong>!
          </p>
        </div>
        
        {/* Barra do título */}
        <div className="bg-slate-800 py-2 text-center border-b border-slate-700">
          <span className="text-white font-medium text-sm">Apresentação Completa - NR-1 SOCIAL</span>
        </div>
      </div>

      {/* PDF Fullscreen - altura calculada para 10 páginas */}
      <div 
        className="w-full bg-[#1a1f2e]"
        style={{ 
          paddingTop: scrolled ? 0 : '76px' // Espaço para as barras quando visíveis
        }}
      >
        <iframe
          src={`https://docs.google.com/viewer?url=${encodeURIComponent(PDF_URL)}&embedded=true`}
          className="w-full"
          title="Apresentação NR-1 SOCIAL"
          style={{ 
            border: 'none',
            height: '100vh',
            minHeight: '100vh'
          }}
          allow="autoplay"
        />
      </div>

      {/* Seção de Contato e CTA - grudada após o PDF */}
      <div className="bg-slate-900 py-12">
        <div className="max-w-4xl mx-auto px-4">
          
          {/* Card de Contato */}
          <Card className="bg-slate-800/50 border-slate-700 mb-8">
            <CardContent className="py-8">
              <div className="text-center mb-6">
                <div className="w-14 h-14 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <MessageCircle className="w-7 h-7 text-teal-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Agende uma Demonstração</h2>
                <p className="text-slate-400 text-sm">
                  Solicite que um especialista entre em contato para uma videochamada
                </p>
              </div>
              
              <div className="max-w-xl mx-auto grid grid-cols-2 gap-4">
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
              </div>

              <div className="flex justify-center mt-6">
                <Button 
                  onClick={handleContactSubmit}
                  disabled={sendingContact}
                  className="bg-teal-600 hover:bg-teal-700 px-6"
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

              {/* Contatos */}
              <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-slate-700 text-sm">
                <a 
                  href={`mailto:${EMAIL_CONTACT}`}
                  className="flex items-center gap-1 text-slate-400 hover:text-teal-400"
                >
                  <Mail className="w-4 h-4" />
                  {EMAIL_CONTACT}
                </a>
                <button 
                  onClick={() => openWhatsApp()}
                  className="flex items-center gap-1 text-slate-400 hover:text-green-400"
                >
                  <Phone className="w-4 h-4" />
                  (49) 9 9914-2474
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Card Cadastro */}
          <Card className="bg-gradient-to-r from-teal-600 to-emerald-600 border-0">
            <CardContent className="py-8 text-center">
              <Gift className="w-10 h-10 text-white mx-auto mb-3" />
              <h2 className="text-xl font-bold text-white mb-2">Cadastre sua Empresa Grátis</h2>
              <p className="text-teal-100 text-sm mb-4 max-w-md mx-auto">
                7 dias grátis. Sem cartão de crédito. Cancele quando quiser.
              </p>
              <Button 
                onClick={handleCadastrar}
                size="lg"
                className="bg-white text-teal-700 hover:bg-teal-50 px-8"
              >
                <Gift className="w-5 h-5 mr-2" />
                Cadastrar Minha Empresa
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              
              <div className="mt-4 flex flex-wrap justify-center gap-3 text-teal-100 text-xs">
                {['Sem cartão', 'Acesso completo', 'Suporte incluso'].map((item, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    {item}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Botão flutuante */}
      <div 
        className={`fixed bottom-4 right-4 z-50 transition-all duration-200 ${
          scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
        }`}
      >
        <Button 
          onClick={handleCadastrar}
          className="bg-teal-600 hover:bg-teal-700 shadow-lg"
        >
          <Gift className="w-4 h-4 mr-2" />
          Cadastrar Grátis
        </Button>
      </div>
    </div>
  );
}
