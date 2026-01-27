import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Plus, QrCode, Copy, Link as LinkIcon, XCircle, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QRCodeSVG } from 'qrcode.react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaAplicacoes() {
  const { empresaId } = useParams();
  const { user, logout } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedToken, setSelectedToken] = useState(null);
  const [newToken, setNewToken] = useState({
    setor: '',
    turno: '',
    expires_in_days: 30
  });

  useEffect(() => {
    fetchData();
  }, [empresaId]);

  const fetchData = async () => {
    try {
      const [empresaRes, tokensRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`),
        axios.get(`${API}/avaliacoes-nr1/tokens/empresa/${empresaId}`)
      ]);

      setEmpresa(empresaRes.data);
      setTokens(tokensRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateToken = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/avaliacoes-nr1/tokens`, {
        empresa_id: empresaId,
        setor: newToken.setor || null,
        turno: newToken.turno || null,
        expires_in_days: newToken.expires_in_days
      });
      toast.success('Link criado com sucesso!');
      setShowCreateModal(false);
      setNewToken({ setor: '', turno: '', expires_in_days: 30 });
      fetchData();
    } catch (error) {
      console.error('Error creating token:', error);
      toast.error('Erro ao criar link');
    }
  };

  const handleDeactivate = async (tokenId) => {
    if (!window.confirm('Deseja realmente desativar este link?')) return;
    
    try {
      await axios.put(`${API}/avaliacoes-nr1/tokens/${tokenId}/deactivate`);
      toast.success('Link desativado');
      fetchData();
    } catch (error) {
      console.error('Error deactivating token:', error);
      toast.error('Erro ao desativar link');
    }
  };

  const getKioskUrl = (token) => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/kiosk/${token}`;
  };

  const handleCopyLink = (token) => {
    navigator.clipboard.writeText(getKioskUrl(token));
    toast.success('Link copiado!');
  };

  const handleDownloadQR = (token) => {
    const canvas = document.querySelector(`#qr-${token} canvas`);
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `qrcode-${token}.png`;
      link.click();
      toast.success('QR Code baixado!');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="aplicacoes-page">
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to={`/empresa/${empresaId}`} className="block px-4 py-2 hover:bg-slate-800 rounded">Voltar</Link>
            <Link to={`/empresa/${empresaId}/nr1`} className="block px-4 py-2 hover:bg-slate-800 rounded">Módulo NR-1</Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />Sair
          </Button>
        </div>
      </div>

      <div className="ml-64 p-8">
        <h2 className="text-3xl font-semibold text-slate-900 mb-2">Aplicações NR-1 - {empresa?.name}</h2>
        <p className="text-slate-600 mb-6">Gerencie links de avaliação anônima (modo kiosk)</p>

        <div className="mb-8">
          <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700" data-testid="create-token-btn">
                <Plus className="h-4 w-4 mr-2" />Gerar Novo Link
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Gerar Link Kiosk</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateToken} className="space-y-4">
                <div>
                  <Label>Setor (Opcional)</Label>
                  <Input value={newToken.setor} onChange={(e) => setNewToken({...newToken, setor: e.target.value})} />
                </div>
                <div>
                  <Label>Turno (Opcional)</Label>
                  <Input value={newToken.turno} onChange={(e) => setNewToken({...newToken, turno: e.target.value})} />
                </div>
                <div>
                  <Label>Validade (dias)</Label>
                  <Input type="number" value={newToken.expires_in_days} onChange={(e) => setNewToken({...newToken, expires_in_days: parseInt(e.target.value)})} min="1" />
                </div>
                <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">Gerar</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-xl font-semibold mb-4">Links Ativos</h3>
          {tokens.length > 0 ? (
            <div className="space-y-4">
              {tokens.map((token, i) => (
                <div key={i} className={`p-4 rounded border-2 ${token.is_active ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex justify-between mb-3">
                    <div>
                      <p className="font-mono font-bold">{token.token}</p>
                      {token.setor && <p className="text-sm text-slate-600">Setor: {token.setor}</p>}
                      {token.turno && <p className="text-sm text-slate-600">Turno: {token.turno}</p>}
                      <p className="text-xs text-slate-500">Expira: {new Date(token.expires_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Respostas</p>
                      <p className="text-3xl font-bold text-blue-600">{token.response_count}</p>
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded border mb-3">
                    <p className="text-xs font-mono break-all">{getKioskUrl(token.token)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleCopyLink(token.token)} variant="outline">
                      <Copy className="h-4 w-4 mr-1" />Copiar
                    </Button>
                    <Button size="sm" onClick={() => { setSelectedToken(token); setShowQRModal(true); }} variant="outline">
                      <QrCode className="h-4 w-4 mr-1" />QR Code
                    </Button>
                    {token.is_active && (
                      <Button size="sm" onClick={() => handleDeactivate(token.id)} variant="outline" className="text-red-600">
                        <XCircle className="h-4 w-4 mr-1" />Desativar
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">Nenhum link criado.</p>
          )}
        </div>

        <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
          <DialogContent>
            <DialogHeader><DialogTitle>QR Code</DialogTitle></DialogHeader>
            {selectedToken && (
              <div className="text-center space-y-4">
                <div id={`qr-${selectedToken.token}`} className="bg-white p-4 inline-block">
                  <QRCodeReact value={getKioskUrl(selectedToken.token)} size={256} level="H" />
                </div>
                <Button onClick={() => handleDownloadQR(selectedToken.token)} className="w-full">Baixar QR Code</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default EmpresaAplicacoes;
