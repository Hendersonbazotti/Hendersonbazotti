import React, { useState } from 'react';
import { 
  Smartphone, Clock, Video, FileText, Stethoscope, Baby, 
  Brain, QrCode, Camera, Download, Mail, Copy, CheckCircle2,
  ChevronDown, ChevronUp, Phone, Shield, Heart, Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const WHATSAPP_SUPPORT = '5549999142747';

export function GuiaColaborador({ companyName, showSendInstructions = false }) {
  const [expandedSection, setExpandedSection] = useState(null);
  const [copied, setCopied] = useState(false);

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const guideText = `
🏥 GUIA DE ACESSO - TELEMEDICINA DR. LINE

Olá! Sua empresa ${companyName || '[NOME DA EMPRESA]'} agora oferece acesso à telemedicina NR-1 SOCIAL. Veja como utilizar:

📱 COMO ACESSAR
1. Você receberá um email com seu link de acesso, login e senha
2. Acesse pelo celular ou computador
3. Na primeira vez, cadastre: Nome, CPF e Telefone
4. Clique em "PLANTÃO" para iniciar uma consulta

⏰ ATENDIMENTO 24 HORAS
• Mais de 1.400 médicos disponíveis
• Consultas ILIMITADAS, sem agendamento
• Atendimento em até 5 minutos
• Pediatra 24h disponível
• 2 consultas/mês com psicólogo (mesmo profissional)

💊 RECEITA DIGITAL
• Após a consulta, você recebe a receita por SMS
• A receita tem QR Code válido em qualquer farmácia
• Serve para antibióticos e medicamentos controlados
• Basta mostrar no celular para o farmacêutico

🔬 EXAMES
• Se o médico solicitar exames, você receberá a guia digital
• Após fazer os exames, tire FOTO dos resultados
• Acesse sua conta e envie pela biblioteca de fotos
• Faça uma nova consulta para o médico avaliar

👨‍👩‍👧 HISTÓRICO MÉDICO
• Todo seu histórico fica salvo na plataforma
• Qualquer médico terá acesso ao seu prontuário
• Consultas anteriores, medicações e exames ficam registrados

❓ DÚVIDAS?
WhatsApp: (49) 9 9914-2474

Aproveite este benefício! Sua saúde em primeiro lugar. 💚
  `.trim();

  const copyGuideText = () => {
    navigator.clipboard.writeText(guideText);
    setCopied(true);
    toast.success('Texto copiado! Cole no email ou WhatsApp para enviar aos colaboradores.');
    setTimeout(() => setCopied(false), 3000);
  };

  const sections = [
    {
      id: 'access',
      icon: Smartphone,
      title: 'Como Acessar a Plataforma',
      color: 'text-blue-500',
      bgColor: 'bg-blue-50',
      content: (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">1</div>
            <div>
              <p className="font-medium">Receba suas credenciais por email</p>
              <p className="text-sm text-slate-600">Após o RH finalizar seu cadastro, você receberá um email com link de acesso, login e senha.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">2</div>
            <div>
              <p className="font-medium">Acesse pelo celular ou computador</p>
              <p className="text-sm text-slate-600">Clique no link recebido e faça login com suas credenciais.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">3</div>
            <div>
              <p className="font-medium">Complete seu cadastro</p>
              <p className="text-sm text-slate-600">Na primeira vez, informe: Nome completo, CPF e Telefone.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">4</div>
            <div>
              <p className="font-medium">Clique em &quot;PLANTÃO&quot;</p>
              <p className="text-sm text-slate-600">Para iniciar uma consulta, basta clicar no botão de plantão. Em até 5 minutos um médico entrará na videochamada.</p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'service',
      icon: Clock,
      title: 'Atendimento 24 Horas',
      color: 'text-green-500',
      bgColor: 'bg-green-50',
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <Users className="w-8 h-8 text-green-500" />
              <div>
                <p className="font-bold text-2xl text-green-600">1.400+</p>
                <p className="text-sm text-slate-600">Médicos disponíveis</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <Heart className="w-8 h-8 text-red-500" />
              <div>
                <p className="font-bold text-2xl text-red-600">Ilimitadas</p>
                <p className="text-sm text-slate-600">Consultas por mês</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <Clock className="w-8 h-8 text-blue-500" />
              <div>
                <p className="font-bold text-2xl text-blue-600">5 min</p>
                <p className="text-sm text-slate-600">Tempo médio de espera</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <Video className="w-8 h-8 text-purple-500" />
              <div>
                <p className="font-bold text-2xl text-purple-600">24/7</p>
                <p className="text-sm text-slate-600">Disponível sempre</p>
              </div>
            </div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
            <p className="text-amber-800 text-sm">
              <strong>Importante:</strong> Não é necessário agendar! Basta acessar a plataforma e clicar em &quot;Plantão&quot; a qualquer momento do dia ou da noite.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'specialists',
      icon: Stethoscope,
      title: 'Especialidades Disponíveis',
      color: 'text-purple-500',
      bgColor: 'bg-purple-50',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="flex items-center gap-2 p-2 bg-white rounded-lg border">
              <Stethoscope className="w-5 h-5 text-purple-500" />
              <span className="text-sm">Clínico Geral</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-white rounded-lg border">
              <Baby className="w-5 h-5 text-pink-500" />
              <span className="text-sm">Pediatra 24h</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-white rounded-lg border">
              <Brain className="w-5 h-5 text-indigo-500" />
              <span className="text-sm">Psicólogo</span>
            </div>
          </div>
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Brain className="w-6 h-6 text-indigo-500 flex-shrink-0" />
              <div>
                <p className="font-medium text-indigo-800">Psicólogo</p>
                <p className="text-sm text-indigo-700">
                  Você tem direito a <strong>2 consultas por mês</strong> com psicólogo. 
                  O atendimento é sempre com o <strong>mesmo profissional</strong> para continuidade do tratamento.
                </p>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'prescription',
      icon: FileText,
      title: 'Receita Digital',
      color: 'text-teal-500',
      bgColor: 'bg-teal-50',
      content: (
        <div className="space-y-4">
          <p className="text-slate-700">
            Após a consulta, o médico pode prescrever medicamentos. A receita digital é enviada diretamente para o seu celular.
          </p>
          <div className="flex items-start gap-3 p-4 bg-white rounded-lg border">
            <QrCode className="w-10 h-10 text-teal-500 flex-shrink-0" />
            <div>
              <p className="font-medium">Receita com QR Code</p>
              <p className="text-sm text-slate-600">
                A receita digital possui um QR Code que pode ser lido em qualquer farmácia. 
                Basta mostrar a tela do celular para o farmacêutico.
              </p>
            </div>
          </div>
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
            <p className="text-teal-800 text-sm">
              <strong>✓ Válido para:</strong> Antibióticos, medicamentos controlados e todos os outros tipos de medicação. 
              A receita digital tem a mesma validade legal de uma receita física.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'exams',
      icon: Camera,
      title: 'Envio de Exames',
      color: 'text-orange-500',
      bgColor: 'bg-orange-50',
      content: (
        <div className="space-y-4">
          <p className="text-slate-700">
            Se o médico solicitar exames, você pode enviá-los pela plataforma para avaliação.
          </p>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">1</div>
              <div>
                <p className="font-medium">Receba a guia de exames</p>
                <p className="text-sm text-slate-600">O médico envia a solicitação digitalmente.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">2</div>
              <div>
                <p className="font-medium">Faça os exames</p>
                <p className="text-sm text-slate-600">Vá ao laboratório ou clínica de sua preferência.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">3</div>
              <div>
                <p className="font-medium">Tire foto dos resultados</p>
                <p className="text-sm text-slate-600">Use a câmera do celular para fotografar os resultados.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">4</div>
              <div>
                <p className="font-medium">Envie pela plataforma</p>
                <p className="text-sm text-slate-600">Acesse sua conta e envie as fotos pela biblioteca de fotos.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">5</div>
              <div>
                <p className="font-medium">Faça uma nova consulta</p>
                <p className="text-sm text-slate-600">O médico terá acesso aos exames e poderá avaliar os resultados.</p>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'history',
      icon: Shield,
      title: 'Histórico Médico',
      color: 'text-slate-500',
      bgColor: 'bg-slate-50',
      content: (
        <div className="space-y-4">
          <p className="text-slate-700">
            Todas as suas informações médicas ficam salvas de forma segura na plataforma.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span className="text-sm">Consultas anteriores</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span className="text-sm">Medicações prescritas</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span className="text-sm">Resultados de exames</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span className="text-sm">Sintomas relatados</span>
            </div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800 text-sm">
              <strong>Continuidade do cuidado:</strong> Mesmo que você seja atendido por médicos diferentes, 
              todos terão acesso ao seu prontuário completo para dar continuidade ao tratamento.
            </p>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border" data-testid="guia-colaborador">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-500 to-teal-600 text-white p-6 rounded-t-xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <Heart className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Guia do Colaborador</h2>
            <p className="text-teal-100">Telemedicina NR-1 SOCIAL - Saúde 24 horas</p>
          </div>
        </div>
      </div>

      {/* Accordion Sections */}
      <div className="divide-y">
        {sections.map((section) => {
          const Icon = section.icon;
          const isExpanded = expandedSection === section.id;
          
          return (
            <div key={section.id}>
              <button
                onClick={() => toggleSection(section.id)}
                className={`w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors ${isExpanded ? section.bgColor : ''}`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-6 h-6 ${section.color}`} />
                  <span className="font-medium text-slate-800">{section.title}</span>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                )}
              </button>
              {isExpanded && (
                <div className={`px-6 pb-6 ${section.bgColor}`}>
                  {section.content}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer with actions */}
      <div className="p-6 bg-slate-50 rounded-b-xl border-t">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-green-500" />
            <div>
              <p className="text-sm text-slate-600">Dúvidas? WhatsApp</p>
              <p className="font-semibold">(49) 9 9914-2474</p>
            </div>
          </div>
          
          {showSendInstructions && (
            <div className="flex gap-2">
              <Button
                onClick={copyGuideText}
                variant="outline"
                className="border-teal-500 text-teal-600 hover:bg-teal-50"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar Texto para Envio
                  </>
                )}
              </Button>
              <Button
                onClick={() => window.open(`https://wa.me/${WHATSAPP_SUPPORT}`, '_blank')}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                <Phone className="w-4 h-4 mr-2" />
                Falar com Suporte
              </Button>
            </div>
          )}
        </div>

        {showSendInstructions && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-amber-800 text-sm">
              <strong>📧 Instruções de Envio:</strong> Após 10 dias do cadastro dos colaboradores, 
              copie o texto acima e envie por email ou WhatsApp para todos os colaboradores. 
              Isso garantirá que todos saibam como utilizar o benefício de telemedicina.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Compact version for sidebar or small spaces
export function GuiaColaboradorCompact({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full p-4 bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-xl hover:from-teal-600 hover:to-teal-700 transition-all shadow-lg"
      data-testid="guia-colaborador-btn"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
          <Heart className="w-5 h-5" />
        </div>
        <div className="text-left">
          <p className="font-semibold">Guia do Colaborador</p>
          <p className="text-sm text-teal-100">Instruções de uso da telemedicina</p>
        </div>
      </div>
    </button>
  );
}

export default GuiaColaborador;
