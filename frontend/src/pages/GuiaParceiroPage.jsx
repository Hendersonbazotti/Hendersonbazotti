import React, { useState } from 'react';
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle 
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  BookOpen, CheckCircle2, ArrowRight, Lightbulb, 
  Link as LinkIcon, Share2, Users, DollarSign, 
  Building2, Clock, AlertCircle, MessageSquare,
  Copy, ExternalLink, ChevronDown, ChevronUp
} from 'lucide-react';

const GuiaParceiroPage = () => {
  const [expandedStep, setExpandedStep] = useState(null);

  const toggleStep = (step) => {
    setExpandedStep(expandedStep === step ? null : step);
  };

  const steps = [
    {
      id: 1,
      title: "Complete seu Cadastro",
      icon: Building2,
      description: "Configure os dados da sua empresa parceira",
      details: [
        "Acesse 'Meus Dados' no menu lateral",
        "Preencha os dados bancários para receber comissões (PIX recomendado)",
        "Adicione logo e informações de contato",
        "Faça upload de um PDF de apresentação personalizado (opcional)"
      ],
      tip: "Dados bancários completos agilizam o pagamento das suas comissões!"
    },
    {
      id: 2,
      title: "Entenda seus Links de Indicação",
      icon: LinkIcon,
      description: "Você tem dois tipos de links para compartilhar",
      details: [
        "Link com Apresentação: Cliente vê um PDF/página antes de cadastrar (recomendado para abordagem fria)",
        "Link Direto: Vai direto para o formulário de cadastro (para quem já conhece a plataforma)",
        "Ambos os links contêm seu código único de parceiro",
        "Todas as empresas que se cadastram por seus links são automaticamente vinculadas a você"
      ],
      tip: "O link com apresentação converte melhor pois educa o cliente antes!"
    },
    {
      id: 3,
      title: "Indique Empresas",
      icon: Share2,
      description: "Compartilhe seus links e registre indicações",
      details: [
        "Copie seu link e envie por WhatsApp, Email ou redes sociais",
        "Use o botão 'Compartilhar via WhatsApp' para mensagem pronta",
        "Registre indicações manuais clicando em 'Nova Indicação' (para acompanhamento)",
        "Todas as empresas que se cadastrarem aparecerão automaticamente na aba 'Indicações'"
      ],
      tip: "Indicações registradas manualmente ajudam você a acompanhar leads que ainda não se cadastraram!"
    },
    {
      id: 4,
      title: "Acompanhe o Trial das Empresas",
      icon: Clock,
      description: "Empresas indicadas ganham 7 dias de teste grátis",
      details: [
        "Dia 1-2: Empresa se cadastra e acessa o sistema completo",
        "Dia 3-7: Empresa testa todas as funcionalidades",
        "Dia 7: Sistema avisa que o período de teste está acabando",
        "Dia 10: Acesso bloqueado se não houver ativação",
        "Dia 12: Dados excluídos automaticamente"
      ],
      tip: "Acompanhe suas indicações e entre em contato antes do dia 7 para aumentar a conversão!"
    },
    {
      id: 5,
      title: "Conversão e Ativação",
      icon: CheckCircle2,
      description: "Quando a empresa decide continuar",
      details: [
        "A empresa paga R$ 297,00 de taxa de ativação",
        "Após ativação, paga R$ 39,90 por funcionário/mês",
        "Assim que ativar, a empresa aparece como 'Cliente Ativo' no seu dashboard",
        "A partir desse momento você começa a receber comissões"
      ],
      tip: "Empresas que experimentam o sistema completo têm maior chance de converter!"
    },
    {
      id: 6,
      title: "Receba suas Comissões",
      icon: DollarSign,
      description: "25% sobre R$ 39,90/funcionário/mês",
      details: [
        "Você recebe R$ 9,97 por funcionário ativo nas empresas indicadas",
        "Comissões são calculadas mensalmente",
        "Pagamento realizado até o dia 15 do mês seguinte",
        "Acompanhe tudo na aba 'Comissões' do seu dashboard",
        "Histórico completo disponível para download"
      ],
      tip: "Quanto mais funcionários nas empresas que você indicou, maior sua renda recorrente!"
    }
  ];

  const faqs = [
    {
      question: "Quando começo a receber comissão?",
      answer: "Você começa a receber comissão assim que uma empresa indicada ativa sua conta (paga a taxa de R$ 297,00). A partir daí, você recebe 25% sobre o valor pago por funcionário todo mês."
    },
    {
      question: "O que acontece se a empresa cancelar?",
      answer: "Se uma empresa cancelar a assinatura, você para de receber a comissão referente a ela. Mas não se preocupe, não há estorno de valores já pagos."
    },
    {
      question: "Como são feitos os pagamentos?",
      answer: "Os pagamentos são feitos via PIX até o dia 15 de cada mês, referente às comissões do mês anterior. Certifique-se de manter seus dados bancários atualizados."
    },
    {
      question: "Posso indicar empresas de qualquer segmento?",
      answer: "Sim! A plataforma NR-1 Social atende empresas de todos os segmentos que precisam cumprir a NR-1. Foque em empresas com mais funcionários para maximizar seus ganhos."
    },
    {
      question: "Há limite de indicações?",
      answer: "Não! Você pode indicar quantas empresas quiser. Quanto mais indicações que converterem, maior sua renda recorrente mensal."
    }
  ];

  const [expandedFaq, setExpandedFaq] = useState(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <BookOpen className="w-10 h-10 text-teal-400" />
            <h1 className="text-3xl font-bold text-white">Guia do Parceiro</h1>
          </div>
          <p className="text-slate-300 text-lg">
            Aprenda como indicar empresas e ganhar comissões recorrentes
          </p>
        </div>

        {/* Overview Card */}
        <Card className="bg-gradient-to-r from-teal-500/20 to-emerald-500/20 border-teal-500/30 mb-8">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-3xl font-bold text-teal-400">25%</div>
                <div className="text-slate-300 text-sm">de comissão</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-emerald-400">R$ 9,97</div>
                <div className="text-slate-300 text-sm">por funcionário/mês</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-cyan-400">7 dias</div>
                <div className="text-slate-300 text-sm">de trial para indicados</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Steps */}
        <div className="space-y-4 mb-8">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <ArrowRight className="w-5 h-5 text-teal-400" />
            Passo a Passo
          </h2>
          
          {steps.map((step) => (
            <Card 
              key={step.id} 
              className={`bg-slate-800/50 border-slate-700 cursor-pointer transition-all ${
                expandedStep === step.id ? 'ring-2 ring-teal-500' : 'hover:border-slate-600'
              }`}
              onClick={() => toggleStep(step.id)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-500/20 flex items-center justify-center">
                      <step.icon className="w-5 h-5 text-teal-400" />
                    </div>
                    <div>
                      <CardTitle className="text-white text-lg flex items-center gap-2">
                        <Badge variant="outline" className="text-teal-400 border-teal-400">
                          {step.id}
                        </Badge>
                        {step.title}
                      </CardTitle>
                      <CardDescription className="text-slate-400">
                        {step.description}
                      </CardDescription>
                    </div>
                  </div>
                  {expandedStep === step.id ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </CardHeader>
              
              {expandedStep === step.id && (
                <CardContent className="pt-2">
                  <ul className="space-y-2 mb-4">
                    {step.details.map((detail, i) => (
                      <li key={i} className="flex items-start gap-2 text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-teal-400 mt-1 flex-shrink-0" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 flex items-start gap-2">
                    <Lightbulb className="w-5 h-5 text-amber-400 flex-shrink-0" />
                    <span className="text-amber-200 text-sm">{step.tip}</span>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>

        {/* Example Calculation */}
        <Card className="bg-slate-800/50 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-400" />
              Exemplo de Ganhos
            </CardTitle>
            <CardDescription>
              Veja quanto você pode ganhar indicando empresas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-slate-900/50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between text-slate-300">
                <span>Se você indicar 5 empresas com média de 50 funcionários:</span>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-800 rounded p-3 text-center">
                  <div className="text-2xl font-bold text-teal-400">250</div>
                  <div className="text-xs text-slate-400">funcionários ativos</div>
                </div>
                <div className="bg-slate-800 rounded p-3 text-center">
                  <div className="text-2xl font-bold text-emerald-400">R$ 2.492,50</div>
                  <div className="text-xs text-slate-400">por mês de comissão</div>
                </div>
              </div>
              <p className="text-xs text-slate-500 text-center pt-2">
                Cálculo: 250 funcionários × R$ 9,97 = R$ 2.492,50/mês
              </p>
            </div>
          </CardContent>
        </Card>

        {/* FAQs */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-teal-400" />
            Perguntas Frequentes
          </h2>
          
          <div className="space-y-2">
            {faqs.map((faq, index) => (
              <Card 
                key={index}
                className="bg-slate-800/50 border-slate-700 cursor-pointer"
                onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
              >
                <CardHeader className="py-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-base font-medium">
                      {faq.question}
                    </CardTitle>
                    {expandedFaq === index ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </CardHeader>
                {expandedFaq === index && (
                  <CardContent className="pt-0 pb-4">
                    <p className="text-slate-300 text-sm">{faq.answer}</p>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Support */}
        <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/30">
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <h3 className="text-white font-semibold mb-2">Ainda tem dúvidas?</h3>
              <p className="text-slate-300 text-sm mb-4">
                Nossa equipe está pronta para ajudar você a ter sucesso como parceiro!
              </p>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <MessageSquare className="w-4 h-4 mr-2" />
                Falar com Suporte
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GuiaParceiroPage;
