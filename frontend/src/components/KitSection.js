import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Download, Copy, FileText, Lock, CheckCircle2, 
  ExternalLink, FolderOpen, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function KitSection({ kitType, contractSigned, onNeedContract }) {
  const [kit, setKit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    fetchKit();
  }, [kitType]);

  const fetchKit = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/kit/${kitType}`);
      setKit(response.data);
    } catch (error) {
      console.error('Error fetching kit:', error);
      toast.error('Erro ao carregar kit');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!kit?.indicator_link) return;
    navigator.clipboard.writeText(kit.indicator_link);
    toast.success('Link copiado para a área de transferência!');
  };

  const handleDownload = async (material) => {
    if (!contractSigned) {
      onNeedContract?.();
      toast.error('Assine o contrato para fazer downloads');
      return;
    }

    setDownloading(material.id);
    try {
      const response = await axios.get(`${API}/materials/download/${material.id}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', material.original_name || material.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download iniciado!');
    } catch (error) {
      console.error('Error downloading:', error);
      toast.error('Erro ao baixar arquivo');
    } finally {
      setDownloading(null);
    }
  };

  const getFileIcon = (fileType) => {
    const icons = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      xlsx: '📊',
      xls: '📊',
      pptx: '📽️',
      ppt: '📽️',
      txt: '📃',
      jpg: '🖼️',
      png: '🖼️'
    };
    return icons[fileType] || '📁';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6" data-testid="kit-section">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <FolderOpen className="h-6 w-6 text-blue-600" />
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{kit?.kit_info?.title}</h3>
            <p className="text-sm text-slate-600">{kit?.kit_info?.description}</p>
          </div>
        </div>
        {contractSigned ? (
          <span className="flex items-center gap-1 text-green-600 text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Contrato Assinado
          </span>
        ) : (
          <span className="flex items-center gap-1 text-yellow-600 text-sm">
            <AlertTriangle className="h-4 w-4" />
            Contrato Pendente
          </span>
        )}
      </div>

      {/* Link de Indicação */}
      {kit?.indicator_link && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800 mb-2 font-medium">Seu Link de Indicação</p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={kit.indicator_link}
              readOnly
              className="flex-1 bg-white border border-blue-300 rounded px-3 py-2 text-sm font-mono"
            />
            <Button onClick={handleCopyLink} variant="outline" className="border-blue-300 text-blue-700" data-testid="copy-indicator-link-btn">
              <Copy className="h-4 w-4 mr-2" />
              Copiar
            </Button>
          </div>
          <p className="text-xs text-blue-600 mt-2">
            Compartilhe este link com seus contatos. Todas as empresas cadastradas por ele serão vinculadas a você.
          </p>
        </div>
      )}

      {/* Materiais do Kit */}
      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-3">Materiais Disponíveis</h4>
        
        {kit?.materials?.length > 0 ? (
          <div className="space-y-2">
            {kit.materials.map((material) => (
              <div 
                key={material.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{getFileIcon(material.file_type)}</span>
                  <div>
                    <p className="font-medium text-slate-900">{material.title}</p>
                    <p className="text-xs text-slate-500">{material.original_name}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={contractSigned ? "default" : "outline"}
                  onClick={() => handleDownload(material)}
                  disabled={downloading === material.id}
                  className={!contractSigned ? "text-slate-400" : ""}
                  data-testid={`download-material-${material.id}`}
                >
                  {downloading === material.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : contractSigned ? (
                    <>
                      <Download className="h-4 w-4 mr-1" />
                      Baixar
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 mr-1" />
                      Bloqueado
                    </>
                  )}
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500">
            <FileText className="h-12 w-12 mx-auto mb-2 text-slate-400" />
            <p>Nenhum material disponível no momento</p>
            <p className="text-xs mt-1">O administrador ainda não adicionou materiais a este kit</p>
          </div>
        )}

        {/* Itens esperados */}
        {kit?.kit_info?.items?.length > 0 && kit?.materials?.length === 0 && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-xs text-slate-500 mb-2">Materiais que estarão disponíveis em breve:</p>
            <div className="flex flex-wrap gap-2">
              {kit.kit_info.items.map((item, idx) => (
                <span key={idx} className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs">
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Aviso se contrato não assinado */}
      {!contractSigned && (
        <div className="mt-6 pt-4 border-t">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <Lock className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-yellow-800 font-medium">Downloads Bloqueados</p>
                <p className="text-xs text-yellow-700 mt-1">
                  Para baixar os materiais do kit, você precisa primeiro assinar o contrato de parceria.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KitSection;
