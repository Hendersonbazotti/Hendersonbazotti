import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Download, ChevronLeft, ChevronRight, X, 
  Monitor, Building2, Users, Shield, FileText, BarChart3,
  Play, Maximize2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const screenshots = [
  // Site Público
  { id: 1, file: '01-Site-Home-Empresas.jpeg', title: 'Home - Empresas', category: 'Site', description: 'Página inicial para empresas B2B' },
  { id: 2, file: '02-Site-Telemedicina.jpeg', title: 'Telemedicina', category: 'Site', description: 'Serviços de telemedicina ocupacional' },
  { id: 3, file: '03-Site-NR1-Psicossocial.jpeg', title: 'NR-1 Psicossocial', category: 'Site', description: 'Informações sobre conformidade NR-1' },
  { id: 4, file: '04-Site-Trilha-Evidencias.jpeg', title: 'Trilha de Evidências', category: 'Site', description: 'Sistema de documentação e evidências' },
  { id: 5, file: '05-Site-Privacidade-LGPD.jpeg', title: 'Privacidade LGPD', category: 'Site', description: 'Política de privacidade e LGPD' },
  { id: 6, file: '06-Site-Ciclos-Periodicidade.jpeg', title: 'Ciclos e Periodicidade', category: 'Site', description: 'Frequência das avaliações' },
  { id: 7, file: '07-Site-Precos-Planos.jpeg', title: 'Preços e Planos', category: 'Site', description: 'Opções de planos e preços' },
  { id: 8, file: '08-Site-So-NR1.jpeg', title: 'Só NR-1', category: 'Site', description: 'Plano focado em NR-1' },
  { id: 9, file: '09-Site-Contato.jpeg', title: 'Contato', category: 'Site', description: 'Formulário de contato' },
  { id: 10, file: '10-Site-Tela-Login.jpeg', title: 'Tela de Login', category: 'Site', description: 'Acesso aos painéis' },
  { id: 11, file: '11-Site-Criar-Conta.jpeg', title: 'Criar Conta', category: 'Site', description: 'Cadastro de nova empresa' },
  
  // Dashboards Admin/Outros
  { id: 12, file: '12-Admin-Dashboard-Principal.jpeg', title: 'Dashboard Admin', category: 'Admin', description: 'Painel administrativo principal' },
  { id: 13, file: '13-Admin-Gestao-Treinamentos.jpeg', title: 'Gestão de Treinamentos', category: 'Admin', description: 'Administração de treinamentos' },
  { id: 14, file: '14-Representante-Dashboard.jpeg', title: 'Dashboard Representante', category: 'Representante', description: 'Painel do representante comercial' },
  { id: 15, file: '15-Parceiro-Contabilidade-Dashboard.jpeg', title: 'Dashboard Parceiro', category: 'Parceiro', description: 'Painel do parceiro/contabilidade' },
  { id: 16, file: '16-Ouvidoria-Dashboard-Denuncias.jpeg', title: 'Dashboard Ouvidoria', category: 'Ouvidoria', description: 'Gestão de denúncias e ouvidoria' },
  
  // Dashboard Empresa
  { id: 17, file: '17-Empresa-Dashboard-Principal.jpeg', title: 'Dashboard Empresa', category: 'Empresa', description: 'Painel principal da empresa' },
  { id: 18, file: '18-Empresa-Historico-Campanhas.jpeg', title: 'Histórico de Campanhas', category: 'Empresa', description: 'Histórico de avaliações NR-1' },
  { id: 19, file: '19-Empresa-Dashboard-Tempo-Real.jpeg', title: 'Dashboard Tempo Real', category: 'Empresa', description: 'Métricas e gráficos em tempo real' },
  { id: 20, file: '20-Empresa-Painel-Risco-Setor.jpeg', title: 'Painel de Risco por Setor', category: 'Empresa', description: 'Análise de risco por setor' },
  { id: 21, file: '21-Empresa-Gestao-Reunioes.jpeg', title: 'Gestão de Reuniões', category: 'Empresa', description: 'Agendamento e controle de reuniões' },
  { id: 22, file: '22-Empresa-Atas-Treinamentos.jpeg', title: 'Atas e Treinamentos', category: 'Empresa', description: 'Registro de atas e treinamentos' },
  { id: 23, file: '23-Empresa-Plano-Acao.jpeg', title: 'Plano de Ação', category: 'Empresa', description: 'Planejamento de ações corretivas' },
  { id: 24, file: '24-Empresa-Centro-Evidencias.jpeg', title: 'Centro de Evidências', category: 'Empresa', description: 'Dossiê completo de evidências' },
  { id: 25, file: '25-Empresa-Gestao-Colaboradores.jpeg', title: 'Gestão de Colaboradores', category: 'Empresa', description: 'Cadastro e gestão de funcionários' },
  { id: 26, file: '26-Empresa-Trilha-Treinamentos.jpeg', title: 'Trilha de Treinamentos', category: 'Empresa', description: 'Módulos de capacitação NR-1' },
  { id: 27, file: '27-Empresa-Biblioteca-Acoes.jpeg', title: 'Biblioteca de Ações', category: 'Empresa', description: 'Catálogo de ações preventivas' },
  { id: 28, file: '28-Empresa-Biblioteca-Evidencias.jpeg', title: 'Biblioteca de Evidências', category: 'Empresa', description: 'Tipos de evidências para compliance' },
  { id: 29, file: '29-Empresa-Assistente-IA-Compliance.jpeg', title: 'Assistente IA', category: 'Empresa', description: 'Chat com IA para compliance' },
  { id: 30, file: '30-Empresa-Checklists-Conformidade.jpeg', title: 'Checklists de Conformidade', category: 'Empresa', description: 'Listas de verificação por setor' },
  { id: 31, file: '31-Empresa-Gestao-SLA-Denuncias.jpeg', title: 'Gestão SLA Denúncias', category: 'Empresa', description: 'Controle de SLA de denúncias' },
  { id: 32, file: '32-Empresa-Log-Comunicacoes.jpeg', title: 'Log de Comunicações', category: 'Empresa', description: 'Histórico de comunicações' },
  { id: 33, file: '33-Empresa-Relatorio-Telepsicologia.jpeg', title: 'Relatório Telepsicologia', category: 'Empresa', description: 'Relatórios de atendimento psicológico' },
];

const categories = [
  { id: 'all', label: 'Todas', icon: Monitor },
  { id: 'Site', label: 'Site Público', icon: Monitor },
  { id: 'Admin', label: 'Admin', icon: Shield },
  { id: 'Representante', label: 'Representante', icon: Users },
  { id: 'Parceiro', label: 'Parceiro', icon: Building2 },
  { id: 'Ouvidoria', label: 'Ouvidoria', icon: FileText },
  { id: 'Empresa', label: 'Empresa', icon: BarChart3 },
];

const categoryColors = {
  'Site': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Admin': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Representante': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Parceiro': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'Ouvidoria': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Empresa': 'bg-teal-500/20 text-teal-400 border-teal-500/30',
};

export default function DemonstracaoGeralPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const filteredScreenshots = selectedCategory === 'all' 
    ? screenshots 
    : screenshots.filter(s => s.category === selectedCategory);

  const openLightbox = (index) => {
    setCurrentIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? filteredScreenshots.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === filteredScreenshots.length - 1 ? 0 : prev + 1));
  };

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (!lightboxOpen) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') goToPrevious();
      if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen]);

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/empresas" className="text-slate-400 hover:text-white">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-teal-400" />
                  Demonstração Geral - NR-1 SOCIAL
                </h1>
                <p className="text-slate-400 text-sm">Galeria completa da plataforma</p>
              </div>
            </div>
            <a 
              href="/NR1-Social-Demo-Screenshots.zip" 
              download
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              Baixar Todas ({screenshots.length} imagens)
            </a>
          </div>
        </div>
      </header>

      {/* Category Filter */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat.id)}
                className={selectedCategory === cat.id 
                  ? 'bg-teal-600 hover:bg-teal-700 text-white' 
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                }
              >
                <Icon className="w-4 h-4 mr-2" />
                {cat.label}
                {cat.id !== 'all' && (
                  <span className="ml-2 text-xs opacity-70">
                    ({screenshots.filter(s => s.category === cat.id).length})
                  </span>
                )}
              </Button>
            );
          })}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 mb-6 text-slate-400 text-sm">
          <span>Exibindo {filteredScreenshots.length} de {screenshots.length} imagens</span>
          <span className="text-slate-600">|</span>
          <span>Clique para ampliar</span>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredScreenshots.map((screenshot, index) => (
            <Card 
              key={screenshot.id}
              className="bg-slate-900 border-slate-800 overflow-hidden cursor-pointer group hover:border-teal-500/50 transition-all"
              onClick={() => openLightbox(index)}
            >
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={`/demo-screenshots/${screenshot.file}`}
                  alt={screenshot.title}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <Maximize2 className="w-8 h-8 text-white" />
                </div>
                <Badge 
                  className={`absolute top-2 right-2 ${categoryColors[screenshot.category]} border`}
                >
                  {screenshot.category}
                </Badge>
              </div>
              <CardContent className="p-3">
                <h3 className="text-white font-medium text-sm truncate">{screenshot.title}</h3>
                <p className="text-slate-400 text-xs mt-1 truncate">{screenshot.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
          {/* Close button */}
          <button
            onClick={closeLightbox}
            className="absolute top-4 right-4 text-white/70 hover:text-white p-2 z-50"
          >
            <X className="w-8 h-8" />
          </button>

          {/* Navigation */}
          <button
            onClick={goToPrevious}
            className="absolute left-4 text-white/70 hover:text-white p-2 z-50"
          >
            <ChevronLeft className="w-12 h-12" />
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 text-white/70 hover:text-white p-2 z-50"
          >
            <ChevronRight className="w-12 h-12" />
          </button>

          {/* Image */}
          <div className="max-w-[90vw] max-h-[85vh] flex flex-col items-center">
            <img
              src={`/demo-screenshots/${filteredScreenshots[currentIndex].file}`}
              alt={filteredScreenshots[currentIndex].title}
              className="max-w-full max-h-[75vh] object-contain rounded-lg"
            />
            <div className="mt-4 text-center">
              <h3 className="text-white text-xl font-semibold">
                {filteredScreenshots[currentIndex].title}
              </h3>
              <p className="text-slate-400 mt-1">
                {filteredScreenshots[currentIndex].description}
              </p>
              <p className="text-slate-500 text-sm mt-2">
                {currentIndex + 1} / {filteredScreenshots.length}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
