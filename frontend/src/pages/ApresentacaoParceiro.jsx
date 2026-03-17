import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Gift, CheckCircle, ArrowRight,
  Phone, Loader2, Mail, MessageCircle, Send, Play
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
const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

// Slides do PDF (10 páginas)
const TOTAL_SLIDES = 10;

export default function ApresentacaoParceiro() {
  const { codigo } = useParams();
  const [searchParams] = useSearchParams();
  const parceiroCode = codigo || searchParams.get('parceiro') || searchParams.get('ref');
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [parceiroInfo, setParceiroInfo] = useState(null);
  const [error, setError] = useState(null);
  const [sendingContact, setSendingContact] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  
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

  // Gerar array de slides
  const slides = Array.from({ length: TOTAL_SLIDES }, (_, i) => i + 1);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1a1f2e] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-teal-500 mx-auto mb-4" />
          <p className="text-slate-400">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#1a1f2e]">
      {/* Faixa 1: Indicação */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 py-3">
        <div className="text-center px-4">
          <p className="text-white text-sm md:text-base">
            <Gift className="w-4 h-4 inline mr-2" />
            Você foi indicado por <strong>{parceiroInfo?.nome_empresa || 'Parceiro'}</strong>
            <span className="mx-2">—</span>
            Cadastre-se e ganhe <strong>7 dias grátis</strong>!
          </p>
        </div>
      </div>

      {/* Faixa 2: Título */}
      <div className="bg-[#242938] py-2 text-center border-b border-slate-700">
        <span className="text-white font-medium">Apresentação Completa - NR-1 SOCIAL</span>
      </div>

      {/* Seção do Vídeo */}
      <div className="w-full min-h-screen flex flex-col items-center justify-center bg-[#1a1f2e] py-12">
        <div className="max-w-4xl mx-auto px-4 text-center w-full">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Conheça a Plataforma
          </h2>
          <p className="text-slate-400 text-lg mb-8">
            Clique para assistir o vídeo de apresentação
          </p>
          
          {!showVideo ? (
            <button
              onClick={() => setShowVideo(true)}
              className="relative group cursor-pointer mx-auto block w-full max-w-3xl"
            >
              {/* Thumbnail/Preview com imagem de fundo */}
              <div 
                className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-700 group-hover:border-teal-500 transition-all shadow-2xl"
                style={{ paddingBottom: '56.25%' }} // 16:9 aspect ratio
              >
                {/* Background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-teal-900/50 via-slate-800 to-slate-900" />
                
                {/* Play button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-teal-500 rounded-full flex items-center justify-center group-hover:scale-110 group-hover:bg-teal-400 transition-all shadow-lg shadow-teal-500/30">
                    <Play className="w-12 h-12 text-white ml-2" fill="white" />
                  </div>
                </div>
                
                {/* Text overlay */}
                <div className="absolute bottom-6 left-6 right-6 text-left">
                  <p className="text-white font-bold text-xl">NR-1 SOCIAL: Cuidado e Risco</p>
                  <p className="text-slate-300 text-sm">Vídeo de apresentação • Clique para assistir</p>
                </div>
              </div>
            </button>
          ) : (
            <div className="w-full max-w-4xl mx-auto">
              <video
                controls
                autoPlay
                className="w-full rounded-2xl shadow-2xl border-2 border-slate-700"
                src={VIDEO_URL}
              >
                Seu navegador não suporta vídeos.
              </video>
              <button
                onClick={() => setShowVideo(false)}
                className="mt-4 text-slate-400 hover:text-white text-sm"
              >
                Fechar vídeo
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Slides do PDF - Fullscreen */}
      <div className="w-full">
        {slides.map((slideNum) => (
          <div 
            key={slideNum}
            className="w-full min-h-screen flex items-center justify-center bg-[#1a1f2e]"
          >
            <img 
              src={`${API}/api/static/pdf_slides/slide_${slideNum}.jpg`}
              alt={`Slide ${slideNum}`}
              className="w-full h-auto"
              style={{ 
                maxHeight: '100vh',
                objectFit: 'contain'
              }}
              loading={slideNum <= 2 ? 'eager' : 'lazy'}
            />
          </div>
        ))}
      </div>

      {/* Formulário de Contato */}
      <div className="bg-[#1a1f2e] py-12">
        <div className="max-w-3xl mx-auto px-4">
          
          <Card className="bg-[#242938] border-slate-700 mb-6">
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
              
              <div className="grid grid-cols-2 gap-4 max-w-xl mx-auto">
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

          {/* Botão Cadastrar */}
          <Card className="bg-gradient-to-r from-teal-600 to-emerald-600 border-0">
            <CardContent className="py-6 text-center">
              <Gift className="w-10 h-10 text-white mx-auto mb-3" />
              <h2 className="text-xl font-bold text-white mb-2">Cadastre sua Empresa Grátis</h2>
              <p className="text-teal-100 text-sm mb-4">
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
              
              <div className="mt-4 flex justify-center gap-4 text-teal-100 text-xs">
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

      {/* Rodapé */}
      <footer className="bg-[#0f1219] py-6 border-t border-slate-800">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <a 
            href="https://www.nr1.social.br" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-teal-400 hover:text-teal-300 font-medium"
          >
            www.nr1.social.br
          </a>
          <p className="text-slate-500 text-sm mt-2">
            © 2026 NR-1 SOCIAL. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
