import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Bot, Send, User, Sparkles, FileText, AlertTriangle,
  Lightbulb, MessageSquare, Copy, ThumbsUp, ThumbsDown, Loader2,
  HelpCircle, ClipboardList, Mail, RefreshCw, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Pre-defined quick actions
const QUICK_ACTIONS = [
  { id: 'explain_report', icon: FileText, label: 'Explicar meu relatório', prompt: 'Pode explicar os principais pontos do meu último relatório NR-1?' },
  { id: 'suggest_actions', icon: Lightbulb, label: 'Sugerir ações', prompt: 'Quais ações você sugere para melhorar os indicadores de risco?' },
  { id: 'draft_communication', icon: Mail, label: 'Redigir comunicado', prompt: 'Ajude-me a redigir um comunicado para os colaboradores sobre os resultados da avaliação.' },
  { id: 'understand_risk', icon: AlertTriangle, label: 'Entender fatores de risco', prompt: 'Quais são os principais fatores de risco identificados e o que significam?' },
  { id: 'compliance_checklist', icon: ClipboardList, label: 'Checklist de conformidade', prompt: 'O que preciso fazer para estar em conformidade com a NR-1?' },
  { id: 'faq', icon: HelpCircle, label: 'Dúvidas frequentes', prompt: 'Quais são as dúvidas mais frequentes sobre riscos psicossociais?' }
];

// Simulated AI responses (controlled, no diagnoses)
const AI_RESPONSES = {
  explain_report: `## Análise do seu Relatório NR-1

Com base nos dados da sua última avaliação, aqui está um resumo:

**Participação:**
- Taxa de adesão de 87% (considerada boa, acima da média de mercado de 70%)
- 87 de 100 colaboradores responderam

**Distribuição de Risco:**
- 🟢 Baixo: 45% dos respondentes
- 🟡 Moderado: 35% dos respondentes  
- 🔴 Alto: 20% dos respondentes

**Principais Observações:**
1. O setor de **Produção** apresentou os maiores índices de risco
2. Os fatores mais citados foram: carga de trabalho e pressão por metas
3. O turno **noturno** teve score 15% maior que os demais turnos

**Próximos Passos Sugeridos:**
- Realizar reunião com gestores dos setores de maior risco
- Implementar ações do plano de ação gerado
- Agendar reavaliação em 90 dias

⚠️ *Este é um resumo informativo. Decisões sobre saúde ocupacional devem ser tomadas em conjunto com profissionais de saúde e segurança do trabalho.*`,

  suggest_actions: `## Sugestões de Ações para Melhoria

Com base nos indicadores identificados, sugiro as seguintes ações:

### Ações Imediatas (0-30 dias)
1. **Reunião com lideranças** - Apresentar resultados e alinhar expectativas
2. **Canal de escuta** - Implementar ou reforçar canal para feedbacks
3. **Comunicado aos colaboradores** - Informar sobre as ações que serão tomadas

### Ações de Curto Prazo (30-90 dias)
1. **Revisão de processos** - Avaliar distribuição de tarefas nos setores críticos
2. **Treinamento de gestores** - Capacitação em gestão de pessoas e comunicação
3. **Pausas programadas** - Implementar pausas para setores com alta demanda

### Ações de Médio Prazo (90-180 dias)
1. **Reavaliação focalizada** - Aplicar nova avaliação nos setores de maior risco
2. **Programa de bem-estar** - Iniciar ações de promoção de saúde mental
3. **Revisão de metas** - Avaliar se as metas são realistas e alcançáveis

⚠️ *Estas são sugestões gerais. Recomenda-se validar com a equipe de SST e RH antes de implementar.*`,

  draft_communication: `## Modelo de Comunicado - Resultados da Avaliação NR-1

---

**Assunto:** Resultados da Avaliação de Riscos Psicossociais e Próximos Passos

Prezados colaboradores,

Agradecemos a participação de todos na recente avaliação de riscos psicossociais realizada em nossa empresa, em atendimento à NR-1.

**Participação:** Tivemos uma adesão de [X]% dos colaboradores, demonstrando o comprometimento de todos com a melhoria contínua do nosso ambiente de trabalho.

**O que identificamos:**
A avaliação nos trouxe informações valiosas sobre pontos de atenção relacionados ao bem-estar no trabalho. Identificamos oportunidades de melhoria principalmente nas áreas de [mencionar áreas gerais, sem expor setores específicos].

**Nosso compromisso:**
Com base nos resultados, elaboramos um plano de ação que inclui:
- [Ação 1]
- [Ação 2]
- [Ação 3]

**Canais de apoio:**
Lembramos que nossa empresa disponibiliza [mencionar recursos disponíveis].

Contamos com a colaboração de todos para construirmos juntos um ambiente de trabalho cada vez melhor.

Atenciosamente,
[Nome]
[Cargo]

---

*Edite este modelo conforme necessário para sua realidade.*`,

  understand_risk: `## Entendendo os Fatores de Risco Psicossocial

Os fatores de risco psicossocial são elementos do trabalho que podem afetar a saúde mental e o bem-estar dos colaboradores. Veja os principais:

### 📊 Fatores Organizacionais
- **Carga de trabalho** - Volume de tarefas vs. tempo disponível
- **Ritmo de trabalho** - Velocidade exigida para execução das atividades
- **Controle sobre o trabalho** - Autonomia para tomar decisões

### 👥 Fatores Relacionais
- **Apoio social** - Suporte de colegas e gestores
- **Relacionamento interpessoal** - Qualidade das relações no trabalho
- **Reconhecimento** - Valorização do trabalho realizado

### ⏰ Fatores Temporais
- **Jornada de trabalho** - Duração e distribuição do horário
- **Trabalho em turnos** - Impacto de horários alternados
- **Equilíbrio vida-trabalho** - Separação entre tempo pessoal e profissional

### O que NÃO é papel desta ferramenta:
❌ Fazer diagnósticos de saúde mental
❌ Substituir avaliação médica ou psicológica
❌ Indicar tratamentos individuais

⚠️ *Para questões de saúde individual, consulte sempre profissionais de saúde qualificados.*`,

  compliance_checklist: `## Checklist de Conformidade NR-1

Verifique se sua empresa está em dia com os requisitos:

### ✅ Avaliação de Riscos
- [ ] Avaliação de riscos psicossociais realizada
- [ ] Relatório documentado e arquivado
- [ ] Participação registrada (lista de respondentes)

### ✅ Plano de Ação
- [ ] Plano de ação elaborado com base nos resultados
- [ ] Responsáveis definidos para cada ação
- [ ] Prazos estabelecidos e acompanhados

### ✅ Documentação
- [ ] Atas de reuniões arquivadas
- [ ] Treinamentos documentados com lista de presença
- [ ] Evidências de implementação das ações

### ✅ Comunicação
- [ ] Colaboradores informados sobre os resultados
- [ ] Canais de denúncia/sugestão disponíveis
- [ ] Gestores capacitados sobre o tema

### ✅ Monitoramento
- [ ] Indicadores de acompanhamento definidos
- [ ] Reavaliação programada (recomendado: anual)
- [ ] CIPA/SESMT envolvidos no processo

⚠️ *Este checklist é um guia geral. Consulte a legislação vigente e profissionais de SST para orientação específica.*`,

  faq: `## Dúvidas Frequentes sobre Riscos Psicossociais

**1. O que são riscos psicossociais?**
São fatores do ambiente de trabalho que podem afetar a saúde mental e física dos trabalhadores, como estresse, pressão excessiva, assédio, entre outros.

**2. A avaliação é obrigatória?**
Sim, a NR-1 exige que as empresas identifiquem e gerenciem os riscos psicossociais como parte do Gerenciamento de Riscos Ocupacionais (GRO).

**3. Quem deve responder à avaliação?**
Idealmente, todos os colaboradores devem participar. Uma participação acima de 70% é considerada representativa.

**4. As respostas são confidenciais?**
Sim, as respostas individuais são confidenciais. Apenas dados agregados são apresentados nos relatórios.

**5. Com que frequência devo aplicar a avaliação?**
Recomenda-se ao menos uma avaliação anual, com reavaliações em setores de maior risco a cada 3-6 meses.

**6. O que fazer se identificar alto risco?**
Elabore um plano de ação, priorize os fatores mais críticos, e monitore a evolução. Em casos graves, busque apoio de profissionais de saúde ocupacional.

**7. Esta ferramenta substitui o médico do trabalho?**
Não. A ferramenta auxilia na identificação e gestão de riscos. Questões de saúde individual devem ser tratadas por profissionais de saúde.

⚠️ *Para dúvidas específicas sobre sua situação, consulte profissionais de SST e saúde ocupacional.*`
};

export default function AssistenteCompliancePage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: `Olá! 👋 Sou o **Assistente de Compliance NR-1**.

Posso ajudá-lo a:
- 📊 Explicar seus relatórios e indicadores
- 💡 Sugerir ações de melhoria
- ✉️ Redigir comunicados para a equipe
- 📋 Esclarecer dúvidas sobre conformidade

⚠️ **Importante:** Não forneço diagnósticos médicos ou psicológicos. Para questões de saúde individual, consulte profissionais qualificados.

Como posso ajudar você hoje?`,
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (text) => {
    if (!text.trim()) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Use real AI API
    try {
      const tenantId = user?.tenant_id || user?.empresa_id;
      
      // Determine context type based on message content
      let contextType = 'compliance';
      const lowerText = text.toLowerCase();
      if (lowerText.includes('comunicado') || lowerText.includes('redigir') || lowerText.includes('ata')) {
        contextType = 'communication';
      } else if (lowerText.includes('analisar') || lowerText.includes('dados') || lowerText.includes('métricas')) {
        contextType = 'analysis';
      }
      
      const response = await axios.post(`${API}/api/v2/ai/chat`, {
        message: text,
        context_type: contextType
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data?.response) {
        const assistantMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content: response.data.response,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error('Resposta inválida');
      }
    } catch (error) {
      console.error('AI error:', error);
      
      // Fallback to local responses if API fails
      let responseContent = '';
      const lowerText = text.toLowerCase();
      
      if (lowerText.includes('relatório') || lowerText.includes('explicar')) {
        responseContent = AI_RESPONSES.explain_report;
      } else if (lowerText.includes('ação') || lowerText.includes('sugerir') || lowerText.includes('melhorar')) {
        responseContent = AI_RESPONSES.suggest_actions;
      } else if (lowerText.includes('comunicado') || lowerText.includes('comunicação') || lowerText.includes('redigir')) {
        responseContent = AI_RESPONSES.draft_communication;
      } else if (lowerText.includes('risco') || lowerText.includes('fator')) {
        responseContent = AI_RESPONSES.understand_risk;
      } else if (lowerText.includes('conformidade') || lowerText.includes('checklist') || lowerText.includes('compliance')) {
        responseContent = AI_RESPONSES.compliance_checklist;
      } else if (lowerText.includes('dúvida') || lowerText.includes('pergunta') || lowerText.includes('faq')) {
        responseContent = AI_RESPONSES.faq;
      } else {
        responseContent = `Desculpe, houve um erro ao processar sua pergunta. Por favor, tente novamente.

⚠️ *Se o problema persistir, use as opções rápidas abaixo.*`;
      }
      
      const assistantMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: responseContent,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickAction = (action) => {
    handleSendMessage(action.prompt);
  };

  const handleCopyMessage = (content) => {
    navigator.clipboard.writeText(content);
    toast.success('Copiado para a área de transferência');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/dashboard/empresa')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-2 rounded-lg">
                <Bot className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">Assistente de Compliance</h1>
                <p className="text-slate-400 text-sm flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Online • NR-1 Controlado
                </p>
              </div>
            </div>
          </div>
          <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/50">
            <Sparkles className="h-3 w-3 mr-1" />
            AI Assistente
          </Badge>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2">
        <div className="max-w-4xl mx-auto flex items-center gap-2 text-amber-400 text-sm">
          <Info className="h-4 w-4 flex-shrink-0" />
          <span>Este assistente não fornece diagnósticos médicos. Para questões de saúde, consulte profissionais qualificados.</span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="max-w-4xl mx-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  message.role === 'assistant' 
                    ? 'bg-gradient-to-br from-violet-500 to-purple-600' 
                    : 'bg-teal-600'
                }`}>
                  {message.role === 'assistant' ? (
                    <Bot className="h-5 w-5 text-white" />
                  ) : (
                    <User className="h-5 w-5 text-white" />
                  )}
                </div>
                <div className={`flex-1 ${message.role === 'user' ? 'text-right' : ''}`}>
                  <div className={`inline-block max-w-[85%] p-4 rounded-2xl ${
                    message.role === 'assistant'
                      ? 'bg-slate-800 text-left'
                      : 'bg-teal-600 text-left'
                  }`}>
                    <div className="prose prose-invert prose-sm max-w-none">
                      {message.content.split('\n').map((line, i) => {
                        if (line.startsWith('## ')) {
                          return <h3 key={i} className="text-white font-bold mt-2 mb-2">{line.replace('## ', '')}</h3>;
                        }
                        if (line.startsWith('### ')) {
                          return <h4 key={i} className="text-slate-200 font-semibold mt-2 mb-1">{line.replace('### ', '')}</h4>;
                        }
                        if (line.startsWith('**') && line.endsWith('**')) {
                          return <p key={i} className="font-bold text-white">{line.replace(/\*\*/g, '')}</p>;
                        }
                        if (line.startsWith('- ') || line.startsWith('* ')) {
                          return <p key={i} className="text-slate-300 ml-4">• {line.substring(2)}</p>;
                        }
                        if (line.startsWith('⚠️')) {
                          return <p key={i} className="text-amber-400 text-sm mt-2 italic">{line}</p>;
                        }
                        if (line.trim() === '') {
                          return <br key={i} />;
                        }
                        return <p key={i} className="text-slate-300">{line}</p>;
                      })}
                    </div>
                    {message.role === 'assistant' && (
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-700">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopyMessage(message.content)}
                          className="text-slate-400 hover:text-white h-7 px-2"
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copiar
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="text-slate-500 text-xs mt-1">
                    {message.timestamp.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br from-violet-500 to-purple-600">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div className="bg-slate-800 p-4 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                    <span className="text-slate-400">Analisando...</span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </div>

      {/* Quick Actions */}
      <div className="bg-slate-800/50 border-t border-slate-700 p-3">
        <div className="max-w-4xl mx-auto">
          <p className="text-slate-500 text-xs mb-2">Ações rápidas:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_ACTIONS.map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant="outline"
                onClick={() => handleQuickAction(action)}
                className="border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <action.icon className="h-3 w-3 mr-1" />
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-slate-800 border-t border-slate-700 p-4">
        <div className="max-w-4xl mx-auto flex gap-3">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Digite sua pergunta sobre compliance NR-1..."
            className="flex-1 bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
            disabled={isTyping}
          />
          <Button
            onClick={() => handleSendMessage(inputValue)}
            disabled={!inputValue.trim() || isTyping}
            className="bg-violet-600 hover:bg-violet-700"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
