import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Eye, Database, Users, Mail, Globe, Calendar } from 'lucide-react';
import PublicFooter from '../components/PublicFooter';

function PoliticaPrivacidadePage() {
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
            <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-100 rounded-full mb-4">
              <Lock className="w-8 h-8 text-teal-600" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-2">Política de Privacidade</h1>
            <p className="text-slate-500">NR-1 SOCIAL</p>
            <div className="flex items-center justify-center gap-2 mt-4 text-sm text-slate-400">
              <Calendar className="w-4 h-4" />
              <span>Última atualização: 07/02/2026</span>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-slate max-w-none">
            <p className="text-lg text-slate-600 leading-relaxed">
              A NR-1 SOCIAL valoriza a privacidade e a proteção de dados pessoais e trata essas informações de forma responsável, transparente e segura, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 – LGPD) e demais normas aplicáveis.
            </p>

            <p className="text-slate-600">
              Esta Política descreve como ocorre o tratamento de dados no site e na plataforma NR-1 SOCIAL (www.nr.social.br), incluindo dados de representantes das empresas clientes e, quando aplicável, dados relacionados a colaboradores que participam de campanhas, avaliações e rotinas de acompanhamento definidas pela empresa contratante.
            </p>

            <p className="text-slate-600">
              Em regra, no contexto de uso corporativo, a empresa contratante define as finalidades e os meios do tratamento de dados relacionados aos seus colaboradores, atuando como <strong>Controladora</strong>, enquanto a NR-1 SOCIAL atua como <strong>Operadora</strong>, realizando o tratamento conforme as instruções legítimas e contratuais da Controladora, com medidas técnicas e administrativas adequadas para preservar a confidencialidade, a integridade e a disponibilidade das informações.
            </p>

            <p className="text-slate-600">
              Em situações específicas, a NR-1 SOCIAL poderá atuar como Controladora de determinados dados, por exemplo, quando necessários para administração do relacionamento comercial, suporte, faturamento, segurança da plataforma e cumprimento de obrigações legais próprias.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Database className="w-6 h-6 text-teal-600" />
              Dados Tratados
            </h2>
            <p className="text-slate-600">Os dados tratados podem incluir:</p>
            <ul className="text-slate-600 space-y-2">
              <li>Informações de cadastro e contato (como nome, e-mail, telefone e dados profissionais).</li>
              <li>Informações vinculadas à empresa (como razão social, CNPJ e parâmetros organizacionais definidos para uso da plataforma).</li>
              <li>Dados operacionais e de acesso (como registros de login, data e horário de acesso, IP, tipo de dispositivo e logs técnicos).</li>
              <li>Informações inseridas no uso do sistema, como respostas a campanhas e registros relacionados a ações, evidências e documentação de conformidade.</li>
            </ul>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Eye className="w-6 h-6 text-teal-600" />
              Finalidades do Tratamento
            </h2>
            <p className="text-slate-600">A coleta e o uso desses dados ocorrem para:</p>
            <ul className="text-slate-600 space-y-2">
              <li>Permitir o funcionamento da plataforma.</li>
              <li>Viabilizar comunicações operacionais.</li>
              <li>Oferecer suporte.</li>
              <li>Gerar relatórios e evidências de acompanhamento.</li>
              <li>Aprimorar a experiência.</li>
              <li>Apoiar rotinas de gestão e conformidade relacionadas a obrigações organizacionais e regulatórias.</li>
            </ul>

            <p className="text-slate-600">
              A NR-1 SOCIAL pode disponibilizar mecanismos de relatórios agregados por setor/área e níveis de risco, conforme configurações adotadas pela empresa contratante.
            </p>

            <p className="text-slate-600">
              Quando a empresa ativa a opção de anonimato nas respostas, os resultados e relatórios são estruturados para não identificar individualmente o colaborador, priorizando análises consolidadas e indicadores coletivos.
            </p>

            <p className="text-slate-600">
              Ainda assim, por razões legítimas de segurança, estabilidade, prevenção a fraudes e auditoria técnica, podem existir registros mínimos de operação (logs) vinculados ao uso do sistema, sempre com acesso restrito e uso compatível com as finalidades de proteção e funcionamento.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Shield className="w-6 h-6 text-teal-600" />
              Bases Legais para o Tratamento
            </h2>
            <p className="text-slate-600">O tratamento de dados pessoais ocorre com fundamento nas bases legais previstas na LGPD, especialmente:</p>
            <ul className="text-slate-600 space-y-2">
              <li><strong>Execução de contrato</strong> e de procedimentos preliminares relacionados ao uso da plataforma.</li>
              <li><strong>Cumprimento de obrigações legais</strong> e regulatórias.</li>
              <li><strong>Legítimo interesse</strong> (por exemplo, para segurança do ambiente, prevenção a abusos, melhoria do serviço e continuidade operacional).</li>
              <li><strong>Consentimento</strong> (quando aplicável, para finalidades específicas que dependam dessa base legal).</li>
            </ul>

            <p className="text-slate-600">
              Sempre que o consentimento for utilizado, o titular poderá revogá-lo a qualquer momento, observadas as consequências práticas e legais associadas à interrupção daquela finalidade específica.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-teal-600" />
              Compartilhamento de Dados
            </h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL poderá compartilhar dados pessoais apenas quando necessário e de forma compatível com as finalidades desta Política, por exemplo, com:
            </p>
            <ul className="text-slate-600 space-y-2">
              <li><strong>Fornecedores essenciais de infraestrutura e tecnologia</strong> (como hospedagem/armazenamento em nuvem, envio de e-mails e mensagens, serviços de autenticação, monitoramento e assinatura digital, quando utilizados).</li>
              <li><strong>Parceiros técnicos estritamente necessários</strong> para operação e segurança.</li>
            </ul>

            <p className="text-slate-600">
              Nessas hipóteses, a NR-1 SOCIAL busca adotar medidas contratuais, organizacionais e de segurança para que terceiros tratem os dados com confidencialidade e proteção adequada.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Globe className="w-6 h-6 text-teal-600" />
              Transferências Internacionais de Dados
            </h2>
            <p className="text-slate-600">
              Poderão ocorrer transferências internacionais de dados quando serviços de tecnologia utilizados operarem fora do Brasil, hipótese em que serão observadas as exigências legais aplicáveis, bem como medidas para garantir nível de proteção compatível.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Armazenamento e Retenção de Dados</h2>
            <p className="text-slate-600">
              Os dados são armazenados pelo tempo necessário para atender às finalidades para as quais foram coletados, incluindo:
            </p>
            <ul className="text-slate-600 space-y-2">
              <li>A duração do relacionamento contratual.</li>
              <li>A necessidade operacional.</li>
              <li>O cumprimento de prazos legais/regulatórios.</li>
              <li>A possibilidade de uso para exercício regular de direitos em processos administrativos, judiciais ou arbitrais.</li>
            </ul>

            <p className="text-slate-600">
              Sempre que possível e adequado, a NR-1 SOCIAL adota práticas de descarte seguro, anonimização e restrição de acesso, de modo a reduzir riscos e limitar o tratamento ao estritamente necessário.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Lock className="w-6 h-6 text-teal-600" />
              Segurança dos Dados
            </h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL adota medidas de segurança técnicas e administrativas para proteger os dados pessoais contra acessos não autorizados, destruição, perda, alteração, comunicação ou qualquer forma de tratamento inadequado.
            </p>
            <p className="text-slate-600">Essas medidas incluem, entre outras boas práticas:</p>
            <ul className="text-slate-600 space-y-2">
              <li>Controles de acesso e perfis de permissão.</li>
              <li>Proteção de tráfego de dados (como criptografia em trânsito).</li>
              <li>Rastreabilidade por logs de auditoria.</li>
              <li>Rotinas de backup e monitoramento.</li>
              <li>Mecanismos organizacionais para preservar a confidencialidade e a segregação de informações entre empresas usuárias da plataforma.</li>
            </ul>

            <p className="text-slate-600">
              Ainda assim, nenhum ambiente é absolutamente livre de riscos; por isso, mantemos práticas de prevenção, melhoria contínua e resposta a incidentes, buscando reduzir impactos e atuar com responsabilidade.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Cookies e Tecnologias Semelhantes</h2>
            <p className="text-slate-600">
              O site e a plataforma podem utilizar cookies e tecnologias semelhantes para possibilitar funções essenciais, melhorar desempenho, preservar preferências e, quando aplicável, realizar métricas e análises de uso.
            </p>
            <p className="text-slate-600">
              O usuário pode gerenciar cookies pelas configurações do navegador e, quando disponível, por meio do banner/gerenciador de cookies do site. A desativação de cookies essenciais pode afetar o funcionamento de algumas funcionalidades.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Direitos dos Titulares dos Dados</h2>
            <p className="text-slate-600">Nos termos da LGPD, o titular dos dados pode solicitar, quando cabível:</p>
            <ul className="text-slate-600 space-y-2">
              <li>Confirmação da existência de tratamento.</li>
              <li>Acesso.</li>
              <li>Correção.</li>
              <li>Atualização.</li>
              <li>Anonimização.</li>
              <li>Bloqueio ou eliminação.</li>
              <li>Portabilidade.</li>
              <li>Informação sobre compartilhamentos.</li>
              <li>Oposição a tratamentos específicos.</li>
              <li>Revisão de decisões automatizadas.</li>
              <li>Revogação do consentimento (quando essa for a base legal aplicável).</li>
            </ul>

            <p className="text-slate-600">
              Em ambientes corporativos, algumas solicitações podem depender da atuação da empresa Controladora, especialmente quando os dados estiverem sob sua governança e instrução. Ainda assim, a NR-1 SOCIAL cooperará, nos limites legais e contratuais, para viabilizar o atendimento adequado.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Mail className="w-6 h-6 text-teal-600" />
              Contato
            </h2>
            <p className="text-slate-600">
              Para dúvidas, solicitações ou exercício de direitos relacionados a esta Política, entre em contato pelo e-mail: <a href="mailto:contato@nr1.social.br" className="text-teal-600 hover:underline">contato@nr1.social.br</a>.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Atualizações da Política</h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL pode atualizar esta Política periodicamente para refletir melhorias, mudanças operacionais ou requisitos legais. Recomendamos que você revise este conteúdo sempre que necessário.
            </p>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

export default PoliticaPrivacidadePage;
