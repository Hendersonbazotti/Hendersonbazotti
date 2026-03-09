import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Heart, ArrowLeft, Check, Clock, Phone, Video, Shield,
  Users, Star, Stethoscope, Pill, Baby, Brain, Activity,
  HeartPulse, Smartphone, Globe, CalendarCheck, BadgeCheck,
  ChevronRight, Sparkles, Zap, Award, Lock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { NR1Logo } from '@/components/NR1Logo';

// Especialidades disponíveis
const ESPECIALIDADES = [
  { icon: Stethoscope, nome: 'Clínico Geral', cor: 'bg-blue-500' },
  { icon: Baby, nome: 'Pediatria', cor: 'bg-pink-500' },
  { icon: Brain, nome: 'Psicologia', cor: 'bg-purple-500' },
  { icon: HeartPulse, nome: 'Cardiologia', cor: 'bg-red-500' },
  { icon: Activity, nome: 'Nutrição', cor: 'bg-green-500' },
  { icon: Pill, nome: 'Dermatologia', cor: 'bg-amber-500' },
];

// Benefícios principais
const BENEFICIOS = [
  {
    icon: Clock,
    titulo: 'Atendimento 24 horas',
    descricao: 'Médicos disponíveis a qualquer hora, todos os dias do ano. Emergências não esperam.',
    destaque: true
  },
  {
    icon: Video,
    titulo: 'Consultas por vídeo',
    descricao: 'Atendimento de qualidade direto do seu celular ou computador, onde você estiver.',
    destaque: false
  },
  {
    icon: Users,
    titulo: 'Para toda a família',
    descricao: 'Inclua cônjuge, filhos e dependentes no plano com desconto especial em folha.',
    destaque: true
  },
  {
    icon: Zap,
    titulo: 'Sem filas de espera',
    descricao: 'Tempo médio de espera de apenas 3 minutos. Nada de agendamentos demorados.',
    destaque: false
  },
  {
    icon: Shield,
    titulo: 'Receitas e atestados',
    descricao: 'Receba prescrições médicas e atestados válidos diretamente no seu e-mail.',
    destaque: false
  },
  {
    icon: Globe,
    titulo: 'Cobertura nacional',
    descricao: 'Atendimento em qualquer lugar do Brasil, perfeito para viagens e deslocamentos.',
    destaque: false
  },
];

// Diferenciais
const DIFERENCIAIS = [
  'Consultas ilimitadas',
  'Sem carência',
  'Desconto em folha',
  'Especialidades diversas',
  'Atendimento humanizado',
  'Histórico médico digital'
];

export default function PortalTelemedicinaBeneficiosPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [statusAdesao, setStatusAdesao] = useState(null); // null, 'pendente', 'ativo'

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    const token = localStorage.getItem('portal_token');
    
    if (!storedData || !token) {
      navigate('/portal-colaborador');
      return;
    }
    
    try {
      const data = JSON.parse(storedData);
      setColaborador(data);
      // TODO: Carregar status de adesão do backend
    } catch (e) {
      navigate('/portal-colaborador');
    }
  }, [navigate]);

  const handleIniciarAdesao = () => {
    // Navegar para o fluxo de solicitação de adesão (próximo bloco)
    navigate('/portal-colaborador/telemedicina/adesao');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 via-white to-slate-50" data-testid="telemedicina-beneficios-page">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-40 border-b border-rose-100">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/portal-colaborador/home">
                <Button variant="ghost" size="sm" className="text-slate-600 px-2">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-rose-100 rounded-lg">
                  <Heart className="w-4 h-4 text-rose-600" />
                </div>
                <h1 className="text-lg font-semibold text-slate-900">Telemedicina</h1>
              </div>
            </div>
            <NR1Logo size="sm" textColor="text-slate-900" />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 pb-32">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-rose-500 to-pink-500 p-6 sm:p-10 mb-8 shadow-xl">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
          
          <div className="relative z-10">
            <Badge className="bg-white/20 text-white border-white/30 mb-4">
              <Sparkles className="w-3 h-3 mr-1" />
              Benefício Exclusivo
            </Badge>
            
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4 leading-tight">
              Telemedicina 24h<br />
              <span className="text-rose-200">para você e sua família</span>
            </h1>
            
            <p className="text-rose-100 text-lg mb-6 max-w-xl">
              Consultas médicas ilimitadas, a qualquer hora, direto do seu celular. 
              Cuide da saúde de quem você ama com praticidade e economia.
            </p>
            
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <Clock className="w-4 h-4 text-white" />
                <span className="text-white text-sm font-medium">24h por dia</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <Video className="w-4 h-4 text-white" />
                <span className="text-white text-sm font-medium">Por vídeo</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <Users className="w-4 h-4 text-white" />
                <span className="text-white text-sm font-medium">Toda família</span>
              </div>
            </div>
          </div>
        </section>

        {/* Por que aderir */}
        <section className="mb-10">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Por que aderir à telemedicina?
            </h2>
            <p className="text-slate-600">
              Benefícios que fazem a diferença no dia a dia da sua família
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-4">
            {BENEFICIOS.map((beneficio, idx) => (
              <Card 
                key={idx} 
                className={`border-0 shadow-md hover:shadow-lg transition-shadow ${
                  beneficio.destaque ? 'bg-gradient-to-br from-rose-50 to-pink-50 ring-1 ring-rose-200' : 'bg-white'
                }`}
              >
                <CardContent className="p-5">
                  <div className="flex gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      beneficio.destaque ? 'bg-rose-500' : 'bg-slate-100'
                    }`}>
                      <beneficio.icon className={`w-6 h-6 ${beneficio.destaque ? 'text-white' : 'text-slate-600'}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-1">{beneficio.titulo}</h3>
                      <p className="text-sm text-slate-600">{beneficio.descricao}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Especialidades */}
        <section className="mb-10">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Especialidades disponíveis
            </h2>
            <p className="text-slate-600">
              Acesso a diversas especialidades médicas online
            </p>
          </div>
          
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {ESPECIALIDADES.map((esp, idx) => (
              <div 
                key={idx}
                className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow"
              >
                <div className={`w-12 h-12 ${esp.cor} rounded-xl flex items-center justify-center mb-2`}>
                  <esp.icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs font-medium text-slate-700 text-center">{esp.nome}</span>
              </div>
            ))}
          </div>
          
          <p className="text-center text-sm text-slate-500 mt-4">
            E mais de 15 outras especialidades disponíveis
          </p>
        </section>

        {/* Diferenciais */}
        <section className="mb-10">
          <Card className="bg-gradient-to-r from-slate-900 to-slate-800 border-0 overflow-hidden">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="flex-1">
                  <Badge className="bg-rose-500 text-white mb-3">
                    <Award className="w-3 h-3 mr-1" />
                    Vantagens exclusivas
                  </Badge>
                  <h3 className="text-xl font-bold text-white mb-4">
                    Tudo isso incluso no seu plano
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {DIFERENCIAIS.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-rose-500 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-sm text-slate-300">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="sm:w-48 text-center sm:text-right">
                  <div className="inline-block">
                    <p className="text-slate-400 text-sm mb-1">A partir de</p>
                    <div className="flex items-baseline justify-center sm:justify-end">
                      <span className="text-slate-400 text-lg">R$</span>
                      <span className="text-4xl font-bold text-white mx-1">29</span>
                      <span className="text-slate-400">,90</span>
                    </div>
                    <p className="text-slate-400 text-sm">por mês</p>
                    <p className="text-rose-400 text-xs mt-2">Descontado em folha</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Como funciona */}
        <section className="mb-10">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Como funciona?
            </h2>
            <p className="text-slate-600">
              Simples e rápido em apenas 3 passos
            </p>
          </div>
          
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { 
                passo: '1', 
                titulo: 'Faça sua adesão', 
                desc: 'Solicite a adesão pelo portal. É rápido e sem burocracia.',
                icon: CalendarCheck
              },
              { 
                passo: '2', 
                titulo: 'Receba seu acesso', 
                desc: 'Após aprovação, você receberá os dados de acesso por e-mail.',
                icon: BadgeCheck
              },
              { 
                passo: '3', 
                titulo: 'Comece a usar', 
                desc: 'Acesse a plataforma e consulte médicos 24h, quantas vezes precisar.',
                icon: Smartphone
              },
            ].map((item, idx) => (
              <div key={idx} className="relative">
                <div className="bg-white rounded-2xl p-6 shadow-md h-full">
                  <div className="absolute -top-3 -left-3 w-8 h-8 bg-rose-500 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg">
                    {item.passo}
                  </div>
                  <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center mb-4 mt-2">
                    <item.icon className="w-6 h-6 text-rose-600" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">{item.titulo}</h4>
                  <p className="text-sm text-slate-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Depoimento */}
        <section className="mb-8">
          <Card className="bg-rose-50 border-rose-200">
            <CardContent className="p-6">
              <div className="flex gap-4">
                <div className="w-12 h-12 bg-rose-200 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-rose-600 font-bold text-lg">M</span>
                </div>
                <div>
                  <div className="flex items-center gap-1 mb-2">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-700 italic mb-2">
                    "Minha filha ficou doente de madrugada e consegui atendimento em menos de 5 minutos. 
                    O médico passou a receita pelo app e no dia seguinte ela já estava melhor. 
                    Não sei o que faria sem a telemedicina!"
                  </p>
                  <p className="text-sm font-medium text-slate-900">Maria Silva</p>
                  <p className="text-xs text-slate-500">Colaboradora há 2 anos</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Segurança */}
        <section className="mb-8">
          <div className="flex items-center justify-center gap-6 text-center">
            <div className="flex items-center gap-2 text-slate-500">
              <Lock className="w-4 h-4" />
              <span className="text-sm">Dados protegidos</span>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <Shield className="w-4 h-4" />
              <span className="text-sm">Sigilo médico</span>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <BadgeCheck className="w-4 h-4" />
              <span className="text-sm">CRM verificado</span>
            </div>
          </div>
        </section>
      </main>

      {/* CTA Fixo */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 shadow-2xl z-50">
        <div className="max-w-4xl mx-auto">
          <Button 
            size="lg"
            className="w-full bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-semibold py-6 text-lg rounded-xl shadow-lg shadow-rose-500/30 transition-all hover:shadow-xl hover:shadow-rose-500/40"
            onClick={handleIniciarAdesao}
            data-testid="btn-iniciar-adesao"
          >
            <Heart className="w-5 h-5 mr-2" />
            Quero me cadastrar no plano de telemedicina
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
          <p className="text-center text-xs text-slate-500 mt-2">
            Adesão sujeita à aprovação. Desconto realizado diretamente em folha de pagamento.
          </p>
        </div>
      </div>
    </div>
  );
}
