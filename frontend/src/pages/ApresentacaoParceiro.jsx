import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  FileText, Gift, CheckCircle, ArrowRight, Building2, 
  Users, Shield, Clock, Phone, Loader2, Download, ExternalLink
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

      {/* Conteúdo principal */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* PDF Viewer - Coluna maior */}
          <div className="lg:col-span-2">
            <Card className="bg-slate-800 border-slate-700 overflow-hidden">
              <div className="bg-slate-700/50 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-teal-400" />
                  <span className="font-medium text-white">Apresentação NR-1 SOCIAL</span>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleDownloadPdf}
                  className="text-slate-300 hover:text-white"
                >
                  <Download className="w-4 h-4 mr-1" />
                  Baixar PDF
                </Button>
              </div>
              
              {/* PDF Embed */}
              <div className="aspect-[4/3] bg-slate-900 relative">
                {pdfUrl ? (
                  <>
                    <iframe
                      src={`${API}${pdfUrl}#toolbar=0&navpanes=0`}
                      className="w-full h-full"
                      title="Apresentação NR-1 SOCIAL"
                    />
                    {/* Fallback overlay para casos onde o iframe não renderiza */}
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 opacity-0 hover:opacity-100 transition-opacity">
                      <div className="text-center">
                        <FileText className="w-16 h-16 text-teal-400 mx-auto mb-4" />
                        <p className="text-white mb-4">Clique para visualizar o PDF</p>
                        <Button 
                          onClick={handleDownloadPdf}
                          className="bg-teal-600 hover:bg-teal-700"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Abrir PDF
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <p>PDF não disponível</p>
                  </div>
                )}
              </div>
              
              {/* Botão abaixo do PDF em mobile */}
              <div className="p-4 lg:hidden">
                <Button 
                  onClick={handleCadastrar}
                  className="w-full bg-teal-600 hover:bg-teal-700 h-14 text-lg"
                >
                  <Gift className="w-5 h-5 mr-2" />
                  Cadastrar Minha Empresa Grátis
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </Card>
          </div>

          {/* Sidebar - CTA e benefícios */}
          <div className="space-y-6">
            {/* Card CTA principal */}
            <Card className="bg-gradient-to-br from-teal-600 to-emerald-600 border-0 overflow-hidden">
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

            {/* Benefícios */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-white mb-4">O que você terá acesso:</h3>
                <ul className="space-y-4">
                  {[
                    { icon: Shield, title: 'Conformidade NR-1', desc: 'Gestão completa de riscos psicossociais' },
                    { icon: Users, title: 'Portal do Colaborador', desc: 'Comunicação interna e engajamento' },
                    { icon: Phone, title: 'Telemedicina 24h', desc: 'Consultas médicas para sua equipe' },
                    { icon: Clock, title: 'Suporte dedicado', desc: 'Atendimento personalizado' },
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
