import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowRight, Play, CheckCircle, Shield, Clock, Users, Sparkles,
  Star, Phone, Mail
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PublicNavbar from '@/components/PublicNavbar';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;
const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

export default function ConviteParceiroPage() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const [parceiro, setParceiro] = useState(null);
  const [showVideo, setShowVideo] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    rastrearAcesso();
  }, [codigo]);

  const rastrearAcesso = async () => {
    try {
      const response = await axios.get(`${API}/api/parceiros-oficiais-convite/rastrear/${codigo}`);
      if (response.data.success) {
        setParceiro(response.data.parceiro);
      }
    } catch (error) {
      console.error('Erro ao rastrear:', error);
    } finally {
      setLoading(false);
    }
  };

  const beneficios = [
    { icon: Shield, title: 'NR-1 Compliance', desc: 'Gestão completa de riscos psicossociais' },
    { icon: Users, title: 'Portal do Colaborador', desc: 'Comunicação direta com funcionários' },
    { icon: Clock, title: 'Telemedicina 24h', desc: 'Consultas médicas ilimitadas' },
    { icon: CheckCircle, title: 'Evidências Digitais', desc: 'Documentação para fiscalização' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0e17]">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a0e17] via-[#0f1629] to-[#0a0e17]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-transparent to-transparent" />
        
        {/* Orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

        <div className="relative z-10 max-w-5xl mx-auto px-4 py-20 text-center">
          {/* Badge de Convite */}
          {parceiro && (
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-full px-4 py-2 mb-6">
              <Star className="w-4 h-4 text-purple-400" />
              <span className="text-purple-400 text-sm font-medium">
                Convite de {parceiro.nome}
              </span>
            </div>
          )}

          {/* Slogan Principal */}
          <div className="max-w-4xl mx-auto mb-8">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              "Você já tem acesso ao cliente.{' '}
              <span className="bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
                Nós colocamos uma nova receita recorrente na sua mão.
              </span>"
            </h1>
          </div>

          {/* Título */}
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            <span className="bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 bg-clip-text text-transparent">
              NR-1 SOCIAL
            </span>
            {' '}
            <span className="text-white">- Group COMPLIANCE</span>
          </h2>

          <p className="text-slate-400 text-lg mb-10 max-w-2xl mx-auto">
            Plataforma completa para gestão de compliance, riscos psicossociais e saúde ocupacional
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button 
              onClick={() => navigate('/empresas-parceiras')}
              size="lg"
              className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white px-8 py-6 text-lg rounded-full shadow-lg shadow-teal-500/30"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Quero Saber Mais
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button 
              onClick={() => setShowVideo(true)}
              size="lg"
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-800 px-8 py-6 text-lg rounded-full"
            >
              <Play className="w-5 h-5 mr-2" />
              Assistir Apresentação
            </Button>
          </div>
        </div>
      </section>

      {/* Vídeo Section */}
      <section className="py-16 bg-[#0f1629]">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Assista Nossa Apresentação
            </h2>
            <p className="text-slate-400">
              Descubra como a NR-1 SOCIAL pode transformar a gestão de compliance da sua empresa
            </p>
          </div>

          {!showVideo ? (
            <button
              onClick={() => setShowVideo(true)}
              className="relative group cursor-pointer mx-auto block w-full"
            >
              <div 
                className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-700 group-hover:border-purple-500 transition-all shadow-2xl"
                style={{ paddingBottom: '56.25%' }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-slate-800 to-teal-900/30" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-all shadow-lg shadow-purple-500/50">
                    <Play className="w-10 h-10 text-white ml-1" fill="white" />
                  </div>
                </div>
              </div>
            </button>
          ) : (
            <video
              controls
              autoPlay
              className="w-full rounded-2xl shadow-2xl border-2 border-slate-700"
              src={VIDEO_URL}
            />
          )}
        </div>
      </section>

      {/* Benefícios */}
      <section className="py-16 bg-[#0a0e17]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              O Que Oferecemos
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {beneficios.map((ben, i) => (
              <Card key={i} className="bg-slate-800/30 border-slate-700 hover:border-purple-500/50 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <ben.icon className="w-6 h-6 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1">{ben.title}</h3>
                      <p className="text-slate-400">{ben.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-16 bg-gradient-to-t from-[#0a0e17] to-[#0f1629]">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-6">
            Pronto para Conhecer a Plataforma?
          </h2>
          
          <Button 
            onClick={() => navigate('/empresas-parceiras')}
            size="lg"
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-10 py-6 text-lg rounded-full shadow-lg shadow-purple-500/30"
          >
            Acessar Página de Parceiros
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>

          <div className="mt-8 flex items-center justify-center gap-6 text-slate-500">
            <a 
              href="https://wa.me/5549999142474" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-teal-400 transition-colors"
            >
              <Phone className="w-4 h-4" />
              (49) 9 9914-2474
            </a>
            <a 
              href="mailto:contato@nr1.social.br"
              className="flex items-center gap-2 hover:text-teal-400 transition-colors"
            >
              <Mail className="w-4 h-4" />
              contato@nr1.social.br
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#050810] border-t border-slate-800 py-6">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-slate-600 text-sm">
            © 2026 NR-1 SOCIAL. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
