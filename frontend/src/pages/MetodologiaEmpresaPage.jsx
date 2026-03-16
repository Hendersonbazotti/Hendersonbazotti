import React from 'react';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import { 
  BookOpen, ExternalLink, FileText, HelpCircle, Users, 
  BarChart3, CheckSquare, Settings, Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// ============================================================
// CONFIGURAÇÃO DE LINKS - ADMIN PODE EDITAR AQUI
// ============================================================
const LINKS_METODOLOGIA = [
  {
    id: "trilha-evidencias",
    titulo: "Trilha de Evidências",
    descricao: "Entenda como funciona a trilha automatizada de geração de evidências NR-1",
    icon: CheckSquare,
    cor: "text-purple-600",
    bgCor: "bg-purple-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/trilha-evidencias",
  },
  {
    id: "portal-colaborador",
    titulo: "Portal do Colaborador",
    descricao: "Saiba como usar o portal para comunicação e coleta de feedbacks",
    icon: Users,
    cor: "text-blue-600",
    bgCor: "bg-blue-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/portal-colaborador",
  },
  {
    id: "central-ajuda",
    titulo: "Central de Ajuda",
    descricao: "Acesse tutoriais e FAQs sobre todas as funcionalidades",
    icon: HelpCircle,
    cor: "text-green-600",
    bgCor: "bg-green-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/ajuda",
  },
  {
    id: "sobre-nr1",
    titulo: "Saiba sobre a NR-1",
    descricao: "Conheça a norma regulamentadora e suas exigências para riscos psicossociais",
    icon: FileText,
    cor: "text-red-600",
    bgCor: "bg-red-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/nr1-saiba-mais",
  },
  {
    id: "guia-colaborador",
    titulo: "Guia do Colaborador",
    descricao: "Material para orientar colaboradores sobre a avaliação psicossocial",
    icon: Users,
    cor: "text-amber-600",
    bgCor: "bg-amber-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/guia-colaborador",
  },
  {
    id: "metodologia-avaliacao",
    titulo: "Metodologia de Avaliação",
    descricao: "Entenda como funciona a avaliação de riscos psicossociais na plataforma",
    icon: BarChart3,
    cor: "text-teal-600",
    bgCor: "bg-teal-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/metodologia",
  },
  {
    id: "tipos-evidencias",
    titulo: "Tipos de Evidências",
    descricao: "Conheça os diferentes tipos de evidências e como coletá-las corretamente",
    icon: FileText,
    cor: "text-indigo-600",
    bgCor: "bg-indigo-50",
    url: "https://partner-onboarding-3.preview.emergentagent.com/evidencias",
  }
];
// ============================================================

function MetodologiaEmpresaPage() {
  // Verifica se há links configurados
  const linksConfigurados = LINKS_METODOLOGIA.filter(l => l.url && l.url !== "#" && l.url !== "");
  const totalLinks = LINKS_METODOLOGIA.length;
  const temPlaceholders = linksConfigurados.length < totalLinks;

  const handleLinkClick = (link, e) => {
    // Se não tem URL configurada, previne navegação e mostra toast
    if (!link.url || link.url === "#" || link.url === "") {
      e.preventDefault();
      // Poderia mostrar um toast aqui, mas vamos apenas não fazer nada
    }
  };

  return (
    <div className="min-h-screen bg-slate-50" data-testid="metodologia-empresa-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-7 w-7 text-blue-600" />
              Entendendo a Metodologia
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Acesse materiais e guias sobre a plataforma NR-1 SOCIAL e conformidade com a NR-1
            </p>
          </div>

          {/* Aviso de placeholders */}
          {temPlaceholders && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
              <Info className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-amber-800 font-medium">
                  Alguns links ainda não foram configurados
                </p>
                <p className="text-xs text-amber-700 mt-1">
                  Links marcados com <Badge variant="outline" className="text-xs px-1 py-0 mx-1 bg-slate-100 text-slate-600 border-slate-300">Configurável</Badge> 
                  serão disponibilizados em breve pelo administrador.
                </p>
              </div>
            </div>
          )}

          {/* Grid de Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {LINKS_METODOLOGIA.map((link) => {
              const Icon = link.icon;
              const isPlaceholder = !link.url || link.url === "#" || link.url === "";
              
              return (
                <Card 
                  key={link.id} 
                  className={`bg-white transition-all duration-200 ${
                    isPlaceholder 
                      ? 'opacity-90 border-dashed border-slate-300' 
                      : 'hover:shadow-lg hover:border-teal-300 cursor-pointer'
                  }`}
                  data-testid={`link-${link.id}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${link.bgCor}`}>
                          <Icon className={`h-6 w-6 ${link.cor}`} />
                        </div>
                        <CardTitle className="text-base font-semibold text-slate-900">
                          {link.titulo}
                        </CardTitle>
                      </div>
                      {isPlaceholder && (
                        <Badge 
                          variant="outline" 
                          className="text-xs bg-slate-50 text-slate-500 border-slate-300 flex items-center gap-1"
                        >
                          <Settings className="h-3 w-3" />
                          Configurável
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-slate-600 text-sm mb-4 leading-relaxed">
                      {link.descricao}
                    </CardDescription>
                    
                    {isPlaceholder ? (
                      <div className="flex items-center gap-2 text-sm text-slate-400">
                        <ExternalLink className="h-4 w-4" />
                        <span>Link será disponibilizado</span>
                      </div>
                    ) : (
                      <a 
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleLinkClick(link, e)}
                        className="inline-flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700 font-medium group"
                      >
                        <span>Acessar conteúdo</span>
                        <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </a>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Rodapé informativo */}
          <div className="mt-8 p-4 bg-slate-100 rounded-lg">
            <div className="flex items-center gap-2 text-slate-600">
              <BookOpen className="h-5 w-5" />
              <p className="text-sm">
                <strong>{totalLinks}</strong> materiais disponíveis • 
                <span className="text-teal-600 ml-1">{linksConfigurados.length} configurados</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MetodologiaEmpresaPage;
