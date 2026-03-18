import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Image, Calendar, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';
import PortalHeader from '@/components/portal/PortalHeader';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalGaleriaPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [fotos, setFotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('portal_colaborador');
    if (!stored) {
      navigate('/portal-colaborador');
      return;
    }
    const colab = JSON.parse(stored);
    setColaborador(colab);
    loadGaleria(colab.empresa_id);
  }, [navigate]);

  const loadGaleria = async (empresaId) => {
    try {
      const token = localStorage.getItem('portal_token');
      const response = await axios.get(
        `${API}/api/portal-colaborador/galeria/${empresaId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFotos(response.data.fotos || []);
    } catch (error) {
      // Dados de exemplo
      setFotos([
        {
          id: '1',
          titulo: 'Confraternização de Fim de Ano',
          url: 'https://images.unsplash.com/photo-1529543544277-750e01ff86c2?w=400',
          data: '2025-12-20',
          categoria: 'Eventos'
        },
        {
          id: '2',
          titulo: 'Treinamento NR-1',
          url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400',
          data: '2026-01-15',
          categoria: 'Treinamentos'
        },
        {
          id: '3',
          titulo: 'SIPAT 2026',
          url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400',
          data: '2026-02-10',
          categoria: 'Eventos'
        }
      ]);
    } finally {
      setLoading(false);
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
      
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Galeria de Fotos</h1>
          <p className="text-slate-600">Fotos de eventos e momentos da empresa</p>
        </div>

        {fotos.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Camera className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nenhuma foto disponível</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {fotos.map((foto) => (
              <Card key={foto.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-video bg-slate-100 relative">
                  <img 
                    src={foto.url} 
                    alt={foto.titulo}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2">
                    <span className="px-2 py-1 bg-black/50 text-white text-xs rounded">
                      {foto.categoria}
                    </span>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-slate-900">{foto.titulo}</h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(foto.data).toLocaleDateString('pt-BR')}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
