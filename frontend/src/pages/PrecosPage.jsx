import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, ArrowRight, Stethoscope, Shield,
  FileText, Users, HelpCircle, Phone, Zap, Play
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

// Componente de logos das empresas
function LogosCarousel() {
  const scrollRef = useRef(null);

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;

    let animationId;
    let scrollPos = 0;

    const animate = () => {
      scrollPos += 0.5;
      if (scrollPos >= scrollContainer.scrollWidth / 2) {
        scrollPos = 0;
      }
      scrollContainer.scrollLeft = scrollPos;
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Logos das empresas (nomes para SVG simplificados)
  const logos = [
    { name: 'Nubank', svg: 'nu' },
    { name: 'Itaú', svg: 'itau', colored: true },
    { name: 'Shell', svg: 'shell' },
    { name: 'Vivo', svg: 'vivo' },
    { name: 'Sadia', svg: 'sadia' },
    { name: 'Skol', svg: 'skol' },
    { name: 'Localiza', svg: 'localiza' },
    { name: 'Carrefour', svg: 'carrefour' },
    { name: 'BRF', svg: 'brf' },
    { name: 'Natura', svg: 'natura' },
    { name: 'Magazine Luiza', svg: 'magalu' },
    { name: 'Ambev', svg: 'ambev' },
    { name: 'Embraer', svg: 'embraer' },
    { name: 'JBS', svg: 'jbs' },
    { name: 'Suzano', svg: 'suzano' },
  ];

  return (
    <div className="bg-slate-800 py-8 -mx-4 sm:-mx-6 lg:-mx-8 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-center text-slate-500 text-sm mb-6">Empresas que confiam em soluções de conformidade</p>
      </div>
      <div 
        ref={scrollRef}
        className="flex gap-12 overflow-x-hidden whitespace-nowrap"
        style={{ scrollBehavior: 'auto' }}
      >
        {/* Duplicar logos para scroll infinito */}
        {[...logos, ...logos].map((logo, idx) => (
          <div 
            key={idx} 
            className="flex-shrink-0 flex items-center justify-center h-12 px-4"
          >
            {logo.colored ? (
              // Itaú colorido
              <div className="flex items-center justify-center bg-gradient-to-r from-blue-600 to-orange-500 rounded-lg px-3 py-1">
                <span className="text-white font-bold text-lg">itaú</span>
              </div>
            ) : (
              // Outros logos em cinza claro
              <span className="text-slate-500 font-bold text-xl tracking-wide opacity-60">{logo.name}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PrecosPage() {
  const incluso = [
    { icon: Stethoscope, texto: 'Telemedicina 24/7 (clínico geral + pediatria)' },
    { icon: Shield, texto: 'Módulo completo de Conformidade NR-1' },
    { icon: Users, texto: 'Campanhas ilimitadas de avaliação psicossocial' },
    { icon: FileText, texto: 'Dashboard em tempo real com ranking de riscos' },
    { icon: CheckCircle2, texto: 'Plano de ação automático com responsáveis' },
    { icon: FileText, texto: 'Trilha de evidências e exportação de dossiê PDF' },
  ];

  const excedentes = [
    { item: 'Colaboradores adicionais', valor: 'R$ 29,90/colaborador/mês' },
    { item: 'Familiares (opcional)', valor: 'R$ 29,90/pessoa/mês' },
    { item: 'Armazenamento extra de evidências', valor: 'Sob consulta' },
    { item: 'Export ZIP de arquivos em massa', valor: 'Sob consulta' },
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="precos-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="pt-24 pb-12 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Demo Interativo Button */}
          <div className="flex justify-center mb-6">
            <Link
              to="/credenciais-teste"
              className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-2xl shadow-lg border border-gray-200 transition-all duration-200 text-sm"
              data-testid="demo-interativo-btn"
            >
              <Play className="w-4 h-4 fill-teal-500 text-teal-500" />
              <div className="flex flex-col items-start">
                <span className="font-medium">Demonstração Interativa</span>
                <span className="text-xs text-gray-500">Já foram mais de 2.800 tours virtuais</span>
              </div>
            </Link>
          </div>

          <h1 className="text-4xl font-bold text-white mb-4">
            Preços para Empresas
          </h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            Telemedicina Empresarial + Conformidade NR-1 com preço único e transparente
          </p>
        </div>
      </section>

      {/* Preço Principal */}
      <section className="py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl p-8 lg:p-12 text-white text-center mb-12">
            <p className="text-teal-100 text-lg mb-2">Preço por colaborador</p>
            <div className="flex items-baseline justify-center gap-2 mb-4">
              <span className="text-6xl font-bold">R$ 29,90</span>
              <span className="text-2xl text-teal-200">/mês</span>
            </div>
            <p className="text-teal-100 mb-6">
              Mínimo mensal: <strong className="text-white">R$ 149,50</strong> (até 5 colaboradores)
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
              <Link to="/registrar">
                <Button size="lg" className="bg-white text-teal-700 hover:bg-teal-50 w-full sm:w-auto">
                  Cadastrar Empresa
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 w-full sm:w-auto">
                  <Phone className="mr-2 h-5 w-5" />
                  Falar com Especialista
                </Button>
              </Link>
            </div>
          </div>

          {/* Faixa de Logos das Empresas */}
          <LogosCarousel />

          {/* O que está incluso */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              O que está incluso no plano
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {incluso.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-start gap-3">
                    <div className="bg-teal-500/20 p-2 rounded-lg flex-shrink-0">
                      <Icon className="h-5 w-5 text-teal-400" />
                    </div>
                    <p className="text-slate-300 text-sm">{item.texto}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Excedentes */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              Custos adicionais (sob demanda)
            </h2>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-4 px-6 text-slate-400 font-medium">Item</th>
                    <th className="text-right py-4 px-6 text-slate-400 font-medium">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {excedentes.map((item, idx) => (
                    <tr key={idx} className="border-b border-slate-700/50 last:border-0">
                      <td className="py-4 px-6 text-white">{item.item}</td>
                      <td className="py-4 px-6 text-teal-400 text-right font-medium">{item.valor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ rápido */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 text-center flex items-center justify-center gap-2">
              <HelpCircle className="h-6 w-6 text-teal-400" />
              Dúvidas frequentes
            </h2>
            <div className="space-y-4">
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <h3 className="font-semibold text-white mb-2">Tem taxa de adesão ou setup?</h3>
                <p className="text-slate-400">Sim, há uma taxa de setup e treinamento de R$ 499,00 (pagamento único) para novas empresas.</p>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <h3 className="font-semibold text-white mb-2">Posso cancelar a qualquer momento?</h3>
                <p className="text-slate-400">O contrato tem vigência de 12 meses com renovação automática. Cancelamentos devem ser solicitados com 30 dias de antecedência.</p>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <h3 className="font-semibold text-white mb-2">Como funciona a cobrança?</h3>
                <p className="text-slate-400">A cobrança é mensal via boleto bancário ou PIX. O vencimento é em 40 dias após a ativação.</p>
              </div>
            </div>
          </div>

          {/* CTA Final */}
          <div className="text-center bg-gradient-to-r from-teal-600/20 to-teal-500/20 border border-teal-500/30 rounded-2xl p-8">
            <h2 className="text-2xl font-bold text-white mb-4">
              Pronto para começar?
            </h2>
            <p className="text-slate-300 mb-6 max-w-xl mx-auto">
              Cadastre sua empresa agora e tenha acesso imediato à plataforma.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/registrar">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white w-full sm:w-auto">
                  <Zap className="mr-2 h-5 w-5" />
                  Cadastrar Agora
                </Button>
              </Link>
              <Link to="/demo">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 w-full sm:w-auto">
                  Ver Demonstração
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default PrecosPage;
