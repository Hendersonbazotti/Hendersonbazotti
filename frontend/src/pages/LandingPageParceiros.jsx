import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Shield, Brain, FileText, Users, TrendingUp, Clock, CheckCircle, 
  Heart, Scale, Stethoscope, Target, Zap, Award, ArrowRight,
  Building, BarChart3, Lock, Globe, Phone, Mail, ChevronDown,
  Sparkles, Bot, FileCheck, Workflow, PieChart, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Lista completa de segmentos de empresas parceiras
const SEGMENTOS_PARCEIROS = [
  { id: 'engenheiro_sst', nome: 'Engenheiros de Segurança do Trabalho', icon: Shield },
  { id: 'empresa_sst', nome: 'Empresas de SST', icon: Building },
  { id: 'consultoria_rh', nome: 'Consultorias de RH', icon: Users },
  { id: 'advocacia_trabalhista', nome: 'Escritórios de Advocacia Trabalhista', icon: Scale },
  { id: 'corretora_seguros', nome: 'Corretoras de Seguros Empresariais', icon: Shield },
  { id: 'consultoria_iso', nome: 'Consultorias ISO', icon: Award },
  { id: 'treinamentos', nome: 'Empresas de Treinamentos Corporativos', icon: Target },
  { id: 'sindicato_empresarial', nome: 'Sindicatos Empresariais', icon: Building },
  { id: 'sindicato_comercio', nome: 'Sindicato Comércio', icon: Building },
  { id: 'sindicato_industria', nome: 'Sindicato Indústria', icon: Building },
  { id: 'sindicato_transportes', nome: 'Sindicato Transportes', icon: Building },
  { id: 'associacao_comercial', nome: 'Associações Comerciais', icon: Users },
  { id: 'cdl', nome: 'CDL - Câmara de Dirigentes Lojistas', icon: Building },
  { id: 'acic', nome: 'ACIC', icon: Building },
  { id: 'acit', nome: 'ACIT', icon: Building },
  { id: 'fenacon', nome: 'FENACON', icon: Building },
  { id: 'franqueadora', nome: 'Franqueadoras', icon: Globe },
  { id: 'consultoria_esg', nome: 'Consultorias ESG e Governança', icon: Target },
  { id: 'banco_fintech', nome: 'Bancos, Fintechs e Cooperativas PME', icon: TrendingUp },
  { id: 'representante_b2b', nome: 'Consultores Comerciais / Representantes B2B', icon: Users },
  { id: 'contabilidade', nome: 'Contabilidade / BPO', icon: FileText },
  { id: 'clinica_ocupacional', nome: 'Clínicas de Medicina Ocupacional', icon: Stethoscope },
  { id: 'clinica_psicologia', nome: 'Clínicas de Psicologia', icon: Brain },
  { id: 'telemedicina', nome: 'Empresas de Telemedicina', icon: Heart },
];

function LandingPageParceiros() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [indicadorNome, setIndicadorNome] = useState('');
  const [showSegmentos, setShowSegmentos] = useState(false);
  
  const codigoIndicador = searchParams.get('ref') || searchParams.get('rep') || '';
  
  useEffect(() => {
    // Buscar nome do indicador se houver código
    if (codigoIndicador) {
      // Por enquanto usar nome genérico, depois integrar com backend
      setIndicadorNome('Nosso Parceiro');
    }
  }, [codigoIndicador]);

  const scrollToSegmentos = () => {
    setShowSegmentos(true);
    document.getElementById('segmentos')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectSegmento = (segmentoId) => {
    navigate(`/cadastro-parceiro?segmento=${segmentoId}${codigoIndicador ? `&ref=${codigoIndicador}` : ''}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950/50 to-slate-950 opacity-50"></div>
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-6 py-20 lg:py-32">
          {/* Badge Indicador */}
          {codigoIndicador && (
            <div className="text-center mb-8">
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-6 py-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 mr-2 inline" />
                {indicadorNome} - Representante Oficial
              </Badge>
            </div>
          )}
          
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                CONSULTA MÉDICO
              </span>
              <br />
              <span className="text-white">&</span>
              <br />
              <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">
                GROUP COMPLIANCE NR-1
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-slate-300 mb-8 leading-relaxed">
              A plataforma mais completa de <span className="text-indigo-400 font-semibold">Gestão de Riscos Psicossociais</span> e 
              <span className="text-emerald-400 font-semibold"> Telemedicina Ocupacional</span> do Brasil
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Button 
                onClick={scrollToSegmentos}
                size="lg" 
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-indigo-500/25"
              >
                <Sparkles className="h-5 w-5 mr-2" />
                Descubra Sua Renda Recorrente
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </div>
            
            {/* Alert Box */}
            <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl p-6 max-w-2xl mx-auto">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Clock className="h-5 w-5 text-amber-400" />
                <span className="text-amber-400 font-bold text-lg">VAGAS LIMITADAS</span>
              </div>
              <p className="text-slate-300">
                Estamos selecionando <span className="text-white font-semibold">empresas parceiras</span> para representar nossa plataforma. 
                Ganhe <span className="text-emerald-400 font-bold">25% de comissão recorrente</span> sobre cada empresa que indicar!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-indigo-400 mb-2">8</div>
              <p className="text-slate-400">IAs de Última Geração</p>
            </div>
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-purple-400 mb-2">12</div>
              <p className="text-slate-400">Agentes Especializados</p>
            </div>
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-emerald-400 mb-2">100%</div>
              <p className="text-slate-400">Automatizado</p>
            </div>
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-amber-400 mb-2">25%</div>
              <p className="text-slate-400">Comissão Recorrente</p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefícios NR-1 */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/30 mb-4">
              COMPLIANCE NR-1
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Gestão Completa de Riscos Psicossociais
            </h2>
            <p className="text-xl text-slate-400 max-w-3xl mx-auto">
              Atenda à NR-1 com a tecnologia mais avançada do mercado
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Card 1 */}
            <Card className="bg-slate-800/50 border-slate-700 hover:border-indigo-500/50 transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="bg-indigo-500/20 p-3 rounded-xl w-fit mb-4 group-hover:bg-indigo-500/30 transition-colors">
                  <Brain className="h-8 w-8 text-indigo-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">8 IAs de Última Geração</h3>
                <p className="text-slate-400">
                  Análise profunda de respostas com inteligência artificial avançada que identifica padrões e riscos ocultos em cada setor.
                </p>
              </CardContent>
            </Card>
            
            {/* Card 2 */}
            <Card className="bg-slate-800/50 border-slate-700 hover:border-purple-500/50 transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="bg-purple-500/20 p-3 rounded-xl w-fit mb-4 group-hover:bg-purple-500/30 transition-colors">
                  <Bot className="h-8 w-8 text-purple-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">12 Agentes Especializados</h3>
                <p className="text-slate-400">
                  Agentes autônomos que analisam respostas de cada setor e elaboram o melhor plano de ação personalizado.
                </p>
              </CardContent>
            </Card>
            
            {/* Card 3 */}
            <Card className="bg-slate-800/50 border-slate-700 hover:border-emerald-500/50 transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="bg-emerald-500/20 p-3 rounded-xl w-fit mb-4 group-hover:bg-emerald-500/30 transition-colors">
                  <FileCheck className="h-8 w-8 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Documentos Automáticos</h3>
                <p className="text-slate-400">
                  Relatórios, planos de ação, atas de reunião e recomendações gerados automaticamente e personalizados para cada campanha.
                </p>
              </CardContent>
            </Card>
            
            {/* Card 4 */}
            <Card className="bg-slate-800/50 border-slate-700 hover:border-amber-500/50 transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="bg-amber-500/20 p-3 rounded-xl w-fit mb-4 group-hover:bg-amber-500/30 transition-colors">
                  <Workflow className="h-8 w-8 text-amber-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Trilha de Evidências</h3>
                <p className="text-slate-400">
                  Log completo de todas as ações: criação, assinaturas, execução e arquivamento. Auditoria 100% rastreável.
                </p>
              </CardContent>
            </Card>
            
            {/* Card 5 */}
            <Card className="bg-slate-800/50 border-slate-700 hover:border-pink-500/50 transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="bg-pink-500/20 p-3 rounded-xl w-fit mb-4 group-hover:bg-pink-500/30 transition-colors">
                  <Activity className="h-8 w-8 text-pink-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Pulso e Revalidação</h3>
                <p className="text-slate-400">
                  Monitoramento contínuo com campanhas de pulso e revalidação automática para acompanhar a evolução dos indicadores.
                </p>
              </CardContent>
            </Card>
            
            {/* Card 6 */}
            <Card className="bg-slate-800/50 border-slate-700 hover:border-cyan-500/50 transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="bg-cyan-500/20 p-3 rounded-xl w-fit mb-4 group-hover:bg-cyan-500/30 transition-colors">
                  <Zap className="h-8 w-8 text-cyan-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Execução Rápida</h3>
                <p className="text-slate-400">
                  Campanhas em minutos, não em semanas. QR Code e links diretos para colaboradores responderem pelo celular.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Benefícios Telemedicina */}
      <section className="py-20 bg-gradient-to-b from-slate-900 to-emerald-950/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 mb-4">
              TELEMEDICINA OCUPACIONAL
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Amparo Médico Completo
            </h2>
            <p className="text-xl text-slate-400 max-w-3xl mx-auto">
              Cuidado integral com a saúde dos colaboradores
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
              <Stethoscope className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Consultas Online</h3>
              <p className="text-slate-400 text-sm">Atendimento médico 24/7 via telemedicina</p>
            </Card>
            
            <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
              <Brain className="h-12 w-12 text-purple-400 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Psicologia</h3>
              <p className="text-slate-400 text-sm">Acompanhamento psicológico para colaboradores</p>
            </Card>
            
            <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
              <Heart className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Bem-Estar</h3>
              <p className="text-slate-400 text-sm">Programas de qualidade de vida</p>
            </Card>
            
            <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
              <Shield className="h-12 w-12 text-blue-400 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Prevenção</h3>
              <p className="text-slate-400 text-sm">Monitoramento preventivo de saúde</p>
            </Card>
          </div>
        </div>
      </section>

      {/* Benefícios para Parceiros */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 mb-4">
              VANTAGENS EXCLUSIVAS
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Por Que Ser Parceiro?
            </h2>
            <p className="text-xl text-slate-400 max-w-3xl mx-auto">
              Benefícios reais para você e seus clientes
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Coluna 1 */}
            <div className="space-y-6">
              <div className="flex gap-4 p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div className="bg-green-500/20 p-3 rounded-xl h-fit">
                  <TrendingUp className="h-6 w-6 text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Benefícios Fiscais</h3>
                  <p className="text-slate-400">Reduções tributárias para empresas em conformidade com a NR-1. Economia real no balanço.</p>
                </div>
              </div>
              
              <div className="flex gap-4 p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div className="bg-blue-500/20 p-3 rounded-xl h-fit">
                  <Scale className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Segurança Jurídica</h3>
                  <p className="text-slate-400">Proteção contra ações trabalhistas. Documentação completa e trilha de evidências auditável.</p>
                </div>
              </div>
              
              <div className="flex gap-4 p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div className="bg-purple-500/20 p-3 rounded-xl h-fit">
                  <Target className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Planejamento Psicológico</h3>
                  <p className="text-slate-400">Planos de ação personalizados para cada setor com base em análise de IA.</p>
                </div>
              </div>
            </div>
            
            {/* Coluna 2 */}
            <div className="space-y-6">
              <div className="flex gap-4 p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div className="bg-amber-500/20 p-3 rounded-xl h-fit">
                  <Award className="h-6 w-6 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">25% Comissão Recorrente</h3>
                  <p className="text-slate-400">Ganhe R$ 9,93 por funcionário/mês de cada empresa que indicar. Renda passiva real.</p>
                </div>
              </div>
              
              <div className="flex gap-4 p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div className="bg-indigo-500/20 p-3 rounded-xl h-fit">
                  <Zap className="h-6 w-6 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Facilidade de Execução</h3>
                  <p className="text-slate-400">Campanhas em minutos. Sem complicação. Seus clientes ficam satisfeitos rapidamente.</p>
                </div>
              </div>
              
              <div className="flex gap-4 p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div className="bg-emerald-500/20 p-3 rounded-xl h-fit">
                  <Globe className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Material de Apoio</h3>
                  <p className="text-slate-400">Landing pages, apresentações e materiais prontos para você compartilhar com clientes.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cálculo de Comissão */}
      <section className="py-20 bg-gradient-to-b from-slate-900 to-indigo-950/30">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Calcule Sua Renda Recorrente
            </h2>
            <p className="text-xl text-slate-400">
              Exemplo: Se você indicar 10 empresas com média de 50 funcionários cada
            </p>
          </div>
          
          <Card className="bg-slate-800/50 border-slate-700 p-8">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <p className="text-slate-400 mb-2">Empresas Indicadas</p>
                <p className="text-4xl font-bold text-white">10</p>
              </div>
              <div>
                <p className="text-slate-400 mb-2">Funcionários (média)</p>
                <p className="text-4xl font-bold text-white">50</p>
              </div>
              <div>
                <p className="text-slate-400 mb-2">Total Funcionários</p>
                <p className="text-4xl font-bold text-indigo-400">500</p>
              </div>
            </div>
            
            <div className="border-t border-slate-700 my-8"></div>
            
            <div className="grid md:grid-cols-2 gap-8 text-center">
              <div>
                <p className="text-slate-400 mb-2">Valor por funcionário</p>
                <p className="text-2xl font-bold text-white">R$ 39,70</p>
              </div>
              <div>
                <p className="text-slate-400 mb-2">Sua comissão (25%)</p>
                <p className="text-2xl font-bold text-emerald-400">R$ 9,93</p>
              </div>
            </div>
            
            <div className="border-t border-slate-700 my-8"></div>
            
            <div className="text-center">
              <p className="text-slate-400 mb-2">Sua Renda Mensal Recorrente</p>
              <p className="text-5xl md:text-6xl font-bold text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text">
                R$ 4.962,50
              </p>
              <p className="text-slate-400 mt-2">Todo mês, enquanto as empresas estiverem ativas</p>
            </div>
          </Card>
        </div>
      </section>

      {/* Segmentos */}
      <section id="segmentos" className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/30 mb-4">
              CADASTRE-SE AGORA
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Escolha Seu Segmento
            </h2>
            <p className="text-xl text-slate-400 max-w-3xl mx-auto">
              Selecione a categoria que melhor representa sua empresa
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {SEGMENTOS_PARCEIROS.map((seg) => {
              const Icon = seg.icon;
              return (
                <button
                  key={seg.id}
                  onClick={() => handleSelectSegmento(seg.id)}
                  className="p-4 bg-slate-800/50 border border-slate-700 rounded-xl hover:border-indigo-500 hover:bg-slate-800 transition-all duration-300 text-left group"
                >
                  <Icon className="h-6 w-6 text-indigo-400 mb-2 group-hover:text-indigo-300" />
                  <p className="text-white text-sm font-medium group-hover:text-indigo-300">{seg.nome}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-b from-indigo-950/50 to-slate-950">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
            Pronto Para Começar?
          </h2>
          <p className="text-xl text-slate-400 mb-8">
            Junte-se a centenas de parceiros que já estão ganhando comissões recorrentes
          </p>
          <Button 
            onClick={scrollToSegmentos}
            size="lg" 
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-12 py-6 text-xl rounded-xl shadow-lg shadow-indigo-500/25"
          >
            <Sparkles className="h-6 w-6 mr-2" />
            Quero Ser Parceiro
            <ArrowRight className="h-6 w-6 ml-2" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-center md:text-left">
              <p className="text-white font-bold text-lg">CONSULTA MÉDICO & GROUP COMPLIANCE NR-1</p>
              <p className="text-slate-400 text-sm">© 2026 Todos os direitos reservados</p>
            </div>
            <div className="flex gap-6">
              <a href="mailto:contato@nr1.social" className="text-slate-400 hover:text-white transition-colors">
                <Mail className="h-5 w-5" />
              </a>
              <a href="tel:+5511999999999" className="text-slate-400 hover:text-white transition-colors">
                <Phone className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPageParceiros;
