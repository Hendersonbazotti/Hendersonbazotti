import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Shield, Users, Lock, AlertTriangle, Scale, Mail, Calendar } from 'lucide-react';
import PublicFooter from '../components/PublicFooter';

function TermosUsoPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-slate-600 hover:text-teal-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Voltar ao início</span>
          </Link>
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-teal-600" />
            <span className="font-bold text-slate-800">NR-1 SOCIAL</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 md:p-12">
          {/* Title */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-2">Termos de Uso</h1>
            <p className="text-slate-500">NR-1 SOCIAL</p>
            <div className="flex items-center justify-center gap-2 mt-4 text-sm text-slate-400">
              <Calendar className="w-4 h-4" />
              <span>Última atualização: 07/02/2026</span>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-slate max-w-none">
            <p className="text-lg text-slate-600 leading-relaxed">
              Estes Termos de Uso regulam o acesso e a utilização do site e da plataforma NR-1 SOCIAL ("Plataforma"), disponível em www.nr.social.br, bem como de quaisquer funcionalidades, conteúdos e serviços vinculados. Ao acessar, navegar, cadastrar-se, utilizar recursos da Plataforma ou permitir seu uso por colaboradores/usuários autorizados, você declara que leu, compreendeu e concorda com estes Termos. <strong>Se você não concordar, não deverá utilizar a Plataforma.</strong>
            </p>

            <p className="text-slate-600">
              A NR-1 SOCIAL disponibiliza uma solução digital para gestão de rotinas, registros, campanhas, evidências e relatórios relacionados a práticas organizacionais e conformidade, conforme configurações e módulos contratados pela empresa cliente ("Empresa").
            </p>

            <p className="text-slate-600">
              A Plataforma é destinada prioritariamente ao uso corporativo, por meio de contratação formal, e pode ser acessada por representantes da Empresa (por exemplo, RH, gestores e administradores) e por usuários autorizados (por exemplo, colaboradores) para finalidades específicas definidas pela Empresa. O uso deve ser feito de forma ética, lícita e compatível com estes Termos, com a Política de Privacidade e com as regras internas da Empresa.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Lock className="w-6 h-6 text-blue-600" />
              Acesso e Credenciais
            </h2>
            <p className="text-slate-600">
              O acesso à Plataforma poderá exigir criação de conta, login e senha, códigos de verificação ou links de acesso. Cada usuário é responsável por manter a confidencialidade de suas credenciais, bem como por toda atividade realizada em sua conta.
            </p>
            <p className="text-slate-600">
              A Empresa é responsável por conceder, revisar e revogar permissões de acesso de seus usuários, garantindo que apenas pessoas autorizadas utilizem a Plataforma, com perfis adequados às suas funções.
            </p>
            <p className="text-slate-600">
              Caso haja suspeita de uso indevido, o usuário e/ou a Empresa devem comunicar imediatamente pelo e-mail <a href="mailto:contato@nr1.social.br" className="text-teal-600 hover:underline">contato@nr1.social.br</a> para providências de segurança.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
              Uso Proibido
            </h2>
            <p className="text-slate-600">Ao utilizar a Plataforma, você se compromete a não praticar atos que possam comprometer a integridade, a segurança ou a disponibilidade do sistema, incluindo:</p>
            <ul className="text-slate-600 space-y-2">
              <li>Tentativa de acesso não autorizado</li>
              <li>Exploração de vulnerabilidades</li>
              <li>Interferência em infraestrutura</li>
              <li>Inserção de códigos maliciosos</li>
              <li>Scraping não autorizado</li>
              <li>Engenharia reversa</li>
              <li>Cópia indevida, ou qualquer forma de uso abusivo</li>
            </ul>
            <p className="text-slate-600">
              Também é proibido inserir, compartilhar ou manter conteúdos ilegais, ofensivos, discriminatórios, difamatórios, que violem direitos de terceiros, ou que contrariem normas aplicáveis e políticas internas da Empresa.
            </p>
            <p className="text-slate-600">
              A NR-1 SOCIAL poderá suspender ou restringir acessos quando identificar indícios de fraude, violação de segurança, descumprimento destes Termos ou risco à Plataforma e a terceiros.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Shield className="w-6 h-6 text-blue-600" />
              Disponibilidade e Manutenção
            </h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL envida esforços para manter a Plataforma disponível e funcional, mas não garante operação ininterrupta ou livre de falhas, podendo ocorrer indisponibilidades temporárias por manutenção, atualizações, limitações técnicas, falhas de terceiros (por exemplo, internet, provedores, serviços integrados) ou eventos fora de controle razoável.
            </p>
            <p className="text-slate-600">
              A NR-1 SOCIAL poderá realizar melhorias, atualizações, alterações de interface e correções, buscando preservar a estabilidade e a continuidade do serviço. Quando aplicável, condições específicas de suporte, níveis de serviço, prazos e canais serão definidos em contrato com a Empresa.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-600" />
              Relatórios e Informações
            </h2>
            <p className="text-slate-600">
              A Plataforma pode gerar relatórios, painéis, indicadores, documentos e trilhas de evidências a partir de dados inseridos, parametrizados ou coletados conforme uso e configuração. Esses resultados têm finalidade informativa e operacional, auxiliando a Empresa na organização interna, gestão e registro de ações.
            </p>
            <p className="text-slate-600">
              A NR-1 SOCIAL não substitui a análise técnica e as decisões de gestão da Empresa, nem presta consultoria jurídica, pericial ou médica por meio destes Termos. A Empresa permanece responsável por suas políticas internas, decisões, comunicações e medidas adotadas, bem como pelo correto uso das informações geradas, observadas as leis aplicáveis.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" />
              Proteção de Dados
            </h2>
            <p className="text-slate-600">
              Quanto à proteção de dados, o tratamento de informações pessoais observará a <Link to="/politica-privacidade" className="text-teal-600 hover:underline">Política de Privacidade</Link> da NR-1 SOCIAL.
            </p>
            <p className="text-slate-600">
              Em ambientes corporativos, a Empresa normalmente atua como Controladora dos dados de seus colaboradores e a NR-1 SOCIAL como Operadora, tratando dados conforme as instruções legítimas e contratuais da Empresa. Cada parte compromete-se a cumprir a LGPD e demais normas aplicáveis, dentro de suas responsabilidades.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Propriedade Intelectual</h2>
            <p className="text-slate-600">
              Todo o conteúdo, marca, layout, identidade visual, códigos, funcionalidades, textos, imagens, bases de dados, documentação e demais elementos da Plataforma são protegidos por direitos de propriedade intelectual e pertencem à NR-1 SOCIAL ou a seus licenciantes.
            </p>
            <p className="text-slate-600">
              O uso é concedido de forma limitada, não exclusiva, revogável e conforme o contrato e estes Termos, sendo vedada reprodução, distribuição, modificação, comercialização, engenharia reversa, extração massiva de dados ou qualquer exploração não autorizada.
            </p>
            <p className="text-slate-600">
              Materiais e dados inseridos pela Empresa permanecem sob responsabilidade da Empresa, que declara possuir os direitos e autorizações necessários para inseri-los e utilizá-los.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Suspensão e Encerramento</h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL poderá, quando necessário, suspender, limitar ou encerrar o acesso à Plataforma em caso de:
            </p>
            <ul className="text-slate-600 space-y-2">
              <li>Descumprimento destes Termos</li>
              <li>Inadimplemento contratual</li>
              <li>Exigência legal</li>
              <li>Risco de segurança</li>
              <li>Uso que cause dano a terceiros, à Plataforma ou à própria Empresa</li>
            </ul>
            <p className="text-slate-600">
              A Empresa também pode solicitar cancelamento conforme condições contratuais. Algumas informações poderão ser mantidas pelo tempo necessário para cumprimento de obrigações legais, segurança, auditoria e exercício regular de direitos, conforme Política de Privacidade e contrato.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Scale className="w-6 h-6 text-blue-600" />
              Limitação de Responsabilidade
            </h2>
            <p className="text-slate-600">
              Na medida permitida pela lei, a NR-1 SOCIAL não se responsabiliza por danos indiretos, lucros cessantes, perda de oportunidade, falhas de internet, incidentes causados por terceiros, ou uso inadequado da Plataforma pela Empresa ou usuários. Eventuais responsabilidades, quando aplicáveis, serão tratadas conforme contrato e legislação vigente.
            </p>
            <p className="text-slate-600">
              A Empresa é responsável por treinar e orientar seus usuários, definir suas configurações internas, validar permissões e assegurar que o uso esteja alinhado às suas necessidades e obrigações.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Atualizações dos Termos</h2>
            <p className="text-slate-600">
              Estes Termos podem ser atualizados periodicamente para refletir melhorias, mudanças de legislação, ajustes operacionais ou evolução do serviço. Quando houver alterações relevantes, a NR-1 SOCIAL poderá comunicar por meios razoáveis. A continuidade do uso após a atualização representa aceitação dos novos Termos.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Mail className="w-6 h-6 text-blue-600" />
              Contato
            </h2>
            <p className="text-slate-600">
              Para dúvidas, suporte ou comunicações formais sobre estes Termos, utilize: <a href="mailto:contato@nr1.social.br" className="text-teal-600 hover:underline">contato@nr1.social.br</a>.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Foro</h2>
            <p className="text-slate-600">
              Fica eleito o foro da comarca de domicílio da NR-1 SOCIAL, salvo disposição legal específica aplicável, para dirimir quaisquer controvérsias decorrentes destes Termos.
            </p>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

export default TermosUsoPage;
