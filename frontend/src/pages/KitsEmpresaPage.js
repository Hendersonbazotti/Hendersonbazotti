import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Download, Copy, FileText, CheckCircle2, ArrowLeft,
  MessageSquare, Users, ClipboardList, Shield, Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Textos para copiar - Empresa/RH
const SCRIPTS = {
  comunicado_colaboradores: `COMUNICADO — AVALIAÇÃO DE SAÚDE E BEM-ESTAR NO TRABALHO

Prezado(a) Colaborador(a),

A [NOME DA EMPRESA] está comprometida com a saúde e bem-estar de todos os colaboradores.

Em conformidade com a NR-1 (Norma Regulamentadora de Segurança do Trabalho), estamos realizando uma avaliação sobre o ambiente de trabalho e fatores psicossociais.

SUA PARTICIPAÇÃO É IMPORTANTE:
• A pesquisa é 100% anônima
• Leva apenas 5-10 minutos para responder
• Suas respostas ajudarão a melhorar o ambiente de trabalho

COMO PARTICIPAR:
Acesse o link: [LINK DA CAMPANHA]
ou
Escaneie o QR Code disponível no mural/recepção

Período: [DATA INÍCIO] a [DATA FIM]

Contamos com sua participação!

Atenciosamente,
[NOME DO RESPONSÁVEL]
Recursos Humanos`,
  
  email_gestores: `Assunto: Avaliação NR-1 Psicossocial — Orientações para Gestores

Prezado(a) Gestor(a),

Estamos iniciando a aplicação da avaliação de riscos psicossociais em conformidade com a NR-1.

SUA FUNÇÃO COMO GESTOR:
1. Incentivar a participação da sua equipe
2. Garantir que todos tenham tempo para responder
3. Reforçar que a pesquisa é anônima
4. Não pressionar por respostas específicas

PONTOS IMPORTANTES:
• A avaliação é obrigatória por lei (NR-1)
• Resultados são agregados por setor/turno (mínimo 5 respostas)
• Nenhuma resposta individual é identificável
• Os resultados serão usados para melhorias no ambiente

CRONOGRAMA:
• Início: [DATA]
• Término: [DATA]
• Resultados: [DATA]

Dúvidas? Procure o RH.

Atenciosamente,
[NOME]
Recursos Humanos`,
  
  mensagem_whatsapp_colaboradores: `Olá, equipe! 👋

A [EMPRESA] está realizando uma pesquisa rápida e anônima sobre o ambiente de trabalho.

É obrigatória (NR-1) e ajuda a identificar pontos de melhoria.

⏱️ Tempo: 5-10 minutos
🔒 100% anônimo
📅 Prazo: até [DATA]

Acesse aqui: [LINK]

Sua participação é muito importante!

RH`,
  
  lembrete_prazo: `⚠️ LEMBRETE — Pesquisa de Bem-Estar

Faltam apenas [X] dias para encerrar a pesquisa!

Se você ainda não respondeu, acesse agora:
[LINK]

🔒 Anônimo | ⏱️ 5 minutos

Sua opinião importa!

RH`,
  
  checklist_rh: `CHECKLIST RH — APLICAÇÃO NR-1 PSICOSSOCIAL

ANTES DA CAMPANHA:
☐ Cadastrar setores/departamentos na plataforma
☐ Cadastrar turnos
☐ Cadastrar cargos (opcional)
☐ Cadastrar unidades/filiais (se aplicável)
☐ Definir período da campanha (recomendado: 7-14 dias)
☐ Preparar comunicação interna

DURANTE A CAMPANHA:
☐ Enviar comunicado inicial (email + WhatsApp)
☐ Fixar QR Code em áreas de alta circulação
☐ Acompanhar participação no dashboard
☐ Enviar lembrete no meio do período
☐ Enviar lembrete final 2 dias antes de encerrar
☐ Contatar gestores de setores com baixa adesão

APÓS A CAMPANHA:
☐ Aguardar consolidação dos resultados
☐ Baixar relatório PDF
☐ Baixar pacote de evidências
☐ Apresentar resultados para diretoria
☐ Elaborar plano de ação
☐ Comunicar ações aos colaboradores
☐ Arquivar evidências junto ao PGR`,
  
  script_apresentacao_diretoria: `ROTEIRO — APRESENTAÇÃO DOS RESULTADOS PARA DIRETORIA

1. CONTEXTO (2 min)
"A NR-1 passou a exigir gestão de riscos psicossociais. Aplicamos a avaliação entre [DATAS] com [X]% de participação."

2. METODOLOGIA (1 min)
"Utilizamos instrumento validado, aplicação anônima, segmentação por setor/turno."

3. RESULTADOS GERAIS (3 min)
• Distribuição: X% Baixo, Y% Médio, Z% Alto
• Setores mais críticos: [LISTAR]
• Turnos mais afetados: [LISTAR]

4. PONTOS DE ATENÇÃO (2 min)
• Fatores mais citados
• Comparativo com benchmarks (se disponível)

5. PLANO DE AÇÃO (3 min)
• Ações imediatas (próximos 30 dias)
• Ações de médio prazo (90 dias)
• Investimento necessário

6. PRÓXIMOS PASSOS (1 min)
• Comunicação aos colaboradores
• Cronograma de implementação
• Próxima avaliação (recomendado: 6-12 meses)

DOCUMENTOS PARA ENTREGAR:
• Relatório PDF completo
• Matriz de risco por setor
• Plano de ação sugerido`,
  
  modelo_plano_acao: `MODELO — PLANO DE AÇÃO NR-1 PSICOSSOCIAL

EMPRESA: [NOME]
DATA: [DATA]
RESPONSÁVEL: [NOME]

AÇÕES PARA RISCO ALTO:
1. Ação: Reunião com gestores dos setores críticos
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Ata de reunião

2. Ação: Avaliação individual de casos extremos
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Relatório de atendimento

3. Ação: Implementar canal de escuta
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Registro de implantação

AÇÕES PARA RISCO MÉDIO:
1. Ação: Treinamento de gestão de conflitos
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Lista de presença

2. Ação: Revisão de metas e prazos
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Documento de revisão

AÇÕES PREVENTIVAS (TODOS):
1. Ação: Campanha de conscientização
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Materiais distribuídos

2. Ação: Ginástica laboral
   Responsável: [NOME]
   Prazo: [DATA]
   Evidência: Fotos/registros

MONITORAMENTO:
• Próxima avaliação: [DATA]
• Indicadores de acompanhamento: Participação, absenteísmo, turnover`
};

// ScriptCard Component - defined outside to avoid re-creation on each render
const ScriptCard = ({ title, description, scriptKey, icon: Icon, scripts, copiedScript, onCopy }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-emerald-100 rounded-lg">
          <Icon className="h-5 w-5 text-emerald-600" />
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

function KitsEmpresaPage() {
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
    <div className="min-h-screen bg-slate-50" data-testid="kits-empresa-page">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <Link 
            to="/dashboard/empresa" 
            className="inline-flex items-center text-emerald-100 hover:text-white mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar ao Dashboard
          </Link>
          <h1 className="text-3xl font-bold">Kit RH — NR-1 Psicossocial</h1>
          <p className="text-emerald-100 mt-2">
            Materiais e templates para aplicar e comunicar a avaliação
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Tabs defaultValue="pdfs" className="space-y-6">
          <TabsList className="bg-white border flex-wrap">
            <TabsTrigger value="pdfs" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <FileText className="h-4 w-4 mr-2" />
              PDFs
            </TabsTrigger>
            <TabsTrigger value="comunicacao" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <MessageSquare className="h-4 w-4 mr-2" />
              Comunicação
            </TabsTrigger>
            <TabsTrigger value="gestao" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              <ClipboardList className="h-4 w-4 mr-2" />
              Gestão
            </TabsTrigger>
            <TabsTrigger value="plano" className="data-[state=active]:bg-orange-600 data-[state=active]:text-white">
              <Calendar className="h-4 w-4 mr-2" />
              Plano de Ação
            </TabsTrigger>
          </TabsList>

          {/* PDFs Tab */}
          <TabsContent value="pdfs" className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                Materiais em PDF
              </h2>
              
              <div className="grid md:grid-cols-2 gap-4">
                {/* Kit Empresa */}
                <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-emerald-600 rounded-lg">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Kit NR-1 Empresa</h3>
                      <p className="text-sm text-slate-500">8-10 páginas • Guia completo</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_empresa', 'kit_empresa_v1.pdf')}
                    disabled={downloading === 'kit_empresa'}
                    className="bg-emerald-600 hover:bg-emerald-700"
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
                <div className="border border-teal-200 bg-teal-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-teal-600 rounded-lg">
                      <Shield className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Telemedicina Corporativa</h3>
                      <p className="text-sm text-slate-500">4-6 páginas • Benefício</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDownloadPdf('kit_telemedicina_empresa', 'kit_telemedicina_empresa_v1.pdf')}
                    disabled={downloading === 'kit_telemedicina_empresa'}
                    className="bg-teal-600 hover:bg-teal-700"
                    data-testid="download-kit-telemedicina"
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

          {/* Comunicação Tab */}
          <TabsContent value="comunicacao" className="space-y-4">
            <ScriptCard
              title="Comunicado para Colaboradores"
              description="Email/mural oficial para divulgar a pesquisa"
              scriptKey="comunicado_colaboradores"
              icon={Users}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="Email para Gestores"
              description="Orientações específicas para líderes"
              scriptKey="email_gestores"
              icon={MessageSquare}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="WhatsApp Colaboradores"
              description="Mensagem curta para grupos"
              scriptKey="mensagem_whatsapp_colaboradores"
              icon={MessageSquare}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="Lembrete de Prazo"
              description="Mensagem para aumentar participação"
              scriptKey="lembrete_prazo"
              icon={Calendar}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>

          {/* Gestão Tab */}
          <TabsContent value="gestao" className="space-y-4">
            <ScriptCard
              title="Checklist RH"
              description="Passo a passo completo da aplicação"
              scriptKey="checklist_rh"
              icon={ClipboardList}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
            <ScriptCard
              title="Apresentação para Diretoria"
              description="Roteiro para apresentar resultados"
              scriptKey="script_apresentacao_diretoria"
              icon={Users}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>

          {/* Plano de Ação Tab */}
          <TabsContent value="plano" className="space-y-4">
            <ScriptCard
              title="Modelo de Plano de Ação"
              description="Template editável para pós-avaliação"
              scriptKey="modelo_plano_acao"
              icon={ClipboardList}
              scripts={SCRIPTS}
              copiedScript={copiedScript}
              onCopy={handleCopy}
            />
          </TabsContent>
        </Tabs>

        {/* Tips Section */}
        <div className="mt-8 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-6">
          <h3 className="font-semibold text-emerald-900 mb-3">Dicas para Alta Participação</h3>
          <ul className="space-y-2 text-sm text-emerald-800">
            <li>• <strong>Comunicação prévia</strong>: Avise com 3-5 dias de antecedência</li>
            <li>• <strong>Gestores engajados</strong>: Peça que líderes incentivem suas equipes</li>
            <li>• <strong>QR Code visível</strong>: Fixe em refeitório, recepção, vestiário</li>
            <li>• <strong>Tempo adequado</strong>: Permita que respondam durante expediente</li>
            <li>• <strong>Lembretes</strong>: Envie no meio e final do período</li>
            <li>• <strong>Meta</strong>: Busque 70%+ de participação para dados confiáveis</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default KitsEmpresaPage;
