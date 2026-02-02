import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calculator, CheckCircle2, ArrowRight, Stethoscope, Shield,
  FileText, Users, HelpCircle, Phone, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function PrecosPage() {
  const [colaboradores, setColaboradores] = useState(5);

  const PRECO_POR_COLABORADOR = 29.90;
  const MINIMO_COLABORADORES = 5;
  const VALOR_MINIMO = MINIMO_COLABORADORES * PRECO_POR_COLABORADOR; // R$ 149,50
  
  const calcularPreco = (num) => Math.max(VALOR_MINIMO, num * PRECO_POR_COLABORADOR);
  const valorMensal = calcularPreco(colaboradores);

  const handleSliderChange = (e) => {
    setColaboradores(parseInt(e.target.value));
  };

  const handleInputChange = (e) => {
    const val = parseInt(e.target.value) || 5;
    setColaboradores(Math.min(500, Math.max(5, val)));
  };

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
            <div className="bg-white/10 rounded-lg p-4 max-w-md mx-auto">
              <p className="text-sm text-teal-100">
                <strong>Fórmula:</strong> valor_mensal = max(149.50, colaboradores × 29.90)
              </p>
            </div>
          </div>

          {/* Simulador */}
          <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 border border-slate-700 mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <Calculator className="h-6 w-6 text-teal-400" />
              Simulador de Preço
            </h2>

            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Quantos colaboradores sua empresa tem?
                </label>
                <Input
                  type="number"
                  min="5"
                  max="500"
                  value={colaboradores}
                  onChange={handleInputChange}
                  className="text-2xl font-semibold text-center h-14 bg-slate-700 border-slate-600 text-white mb-4"
                  data-testid="colaboradores-input"
                />
                <div className="relative pt-2">
                  <input
                    type="range"
                    min="5"
                    max="500"
                    step="1"
                    value={colaboradores}
                    onChange={handleSliderChange}
                    className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer slider-teal"
                    data-testid="colaboradores-slider"
                    style={{
                      background: `linear-gradient(to right, #14b8a6 0%, #14b8a6 ${((colaboradores - 5) / 495) * 100}%, #475569 ${((colaboradores - 5) / 495) * 100}%, #475569 100%)`
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-2">
                  <span>5</span>
                  <span>100</span>
                  <span>250</span>
                  <span>500</span>
                </div>
              </div>

              <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-6 text-center">
                <p className="text-sm text-slate-400 mb-2">Valor mensal estimado</p>
                <p className="text-5xl font-bold text-teal-400 mb-2">
                  R$ {valorMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-sm text-slate-500">
                  {colaboradores <= 5 
                    ? 'Valor mínimo (até 5 colaboradores)' 
                    : `${colaboradores} colaboradores × R$ 29,90`
                  }
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/registrar">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white">
                  Cadastrar Empresa
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                  <Phone className="mr-2 h-5 w-5" />
                  Falar com Especialista
                </Button>
              </Link>
            </div>
          </div>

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
              Cadastre sua empresa agora e tenha acesso imediato à plataforma em modo de visualização.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/registrar">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white">
                  <Zap className="mr-2 h-5 w-5" />
                  Cadastrar Agora
                </Button>
              </Link>
              <Link to="/demo">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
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
