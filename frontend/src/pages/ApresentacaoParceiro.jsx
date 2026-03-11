import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  FileText, Gift, CheckCircle, ArrowRight, Building2, 
  Users, Shield, Clock, Phone, Loader2, Download, ExternalLink,
  Eye, Clipboard, Award, Lock, Play, BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

export default function ApresentacaoParceiro() {
  const { codigo } = useParams();
  const [searchParams] = useSearchParams();
  const parceiroCode = codigo || searchParams.get('parceiro') || searchParams.get('ref');
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [parceiroInfo, setParceiroInfo] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [error, setError] = useState(null);
  const [showPdf, setShowPdf] = useState(false);

  useEffect(() => {
    const fetchParceiroInfo = async () => {
      if (!parceiroCode) {
        setError('Código do parceiro não informado');
        setLoading(false);
        return;
      }

      try {
        // Buscar informações do parceiro e PDF
        const res = await axios.get(`${API}/api/empresas-parceiras/apresentacao/${parceiroCode}`);
        setParceiroInfo(res.data.parceiro);
        setPdfUrl(res.data.pdf_url);
      } catch (err) {
        console.error('Erro ao carregar apresentação:', err);
        setError('Não foi possível carregar a apresentação. Verifique o link.');
      } finally {
        setLoading(false);
      }
    };

    fetchParceiroInfo();
  }, [parceiroCode]);

  const handleCadastrar = () => {
    navigate(`/empresa/cadastro?parceiro=${parceiroCode}`);
  };

  const handleDownloadPdf = () => {
    if (pdfUrl) {
      window.open(`${API}${pdfUrl}`, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-teal-500 mx-auto mb-4" />
          <p className="text-slate-400">Carregando apresentação...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <Card className="bg-slate-800 border-slate-700 max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Ops!</h2>
            <p className="text-slate-400 mb-6">{error}</p>
            <Button onClick={() => navigate('/')} variant="outline" className="border-slate-600">
              Ir para página inicial
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="bg-slate-900/80 backdrop-blur border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">NR-1 SOCIAL</h1>
              <p className="text-xs text-slate-400">Plataforma de Gestão em Saúde</p>
            </div>
          </div>
          <Button 
            onClick={handleCadastrar}
            className="bg-teal-600 hover:bg-teal-700"
          >
            <Gift className="w-4 h-4 mr-2" />
            Cadastrar Grátis
          </Button>
        </div>
      </div>

      {/* Banner de indicação */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 py-4">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-white text-sm md:text-base">
            🎁 Você foi indicado por <strong>{parceiroInfo?.nome_empresa || 'um parceiro autorizado'}</strong> 
            {' '} — Cadastre-se e ganhe <strong>14 dias grátis</strong>!
          </p>
        </div>
      </div>

      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Cuide dos seus colaboradores.<br />
            <span className="text-teal-400">Proteja sua empresa.</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto">
            Plataforma inteligente, automatizada e preparada para a realidade da NR-1
          </p>
        </div>

        {/* CTA Principal */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Button 
            onClick={handleCadastrar}
            size="lg"
            className="bg-teal-600 hover:bg-teal-700 h-14 px-8 text-lg"
          >
            <Gift className="w-5 h-5 mr-2" />
            Cadastrar Minha Empresa Grátis
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
          {pdfUrl && (
            <Button 
              onClick={handleDownloadPdf}
              size="lg"
              variant="outline"
              className="border-slate-600 h-14 px-8 text-lg"
            >
              <FileText className="w-5 h-5 mr-2" />
              Ver PDF Completo
            </Button>
          )}
        </div>

        {/* Conteúdo Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Coluna de texto - maior */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Sobre a plataforma */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Shield className="w-6 h-6 text-teal-400" />
                  Sobre a Plataforma
                </h2>
                <div className="prose prose-invert max-w-none">
                  <p className="text-slate-300 leading-relaxed mb-4">
                    A plataforma foi desenvolvida para operar de forma ampla, integrada e automatizada, em conformidade com a NR-1, reunindo recursos que ajudam a empresa a gerar <strong className="text-teal-400">evidências fiscais, trabalhistas, administrativas e jurídicas</strong>, ao mesmo tempo em que identifica, acompanha e contribui para o tratamento de fatores físicos, emocionais, comportamentais e psicossociais no ambiente corporativo.
                  </p>
                  <p className="text-slate-300 leading-relaxed mb-4">
                    Mais do que centralizar processos, a solução fortalece a <strong className="text-teal-400">governança, o compliance, a rastreabilidade das ações</strong> e a construção de planos de ação personalizados, com trilhas de evidência organizadas e interligadas entre administração, gestores, RH e colaboradores.
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    Tudo isso ocorre por meio do <strong className="text-teal-400">Portal do Colaborador</strong>, onde cada usuário possui seu próprio acesso e onde a comunicação pode ser conduzida de forma individualizada, segura e documentada.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Simplicidade */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-teal-400" />
                  Simples e Prático
                </h2>
                <p className="text-slate-300 leading-relaxed mb-4">
                  Embora a plataforma ofereça um conjunto robusto de funcionalidades, sua operação foi pensada para ser <strong className="text-teal-400">simples e prática</strong>. A execução de campanhas, avaliações e jornadas de acompanhamento pode ser realizada com poucos cliques, do início ao fim, sem a necessidade de redigir textos manualmente, imprimir documentos, organizar controles paralelos ou elaborar planos de ação do zero.
                </p>
              </CardContent>
            </Card>

            {/* Capacitação */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Play className="w-6 h-6 text-teal-400" />
                  Trilha de Capacitação
                </h2>
                <p className="text-slate-300 leading-relaxed mb-4">
                  O sistema também conta com uma trilha estruturada de capacitação, incluindo <strong className="text-teal-400">10 vídeos de aproximadamente 30 minutos cada</strong>, desenvolvidos para o treinamento comportamental de gestores, com emissão de certificado de execução. Dessa forma, a empresa não apenas executa ações, mas também registra formalmente a realização de cada etapa.
                </p>
              </CardContent>
            </Card>

            {/* Evidências */}
            <Card className="bg-gradient-to-r from-teal-900/50 to-emerald-900/50 border-teal-500/30">
              <CardContent className="pt-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Lock className="w-6 h-6 text-teal-400" />
                  Evidências Assinadas Digitalmente
                </h2>
                <p className="text-slate-300 leading-relaxed mb-4">
                  Outro diferencial essencial é que toda atividade passível de comprovação pode ser convertida em <strong className="text-teal-400">evidência assinada digitalmente</strong> por gestores e colaboradores dentro do próprio portal. Aqui, não se trabalha apenas com declarações de que algo foi realizado: apresentam-se as evidências assinadas, organizadas e armazenadas por anos, conforme a natureza e a exigência documental de cada processo.
                </p>
                <div className="bg-teal-500/20 rounded-lg p-4 mt-4">
                  <p className="text-teal-100 text-sm italic">
                    "A NR-1 Social existe para realizar todas essas etapas de forma integrada, inteligente e prática, facilitando a vida de todos os envolvidos e trazendo a tranquilidade de poder comprovar qualquer ação com apenas um clique."
                  </p>
                </div>
              </CardContent>
            </Card>

          </div>

          {/* Sidebar - CTA e benefícios */}
          <div className="space-y-6">
            {/* Card CTA principal */}
            <Card className="bg-gradient-to-br from-teal-600 to-emerald-600 border-0 overflow-hidden sticky top-24">
              <CardContent className="pt-6">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Gift className="w-8 h-8 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-2">14 Dias Grátis!</h2>
                  <p className="text-teal-100 text-sm">
                    Experimente todas as funcionalidades sem compromisso
                  </p>
                </div>
                
                <ul className="space-y-3 mb-6">
                  {[
                    'Sem cartão de crédito',
                    'Acesso completo à plataforma',
                    'Suporte durante o teste',
                    'Cancele quando quiser'
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-white text-sm">
                      <CheckCircle className="w-4 h-4 text-yellow-300 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>

                <Button 
                  onClick={handleCadastrar}
                  className="w-full bg-white text-teal-700 hover:bg-teal-50 h-12 font-semibold"
                >
                  Cadastrar Minha Empresa
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>

            {/* Diferenciais */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-white mb-4">Principais Recursos:</h3>
                <ul className="space-y-4">
                  {[
                    { icon: Shield, title: 'Conformidade NR-1', desc: 'Gestão completa de riscos psicossociais' },
                    { icon: Users, title: 'Portal do Colaborador', desc: 'Comunicação individualizada e segura' },
                    { icon: Phone, title: 'Telemedicina 24h', desc: 'Consultas médicas para sua equipe' },
                    { icon: Award, title: 'Certificados', desc: 'Emissão automática de certificados' },
                    { icon: Clipboard, title: 'Evidências Digitais', desc: 'Assinaturas e comprovações' },
                    { icon: Clock, title: 'Suporte Dedicado', desc: 'Atendimento personalizado' },
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-teal-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <item.icon className="w-4 h-4 text-teal-400" />
                      </div>
                      <div>
                        <p className="font-medium text-white text-sm">{item.title}</p>
                        <p className="text-xs text-slate-400">{item.desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* PDF Download */}
            {pdfUrl && (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="py-4">
                  <Button 
                    onClick={handleDownloadPdf}
                    variant="outline"
                    className="w-full border-slate-600"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Baixar Apresentação em PDF
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Indicado por */}
            {parceiroInfo && (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="py-4">
                  <p className="text-xs text-slate-500 mb-1">Indicado por:</p>
                  <p className="font-medium text-white">{parceiroInfo.nome_empresa}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Footer fixo mobile */}
      <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-slate-700 p-4 lg:hidden">
        <Button 
          onClick={handleCadastrar}
          className="w-full bg-teal-600 hover:bg-teal-700 h-12"
        >
          <Gift className="w-5 h-5 mr-2" />
          Começar 14 Dias Grátis
          <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
