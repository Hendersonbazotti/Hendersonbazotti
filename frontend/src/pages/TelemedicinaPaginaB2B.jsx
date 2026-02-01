import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Stethoscope, Clock, Users, Heart, Baby, CheckCircle2,
  ArrowRight, Phone, Shield, Smartphone, Mail, Calculator
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function TelemedicinaPaginaB2B() {
  const incluso = [
    'Consultas ilimitadas 24/7 com clínico geral',
    'Atendimento pediátrico para dependentes',
    'Prescrição digital válida em todo Brasil',
    'Atestados médicos digitais',
    'Orientação para urgências',
    'Histórico de atendimentos no painel do RH',
  ];

  const passos = [
    { num: 1, titulo: 'RH cadastra colaboradores', desc: 'Importação em massa ou cadastro individual no painel' },
    { num: 2, titulo: 'Sistema envia convite', desc: 'E-mail automático com instruções de acesso' },
    { num: 3, titulo: 'Colaborador usa o app', desc: 'Consultas via app ou navegador, sem custo adicional' },
    { num: 4, titulo: 'RH acompanha uso', desc: 'Relatórios de utilização (sem dados clínicos)' },
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="telemedicina-b2b-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-400 rounded-full text-sm font-medium mb-6">
              <Heart className="h-4 w-4" />
              Benefício Corporativo
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Telemedicina Empresarial 24/7 para Colaboradores
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              Consultas médicas ilimitadas, a qualquer hora, de qualquer lugar. 
              Um benefício que seus colaboradores vão valorizar de verdade.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/precos">
                <Button size="lg" className="bg-rose-600 hover:bg-rose-700">
                  <Calculator className="mr-2 h-5 w-5" />
                  Simular Preço
                </Button>
              </Link>
              <Link to="/checkout">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                  Criar Conta
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* O que está incluso */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            O que está incluso
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {incluso.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                <span className="text-slate-300">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como o RH ativa */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Como o RH ativa a telemedicina
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {passos.map((p) => (
              <div key={p.num} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <div className="w-10 h-10 bg-rose-600 rounded-full flex items-center justify-center text-white font-bold mb-4">
                  {p.num}
                </div>
                <h3 className="font-semibold text-white mb-2">{p.titulo}</h3>
                <p className="text-slate-400 text-sm">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Familiares */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-rose-600 to-pink-700 rounded-2xl p-8 lg:p-12 text-white">
            <div className="flex items-center gap-3 mb-4">
              <Users className="h-8 w-8" />
              <h2 className="text-2xl font-bold">Familiares por R$ 29,90/mês</h2>
            </div>
            <p className="text-rose-100 mb-6">
              Colaboradores podem incluir cônjuge, filhos ou pais no plano de telemedicina. 
              O valor é descontado em folha com aceite digital do colaborador.
            </p>
            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-rose-200 mt-0.5 flex-shrink-0" />
                <span>Colaborador solicita inclusão pelo app</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-rose-200 mt-0.5 flex-shrink-0" />
                <span>Aceite digital registrado com data e hora</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-rose-200 mt-0.5 flex-shrink-0" />
                <span>RH exporta relatório para desconto em folha</span>
              </li>
            </ul>
            <Link to="/empresas">
              <Button variant="secondary" className="text-rose-700">
                Ver Plano Completo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Stethoscope className="h-12 w-12 mx-auto mb-6 text-rose-400" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Ofereça telemedicina como benefício
          </h2>
          <p className="text-xl text-slate-300 mb-8">
            R$ 29,90 por colaborador/mês inclui telemedicina + conformidade NR-1
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/precos">
              <Button size="lg" className="bg-rose-500 hover:bg-rose-600">
                Simular Preço
              </Button>
            </Link>
            <Link to="/checkout">
              <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                Criar Conta
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default TelemedicinaPaginaB2B;
