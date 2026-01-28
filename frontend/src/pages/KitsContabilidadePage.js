import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Download, Copy, FileText, CheckCircle2, ArrowLeft,
  MessageSquare, Phone, Mail, Building2, Users, TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Textos para copiar
const SCRIPTS = {
  whatsapp_curto: `Olá, [NOME], tudo bem? Estamos ajudando empresas a se organizarem para a NR-1 Psicossocial 2026 com uma plataforma que gera relatório e evidências para o PGR. Se fizer sentido, te envio um planner gratuito e uma demonstração. Quer receber?`,
  
  whatsapp_medio: `Oi, [NOME]! Tudo bem?

Estou entrando em contato porque a partir de 2026 entra em vigor a obrigatoriedade da gestão de riscos psicossociais na NR-1.

Temos uma plataforma que ajuda empresas a se adequarem de forma simples: aplicação via link/QR, dashboard em tempo real e relatório pronto para anexar ao PGR.

Posso te enviar um planner gratuito e uma demo rápida?`,
  
  email_apresentacao: `Assunto: NR-1 Psicossocial 2026 — Solução para seus clientes

Olá, [NOME],

A partir de 2026, a gestão de riscos psicossociais passa a ser exigência da NR-1. Empresas precisarão apresentar evidências de avaliação, gestão e plano de ação.

Desenvolvemos uma plataforma que permite:
✓ Aplicar avaliação via link, QR Code ou WhatsApp
✓ Segmentar por setor, cargo e turno
✓ Acompanhar participação em tempo real
✓ Gerar relatório PDF pronto para o PGR
✓ Armazenar trilha de evidências para auditoria

Como contabilidade parceira, você pode oferecer esta solução aos seus clientes de forma ética e ainda gerar receita recorrente (30% de comissão).

Posso enviar um planner gratuito e agendar uma demonstração de 15 minutos?

Atenciosamente,
[SEU NOME]`,
  
  roteiro_ligacao: `[ABERTURA - 10 segundos]
"Olá, [NOME], aqui é [SEU NOME] da [SUA CONTABILIDADE]. Tudo bem?"

[CONTEXTO - 15 segundos]
"Estou ligando porque a partir de 2026 entra em vigor a obrigatoriedade de gestão de riscos psicossociais na NR-1. Muitas empresas ainda não sabem como vão se adequar."

[SOLUÇÃO - 20 segundos]
"Temos uma plataforma que resolve isso de forma simples: aplicação por link ou QR, dashboard em tempo real e relatório pronto para o PGR. Tudo documentado para auditoria."

[CTA - 10 segundos]
"Posso te enviar um planner gratuito e marcar 15 minutos para te mostrar como funciona?"

[OBJEÇÕES COMUNS]
- "Não tenho tempo agora" → "Entendo! Posso te mandar o material por email e você vê quando puder?"
- "Já tenho fornecedor" → "Ótimo! Nosso diferencial é a trilha de evidências para auditoria. Vale comparar."
- "Vou pensar" → "Perfeito! Te envio o planner. Posso te ligar semana que vem?"`,
  
  post_linkedin: `🚨 NR-1 Psicossocial 2026: Sua empresa está preparada?

A partir do próximo ano, a gestão de riscos psicossociais passa a ser obrigatória. Isso significa que empresas precisarão:

✅ Aplicar instrumentos de avaliação validados
✅ Consolidar resultados por setor/cargo
✅ Gerar relatórios com matriz de risco
✅ Produzir evidências para o PGR

A boa notícia? Existe uma forma simples de fazer isso.

Nossa plataforma permite aplicar avaliações via link, QR Code ou WhatsApp, com dashboard em tempo real e relatório pronto para auditoria.

Quer saber mais? Comente "QUERO" ou me chame no privado.

#NR1 #SST #RH #Compliance #GestãoDePessoas`,
  
  mensagem_indicacao: `Olá, [NOME]!

Tenho um contato que pode te ajudar com a adequação à NR-1 Psicossocial 2026.

Eles têm uma plataforma que aplica avaliação por link/QR, gera relatório para o PGR e mantém todas as evidências organizadas para auditoria.

Vou passar seu contato para eles entrarem em contato. Pode ser?

[Link de cadastro: SEU_LINK_DE_INDICACAO]`
};

// ScriptCard Component - defined outside to avoid re-creation on each render
const ScriptCard = ({ title, description, scriptKey, icon: Icon, scripts, copiedScript, onCopy }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 rounded-lg">
          <Icon className="h-5 w-5 text-blue-600" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>
      <Button
        size="sm"
        variant={copiedScript === scriptKey ? "default" : "outline"}
        onClick={() => onCopy(scriptKey, scripts[scriptKey])}
        className={copiedScript === scriptKey ? "bg-green-600" : ""}
        data-testid={`copy-${scriptKey}`}
      >
        {copiedScript === scriptKey ? (
          <>
            <CheckCircle2 className="h-4 w-4 mr-1" />
            Copiado!
          </>
        ) : (
          <>
            <Copy className="h-4 w-4 mr-1" />
            Copiar
          </>
        )}
      </Button>
    </div>
    <div className="bg-slate-50 rounded-lg p-4 max-h-48 overflow-y-auto">
      <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">
        {scripts[scriptKey]}
      </pre>
    </div>
  </div>
);

function KitsContabilidadePage() {
  const [downloading, setDownloading] = useState(null);
  const [copiedScript, setCopiedScript] = useState(null);

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedScript(key);
    toast.success('Texto copiado!');
    setTimeout(() => setCopiedScript(null), 2000);
  };

  const handleDownloadPdf = async (kitId, filename) => {
    setDownloading(kitId);
    try {
      const response = await fetch(`${API}/kits/download/${kitId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        if (response.status === 403) {
          toast.error('Assine o contrato para baixar os kits');
          return;
        }
        throw new Error('Erro ao baixar');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download iniciado!');
    } catch (error) {
      console.error('Error downloading:', error);
      toast.error('Erro ao baixar arquivo');
    } finally {
      setDownloading(null);
    }
  };

  const ScriptCard = ({ title, description, scriptKey, icon: Icon }) => (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Icon className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <p className="text-sm text-slate-500">{description}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant={copiedScript === scriptKey ? "default" : "outline"}
          onClick={() => handleCopy(scriptKey, SCRIPTS[scriptKey])}
          className={copiedScript === scriptKey ? "bg-green-600" : ""}
          data-testid={`copy-${scriptKey}`}
        >
          {copiedScript === scriptKey ? (
            <>
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Copiado!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-1" />
              Copiar
            </>
          )}
        </Button>
      </div>
      <div className="bg-slate-50 rounded-lg p-4 max-h-48 overflow-y-auto">
        <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">
          {SCRIPTS[scriptKey]}
        </pre>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50" data-testid="kits-contabilidade-page">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <Link 
            to="/dashboard/contabilidade" 
            className="inline-flex items-center text-blue-100 hover:text-white mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar ao Dashboard
          </Link>
          <h1 className="text-3xl font-bold">Kit Parceiro Contabilidade</h1>
          <p className="text-blue-100 mt-2">
            Materiais completos para prospectar e converter empresas
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Tabs defaultValue="pdfs" className="space-y-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="pdfs" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <FileText className="h-4 w-4 mr-2" />
              PDFs Oficiais
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">
              <MessageSquare className="h-4 w-4 mr-2" />
              Scripts WhatsApp
            </TabsTrigger>
            <TabsTrigger value="email" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              <Mail className="h-4 w-4 mr-2" />
              Templates Email
            </TabsTrigger>
            <TabsTrigger value="telefone" className="data-[state=active]:bg-orange-600 data-[state=active]:text-white">
              <Phone className="h-4 w-4 mr-2" />
              Roteiro Ligação
            </TabsTrigger>
            <TabsTrigger value="social" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              <Users className="h-4 w-4 mr-2" />
              Redes Sociais
            </TabsTrigger>
          </TabsList>

          {/* PDFs Tab */}
          <TabsContent value="pdfs" className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                Kits Oficiais em PDF
              </h2>
              <p className="text-slate-600 mb-6">
                PDFs profissionais prontos para enviar aos seus clientes e prospects.
              </p>
              
              <div className="grid md:grid-cols-2 gap-4">
                {/* Kit Principal Contabilidade */}
                <div className="border border-blue-200 bg-blue-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-600 rounded-lg">
                      <Building2 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit Parceira Contábil</h3>
                      <p className="text-sm text-slate-500">10-12 páginas • Completo</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_contabilidade', 'kit_contabilidade_v1.pdf')}
                    disabled={downloading === 'kit_contabilidade'}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="download-kit-contabilidade"
                  >
                    {downloading === 'kit_contabilidade' ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Baixar PDF
                      </>
                    )}
                  </Button>
                </div>

                {/* Kit Empresa (para enviar ao cliente) */}
                <div className="border border-green-200 bg-green-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-green-600 rounded-lg">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit para Empresas</h3>
                      <p className="text-sm text-slate-500">8-10 páginas • Para clientes</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_empresa', 'kit_empresa_v1.pdf')}
                    disabled={downloading === 'kit_empresa'}
                    className="bg-green-600 hover:bg-green-700"
                    data-testid="download-kit-empresa"
                  >
                    {downloading === 'kit_empresa' ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Baixar PDF
                      </>
                    )}
                  </Button>
                </div>

                {/* Kit Telemedicina Contabilidade */}
                <div className="border border-purple-200 bg-purple-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-purple-600 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit Telemedicina</h3>
                      <p className="text-sm text-slate-500">4-6 páginas • Cross-sell</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_telemedicina_contabilidade', 'kit_telemedicina_contabilidade_v1.pdf')}
                    disabled={downloading === 'kit_telemedicina_contabilidade'}
                    className="bg-purple-600 hover:bg-purple-700"
                    data-testid="download-kit-telemedicina"
                  >
                    {downloading === 'kit_telemedicina_contabilidade' ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Baixar PDF
                      </>
                    )}
                  </Button>
                </div>

                {/* Kit Telemedicina Empresa */}
                <div className="border border-teal-200 bg-teal-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-teal-600 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Telemedicina (Empresas)</h3>
                      <p className="text-sm text-slate-500">4-6 páginas • Para clientes</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_telemedicina_empresa', 'kit_telemedicina_empresa_v1.pdf')}
                    disabled={downloading === 'kit_telemedicina_empresa'}
                    className="bg-teal-600 hover:bg-teal-700"
                    data-testid="download-kit-telemedicina-empresa"
                  >
                    {downloading === 'kit_telemedicina_empresa' ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Baixar PDF
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* WhatsApp Tab */}
          <TabsContent value="whatsapp" className="space-y-4">
            <ScriptCard
              title="WhatsApp Curto"
              description="Mensagem rápida para primeiro contato"
              scriptKey="whatsapp_curto"
              icon={MessageSquare}
            />
            <ScriptCard
              title="WhatsApp Médio"
              description="Mensagem mais completa com contexto"
              scriptKey="whatsapp_medio"
              icon={MessageSquare}
            />
            <ScriptCard
              title="Mensagem de Indicação"
              description="Para pedir indicação de contatos"
              scriptKey="mensagem_indicacao"
              icon={Users}
            />
          </TabsContent>

          {/* Email Tab */}
          <TabsContent value="email" className="space-y-4">
            <ScriptCard
              title="Email de Apresentação"
              description="Template completo para primeiro contato por email"
              scriptKey="email_apresentacao"
              icon={Mail}
            />
          </TabsContent>

          {/* Telefone Tab */}
          <TabsContent value="telefone" className="space-y-4">
            <ScriptCard
              title="Roteiro de Ligação"
              description="Script completo com objeções e respostas"
              scriptKey="roteiro_ligacao"
              icon={Phone}
            />
          </TabsContent>

          {/* Social Tab */}
          <TabsContent value="social" className="space-y-4">
            <ScriptCard
              title="Post LinkedIn"
              description="Texto pronto para postar no LinkedIn"
              scriptKey="post_linkedin"
              icon={Users}
            />
          </TabsContent>
        </Tabs>

        {/* Tips Section */}
        <div className="mt-8 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-6">
          <h3 className="font-semibold text-amber-900 mb-3">Dicas de Uso</h3>
          <ul className="space-y-2 text-sm text-amber-800">
            <li>• <strong>Personalize</strong>: Substitua [NOME], [SUA CONTABILIDADE] e outros campos</li>
            <li>• <strong>Seu link</strong>: Use sempre seu link de indicação ao compartilhar</li>
            <li>• <strong>Follow-up</strong>: Se não responder em 3 dias, envie um lembrete educado</li>
            <li>• <strong>Horário</strong>: Envie mensagens comerciais entre 9h e 18h</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default KitsContabilidadePage;
