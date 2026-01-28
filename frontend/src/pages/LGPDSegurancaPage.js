import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, Lock, Eye, Database, Users, Clock, FileText, 
  AlertTriangle, Mail, Download, ChevronRight, CheckCircle2,
  Key, Server, UserCheck, Bell, ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API = process.env.REACT_APP_BACKEND_URL;

function LGPDSegurancaPage() {
  const handleDownloadPDF = () => {
    window.open(`${API}/api/public/lgpd-checklist-pdf`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="lgpd-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE OFICIAL NR-1
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                  Entrar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Hero */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-teal-500/20 rounded-2xl mb-6">
            <Shield className="w-10 h-10 text-teal-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            LGPD & Segurança de Dados
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Como protegemos dados e como sua empresa mantém evidências para auditorias.
          </p>
        </div>

        {/* Seção 1: Bases LGPD */}
        <Card className="bg-slate-800/50 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Database className="w-5 h-5 text-blue-400" />
              </div>
              Bases LGPD e Finalidade
            </CardTitle>
            <CardDescription className="text-slate-400">
              Tratamento de dados em conformidade com a Lei Geral de Proteção de Dados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-700/30 rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <h4 className="font-semibold text-white">Dados Coletados</h4>
                </div>
                <p className="text-slate-400 text-sm">
                  Mínimo necessário: setor, cargo, turno. Respostas de avaliação são anônimas por padrão.
                </p>
              </div>
              
              <div className="p-4 bg-slate-700/30 rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <h4 className="font-semibold text-white">Finalidade</h4>
                </div>
                <p className="text-slate-400 text-sm">
                  Gestão de riscos psicossociais e geração de evidências para conformidade NR-1/PGR.
                </p>
              </div>
              
              <div className="p-4 bg-slate-700/30 rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <h4 className="font-semibold text-white">Retenção</h4>
                </div>
                <p className="text-slate-400 text-sm">
                  Padrão de 24 meses, configurável conforme política da empresa e requisitos legais.
                </p>
              </div>
              
              <div className="p-4 bg-slate-700/30 rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <h4 className="font-semibold text-white">Direitos do Titular</h4>
                </div>
                <p className="text-slate-400 text-sm">
                  Acesso, correção e exclusão de dados pessoais quando aplicável.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Seção 2: Segurança Técnica */}
        <Card className="bg-slate-800/50 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Lock className="w-5 h-5 text-purple-400" />
              </div>
              Segurança Técnica
            </CardTitle>
            <CardDescription className="text-slate-400">
              Medidas técnicas implementadas para proteção dos dados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { icon: UserCheck, title: "Controle de Acesso", desc: "Perfis: Admin, Rep, Contabilidade, Empresa-RH" },
                { icon: FileText, title: "Logs de Auditoria", desc: "Registro de todos os acessos e alterações" },
                { icon: Clock, title: "Tokens com Expiração", desc: "Links e aceites com validade limitada" },
                { icon: Server, title: "Backup Automático", desc: "Backups diários com política de retenção" },
                { icon: Shield, title: "Criptografia", desc: "HTTPS/TLS em trânsito, dados armazenados seguros" },
                { icon: Key, title: "Senha Segura", desc: "Política de senha forte e reset por email" },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-slate-700/20 rounded-lg">
                  <item.icon className="w-5 h-5 text-purple-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-white text-sm">{item.title}</h4>
                    <p className="text-slate-500 text-xs">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Seção 3: Governança */}
        <Card className="bg-slate-800/50 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3">
              <div className="p-2 bg-amber-500/20 rounded-lg">
                <Eye className="w-5 h-5 text-amber-400" />
              </div>
              Governança e Operação
            </CardTitle>
            <CardDescription className="text-slate-400">
              Quem pode ver o quê — controle granular de acessos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 border border-slate-600 rounded-lg">
                <h4 className="font-semibold text-white mb-3">Matriz de Acesso</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-sm">
                    <span className="px-2 py-1 bg-teal-500/20 text-teal-400 rounded text-xs font-medium w-28">Empresa-RH</span>
                    <span className="text-slate-400">→ Apenas dados e dashboards da própria empresa</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs font-medium w-28">Contabilidade</span>
                    <span className="text-slate-400">→ Apenas empresas vinculadas na carteira</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs font-medium w-28">Representante</span>
                    <span className="text-slate-400">→ Apenas funil e carteira própria</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs font-medium w-28">Admin</span>
                    <span className="text-slate-400">→ Gestão completa com auditoria de ações</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 border border-slate-600 rounded-lg">
                <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Procedimento de Incidentes
                </h4>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div className="flex items-start gap-2">
                    <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-white font-medium">Canal de Contato</p>
                      <p className="text-teal-400">suporte@nr1.com.br</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-white font-medium">Prazo de Análise</p>
                      <p className="text-slate-400">Até 72 horas</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-white font-medium">Registro</p>
                      <p className="text-slate-400">Documentado e rastreável</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-teal-600/20 to-cyan-600/20 border border-teal-500/30 rounded-2xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">
            Quer saber mais ou ver a plataforma em ação?
          </h2>
          <p className="text-slate-400 mb-6 max-w-xl mx-auto">
            Agende uma demonstração ou baixe nosso checklist completo de conformidade LGPD.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/demo">
              <Button className="bg-teal-600 hover:bg-teal-700 h-12 px-6" data-testid="btn-demo">
                Ver Demo
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button variant="outline" className="border-slate-500 text-white hover:bg-slate-700 h-12 px-6" data-testid="btn-contato">
                Falar com Especialista
              </Button>
            </Link>
            <Button 
              onClick={handleDownloadPDF}
              variant="outline" 
              className="border-green-500 text-green-400 hover:bg-green-500/10 h-12 px-6"
              data-testid="btn-download-pdf"
            >
              <Download className="w-4 h-4 mr-2" />
              Baixar Checklist LGPD (PDF)
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais</p>
          <div className="flex items-center justify-center gap-6 mt-4">
            <Link to="/metodologia" className="text-teal-400 hover:underline">Metodologia</Link>
            <Link to="/evidencias" className="text-teal-400 hover:underline">Evidências</Link>
            <Link to="/planos" className="text-teal-400 hover:underline">Planos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LGPDSegurancaPage;
