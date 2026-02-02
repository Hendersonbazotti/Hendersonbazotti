import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  HelpCircle, Book, Video, FileText, MessageCircle, 
  ChevronRight, ChevronDown, Search, ExternalLink,
  Users, Building2, BarChart3, Shield, Calendar,
  ClipboardCheck, Download, Settings, Play
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

// Help categories with articles
const HELP_CATEGORIES = [
  {
    id: 'primeiros-passos',
    title: 'Primeiros Passos',
    icon: Play,
    color: 'text-green-600 bg-green-100',
    articles: [
      { id: 1, title: 'Como criar sua conta', description: 'Guia completo para cadastrar sua empresa na plataforma' },
      { id: 2, title: 'Configurando sua empresa', description: 'Defina unidades, departamentos e cargos' },
      { id: 3, title: 'Importando colaboradores', description: 'Como importar colaboradores via CSV' },
      { id: 4, title: 'Primeiro acesso do RH', description: 'O que fazer após receber suas credenciais' }
    ]
  },
  {
    id: 'avaliacoes-nr1',
    title: 'Avaliações NR-1',
    icon: ClipboardCheck,
    color: 'text-blue-600 bg-blue-100',
    articles: [
      { id: 5, title: 'Criando uma campanha de avaliação', description: 'Como criar e configurar campanhas' },
      { id: 6, title: 'Enviando links para colaboradores', description: 'Distribuição via email, WhatsApp e QR Code' },
      { id: 7, title: 'Entendendo a regra de privacidade', description: 'Como funciona o k-anonimato (N_MIN)' },
      { id: 8, title: 'Interpretando os resultados', description: 'Heatmaps, médias e indicadores' }
    ]
  },
  {
    id: 'planos-acao',
    title: 'Planos de Ação',
    icon: BarChart3,
    color: 'text-purple-600 bg-purple-100',
    articles: [
      { id: 9, title: 'Criando planos de ação', description: 'Como criar ações baseadas nos resultados' },
      { id: 10, title: 'Atribuindo responsáveis', description: 'Delegando ações para gestores' },
      { id: 11, title: 'Registrando evidências', description: 'Como documentar as ações realizadas' },
      { id: 12, title: 'Gerando dossiê de evidências', description: 'Compilando documentação para auditoria' }
    ]
  },
  {
    id: 'telemedicina',
    title: 'Telemedicina',
    icon: Users,
    color: 'text-rose-600 bg-rose-100',
    articles: [
      { id: 13, title: 'Cadastrando colaboradores', description: 'Dados necessários para acesso médico' },
      { id: 14, title: 'Adicionando familiares', description: 'Como incluir dependentes no plano' },
      { id: 15, title: 'Acesso à plataforma médica', description: 'Como colaboradores acessam a telemedicina' },
      { id: 16, title: 'Agendamento de consultas', description: 'Passo a passo para agendar' }
    ]
  },
  {
    id: 'relatorios',
    title: 'Relatórios e PDFs',
    icon: FileText,
    color: 'text-amber-600 bg-amber-100',
    articles: [
      { id: 17, title: 'Gerando relatório PGR', description: 'Relatório completo para Programa de Gerenciamento de Riscos' },
      { id: 18, title: 'Exportando dados', description: 'Como exportar resultados em diferentes formatos' },
      { id: 19, title: 'Relatório LGPD', description: 'Documentação de conformidade com LGPD' },
      { id: 20, title: 'Histórico de campanhas', description: 'Visualizando campanhas anteriores' }
    ]
  },
  {
    id: 'configuracoes',
    title: 'Configurações',
    icon: Settings,
    color: 'text-slate-600 bg-slate-100',
    articles: [
      { id: 21, title: 'Gerenciando usuários', description: 'Como adicionar e editar usuários' },
      { id: 22, title: 'Permissões e perfis', description: 'Entendendo os níveis de acesso' },
      { id: 23, title: 'Configurações de cobrança', description: 'Gerenciando pagamentos e faturas' },
      { id: 24, title: 'Integrações', description: 'Conectando com outras ferramentas' }
    ]
  }
];

const FAQ_ITEMS = [
  {
    question: 'Quanto tempo leva para liberar o acesso à telemedicina?',
    answer: 'Após a confirmação do pagamento e cadastro dos colaboradores, o acesso médico é liberado em até 10 dias úteis. Você receberá uma notificação quando estiver pronto.'
  },
  {
    question: 'Como funciona a cobrança mensal?',
    answer: 'A cobrança é calculada com base no número de colaboradores ativos no mês. O valor é R$ 29,90 por colaborador/mês. Familiares adicionados ao plano também custam R$ 29,90 cada, descontados em folha de pagamento.'
  },
  {
    question: 'O que é a regra de privacidade k-anonimato?',
    answer: 'Para proteger a identidade dos respondentes, só mostramos resultados segmentados (por setor, cargo, etc.) quando há pelo menos 5 respostas no grupo. Isso garante que nenhuma resposta individual possa ser identificada.'
  },
  {
    question: 'Posso personalizar o questionário?',
    answer: 'Sim! Você pode criar questionários customizados ou usar nossos modelos validados cientificamente. É possível ajustar perguntas, adicionar novas seções e definir a frequência das avaliações.'
  },
  {
    question: 'Como gero o relatório para o PGR?',
    answer: 'Após finalizar uma campanha de avaliação, acesse "Relatórios" no painel e clique em "Gerar Relatório PGR". O sistema compilará automaticamente os resultados, planos de ação e evidências.'
  },
  {
    question: 'Preciso de treinamento para usar a plataforma?',
    answer: 'Oferecemos um treinamento inicial gratuito após a ativação da conta. Além disso, você tem acesso a tutoriais em vídeo e esta Central de Ajuda. Se precisar de suporte adicional, entre em contato conosco.'
  }
];

function CentralAjuda() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);

  const filteredCategories = HELP_CATEGORIES.filter(cat => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return cat.title.toLowerCase().includes(searchLower) ||
      cat.articles.some(a => 
        a.title.toLowerCase().includes(searchLower) || 
        a.description.toLowerCase().includes(searchLower)
      );
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      
      {/* Hero */}
      <section className="bg-gradient-to-b from-slate-900 to-slate-800 pt-24 pb-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <HelpCircle className="h-8 w-8 text-teal-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">Central de Ajuda</h1>
          <p className="text-xl text-slate-300 mb-8">
            Encontre tutoriais, guias e respostas para suas dúvidas
          </p>
          
          {/* Search */}
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ajuda..."
              className="pl-12 h-14 text-lg bg-white border-0"
              data-testid="help-search"
            />
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          <Link to="/demo" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <Video className="h-8 w-8 text-teal-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-teal-600">Ver Demonstração</p>
              </CardContent>
            </Card>
          </Link>
          <Link to="/metodologia" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <Book className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-blue-600">Metodologia</p>
              </CardContent>
            </Card>
          </Link>
          <Link to="/lgpd-seguranca" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <Shield className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-purple-600">LGPD & Segurança</p>
              </CardContent>
            </Card>
          </Link>
          <Link to="/quero-contato" className="group">
            <Card className="h-full hover:shadow-md transition-shadow">
              <CardContent className="pt-6 text-center">
                <MessageCircle className="h-8 w-8 text-rose-600 mx-auto mb-2" />
                <p className="font-medium text-slate-900 group-hover:text-rose-600">Falar com Suporte</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Categories */}
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Categorias</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filteredCategories.map((category) => {
            const Icon = category.icon;
            return (
              <Card 
                key={category.id} 
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedCategory(selectedCategory === category.id ? null : category.id)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${category.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{category.title}</CardTitle>
                      <CardDescription>{category.articles.length} artigos</CardDescription>
                    </div>
                    <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform ${selectedCategory === category.id ? 'rotate-180' : ''}`} />
                  </div>
                </CardHeader>
                {selectedCategory === category.id && (
                  <CardContent className="pt-0">
                    <ul className="space-y-2 border-t pt-4">
                      {category.articles.map((article) => (
                        <li key={article.id}>
                          <button className="w-full text-left p-2 rounded hover:bg-slate-50 group">
                            <p className="font-medium text-slate-900 group-hover:text-teal-600 flex items-center">
                              {article.title}
                              <ChevronRight className="h-4 w-4 ml-auto opacity-0 group-hover:opacity-100" />
                            </p>
                            <p className="text-sm text-slate-500">{article.description}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>

        {/* FAQ */}
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Perguntas Frequentes</h2>
        <Card className="mb-12">
          <CardContent className="pt-6">
            <Accordion type="single" collapsible className="w-full">
              {FAQ_ITEMS.map((item, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-600">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        {/* Contact CTA */}
        <Card className="bg-gradient-to-r from-teal-500 to-blue-600 text-white border-0">
          <CardContent className="py-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="text-2xl font-bold mb-2">Não encontrou o que procurava?</h3>
                <p className="text-white/80">Nossa equipe está pronta para ajudar você</p>
              </div>
              <Link to="/quero-contato">
                <Button size="lg" className="bg-white text-teal-600 hover:bg-slate-100">
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Falar com Suporte
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      
      <PublicFooter />
    </div>
  );
}

export default CentralAjuda;
