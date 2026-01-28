import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Download, Copy, FileText, CheckCircle2, ArrowLeft,
  MessageSquare, Phone, Mail, Building2, Users, TrendingUp, Target
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Textos para copiar - Representante
const SCRIPTS = {
  whatsapp_contabilidade: `Olá, [NOME]! Tudo bem?

Sou representante comercial de uma plataforma de NR-1 Psicossocial que ajuda contabilidades a oferecerem uma solução completa para seus clientes empresariais.

A partir de 2026, empresas precisarão evidenciar gestão de riscos psicossociais. Com nossa plataforma, seus clientes aplicam avaliação por link/QR, acompanham em tempo real e geram relatório pronto para o PGR.

E o melhor: você recebe 20% de comissão recorrente por empresa ativa.

Posso te enviar um kit completo e marcar uma demo de 10 minutos?`,
  
  whatsapp_empresa: `Oi, [NOME]! Tudo bem?

A partir de 2026, a gestão de riscos psicossociais passa a ser obrigatória na NR-1.

Temos uma plataforma que simplifica todo o processo:
✅ Aplicação via link, QR Code ou WhatsApp
✅ Dashboard em tempo real
✅ Relatório pronto para o PGR
✅ Trilha de evidências para auditoria

Posso te enviar um planner gratuito e marcar uma demonstração rápida?`,
  
  email_contabilidade: `Assunto: Parceria NR-1 Psicossocial — 20% de comissão recorrente

Olá, [NOME],

Sou [SEU NOME], representante comercial da plataforma CONTABILIDADE OFICIAL NR-1.

Com a obrigatoriedade da gestão de riscos psicossociais em 2026, contabilidades têm uma oportunidade única de se posicionar como parceiras estratégicas dos seus clientes.

Nossa plataforma permite:
✓ Aplicar avaliação via link, QR Code ou WhatsApp
✓ Acompanhar participação em tempo real
✓ Gerar relatório PDF pronto para o PGR
✓ Armazenar trilha de evidências para auditoria

PARA A CONTABILIDADE:
• Sem mensalidade ou taxa de adesão
• 20% de comissão recorrente por empresa ativa
• Dashboard para acompanhar carteira e comissões
• Kit completo de materiais para oferecer aos clientes

Posso enviar o kit do parceiro e agendar 15 minutos para uma demonstração?

Atenciosamente,
[SEU NOME]
[TELEFONE]`,
  
  roteiro_ligacao_contabilidade: `[ABERTURA - 10 segundos]
"Olá, [NOME], aqui é [SEU NOME]. Tudo bem? Sou representante da plataforma NR-1 Psicossocial."

[GANCHO - 15 segundos]
"Estou entrando em contato porque a partir de 2026 entra a obrigatoriedade de gestão de riscos psicossociais. Muitas contabilidades estão se posicionando como parceiras estratégicas para ajudar seus clientes."

[PROPOSTA - 20 segundos]
"Temos uma plataforma que permite oferecer essa solução de forma simples: aplicação por link/QR, dashboard em tempo real e relatório para o PGR. A contabilidade não paga nada e recebe 20% de comissão recorrente."

[CTA - 10 segundos]
"Posso te enviar o kit do parceiro e marcar 10 minutos para te mostrar a plataforma?"

[OBJEÇÕES]
- "Não tenho tempo" → "Entendo! Mando o kit por email, você vê quando puder e me diz se faz sentido conversar."
- "Já tenho algo" → "Ótimo! Nosso diferencial é a trilha de evidências e a comissão de 20%. Vale comparar."
- "Meus clientes são pequenos" → "Temos planos a partir de R$ 199/mês. Cabe em empresas de 5 colaboradores."`,
  
  checklist_prospecao: `CHECKLIST DE PROSPECÇÃO — PRIMEIROS 7 DIAS

DIA 1-2: PREPARAÇÃO
☐ Configurar painel e link de indicação
☐ Baixar todos os PDFs do kit
☐ Listar 30 contabilidades por cidade
☐ Segmentar por tamanho (pequena/média/grande)

DIA 3-4: PRIMEIRO CONTATO
☐ Enviar 30 mensagens WhatsApp (script curto)
☐ Enviar 20 emails (template apresentação)
☐ Fazer 10 ligações (roteiro pronto)

DIA 5-6: FOLLOW-UP
☐ Recontatar quem abriu/respondeu
☐ Enviar kit do parceiro para interessados
☐ Agendar demos

DIA 7: FECHAMENTO
☐ Fazer demos agendadas
☐ Enviar propostas
☐ Marcar ativações piloto

META: 2 contabilidades ativas em 7 dias`,
  
  abordagem_80_20: `ESTRATÉGIA 80/20 — ONDE FOCAR

PÚBLICO PRIORITÁRIO (80% do esforço):
➜ Contabilidades de médio porte (50-200 clientes)
➜ Contabilidades em cidades de 100k+ habitantes
➜ Contabilidades com foco em indústria/construção/logística

SEGMENTOS COM URGÊNCIA:
✓ Construção Civil (alta pressão, fiscalização frequente)
✓ Indústria (turnos, riscos físicos + psicossociais)
✓ Logística (jornadas longas, pressão por metas)
✓ Call Center (estresse, burnout documentado)
✓ Varejo (alta rotatividade, gestão de pessoas)

COMO ENCONTRAR:
• LinkedIn: "contador" + cidade
• Google Maps: "contabilidade" + cidade
• Associações: SESCON, CRC estadual
• Indicações de clientes existentes

PITCH RÁPIDO:
"Ajudo contabilidades a oferecerem NR-1 psicossocial com dashboard e relatório. Sem mensalidade, 20% de comissão. Posso mandar o kit?"`,
  
  simulador_ganhos: `SIMULADOR DE GANHOS — REPRESENTANTE

CENÁRIO CONSERVADOR (3 meses):
• 5 contabilidades ativas
• 6 empresas por contabilidade
• Média 80 colaboradores/empresa
• Preço médio R$ 8,90/colaborador

CÁLCULO:
5 cont × 6 emp × 80 colab × R$ 8,90 = R$ 21.360/mês (receita bruta)
Comissão representante (20%): R$ 4.272/mês

CENÁRIO OTIMISTA (6 meses):
• 15 contabilidades ativas
• 8 empresas por contabilidade
• Média 100 colaboradores/empresa

CÁLCULO:
15 × 8 × 100 × R$ 8,90 = R$ 106.800/mês (receita bruta)
Comissão representante (20%): R$ 21.360/mês

+ TELEMEDICINA (CROSS-SELL):
• R$ 24,50/colaborador/mês
• Comissão 5%
• Potencial adicional significativo após primeira entrega NR-1`
};

// ScriptCard Component - defined outside to avoid re-creation on each render
const ScriptCard = ({ title, description, scriptKey, icon: Icon, scripts, copiedScript, onCopy }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-indigo-100 rounded-lg">
          <Icon className="h-5 w-5 text-indigo-600" />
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
    <div className="bg-slate-50 rounded-lg p-4 max-h-64 overflow-y-auto">
      <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">
        {scripts[scriptKey]}
      </pre>
    </div>
  </div>
);

function KitsRepresentantePage() {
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

  return (
    <div className="min-h-screen bg-slate-50" data-testid="kits-representante-page">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <Link 
            to="/dashboard/representante" 
            className="inline-flex items-center text-indigo-100 hover:text-white mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar ao Dashboard
          </Link>
          <h1 className="text-3xl font-bold">Kit Representante Comercial</h1>
          <p className="text-indigo-100 mt-2">
            Playbook completo para prospectar contabilidades e empresas
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Tabs defaultValue="pdfs" className="space-y-6">
          <TabsList className="bg-white border flex-wrap">
            <TabsTrigger value="pdfs" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              <FileText className="h-4 w-4 mr-2" />
              PDFs
            </TabsTrigger>
            <TabsTrigger value="contabilidades" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Building2 className="h-4 w-4 mr-2" />
              Para Contabilidades
            </TabsTrigger>
            <TabsTrigger value="empresas" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">
              <Users className="h-4 w-4 mr-2" />
              Para Empresas
            </TabsTrigger>
            <TabsTrigger value="estrategia" className="data-[state=active]:bg-orange-600 data-[state=active]:text-white">
              <Target className="h-4 w-4 mr-2" />
              Estratégia
            </TabsTrigger>
            <TabsTrigger value="ganhos" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <TrendingUp className="h-4 w-4 mr-2" />
              Simulador
            </TabsTrigger>
          </TabsList>

          {/* PDFs Tab */}
          <TabsContent value="pdfs" className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                Kits Oficiais em PDF
              </h2>
              <p className="text-slate-600 mb-6">
                PDFs profissionais para apresentar a contabilidades e empresas.
              </p>
              
              <div className="grid md:grid-cols-2 gap-4">
                {/* Kit Representante */}
                <div className="border border-indigo-200 bg-indigo-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-600 rounded-lg">
                      <Target className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit Representante</h3>
                      <p className="text-sm text-slate-500">10-12 páginas • Seu playbook</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_representante', 'kit_representante_v1.pdf')}
                    disabled={downloading === 'kit_representante'}
                    className="bg-indigo-600 hover:bg-indigo-700"
                    data-testid="download-kit-representante"
                  >
                    {downloading === 'kit_representante' ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Baixar PDF
                      </>
                    )}
                  </Button>
                </div>

                {/* Kit Contabilidade */}
                <div className="border border-blue-200 bg-blue-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-600 rounded-lg">
                      <Building2 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit Contabilidade</h3>
                      <p className="text-sm text-slate-500">10-12 páginas • Para parceiros</p>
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

                {/* Kit Empresa */}
                <div className="border border-green-200 bg-green-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-green-600 rounded-lg">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit Empresa</h3>
                      <p className="text-sm text-slate-500">8-10 páginas • Para clientes finais</p>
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

                {/* Kit Telemedicina */}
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
                    onClick={() => handleDownloadPdf('kit_telemedicina_representante', 'kit_telemedicina_representante_v1.pdf')}
                    disabled={downloading === 'kit_telemedicina_representante'}
                    className="bg-purple-600 hover:bg-purple-700"
                    data-testid="download-kit-telemedicina"
                  >
                    {downloading === 'kit_telemedicina_representante' ? (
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

          {/* Contabilidades Tab */}
          <TabsContent value="contabilidades" className="space-y-4">
            <ScriptCard
              title="WhatsApp para Contabilidade"
              description="Mensagem de abertura para prospectar contabilidades"
              scriptKey="whatsapp_contabilidade"
              icon={MessageSquare}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="Email para Contabilidade"
              description="Template completo de apresentação"
              scriptKey="email_contabilidade"
              icon={Mail}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="Roteiro de Ligação"
              description="Script para ligação com objeções"
              scriptKey="roteiro_ligacao_contabilidade"
              icon={Phone}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>

          {/* Empresas Tab */}
          <TabsContent value="empresas" className="space-y-4">
            <ScriptCard
              title="WhatsApp para Empresa"
              description="Mensagem direta para empresas"
              scriptKey="whatsapp_empresa"
              icon={MessageSquare}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>

          {/* Estratégia Tab */}
          <TabsContent value="estrategia" className="space-y-4">
            <ScriptCard
              title="Estratégia 80/20"
              description="Onde focar seus esforços de prospecção"
              scriptKey="abordagem_80_20"
              icon={Target}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="Checklist 7 Dias"
              description="Plano de ação para os primeiros 7 dias"
              scriptKey="checklist_prospecao"
              icon={FileText}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>

          {/* Ganhos Tab */}
          <TabsContent value="ganhos" className="space-y-4">
            <ScriptCard
              title="Simulador de Ganhos"
              description="Projeção de comissões com cenários"
              scriptKey="simulador_ganhos"
              icon={TrendingUp}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>
        </Tabs>

        {/* Tips Section */}
        <div className="mt-8 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-6">
          <h3 className="font-semibold text-indigo-900 mb-3">Dicas do Representante Top Performer</h3>
          <ul className="space-y-2 text-sm text-indigo-800">
            <li>• <strong>Foco em contabilidades</strong>: 1 contabilidade = várias empresas. ROI maior.</li>
            <li>• <strong>30 contatos/dia</strong>: Meta mínima de mensagens/ligações diárias.</li>
            <li>• <strong>Follow-up em 3 dias</strong>: Quem não responde esqueceu. Lembre gentilmente.</li>
            <li>• <strong>Demo curta</strong>: 10-15 minutos. Mostre valor rápido.</li>
            <li>• <strong>Cross-sell</strong>: Após primeira entrega NR-1, ofereça telemedicina.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default KitsRepresentantePage;
