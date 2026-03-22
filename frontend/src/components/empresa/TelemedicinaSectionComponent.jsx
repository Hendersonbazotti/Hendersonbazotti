import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Heart, QrCode, Link2, Copy, Send, CheckCircle2, Clock, 
  AlertCircle, Loader2, RefreshCw, Users, XCircle, ExternalLink,
  Phone, Mail, Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_COLORS = {
  recebido: { label: 'Recebido', color: 'bg-blue-100 text-blue-700', icon: Clock },
  selecionado: { label: 'Selecionado', color: 'bg-purple-100 text-purple-700', icon: CheckCircle2 },
  enviado_admin: { label: 'Enviado ao Admin', color: 'bg-amber-100 text-amber-700', icon: Send },
  processado: { label: 'Processado', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  erro: { label: 'Erro', color: 'bg-red-100 text-red-700', icon: XCircle },
};

function TelemedicinaSectionComponent({ empresaId }) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [registros, setRegistros] = useState([]);
  const [stats, setStats] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [sending, setSending] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [colaboradoresPendentes, setColaboradoresPendentes] = useState([]);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (empresaId && token) {
      loadData();
    }
  }, [empresaId, token]);

  const loadData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const [filaRes, pendentesRes] = await Promise.all([
        axios.get(`${API}/api/telemedicina-fila/${empresaId}`, { headers }),
        axios.get(`${API}/api/telemedicina-fila/${empresaId}/colaboradores-pendentes`, { headers }).catch(() => ({ data: { colaboradores: [] } }))
      ]);
      
      setRegistros(filaRes.data.registros || []);
      setStats(filaRes.data.stats || {});
      setColaboradoresPendentes(pendentesRes.data.colaboradores || []);
    } catch (error) {
      console.error('Erro ao carregar fila:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGerarQR = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(`${API}/api/telemedicina-fila/${empresaId}/qrcode-url`, { headers });
      setQrUrl(response.data.url);
      setShowQRModal(true);
    } catch (error) {
      toast.error('Erro ao gerar QR Code');
    }
  };

  const handleCopyLink = () => {
    if (qrUrl) {
      navigator.clipboard.writeText(qrUrl);
      toast.success('Link copiado!');
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      const recebidosIds = registros
        .filter(r => r.status === 'recebido' || r.status === 'selecionado')
        .map(r => r.id);
      setSelectedIds(recebidosIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id, checked) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(i => i !== id));
    }
  };

  const handleEnviarAdmin = async () => {
    if (selectedIds.length === 0) {
      toast.error('Selecione ao menos um registro');
      return;
    }
    
    try {
      setSending(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const response = await axios.post(
        `${API}/api/telemedicina-fila/${empresaId}/enviar-admin`,
        { registro_ids: selectedIds },
        { headers }
      );
      
      toast.success(response.data.message);
      setSelectedIds([]);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar');
    } finally {
      setSending(false);
    }
  };

  const getStatusBadge = (status) => {
    const config = STATUS_COLORS[status] || STATUS_COLORS.recebido;
    const Icon = config.icon;
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  // Registros que podem ser selecionados (recebidos ou selecionados)
  const selectableRegistros = registros.filter(r => r.status === 'recebido' || r.status === 'selecionado');

  return (
    <Card className="mt-6 border-teal-200 bg-teal-50/30">
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-teal-50/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                  <Heart className="h-5 w-5 text-teal-600" />
                </div>
                <div>
                  <CardTitle className="text-lg">Cadastros de Telemedicina</CardTitle>
                  <CardDescription>
                    QR Code, fila de cadastros e envio ao Admin
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {/* Mini stats */}
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 text-blue-600">
                    <Clock className="h-4 w-4" />
                    {stats.recebidos || 0} recebidos
                  </span>
                  <span className="flex items-center gap-1 text-amber-600">
                    <Send className="h-4 w-4" />
                    {stats.enviados_admin || 0} enviados
                  </span>
                  <span className="flex items-center gap-1 text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    {stats.processados || 0} processados
                  </span>
                </div>
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="pt-0">
            {/* Actions Row */}
            <div className="flex items-center justify-between mb-4 pb-4 border-b">
              <div className="flex items-center gap-2">
                <Button 
                  onClick={handleGerarQR}
                  className="bg-teal-600 hover:bg-teal-700"
                  data-testid="gerar-qr-btn"
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  Gerar QR Code do Formulário
                </Button>
                <Button variant="outline" onClick={loadData} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
              </div>
              {selectedIds.length > 0 && (
                <Button 
                  onClick={handleEnviarAdmin}
                  disabled={sending}
                  className="bg-amber-600 hover:bg-amber-700"
                  data-testid="enviar-admin-btn"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Enviar {selectedIds.length} ao Admin
                </Button>
              )}
            </div>

            {/* Colaboradores com dados faltando */}
            {colaboradoresPendentes.length > 0 && (
              <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <span className="font-medium text-amber-800">
                    {colaboradoresPendentes.length} colaborador(es) sem telefone/email
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {colaboradoresPendentes.slice(0, 5).map(c => (
                    <Badge key={c.id} variant="outline" className="text-amber-700">
                      {c.nome || 'Sem nome'}
                    </Badge>
                  ))}
                  {colaboradoresPendentes.length > 5 && (
                    <Badge variant="outline" className="text-amber-700">
                      +{colaboradoresPendentes.length - 5} mais
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-amber-600 mt-2">
                  Envie o link do formulário para eles completarem o cadastro
                </p>
              </div>
            )}

            {/* Fila de Registros */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
              </div>
            ) : registros.length === 0 ? (
              <div className="text-center py-8">
                <Heart className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">Nenhum cadastro de telemedicina recebido</p>
                <p className="text-sm text-slate-400 mt-1">
                  Gere o QR Code e compartilhe com os colaboradores
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px]">
                      <Checkbox
                        checked={selectableRegistros.length > 0 && selectedIds.length === selectableRegistros.length}
                        onCheckedChange={handleSelectAll}
                        disabled={selectableRegistros.length === 0}
                      />
                    </TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Recebido em</TableHead>
                    <TableHead>Enviado em</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {registros.map((reg) => (
                    <TableRow key={reg.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.includes(reg.id)}
                          onCheckedChange={(checked) => handleSelectOne(reg.id, checked)}
                          disabled={reg.status !== 'recebido' && reg.status !== 'selecionado'}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {reg.dados_formulario?.nome_completo || '-'}
                      </TableCell>
                      <TableCell>
                        {reg.dados_formulario?.telefone || '-'}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(reg.status)}
                        {reg.erro_mensagem && (
                          <p className="text-xs text-red-600 mt-1">{reg.erro_mensagem}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-slate-500">
                        {formatDate(reg.recebido_em)}
                      </TableCell>
                      <TableCell className="text-sm text-slate-500">
                        {formatDate(reg.enviado_admin_em)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>

      {/* QR Code Modal */}
      <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-teal-600" />
              QR Code - Formulário de Telemedicina
            </DialogTitle>
            <DialogDescription>
              Imprima este QR Code ou compartilhe o link com os colaboradores
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            {/* QR Code Image */}
            <div className="flex justify-center">
              <div className="bg-white p-4 rounded-lg border-2 border-slate-200">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrUrl)}`}
                  alt="QR Code Telemedicina"
                  className="w-48 h-48"
                />
              </div>
            </div>
            
            {/* Link */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Link do Formulário:</label>
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={qrUrl}
                  readOnly
                  className="flex-1 px-3 py-2 bg-slate-100 border rounded-md text-sm"
                />
                <Button variant="outline" onClick={handleCopyLink}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Instructions */}
            <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
              <p className="text-sm text-teal-800 font-medium mb-2">Como usar:</p>
              <ul className="text-sm text-teal-700 space-y-1">
                <li>• Imprima o QR Code e coloque nos murais</li>
                <li>• Ou envie o link via WhatsApp/SMS</li>
                <li>• Colaboradores preenchem e enviam</li>
                <li>• Você recebe na fila abaixo</li>
              </ul>
            </div>
          </div>
          
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              Imprimir QR Code
            </Button>
            <Button onClick={handleCopyLink} className="bg-teal-600 hover:bg-teal-700">
              <Copy className="h-4 w-4 mr-2" />
              Copiar Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default TelemedicinaSectionComponent;
