import React from 'react';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import { BookOpen, ExternalLink, FileText, HelpCircle, Users, BarChart3, CheckSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

function MetodologiaEmpresaPage() {
  const links = [
    {
      titulo: "Trilha de Evidências",
      descricao: "Entenda como funciona a trilha automatizada de geração de evidências NR-1",
      icon: CheckSquare,
      url: "#trilha-evidencias",
      cor: "text-purple-500"
    },
    {
      titulo: "Portal do Colaborador",
      descricao: "Saiba como usar o portal para comunicação e coleta de feedbacks",
      icon: Users,
      url: "#portal-colaborador",
      cor: "text-blue-500"
    },
    {
      titulo: "Central de Ajuda",
      descricao: "Acesse tutoriais e FAQs sobre todas as funcionalidades",
      icon: HelpCircle,
      url: "#central-ajuda",
      cor: "text-green-500"
    },
    {
      titulo: "Saiba sobre a NR-1",
      descricao: "Conheça a norma regulamentadora e suas exigências",
      icon: FileText,
      url: "#sobre-nr1",
      cor: "text-red-500"
    },
    {
      titulo: "Guia do Colaborador",
      descricao: "Material para orientar colaboradores sobre a avaliação psicossocial",
      icon: Users,
      url: "#guia-colaborador",
      cor: "text-amber-500"
    },
    {
      titulo: "Metodologia de Avaliação",
      descricao: "Entenda como funciona a avaliação de riscos psicossociais",
      icon: BarChart3,
      url: "#metodologia-avaliacao",
      cor: "text-teal-500"
    },
    {
      titulo: "Tipos de Evidências",
      descricao: "Conheça os diferentes tipos de evidências e como coletá-las",
      icon: FileText,
      url: "#tipos-evidencias",
      cor: "text-indigo-500"
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50" data-testid="metodologia-empresa-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-7 w-7 text-blue-600" />
              Entendendo a Metodologia
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Acesse materiais e guias sobre a plataforma NR-1 SOCIAL
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {links.map((link, index) => {
              const Icon = link.icon;
              return (
                <Card 
                  key={index} 
                  className="bg-white hover:shadow-md transition-shadow cursor-pointer"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg bg-slate-100`}>
                        <Icon className={`h-6 w-6 ${link.cor}`} />
                      </div>
                      <CardTitle className="text-lg">{link.titulo}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-slate-600 mb-3">
                      {link.descricao}
                    </CardDescription>
                    <a 
                      href={link.url}
                      className="flex items-center gap-1 text-sm text-teal-600 hover:text-teal-700 font-medium"
                    >
                      Acessar
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default MetodologiaEmpresaPage;
