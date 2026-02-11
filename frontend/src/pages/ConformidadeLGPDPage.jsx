import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, CheckCircle, Lock, Users, Database, Globe, Mail, Calendar } from 'lucide-react';
import PublicFooter from '../components/PublicFooter';

function ConformidadeLGPDPage() {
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
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-2">Conformidade com a LGPD</h1>
            <p className="text-slate-500">NR-1 SOCIAL</p>
            <div className="flex items-center justify-center gap-2 mt-4 text-sm text-slate-400">
              <Calendar className="w-4 h-4" />
              <span>Última atualização: 07/02/2026</span>
            </div>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap justify-center gap-4 mb-10">
            <div className="flex items-center gap-2 bg-green-50 px-4 py-2 rounded-full">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-green-700 font-medium">LGPD Compliant</span>
            </div>
            <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-full">
              <Lock className="w-5 h-5 text-blue-600" />
              <span className="text-blue-700 font-medium">Dados Criptografados</span>
            </div>
            <div className="flex items-center gap-2 bg-purple-50 px-4 py-2 rounded-full">
              <Shield className="w-5 h-5 text-purple-600" />
              <span className="text-purple-700 font-medium">Ambiente Seguro</span>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-slate max-w-none">
            <p className="text-lg text-slate-600 leading-relaxed">
              A NR-1 SOCIAL tem compromisso com a privacidade e a proteção de dados pessoais, adotando práticas de conformidade alinhadas à Lei Geral de Proteção de Dados (Lei nº 13.709/2018 – LGPD) e às melhores práticas de segurança da informação.
            </p>

            <p className="text-slate-600">
              Nossa Plataforma foi concebida para apoiar rotinas corporativas com responsabilidade, transparência e controle, oferecendo um ambiente seguro para gestão de campanhas, registros e evidências, com foco em reduzir riscos operacionais e fortalecer governança de dados.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-green-600" />
              Controladora e Operadora
            </h2>
            <p className="text-slate-600">
              Em ambientes corporativos, é comum que a empresa contratante defina as finalidades e a forma de uso do sistema, especialmente quando envolve dados relacionados a colaboradores. Nesses casos:
            </p>
            <ul className="text-slate-600 space-y-2">
              <li><strong>A empresa atua como Controladora</strong> - definindo finalidades e regras internas de tratamento</li>
              <li><strong>A NR-1 SOCIAL atua como Operadora</strong> - realizando o tratamento de dados conforme as instruções legítimas da Controladora</li>
            </ul>
            <p className="text-slate-600">
              Isso significa que a empresa escolhe como organizar perfis, setores, campanhas e fluxos internos, enquanto a NR-1 SOCIAL fornece a tecnologia, os controles, os registros e o suporte necessários para que esse tratamento ocorra com segurança e rastreabilidade.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Database className="w-6 h-6 text-green-600" />
              Princípio da Necessidade
            </h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL aplica o princípio da necessidade: tratamos apenas os dados compatíveis com as finalidades do serviço, com acesso limitado a pessoas autorizadas e com mecanismos de governança que permitem à empresa cliente manter controle sobre permissões e perfis.
            </p>
            <p className="text-slate-600">
              Sempre que viável, a Plataforma favorece relatórios e análises agregadas, evitando exposição desnecessária de informações individuais.
            </p>

            <div className="bg-teal-50 border border-teal-200 rounded-xl p-6 my-8">
              <h3 className="text-lg font-bold text-teal-800 mb-2 flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Opção de Anonimato
              </h3>
              <p className="text-teal-700 mb-0">
                Quando a empresa habilita opções de anonimato nas respostas, os relatórios são estruturados para não identificar o colaborador individualmente, reforçando confidencialidade e reduzindo riscos de uso indevido.
              </p>
            </div>

            <p className="text-slate-600">
              Ainda assim, por razões legítimas de segurança e integridade do sistema, podem existir registros técnicos mínimos (logs) para auditoria, prevenção de fraude e funcionamento.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Lock className="w-6 h-6 text-green-600" />
              Medidas de Segurança
            </h2>
            <p className="text-slate-600">
              Para proteger os dados, adotamos medidas técnicas e administrativas compatíveis com o padrão de mercado, incluindo:
            </p>
            <ul className="text-slate-600 space-y-2">
              <li>Controle de acesso por perfis, autenticação e gestão de permissões</li>
              <li>Proteção do tráfego de dados (como criptografia em trânsito)</li>
              <li>Monitoramento e rastreabilidade por logs</li>
              <li>Rotinas de backup</li>
              <li>Práticas de segregação lógica de informações entre empresas usuárias</li>
            </ul>
            <p className="text-slate-600">
              Também buscamos aplicar disciplina operacional para reduzir riscos, com boas práticas de manutenção, atualização do sistema e resposta a incidentes, de modo a preservar confidencialidade, integridade e disponibilidade das informações.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Globe className="w-6 h-6 text-green-600" />
              Fornecedores e Transferências
            </h2>
            <p className="text-slate-600">
              Quando o funcionamento da Plataforma exigir fornecedores essenciais (por exemplo, hospedagem/infraestrutura, serviços de e-mail/SMS, assinatura digital e ferramentas técnicas de monitoramento ou analytics quando aplicável), a NR-1 SOCIAL seleciona serviços compatíveis com operação segura e busca manter obrigações contratuais e controles que reforcem confidencialidade, proteção e finalidade.
            </p>
            <p className="text-slate-600">
              Se houver necessidade de transferência internacional de dados por razão de infraestrutura tecnológica, essa possibilidade será tratada com as cautelas exigidas pela LGPD e medidas adequadas de proteção.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Armazenamento e Retenção</h2>
            <p className="text-slate-600">
              O armazenamento de dados ocorre pelo tempo necessário para cumprir as finalidades do serviço, incluindo:
            </p>
            <ul className="text-slate-600 space-y-2">
              <li>Vigência contratual</li>
              <li>Exigências legais/regulatórias aplicáveis</li>
              <li>Hipóteses de auditoria e exercício regular de direitos em processos administrativos ou judiciais</li>
            </ul>
            <p className="text-slate-600">
              Sempre que possível e adequado, adotamos descarte seguro, anonimização e restrição de acesso, reduzindo o tratamento ao mínimo necessário.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4">Direitos dos Titulares</h2>
            <p className="text-slate-600">
              A NR-1 SOCIAL respeita os direitos dos titulares previstos na LGPD. Em cenários corporativos, algumas solicitações (como acesso, correção, eliminação quando cabível e informações específicas sobre uso) podem depender de validação e atuação da empresa Controladora, que é quem define finalidades e regras internas de tratamento.
            </p>
            <p className="text-slate-600">
              Ainda assim, a NR-1 SOCIAL coopera, nos limites legais e contratuais, para viabilizar o atendimento adequado e o cumprimento das obrigações de cada parte.
            </p>

            <h2 className="text-2xl font-bold text-slate-800 mt-10 mb-4 flex items-center gap-2">
              <Mail className="w-6 h-6 text-green-600" />
              Contato
            </h2>
            <p className="text-slate-600">
              Se você tiver dúvidas sobre privacidade, tratamento de dados e conformidade, ou desejar encaminhar uma solicitação relacionada à LGPD, entre em contato pelo e-mail: <a href="mailto:contato@nr1.social.br" className="text-teal-600 hover:underline">contato@nr1.social.br</a>.
            </p>
            <p className="text-slate-600">
              Para informações mais detalhadas, consulte também a <Link to="/politica-privacidade" className="text-teal-600 hover:underline">Política de Privacidade</Link> da NR-1 SOCIAL.
            </p>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

export default ConformidadeLGPDPage;
