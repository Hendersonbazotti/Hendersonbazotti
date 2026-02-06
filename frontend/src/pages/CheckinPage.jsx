import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, UserCheck, Loader2, AlertCircle,
  Calendar, Clock, MapPin, Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

export default function CheckinPage() {
  const { ataId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [ataInfo, setAtaInfo] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    cpf: '',
    sector: '',
    role: '',
  });

  useEffect(() => {
    loadAtaInfo();
  }, [ataId]);

  const loadAtaInfo = async () => {
    try {
      const res = await axios.get(`${API}/api/evidencias/atas/${ataId}/public-info`);
      setAtaInfo({
        title: res.data.title,
        date: res.data.date ? new Date(res.data.date).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
        time: res.data.time || '09:00',
        location: res.data.location || 'Local do evento',
        is_open: res.data.is_open
      });
      
      if (!res.data.is_open) {
        setError('Este evento já foi encerrado e não aceita mais presenças.');
      }
    } catch (err) {
      console.error('Error:', err);
      // Fallback for demo
      setAtaInfo({
        title: 'Evento/Reunião',
        date: new Date().toLocaleDateString('pt-BR'),
        time: '09:00',
        location: 'Local do evento',
        is_open: true
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name) {
      toast.error('Nome é obrigatório');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(`${API}/api/evidencias/atas/${ataId}/checkin`, formData);
      setSuccess(true);
      toast.success('Presença registrada com sucesso!');
    } catch (err) {
      console.error('Error:', err);
      const msg = err.response?.data?.detail || 'Erro ao registrar presença';
      if (msg.includes('já registrado')) {
        setError('Sua presença já foi registrada anteriormente.');
      } else if (msg.includes('encerrada')) {
        setError('Este evento já foi encerrado e não aceita mais presenças.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <Card className="max-w-md w-full bg-slate-800 border-green-500/30">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Presença Confirmada!</h2>
            <p className="text-slate-300 mb-6">
              Sua presença foi registrada com sucesso no evento.
            </p>
            <div className="bg-slate-900/50 rounded-lg p-4 text-left mb-6">
              <p className="text-sm text-slate-400">Participante</p>
              <p className="text-white font-medium">{formData.name}</p>
              {formData.email && (
                <>
                  <p className="text-sm text-slate-400 mt-2">E-mail</p>
                  <p className="text-white">{formData.email}</p>
                </>
              )}
            </div>
            <p className="text-slate-500 text-sm">
              Você pode fechar esta página.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <Card className="max-w-md w-full bg-slate-800 border-red-500/30">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-3">Não foi possível registrar</h2>
            <p className="text-red-300 mb-6">{error}</p>
            <Button 
              onClick={() => { setError(null); setFormData({ name: '', email: '', cpf: '', sector: '', role: '' }); }}
              className="bg-slate-700 hover:bg-slate-600"
            >
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <Card className="max-w-md w-full bg-slate-800 border-slate-700">
        <CardHeader className="text-center pb-2">
          <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserCheck className="w-8 h-8 text-teal-400" />
          </div>
          <CardTitle className="text-white">Registro de Presença</CardTitle>
          <CardDescription className="text-slate-400">
            Preencha seus dados para confirmar presença
          </CardDescription>
        </CardHeader>
        
        <CardContent className="p-6">
          {/* Event Info */}
          {ataInfo && (
            <div className="bg-slate-900/50 rounded-lg p-4 mb-6">
              <h3 className="text-white font-medium mb-3">{ataInfo.title}</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2 text-slate-400">
                  <Calendar className="h-4 w-4" />
                  {ataInfo.date}
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Clock className="h-4 w-4" />
                  {ataInfo.time}
                </div>
                <div className="flex items-center gap-2 text-slate-400 col-span-2">
                  <MapPin className="h-4 w-4" />
                  {ataInfo.location}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-slate-300">Nome Completo *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="Seu nome completo"
                required
              />
            </div>

            <div>
              <Label className="text-slate-300">E-mail</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <Label className="text-slate-300">Setor / Departamento</Label>
              <Input
                value={formData.sector}
                onChange={(e) => setFormData({...formData, sector: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="Ex: Produção, Administrativo"
              />
            </div>

            <div>
              <Label className="text-slate-300">Cargo / Função</Label>
              <Input
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="Ex: Analista, Supervisor"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full bg-teal-600 hover:bg-teal-700 mt-6"
              disabled={submitting}
            >
              {submitting ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Registrando...</>
              ) : (
                <><UserCheck className="h-4 w-4 mr-2" /> Confirmar Presença</>
              )}
            </Button>
          </form>

          <p className="text-center text-slate-500 text-xs mt-6">
            Seus dados serão usados apenas para fins de registro de presença.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
