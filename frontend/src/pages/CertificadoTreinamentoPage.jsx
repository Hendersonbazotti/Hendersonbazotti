import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, Award, Download, Printer, Share2, 
  Calendar, MapPin, Clock, Building2, User,
  CheckCircle, Shield, QrCode
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

export default function CertificadoTreinamentoPage() {
  const navigate = useNavigate();
  const { certificadoId } = useParams();
  const [certificado, setCertificado] = useState(null);
  const [loading, setLoading] = useState(true);
  const certificateRef = useRef(null);

  useEffect(() => {
    loadCertificado();
  }, [certificadoId]);

  const loadCertificado = async () => {
    try {
      const token = localStorage.getItem('portal_token');
      if (!token) {
        navigate('/portal-colaborador');
        return;
      }

      // Buscar certificado pelo ID do treinamento
      const response = await axios.get(
        `${API}/api/treinamentos/gestores/${certificadoId}/certificado`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setCertificado(response.data);
    } catch (error) {
      console.error('Erro ao carregar certificado:', error);
      toast.error('Certificado não encontrado');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Certificado de Treinamento',
          text: `Certificado de conclusão do curso ${certificado?.curso}`,
          url: window.location.href
        });
      } catch (error) {
        console.log('Erro ao compartilhar:', error);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copiado para a área de transferência!');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!certificado) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Award className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-700">Certificado não encontrado</h2>
          <Button onClick={() => navigate(-1)} className="mt-4">
            Voltar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white" data-testid="certificado-page">
      {/* Header - esconde ao imprimir */}
      <header className="bg-white border-b border-slate-200 print:hidden">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleShare} className="gap-2">
              <Share2 className="w-4 h-4" />
              Compartilhar
            </Button>
            <Button size="sm" onClick={handlePrint} className="gap-2 bg-teal-600 hover:bg-teal-700">
              <Printer className="w-4 h-4" />
              Imprimir
            </Button>
          </div>
        </div>
      </header>

      {/* Certificado */}
      <main className="max-w-4xl mx-auto px-4 py-8 print:py-0 print:px-0">
        <div 
          ref={certificateRef}
          className="bg-white rounded-xl shadow-lg print:shadow-none print:rounded-none overflow-hidden"
        >
          {/* Border decorativa */}
          <div className="h-3 bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-500"></div>
          
          <div className="p-8 md:p-12">
            {/* Header do certificado */}
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center shadow-lg">
                  <Award className="w-10 h-10 text-white" />
                </div>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-slate-800 tracking-wide">
                CERTIFICADO
              </h1>
              <p className="text-slate-500 mt-1 text-lg">de Conclusão de Treinamento</p>
            </div>

            {/* Corpo do certificado */}
            <div className="text-center space-y-6 mb-10">
              <p className="text-lg text-slate-600">
                Certificamos que
              </p>
              
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 py-4 border-b-2 border-t-2 border-teal-200">
                {certificado.colaborador_nome}
              </h2>
              
              <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                concluiu com êxito o treinamento de
              </p>
              
              <div className="bg-gradient-to-r from-teal-50 to-emerald-50 rounded-xl p-6 border border-teal-200">
                <h3 className="text-xl md:text-2xl font-bold text-teal-800">
                  {certificado.curso}
                </h3>
                <p className="text-teal-600 mt-2">
                  Carga Horária: {certificado.carga_horaria}
                </p>
              </div>
              
              <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                nas dependências da empresa <strong>{certificado.empresa_nome}</strong>,
                no período de <strong>{formatDate(certificado.data_inicio)}</strong> a <strong>{formatDate(certificado.data_fim)}</strong>,
                com conclusão em <strong>{formatDate(certificado.data_conclusao)}</strong>.
              </p>
            </div>

            {/* Informações adicionais */}
            <div className="grid md:grid-cols-3 gap-4 mb-10">
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                <MapPin className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500 uppercase">Local</p>
                  <p className="font-medium text-slate-800">{certificado.local}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                <Building2 className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500 uppercase">Empresa</p>
                  <p className="font-medium text-slate-800">{certificado.empresa_nome}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                <Calendar className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500 uppercase">Data de Emissão</p>
                  <p className="font-medium text-slate-800">{formatDate(certificado.data_conclusao)}</p>
                </div>
              </div>
            </div>

            {/* Código de validação e assinatura */}
            <div className="border-t-2 border-slate-200 pt-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                {/* Código de validação */}
                <div className="flex items-center gap-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <Shield className="w-8 h-8 text-amber-600" />
                  <div>
                    <p className="text-xs text-amber-600 uppercase font-medium">Código de Validação</p>
                    <p className="text-2xl font-mono font-bold text-amber-800 tracking-wider">
                      {certificado.codigo_validacao}
                    </p>
                  </div>
                </div>

                {/* Assinatura digital */}
                <div className="text-center">
                  <div className="w-48 border-b-2 border-slate-400 mb-2"></div>
                  <p className="text-sm text-slate-600">Assinatura Digital</p>
                  <p className="text-xs text-slate-500">NR-1 SOCIAL</p>
                </div>
              </div>
            </div>

            {/* Footer do certificado */}
            <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-6 w-auto opacity-50" />
                <span>Plataforma NR-1 SOCIAL</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Documento digital válido</span>
              </div>
            </div>
          </div>
          
          {/* Border decorativa inferior */}
          <div className="h-3 bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-500"></div>
        </div>

        {/* Info adicional - esconde ao imprimir */}
        <div className="mt-6 text-center text-sm text-slate-500 print:hidden">
          <p>
            Este certificado pode ser validado através do código <strong>{certificado.codigo_validacao}</strong>
          </p>
        </div>
      </main>

      {/* CSS para impressão */}
      <style>{`
        @media print {
          body { 
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:bg-white {
            background: white !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:rounded-none {
            border-radius: 0 !important;
          }
          .print\\:py-0 {
            padding-top: 0 !important;
            padding-bottom: 0 !important;
          }
          .print\\:px-0 {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
