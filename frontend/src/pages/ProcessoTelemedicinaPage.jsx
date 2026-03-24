import React, { useState } from 'react';
import {
  Stethoscope, Users, Mail, MessageCircle, KeyRound, ClipboardList,
  SendHorizonal, CheckCircle2, Video, Smartphone, Clock, Calendar,
  Shield, Heart, ChevronDown, ChevronUp, ArrowRight, Building,
  UserCheck, FolderOpen, Bell, FileText
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import EmpresaSidebar from '@/components/EmpresaSidebar';

function Step({ number, title, description, icon: Icon, color, details, forWhom }) {
  const [open, setOpen] = useState(false);
  const colorMap = {
    teal: 'bg-teal-500', blue: 'bg-blue-500', purple: 'bg-purple-500',
    green: 'bg-green-500', amber: 'bg-amber-500', rose: 'bg-rose-500',
    sky: 'bg-sky-500', indigo: 'bg-indigo-500',
  };
  const whoColor = { RH: 'bg-blue-100 text-blue-700', Colaborador: 'bg-green-100 text-green-700', 'NR-1 Social': 'bg-purple-100 text-purple-700' };

  return (
    <div className="relative pl-12 pb-8 last:pb-0" data-testid={`step-${number}`}>
      {/* Timeline line */}
      <div className="absolute left-5 top-10 bottom-0 w-0.5 bg-slate-200 last:hidden" />
      {/* Step circle */}
      <div className={`absolute left-0 w-10 h-10 rounded-full ${colorMap[color] || colorMap.teal} flex items-center justify-center text-white font-bold text-sm shadow-md`}>
        {number}
      </div>
      <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
        <CardHeader className="pb-2 cursor-pointer" onClick={() => setOpen(!open)}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Icon className="h-5 w-5 text-slate-600" />
              <div>
                <CardTitle className="text-base text-slate-800">{title}</CardTitle>
                <p className="text-sm text-slate-500 mt-0.5">{description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {forWhom && <Badge className={whoColor[forWhom] || 'bg-slate-100 text-slate-600'}>{forWhom}</Badge>}
              {details && (open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />)}
            </div>
          </div>
        </CardHeader>
        {open && details && (
          <CardContent className="pt-0">
            <div className="pl-8 border-l-2 border-slate-100 space-y-2">
              {details.map((d, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <ArrowRight className="h-3.5 w-3.5 text-teal-500 mt-0.5 flex-shrink-0" />
                  <span>{d}</span>
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

function InfoCard({ icon: Icon, title, value, color }) {
  return (
    <div className={`p-4 rounded-xl bg-${color}-50 border border-${color}-100`}>
      <Icon className={`h-6 w-6 text-${color}-500 mb-2`} />
      <p className="text-xs text-slate-500 uppercase tracking-wide">{title}</p>
      <p className="text-sm font-medium text-slate-700 mt-1">{value}</p>
    </div>
  );
}

export default function ProcessoTelemedicinaPage() {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="processo-telemedicina-page">
      <EmpresaSidebar />
      <div className="pl-64">
        <div className="max-w-4xl mx-auto px-6 py-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-md">
                <Stethoscope className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">Processo Telemedicina</h1>
                <p className="text-sm text-slate-500">Passo a passo completo para RH e Colaboradores</p>
              </div>
            </div>

            {/* Quick Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-100">
                <Video className="h-5 w-5 text-rose-500 mb-1" />
                <p className="text-xs text-slate-500">Consultas</p>
                <p className="text-sm font-semibold text-slate-700">24/7 sem agendamento</p>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
                <Stethoscope className="h-5 w-5 text-blue-500 mb-1" />
                <p className="text-xs text-slate-500">Clinico Geral</p>
                <p className="text-sm font-semibold text-slate-700">Ilimitado</p>
              </div>
              <div className="p-3 rounded-lg bg-purple-50 border border-purple-100">
                <Heart className="h-5 w-5 text-purple-500 mb-1" />
                <p className="text-xs text-slate-500">Psicologia</p>
                <p className="text-sm font-semibold text-slate-700">2 sessoes/mes (agendar)</p>
              </div>
              <div className="p-3 rounded-lg bg-green-50 border border-green-100">
                <Clock className="h-5 w-5 text-green-500 mb-1" />
                <p className="text-xs text-slate-500">Tempo de espera</p>
                <p className="text-sm font-semibold text-slate-700">Ate 5 min para atendimento</p>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-6 text-xs">
            <span className="font-medium text-slate-500 uppercase tracking-wide">Responsavel:</span>
            <Badge className="bg-blue-100 text-blue-700">RH</Badge>
            <Badge className="bg-green-100 text-green-700">Colaborador</Badge>
            <Badge className="bg-purple-100 text-purple-700">NR-1 Social</Badge>
          </div>

          {/* Steps */}
          <div className="space-y-0">
            <Step
              number={1}
              title="Convênio Empresa + NR-1 Social"
              description="A empresa contrata o plano NR-1 Social com telemedicina inclusa"
              icon={Building}
              color="teal"
              forWhom="RH"
              details={[
                "A empresa fecha o convênio com a NR-1 Social incluindo o módulo de telemedicina",
                "Ao incluir telemedicina, todos os colaboradores automaticamente têm direito ao serviço",
                "Porém, antes de usar, o colaborador precisa completar seus dados pessoais no portal",
              ]}
            />
            <Step
              number={2}
              title="RH Envia Convite ao Colaborador"
              description="O RH envia um convite por email e/ou WhatsApp com acesso ao portal"
              icon={Mail}
              color="blue"
              forWhom="RH"
              details={[
                "Na tela 'Gestão de Colaboradores', clique no ícone de email ou WhatsApp do colaborador",
                "A mensagem contém: link do Portal do Colaborador, email (usuário) e senha provisória",
                "A mensagem é idêntica para email e WhatsApp",
                "O RH pode enviar individualmente ou em lote para todos os colaboradores",
              ]}
            />
            <Step
              number={3}
              title="Colaborador Acessa o Portal"
              description="O colaborador recebe o convite e acessa o Portal do Colaborador"
              icon={KeyRound}
              color="green"
              forWhom="Colaborador"
              details={[
                "O colaborador clica no link recebido por email ou WhatsApp",
                "Faz login com seu email e a senha provisória recebida",
                "Na primeira entrada, um modal solicita a troca da senha provisória por uma senha pessoal",
                "Após trocar a senha, o colaborador é direcionado ao portal",
              ]}
            />
            <Step
              number={4}
              title="Completar Cadastro de Telemedicina"
              description="O colaborador preenche os dados exigidos para o sistema de telemedicina"
              icon={ClipboardList}
              color="amber"
              forWhom="Colaborador"
              details={[
                "No portal, aparece um aviso para completar o cadastro de telemedicina",
                "Dados obrigatórios: nome completo, CPF, data de nascimento, sexo, telefone, email",
                "Dados complementares: endereço, tipo sanguíneo, alergias, medicamentos em uso, doenças crônicas",
                "Dados de emergência: nome e telefone do contato de emergência",
                "Após preencher todos os campos, o colaborador clica em 'Enviar Cadastro'",
                "Estes dados são necessários para que a receita médica seja emitida corretamente",
              ]}
            />
            <Step
              number={5}
              title="RH Acompanha e Envia Cadastros"
              description="Toda segunda-feira, o RH verifica os cadastros e envia para a NR-1 Social"
              icon={FolderOpen}
              color="blue"
              forWhom="RH"
              details={[
                "Na aba 'Telemedicina - Cadastros' do painel, o RH vê quantos colaboradores já completaram o cadastro",
                "Exemplo: '160 de 210 cadastros completos - faltam 50'",
                "Toda segunda-feira, o RH clica em 'Enviar Cadastros ao NR-1' para enviar os novos cadastros",
                "Os cadastros são enviados para a pasta da empresa no portal NR-1 Social",
                "O RH pode definir uma data limite e enviar comunicado pelo portal aos colaboradores pendentes",
              ]}
            />
            <Step
              number={6}
              title="RH Define Prazo e Envia Comunicado"
              description="O RH define uma data limite para o cadastro e comunica todos os colaboradores"
              icon={Bell}
              color="amber"
              forWhom="RH"
              details={[
                "O RH define a data limite para completar o cadastro (ex: 30/04/2026)",
                "Envia comunicado no Portal do Colaborador: 'O prazo para cadastro de telemedicina vai até o dia 30/04'",
                "Colaboradores pendentes recebem o aviso ao acessar o portal",
              ]}
            />
            <Step
              number={7}
              title="NR-1 Ativa a Telemedicina"
              description="Após o prazo, a NR-1 cadastra todos os colaboradores no sistema de telemedicina"
              icon={UserCheck}
              color="purple"
              forWhom="NR-1 Social"
              details={[
                "No dia seguinte ao prazo (dia X+1), a NR-1 Social acessa a pasta da empresa",
                "Clica em 'Ativar Telemedicina para Todos' - cadastra todos os colaboradores no sistema",
                "Automaticamente é disparado email e WhatsApp para cada colaborador com:",
                "- Link da página de consulta",
                "- Usuário (email) e senha",
                "- Ícone do aplicativo de telemedicina para download",
              ]}
            />
            <Step
              number={8}
              title="Colaborador Realiza sua Primeira Consulta"
              description="O colaborador acessa a telemedicina e faz sua primeira consulta"
              icon={Video}
              color="rose"
              forWhom="Colaborador"
              details={[
                "O colaborador recebe o email/WhatsApp com o link e credenciais",
                "Na primeira vez, clica no link e faz login na página de consulta",
                "Se quiser se consultar imediatamente, clica em 'Se Consultar'",
                "Em até 5 minutos, um médico entra em videochamada na tela do celular",
                "Para consultas futuras, basta clicar no ícone do aplicativo no celular",
                "O app já abre direto na tela de consulta (sem precisar logar novamente)",
              ]}
            />
          </div>

          {/* Rules Box */}
          <Card className="mt-8 border-0 shadow-md" data-testid="regras-consultas">
            <CardHeader>
              <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                <Shield className="h-5 w-5 text-teal-600" />
                Regras das Consultas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Stethoscope className="h-5 w-5 text-blue-600" />
                    <h3 className="font-semibold text-blue-800">Clinico Geral</h3>
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Consultas ilimitadas</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Sem agendamento - 24 horas</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> 7 dias por semana</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Atendimento em ate 5 minutos</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Receita enviada por celular</li>
                  </ul>
                </div>
                <div className="p-4 rounded-lg bg-purple-50 border border-purple-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className="h-5 w-5 text-purple-600" />
                    <h3 className="font-semibold text-purple-800">Psicologo</h3>
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> 2 consultas por mes</li>
                    <li className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-amber-500" /> Precisam ser agendadas</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Atendimento por videochamada</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Acompanhamento continuo</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Imagens de Telemedicina no Final */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div className="rounded-2xl overflow-hidden border-2 border-teal-200 shadow-lg bg-white" data-testid="telemedicina-img-senhora">
            <img 
              src="https://static.prod-images.emergentagent.com/jobs/ee926944-7ed3-4ce7-9e4a-be4bd8f2f0bb/images/697222994ef0eee6cc4bccbf6a65850782154f5d2e9435d40774b26be92ab266.png"
              alt="Senhora se consultando via telemedicina"
              className="w-full h-auto"
            />
            <div className="p-3 bg-gradient-to-r from-teal-50 to-white text-center">
              <p className="text-sm font-medium text-teal-700">Consulta no conforto do lar</p>
              <p className="text-xs text-slate-500">Atendimento 24/7 para colaboradores e familiares</p>
            </div>
          </div>
          <div className="rounded-2xl overflow-hidden border-2 border-blue-200 shadow-lg bg-white" data-testid="telemedicina-img-colaborador">
            <img 
              src="https://static.prod-images.emergentagent.com/jobs/ee926944-7ed3-4ce7-9e4a-be4bd8f2f0bb/images/2708801d3b298a330234c7de050902f36e801dcf5b94925b0c8d8a88f29600c4.png"
              alt="Colaborador se consultando via telemedicina no trabalho"
              className="w-full h-auto"
            />
            <div className="p-3 bg-gradient-to-r from-blue-50 to-white text-center">
              <p className="text-sm font-medium text-blue-700">Consulta no ambiente de trabalho</p>
              <p className="text-xs text-slate-500">Praticidade para o colaborador em qualquer momento</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
