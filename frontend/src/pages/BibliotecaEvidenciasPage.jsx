import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import {
  BookOpen, Search, FileText, ClipboardList, Users, Shield,
  ArrowLeft, Info, CheckCircle2, AlertCircle, Copy, Clock,
  ChevronDown, Loader2, Filter, Target, Briefcase
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert';

const API = process.env.REACT_APP_BACKEND_URL;

export default function BibliotecaEvidenciasPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resumo, setResumo] = useState(null);
  const [templatesPorAcao, setTemplatesPorAcao] = useState([]);
  const [templatesTrilha, setTemplatesTrilha] = useState([]);
  const [templatesObrigatorios, setTemplatesObrigatorios] = useState([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('acao');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [modo, setModo] = useState('ativas'); // 'ativas' ou 'catalogo'

  useEffect(() => {
    fetchTemplates();
  }, [modo]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Buscar resumo e templates em paralelo (incluindo modo para templates por ação)
      const [resumoRes, acoesRes, trilhaRes, obrigRes] = await Promise.all([
        axios.get(`${API}/api/nr1/biblioteca-evidencias/resumo`),
        axios.get(`${API}/api/nr1/biblioteca-evidencias/templates?tipo=acao&modo=${modo}`),
        axios.get(`${API}/api/nr1/biblioteca-evidencias/templates?tipo=trilha`),
        axios.get(`${API}/api/nr1/biblioteca-evidencias/templates?tipo=obrigatoria`)
      ]);
      
      setResumo(resumoRes.data);
      setTemplatesPorAcao(acoesRes.data.templates || []);
      setTemplatesTrilha(trilhaRes.data.templates || []);
      setTemplatesObrigatorios(obrigRes.data.templates || []);
    } catch (err) {
      console.error('Erro ao carregar templates:', err);
      setError('Não foi possível carregar os templates de evidências.');
      toast.error('Erro ao carregar templates');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Modelo copiado para a área de transferência');
  };

  // Filtrar templates pelo texto de busca
  const filterTemplates = (templates) => {
    if (!search) return templates;
    const termo = search.toLowerCase();
    return templates.filter(t => 
      t.nome?.toLowerCase().includes(termo) ||
      t.descricao?.toLowerCase().includes(termo) ||
      t.codigo?.toLowerCase().includes(termo)
    );
  };

  const getActiveTemplates = () => {
    switch (activeTab) {
      case 'acao':
        return filterTemplates(templatesPorAcao);
      case 'trilha':
        return filterTemplates(templatesTrilha);
      case 'obrigatoria':
        return filterTemplates(templatesObrigatorios);
      default:
        return [];
    }
  };

  const TemplateCard = ({ template }) => (
    <AccordionItem value={template.codigo} className="border border-slate-700 rounded-lg mb-3 overflow-hidden">
      <AccordionTrigger className="px-4 py-3 hover:bg-slate-800/50 [&[data-state=open]]:bg-slate-800/50">
        <div className="flex items-start gap-3 text-left w-full">
          <Badge className="bg-teal-600 shrink-0">{template.codigo}</Badge>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-white">{template.nome}</h4>
            <p className="text-sm text-slate-400 line-clamp-1">{template.descricao}</p>
          </div>
          <Badge variant="outline" className="border-slate-600 text-slate-400 shrink-0">
            {template.retencao_anos} anos
          </Badge>
        </div>
      </AccordionTrigger>
      <AccordionContent className="px-4 pb-4 bg-slate-800/30">
        <div className="space-y-4 pt-2">
          {/* Descrição */}
          <div>
            <h5 className="text-sm font-medium text-teal-400 mb-1 flex items-center gap-2">
              <Info className="h-4 w-4" /> Descrição
            </h5>
            <p className="text-sm text-slate-300">{template.descricao}</p>
          </div>

          {/* Como Coletar */}
          <div>
            <h5 className="text-sm font-medium text-amber-400 mb-1 flex items-center gap-2">
              <ClipboardList className="h-4 w-4" /> Como Coletar
            </h5>
            <div className="text-sm text-slate-300 whitespace-pre-line bg-slate-900/50 p-3 rounded-lg">
              {template.como_coletar}
            </div>
          </div>

          {/* Modelo de Texto */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <h5 className="text-sm font-medium text-purple-400 flex items-center gap-2">
                <FileText className="h-4 w-4" /> Modelo de Texto Pronto
              </h5>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs text-purple-400 hover:text-purple-300"
                onClick={() => copyToClipboard(template.modelo_texto)}
              >
                <Copy className="h-3 w-3 mr-1" /> Copiar
              </Button>
            </div>
            <pre className="text-xs text-slate-300 bg-slate-900 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap font-mono border border-slate-700 max-h-64 overflow-y-auto">
              {template.modelo_texto}
            </pre>
          </div>

          {/* Formatos e Retenção */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h5 className="text-sm font-medium text-blue-400 mb-2 flex items-center gap-2">
                <Target className="h-4 w-4" /> Formatos Aceitos
              </h5>
              <div className="flex flex-wrap gap-1">
                {template.formatos_aceitos?.map((formato, i) => (
                  <Badge key={i} variant="outline" className="border-blue-600 text-blue-400 text-xs">
                    {formato}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <h5 className="text-sm font-medium text-rose-400 mb-2 flex items-center gap-2">
                <Clock className="h-4 w-4" /> Retenção
              </h5>
              <Badge className="bg-rose-600">{template.retencao_anos} anos</Badge>
            </div>
          </div>

          {/* Requisitos Mínimos */}
          <div>
            <h5 className="text-sm font-medium text-green-400 mb-2 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Requisitos Mínimos
            </h5>
            <ul className="text-sm text-slate-300 space-y-1">
              {template.requisitos_minimos?.map((req, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Carregando templates de evidências...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 p-6">
        <Alert className="bg-red-500/10 border-red-500/30 max-w-xl mx-auto">
          <AlertCircle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-400">
            {error}
            <Button onClick={fetchTemplates} variant="link" className="text-red-400 underline ml-2">
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const activeTemplates = getActiveTemplates();

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="biblioteca-evidencias-page">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-teal-400" />
                Biblioteca de Evidências
              </h1>
              <p className="text-slate-400 text-sm">
                Templates instrucionais para coleta de evidências NR-1 
                {modo === 'catalogo' ? ' (catálogo completo)' : ' (16 ações ativas)'}
              </p>
            </div>
          </div>
          {/* Toggle Modo */}
          <div className="flex items-center gap-2 bg-slate-700 p-1 rounded-lg">
            <Button
              size="sm"
              variant={modo === 'ativas' ? 'default' : 'ghost'}
              onClick={() => setModo('ativas')}
              className={modo === 'ativas' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'text-slate-300 hover:text-white'}
            >
              Por Ação (16)
            </Button>
            <Button
              size="sm"
              variant={modo === 'catalogo' ? 'default' : 'ghost'}
              onClick={() => setModo('catalogo')}
              className={modo === 'catalogo' ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'text-slate-300 hover:text-white'}
            >
              Por Ação (30)
            </Button>
          </div>
        </div>
      </header>

      {/* Stats Banner */}
      {resumo && (
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-teal-500/10 border-teal-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-teal-400 text-sm">Por Ação</p>
                    <p className="text-2xl font-bold text-white">{resumo.templates_por_acao?.total}</p>
                  </div>
                  <Briefcase className="h-8 w-8 text-teal-400 opacity-50" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-purple-500/10 border-purple-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-400 text-sm">Trilha</p>
                    <p className="text-2xl font-bold text-white">{resumo.templates_trilha?.total}</p>
                  </div>
                  <Target className="h-8 w-8 text-purple-400 opacity-50" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-amber-500/10 border-amber-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-400 text-sm">Obrigatórias</p>
                    <p className="text-2xl font-bold text-white">{resumo.templates_obrigatorios?.total}</p>
                  </div>
                  <Shield className="h-8 w-8 text-amber-400 opacity-50" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-700/50 border-slate-600">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-400 text-sm">Total Geral</p>
                    <p className="text-2xl font-bold text-white">{resumo.total_geral}</p>
                  </div>
                  <BookOpen className="h-8 w-8 text-slate-400 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pb-6">
        {/* Search */}
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar templates por nome, código ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-slate-800 border border-slate-700 mb-4">
            <TabsTrigger 
              value="acao" 
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
            >
              <Briefcase className="h-4 w-4 mr-2" />
              Por Ação ({templatesPorAcao.length})
            </TabsTrigger>
            <TabsTrigger 
              value="trilha"
              className="data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              <Target className="h-4 w-4 mr-2" />
              Trilha ({templatesTrilha.length})
            </TabsTrigger>
            <TabsTrigger 
              value="obrigatoria"
              className="data-[state=active]:bg-amber-600 data-[state=active]:text-white"
            >
              <Shield className="h-4 w-4 mr-2" />
              Obrigatórias ({templatesObrigatorios.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="acao">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="border-b border-slate-700">
                <CardTitle className="text-teal-400 flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Templates por Ação ({filterTemplates(templatesPorAcao).length} de {templatesPorAcao.length})
                </CardTitle>
                <CardDescription className="text-slate-400">
                  {modo === 'catalogo' 
                    ? 'Templates de evidências vinculados às 30 ações do catálogo completo'
                    : 'Templates de evidências vinculados às 16 ações ativas da Fase 1'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                {filterTemplates(templatesPorAcao).length === 0 ? (
                  <p className="text-slate-400 text-center py-8">Nenhum template encontrado</p>
                ) : (
                  <Accordion type="single" collapsible className="w-full">
                    {filterTemplates(templatesPorAcao).map((template) => (
                      <TemplateCard key={template.codigo} template={template} />
                    ))}
                  </Accordion>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trilha">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="border-b border-slate-700">
                <CardTitle className="text-purple-400 flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Templates da Trilha ({filterTemplates(templatesTrilha).length} de {templatesTrilha.length})
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Templates de evidências para a trilha completa de campanha NR-1
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                {filterTemplates(templatesTrilha).length === 0 ? (
                  <p className="text-slate-400 text-center py-8">Nenhum template encontrado</p>
                ) : (
                  <Accordion type="single" collapsible className="w-full">
                    {filterTemplates(templatesTrilha).map((template) => (
                      <TemplateCard key={template.codigo} template={template} />
                    ))}
                  </Accordion>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="obrigatoria">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="border-b border-slate-700">
                <CardTitle className="text-amber-400 flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Templates Obrigatórios ({filterTemplates(templatesObrigatorios).length} de {templatesObrigatorios.length})
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Documentos obrigatórios: PGR, PCMSO, Políticas, Relatórios NR-1
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                {filterTemplates(templatesObrigatorios).length === 0 ? (
                  <p className="text-slate-400 text-center py-8">Nenhum template encontrado</p>
                ) : (
                  <Accordion type="single" collapsible className="w-full">
                    {filterTemplates(templatesObrigatorios).map((template) => (
                      <TemplateCard key={template.codigo} template={template} />
                    ))}
                  </Accordion>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
