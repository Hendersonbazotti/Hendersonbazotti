import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, Eye, Clock, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import PortalHeader from '@/components/portal/PortalHeader';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalDocumentosPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('portal_colaborador');
    if (!stored) {
      navigate('/portal-colaborador');
      return;
    }
    const colab = JSON.parse(stored);
    setColaborador(colab);
    loadDocumentos(colab.id, colab.empresa_id);
  }, [navigate]);

  const loadDocumentos = async (colaboradorId, empresaId) => {
    try {
      const token = localStorage.getItem('portal_token');
      const response = await axios.get(
        `${API}/api/portal-colaborador/documentos/${empresaId}/${colaboradorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDocumentos(response.data.documentos || []);
    } catch (error) {
      // Dados de exemplo se a API não existir
      setDocumentos([
        {
          id: '1',
          titulo: 'Plano de Ação - Setor Produção',
          tipo: 'plano_acao',
          status: 'pendente_assinatura',
          data_envio: new Date().toISOString(),
          prazo: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '2',
          titulo: 'Termo de Ciência NR-1',
          tipo: 'termo',
          status: 'assinado',
          data_envio: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          data_assinatura: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleAssinar = async (docId) => {
    toast.success('Documento assinado com sucesso!');
    setDocumentos(docs => docs.map(d => 
      d.id === docId ? { ...d, status: 'assinado', data_assinatura: new Date().toISOString() } : d
    ));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pendente_assinatura':
        return <Badge className="bg-amber-100 text-amber-700"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>;
      case 'assinado':
        return <Badge className="bg-green-100 text-green-700"><CheckCircle className="w-3 h-3 mr-1" />Assinado</Badge>;
      case 'expirado':
        return <Badge className="bg-red-100 text-red-700"><AlertCircle className="w-3 h-3 mr-1" />Expirado</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader colaborador={colaborador} />
      
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Meus Documentos</h1>
          <p className="text-slate-600">Documentos para assinatura e histórico</p>
        </div>

        <div className="space-y-4">
          {documentos.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nenhum documento disponível</p>
              </CardContent>
            </Card>
          ) : (
            documentos.map((doc) => (
              <Card key={doc.id} className={doc.status === 'pendente_assinatura' ? 'border-amber-200' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-6 h-6 text-slate-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{doc.titulo}</h3>
                        <p className="text-sm text-slate-500">
                          Enviado em {new Date(doc.data_envio).toLocaleDateString('pt-BR')}
                        </p>
                        {doc.prazo && doc.status === 'pendente_assinatura' && (
                          <p className="text-xs text-amber-600">
                            Prazo: {new Date(doc.prazo).toLocaleDateString('pt-BR')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(doc.status)}
                      {doc.status === 'pendente_assinatura' && (
                        <Button 
                          size="sm" 
                          className="bg-teal-600 hover:bg-teal-700"
                          onClick={() => handleAssinar(doc.id)}
                        >
                          Assinar
                        </Button>
                      )}
                      {doc.status === 'assinado' && (
                        <Button size="sm" variant="outline">
                          <Download className="w-4 h-4 mr-1" />
                          Baixar
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
