import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, Users, DollarSign, TrendingUp, CheckCircle, ArrowRight,
  Play, Star, Shield, Clock, Phone, Award, Sparkles, Heart,
  Briefcase, Target, Zap, Gift, ChevronDown, X, Calculator,
  Stethoscope, FileText, BarChart3, Lock, Handshake, MessageCircle,
  BadgePercent, Building, UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PublicNavbar from '@/components/PublicNavbar';

const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

// Tabela de preços escalonada
const PRICING_TIERS = [
  { min: 1, max: 100, price: 39.70, label: 'Até 100 colaboradores' },
  { min: 101, max: 500, price: 34.50, label: '101 a 500 colaboradores' },
  { min: 501, max: 1000, price: 29.90, label: '501 a 1.000 colaboradores' },
  { min: 1001, max: null, price: null, label: 'Acima de 1.001 colaboradores' },
];

// Constantes base
const COMMISSION_PERCENT = 25;

// Função para calcular preço baseado no número de funcionários
const getPriceForEmployees = (numEmployees) => {
  for (const tier of PRICING_TIERS) {
    if (tier.max === null && numEmployees >= tier.min) return tier.price;
    if (numEmployees >= tier.min && numEmployees <= tier.max) return tier.price;
  }
  return PRICING_TIERS[0].price;
};

function EmpresasParceirasPage() {
  const navigate = useNavigate();
  const [showVideo, setShowVideo] = useState(false);
  const [simuladorEmpresas, setSimuladorEmpresas] = useState(10);
  const [simuladorFuncionarios, setSimuladorFuncionarios] = useState(50);
  const [openFaq, setOpenFaq] = useState(null);

  // Cálculo dinâmico de comissão
  const pricePerEmployee = getPriceForEmployees(simuladorFuncionarios);
  const commissionPerEmployee = pricePerEmployee ? (pricePerEmployee * COMMISSION_PERCENT) / 100 : 0;
  const comissaoMensal = pricePerEmployee ? simuladorEmpresas * simuladorFuncionarios * commissionPerEmployee : 0;
  const comissaoAnual = comissaoMensal * 12;

  const handleCadastrar = () => {
    navigate('/parceiros/cadastro');
  };

  const openWhatsApp = () => {
    window.open('https://wa.me/5549999142474?text=Olá! Sou parceiro interessado e tenho uma empresa com mais de 1.000 colaboradores. Gostaria de falar com um gestor comercial.', '_blank');
  };

  const segmentos = [
    { icon: Briefcase, name: 'Consultorias de SST', desc: 'Amplie seu portfólio de serviços' },
    { icon: FileText, name: 'Escritórios Contábeis', desc: 'Ofereça mais valor aos seus clientes' },
    { icon: Users, name: 'Corretores de Seguros', desc: 'Complemente suas soluções' },
    { icon: Building2, name: 'Advogados Trabalhistas', desc: 'Previna processos dos seus clientes' },
    { icon: Heart, name: 'Clínicas Ocupacionais', desc: 'Integre com seus exames' },
    { icon: Target, name: 'Representantes Comerciais', desc: 'Nova linha de comissões' },
  ];

  const beneficios = [
    { icon: DollarSign, title: 'Comissão Recorrente', desc: `${COMMISSION_PERCENT}% sobre cada funcionário/mês`, highlight: true },
    { icon: TrendingUp, title: 'Renda Passiva', desc: 'Receba enquanto o cliente usar a plataforma' },
    { icon: Shield, title: 'Produto Consolidado', desc: 'Plataforma completa e confiável' },
    { icon: Award, title: 'Suporte Dedicado', desc: 'Time de sucesso para ajudar suas vendas' },
    { icon: Zap, title: 'Ativação Rápida', desc: 'Empresas começam a usar em minutos' },
    { icon: Lock, title: 'Contrato Flexível', desc: 'Sem exclusividade, sem metas obrigatórias' },
  ];

  const faqs = [
    { q: 'Quanto posso ganhar como parceiro?', a: `Você recebe ${COMMISSION_PERCENT}% de comissão recorrente sobre o valor pago por cada funcionário cadastrado. Os valores variam conforme o porte da empresa: até 100 colaboradores R$ 39,70, de 101 a 500 colaboradores R$ 34,50, e de 501 a 1.000 colaboradores R$ 29,90.` },
    { q: 'Preciso ter CNPJ para ser parceiro?', a: 'Sim, é necessário ter CNPJ ativo para receber as comissões. Aceitamos MEI, ME, EPP e demais portes.' },
    { q: 'Existe meta mínima de vendas?', a: 'Não! Você indica no seu ritmo, sem pressão. Quanto mais indicar, mais ganha.' },
    { q: 'Como recebo minhas comissões?', a: 'As comissões são pagas mensalmente via transferência bancária ou PIX, após confirmação do pagamento pela empresa indicada.' },
    { q: 'Posso acompanhar minhas indicações?', a: 'Sim! Você terá acesso a um painel completo com todas as suas indicações, status e comissões.' },
    { q: 'E para empresas com mais de 1.000 colaboradores?', a: 'Para empresas acima de 1.001 colaboradores, oferecemos condições especiais. Entre em contato com nosso gestor comercial para uma proposta personalizada.' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0e17]">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a0e17] via-[#0f1629] to-[#0a0e17]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-teal-900/20 via-transparent to-transparent" />
        
        {/* Animated gradient orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-20 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-amber-600/20 border border-amber-500/30 rounded-full px-4 py-2 mb-8">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-amber-400 text-sm font-medium">PARCEIROS OFICIAIS</span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4">
            <span className="bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 bg-clip-text text-transparent">
              NR-1 SOCIAL
            </span>
          </h1>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-8">
            <span className="text-white">Group COMPLIANCE</span>{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-rose-400 bg-clip-text text-transparent">
              PARCEIROS OFICIAIS
            </span>
          </h2>

          {/* Slogan */}
          <div className="max-w-4xl mx-auto mb-10">
            <p className="text-xl md:text-2xl lg:text-3xl text-white font-light leading-relaxed">
              "Você já tem acesso ao cliente.{' '}
              <span className="text-teal-400 font-semibold">Nós colocamos uma nova receita recorrente na sua mão.</span>"
            </p>
          </div>

          {/* CTA Button */}
          <Button 
            onClick={handleCadastrar}
            size="lg"
            className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white px-10 py-7 text-xl rounded-full shadow-lg shadow-teal-500/30 mb-12"
          >
            <Sparkles className="w-6 h-6 mr-2" />
            Quero Ser Parceiro Oficial
            <ArrowRight className="w-6 h-6 ml-2" />
          </Button>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
            {[
              { value: '25%', label: 'Comissão Recorrente' },
              { value: '100%', label: 'Renda Passiva' },
              { value: '∞', label: 'Sem limite de ganhos' },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl md:text-4xl font-bold text-teal-400">{stat.value}</p>
                <p className="text-slate-400 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <ChevronDown className="w-8 h-8 text-slate-500" />
          </div>
        </div>
      </section>

      {/* Tabela de Preços Escalonada */}
      <section className="py-20 bg-gradient-to-b from-[#0a0e17] to-[#0f1629]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-500/30 rounded-full px-4 py-2 mb-4">
              <BadgePercent className="w-4 h-4 text-teal-400" />
              <span className="text-teal-400 text-sm font-medium">PREÇOS ESCALONADOS</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Quanto Maior a Empresa, Melhor o Preço
            </h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Valores por colaborador/mês com desconto progressivo conforme o porte da empresa
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-4 mb-8">
            {PRICING_TIERS.map((tier, i) => (
              <Card 
                key={i} 
                className={`border-slate-700 transition-all hover:scale-105 ${
                  i === 0 ? 'bg-gradient-to-br from-teal-900/50 to-slate-900/50 border-teal-500/50' : 
                  i === 3 ? 'bg-gradient-to-br from-purple-900/50 to-slate-900/50 border-purple-500/50' :
                  'bg-slate-800/50'
                }`}
              >
                <CardContent className="p-6 text-center">
                  <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-4 ${
                    i === 0 ? 'bg-teal-500' : 
                    i === 3 ? 'bg-purple-500' :
                    'bg-slate-700'
                  }`}>
                    {i === 3 ? <MessageCircle className="w-6 h-6 text-white" /> : <Users className="w-6 h-6 text-white" />}
                  </div>
                  <p className="text-slate-400 text-sm mb-2">{tier.label}</p>
                  {tier.price ? (
                    <>
                      <p className="text-3xl font-bold text-white">
                        R$ {tier.price.toFixed(2).replace('.', ',')}
                      </p>
                      <p className="text-slate-500 text-xs mt-1">por colaborador/mês</p>
                      <div className="mt-3 pt-3 border-t border-slate-700">
                        <p className="text-teal-400 text-sm font-semibold">
                          Comissão: R$ {((tier.price * COMMISSION_PERCENT) / 100).toFixed(2).replace('.', ',')}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-xl font-bold text-purple-400 mb-2">
                        Condições Especiais
                      </p>
                      <Button 
                        onClick={openWhatsApp}
                        size="sm"
                        className="bg-purple-600 hover:bg-purple-700 text-white mt-2"
                      >
                        <Phone className="w-4 h-4 mr-1" />
                        Falar com Gestor
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center">
            <p className="text-slate-500 text-sm">
              * Você recebe <span className="text-teal-400 font-semibold">{COMMISSION_PERCENT}% de comissão recorrente</span> sobre todos os valores acima
            </p>
          </div>
        </div>
      </section>

      {/* Video Section */}
      <section className="py-20 bg-[#0f1629]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Conheça Nossa Plataforma
            </h2>
            <p className="text-slate-400 text-lg">
              Assista ao vídeo e entenda por que somos a escolha certa para seus clientes
            </p>
          </div>

          {!showVideo ? (
            <button
              onClick={() => setShowVideo(true)}
              className="relative group cursor-pointer mx-auto block w-full max-w-4xl"
            >
              <div 
                className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-700 group-hover:border-teal-500 transition-all shadow-2xl shadow-teal-500/10"
                style={{ paddingBottom: '56.25%' }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-teal-900/30 via-slate-800 to-purple-900/30" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-all shadow-lg shadow-teal-500/50">
                    <Play className="w-12 h-12 text-white ml-2" fill="white" />
                  </div>
                </div>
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
              />
              <button
                onClick={() => setShowVideo(false)}
                className="mt-4 text-slate-400 hover:text-white text-sm flex items-center gap-2 mx-auto"
              >
                <X className="w-4 h-4" /> Fechar vídeo
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Simulador de Ganhos */}
      <section className="py-20 bg-[#0a0e17]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              <Calculator className="w-10 h-10 inline mr-3 text-teal-400" />
              Simulador de Ganhos
            </h2>
            <p className="text-slate-400 text-lg">
              Veja quanto você pode ganhar como parceiro NR-1 SOCIAL
            </p>
          </div>

          <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border-slate-700 max-w-3xl mx-auto">
            <CardContent className="p-8">
              <div className="grid md:grid-cols-2 gap-8 mb-8">
                <div>
                  <label className="block text-slate-300 mb-2">Empresas Indicadas</label>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={simuladorEmpresas}
                    onChange={(e) => setSimuladorEmpresas(Number(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
                  />
                  <div className="flex justify-between mt-2">
                    <span className="text-slate-500 text-sm">1</span>
                    <span className="text-teal-400 font-bold text-xl">{simuladorEmpresas} empresas</span>
                    <span className="text-slate-500 text-sm">50</span>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-300 mb-2">Média de Funcionários por Empresa</label>
                  <input
                    type="range"
                    min="5"
                    max="500"
                    step="5"
                    value={simuladorFuncionarios}
                    onChange={(e) => setSimuladorFuncionarios(Number(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
                  />
                  <div className="flex justify-between mt-2">
                    <span className="text-slate-500 text-sm">5</span>
                    <span className="text-teal-400 font-bold text-xl">{simuladorFuncionarios} funcionários</span>
                    <span className="text-slate-500 text-sm">500</span>
                  </div>
                </div>
              </div>

              {/* Faixa de preço atual */}
              <div className="bg-slate-700/30 rounded-lg p-4 mb-6 text-center">
                <p className="text-slate-400 text-sm">Faixa de preço para {simuladorFuncionarios} colaboradores:</p>
                {pricePerEmployee ? (
                  <p className="text-white font-bold text-lg">
                    R$ {pricePerEmployee.toFixed(2).replace('.', ',')}/colaborador → Comissão de R$ {commissionPerEmployee.toFixed(2).replace('.', ',')}/colaborador
                  </p>
                ) : (
                  <p className="text-purple-400 font-bold text-lg">
                    Acima de 1.000 colaboradores: Consulte nosso gestor comercial
                  </p>
                )}
              </div>

              {pricePerEmployee ? (
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-6 text-center">
                    <p className="text-teal-400 text-sm mb-1">Comissão Mensal</p>
                    <p className="text-4xl font-bold text-white">
                      R$ {comissaoMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center">
                    <p className="text-emerald-400 text-sm mb-1">Comissão Anual</p>
                    <p className="text-4xl font-bold text-white">
                      R$ {comissaoAnual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <Button 
                    onClick={openWhatsApp}
                    size="lg"
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    <Phone className="w-5 h-5 mr-2" />
                    Falar com Gestor Comercial
                  </Button>
                </div>
              )}

              <p className="text-center text-slate-500 text-sm mt-6">
                Cálculo baseado em {COMMISSION_PERCENT}% de comissão sobre o valor por funcionário
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Para Quem é */}
      <section className="py-20 bg-[#0f1629]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Para Quem é o Programa de Parceiros?
            </h2>
            <p className="text-slate-400 text-lg">
              Ideal para profissionais e empresas que já atendem o mercado corporativo
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {segmentos.map((seg, i) => (
              <Card key={i} className="bg-slate-800/30 border-slate-700 hover:border-teal-500/50 transition-all group">
                <CardContent className="p-6">
                  <div className="w-14 h-14 bg-gradient-to-br from-teal-500/20 to-emerald-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <seg.icon className="w-7 h-7 text-teal-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{seg.name}</h3>
                  <p className="text-slate-400">{seg.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefícios */}
      <section className="py-20 bg-[#0a0e17]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Por Que Ser Nosso Parceiro?
            </h2>
            <p className="text-slate-400 text-lg">
              Vantagens exclusivas para quem faz parte do nosso programa
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {beneficios.map((ben, i) => (
              <Card 
                key={i} 
                className={`border-slate-700 transition-all ${
                  ben.highlight 
                    ? 'bg-gradient-to-br from-teal-900/50 to-emerald-900/50 border-teal-500/50' 
                    : 'bg-slate-800/30'
                }`}
              >
                <CardContent className="p-6">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                    ben.highlight 
                      ? 'bg-teal-500 shadow-lg shadow-teal-500/30' 
                      : 'bg-slate-700'
                  }`}>
                    <ben.icon className={`w-6 h-6 ${ben.highlight ? 'text-white' : 'text-teal-400'}`} />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{ben.title}</h3>
                  <p className="text-slate-400 text-sm">{ben.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* O Que Você Oferece */}
      <section className="py-20 bg-[#0f1629]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              O Que Você Oferece aos Seus Clientes
            </h2>
            <p className="text-slate-400 text-lg">
              Uma solução completa que resolve dores reais das empresas
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* NR-1 Compliance */}
            <Card className="bg-gradient-to-br from-purple-900/30 to-slate-900/50 border-purple-500/30">
              <CardContent className="p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-purple-500/20 rounded-2xl flex items-center justify-center">
                    <Shield className="w-8 h-8 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">NR-1 Compliance</h3>
                    <p className="text-purple-400">Gestão de Riscos Psicossociais</p>
                  </div>
                </div>
                <ul className="space-y-3">
                  {[
                    'Avaliações psicossociais anônimas',
                    'Relatórios profissionais automatizados',
                    'Planos de ação personalizados',
                    'Evidências para fiscalização',
                    'Dashboard de acompanhamento',
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-slate-300">
                      <CheckCircle className="w-5 h-5 text-purple-400 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Telemedicina */}
            <Card className="bg-gradient-to-br from-teal-900/30 to-slate-900/50 border-teal-500/30">
              <CardContent className="p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-teal-500/20 rounded-2xl flex items-center justify-center">
                    <Stethoscope className="w-8 h-8 text-teal-400" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">Telemedicina 24h</h3>
                    <p className="text-teal-400">Consultas Médicas Ilimitadas</p>
                  </div>
                </div>
                <ul className="space-y-3">
                  {[
                    'Médicos disponíveis 24/7',
                    'Consultas ilimitadas por funcionário',
                    'Especialidades variadas',
                    'Prescrição digital de receitas',
                    'Extensível para familiares',
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-slate-300">
                      <CheckCircle className="w-5 h-5 text-teal-400 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Depoimentos/Social Proof */}
      <section className="py-20 bg-[#0a0e17]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              O Que Dizem Nossos Parceiros
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Carlos M.', role: 'Consultor SST', text: 'Agregou muito ao meu portfólio. Meus clientes adoraram a praticidade.' },
              { name: 'Ana P.', role: 'Contadora', text: 'Comissão recorrente mudou meu negócio. Renda extra todo mês!' },
              { name: 'Roberto S.', role: 'Corretor de Seguros', text: 'Solução completa que meus clientes realmente precisavam.' },
            ].map((dep, i) => (
              <Card key={i} className="bg-slate-800/30 border-slate-700">
                <CardContent className="p-6">
                  <div className="flex gap-1 mb-4">
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} className="w-5 h-5 text-amber-400" fill="currentColor" />
                    ))}
                  </div>
                  <p className="text-slate-300 mb-4">"{dep.text}"</p>
                  <div>
                    <p className="text-white font-semibold">{dep.name}</p>
                    <p className="text-slate-500 text-sm">{dep.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-[#0f1629]">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div 
                key={i}
                className="bg-slate-800/30 border border-slate-700 rounded-xl overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left"
                >
                  <span className="text-white font-medium pr-4">{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform flex-shrink-0 ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-slate-400">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-t from-[#0a0e17] to-[#0f1629]">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-amber-600/20 border border-amber-500/30 rounded-full px-4 py-2 mb-6">
            <Gift className="w-4 h-4 text-amber-400" />
            <span className="text-amber-400 text-sm font-medium">CADASTRO GRATUITO</span>
          </div>

          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
            Comece a Ganhar{' '}
            <span className="bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
              Comissões Recorrentes
            </span>{' '}
            Hoje
          </h2>

          <p className="text-slate-400 text-lg mb-4 max-w-2xl mx-auto">
            "Você já tem acesso ao cliente. Nós colocamos uma nova receita recorrente na sua mão."
          </p>

          <p className="text-slate-500 text-base mb-8 max-w-2xl mx-auto">
            Junte-se a centenas de parceiros que já estão transformando seus negócios com a NR-1 SOCIAL. 
            Cadastro rápido, suporte dedicado e ganhos reais.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={handleCadastrar}
              size="lg"
              className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white px-10 py-6 text-lg rounded-full shadow-lg shadow-teal-500/30"
            >
              <Handshake className="w-5 h-5 mr-2" />
              Quero Ser Parceiro Oficial
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button 
              onClick={openWhatsApp}
              size="lg"
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-800 px-8 py-6 text-lg rounded-full"
            >
              <Phone className="w-5 h-5 mr-2" />
              Falar com Especialista
            </Button>
          </div>

          <p className="text-slate-500 text-sm mt-8">
            Dúvidas? Entre em contato: contato@nr1.social.br | (49) 9 9914-2474
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#050810] border-t border-slate-800 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <a 
            href="https://www.nr1.social.br" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-teal-400 hover:text-teal-300 font-medium"
          >
            www.nr1.social.br
          </a>
          <p className="text-slate-600 text-sm mt-2">
            © 2026 NR-1 SOCIAL. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default EmpresasParceirasPage;
