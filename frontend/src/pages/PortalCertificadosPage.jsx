import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Award, GraduationCap, Calendar, Download, 
  Loader2, CheckCircle2, FileText, Search
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalCertificadosPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [certificados, setCertificados] = useState([]);

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    if (!storedData) {
      navigate('/portal-colaborador');
      return;
    }
    
    const data = JSON.parse(storedData);
    setColaborador(data);
    carregarCertificados(data.id);
  }, [navigate]);

  const carregarCertificados = async (colaboradorId) => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1-social/certificados/colaborador/${colaboradorId}`);
      setCertificados(res.data.certificados || []);
    } catch (error) {
      console.error('Erro ao carregar certificados:', error);
      // Se não houver endpoint, mostrar lista vazia
      setCertificados([]);
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (data) => {
    if (!data) return '-';
    if (data.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return data.split('-').reverse().join('/');
    }
    return new Date(data).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center active:bg-slate-200"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div className="flex-1">
            <h1 className="font-semibold text-lg text-slate-900">Meus Certificados</h1>
            <p className="text-xs text-slate-500">Treinamentos concluídos</p>
          </div>
          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
            <Award className="w-5 h-5 text-purple-600" />
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4">
        {certificados.length === 0 ? (
          <Card className="bg-white border-purple-200">
            <CardContent className="py-12 text-center">
              <GraduationCap className="w-16 h-16 mx-auto text-purple-200 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">
                Nenhum certificado ainda
              </h3>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                Complete treinamentos obrigatórios para receber seus certificados de conclusão.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <Badge className="bg-purple-100 text-purple-700">
                {certificados.length} certificado{certificados.length > 1 ? 's' : ''}
              </Badge>
            </div>

            {certificados.map((cert, idx) => (
              <Card key={cert.id || idx} className="bg-white border-slate-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Award className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-slate-900">{cert.titulo || cert.curso}</h3>
                      <p className="text-sm text-slate-500 mt-1">{cert.descricao}</p>
                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatarData(cert.data_conclusao || cert.emitido_em)}
                        </span>
                        {cert.carga_horaria && (
                          <span>{cert.carga_horaria}h</span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {cert.numero_certificado && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          Nº {cert.numero_certificado}
                        </span>
                        <Button size="sm" variant="outline" className="text-purple-600">
                          <Download className="w-4 h-4 mr-1" />
                          Baixar
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
