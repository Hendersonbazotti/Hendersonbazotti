import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Megaphone, ClipboardList, Newspaper, 
  Image, MessageSquare, Loader2, ChevronRight, Bell,
  Heart, Settings, LogOut, User, Home
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';

// Importar componentes do Bloco 14
import {
  PortalCampanhasNR1,
  PortalAvaliacoes,
  PortalNoticiasNR1,
  PortalGaleriaNR1,
  PortalSocial
} from '@/components/portal';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalMobileHomePage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('feed');

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    if (!storedData) {
      navigate('/portal-colaborador');
      return;
    }
    
    const data = JSON.parse(storedData);
    setColaborador(data);
    setLoading(false);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('portal_colaborador');
    localStorage.removeItem('portal_token');
    toast.success('Até logo!');
    navigate('/portal-colaborador');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  const tabs = [
    { id: 'feed', label: 'Feed', icon: MessageSquare },
    { id: 'campanhas', label: 'Campanhas', icon: Megaphone },
    { id: 'avaliacoes', label: 'Avaliações', icon: ClipboardList },
    { id: 'noticias', label: 'Notícias', icon: Newspaper },
    { id: 'galeria', label: 'Galeria', icon: Image },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header Mobile */}
      <div className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <button 
            onClick={() => navigate('/portal-colaborador')}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center active:bg-slate-200"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          
          <h1 className="font-semibold text-lg text-slate-900">Portal</h1>
          
          <button 
            onClick={handleLogout}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center active:bg-slate-200"
          >
            <LogOut className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Tabs horizontais com scroll */}
        <div className="overflow-x-auto scrollbar-hide">
          <div className="flex gap-1 px-4 pb-3 min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                    isActive 
                      ? 'bg-teal-600 text-white' 
                      : 'bg-slate-100 text-slate-600 active:bg-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Conteúdo da Tab Ativa */}
      <div className="px-4 py-4">
        {activeTab === 'feed' && (
          <PortalSocial 
            colaboradorId={colaborador?.id}
            empresaId={colaborador?.empresa_id}
            colaboradorNome={colaborador?.nome_completo}
          />
        )}
        
        {activeTab === 'campanhas' && (
          <PortalCampanhasNR1 colaboradorId={colaborador?.id} />
        )}
        
        {activeTab === 'avaliacoes' && (
          <PortalAvaliacoes colaboradorId={colaborador?.id} />
        )}
        
        {activeTab === 'noticias' && (
          <PortalNoticiasNR1 colaboradorId={colaborador?.id} />
        )}
        
        {activeTab === 'galeria' && (
          <PortalGaleriaNR1 
            colaboradorId={colaborador?.id}
            empresaId={colaborador?.empresa_id}
          />
        )}
      </div>

      {/* Bottom Navigation fixa */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 safe-area-pb">
        <div className="flex justify-around items-center">
          <NavButton 
            icon={Home} 
            label="Início" 
            onClick={() => navigate('/portal-colaborador/home')}
          />
          <NavButton 
            icon={MessageSquare} 
            label="Portal" 
            active={true}
            onClick={() => setActiveTab('feed')}
          />
          <NavButton 
            icon={Heart} 
            label="Telemedicina" 
            onClick={() => navigate('/portal-colaborador/telemedicina')}
          />
          <NavButton 
            icon={User} 
            label="Perfil" 
            onClick={() => navigate('/portal-colaborador/meu-cadastro')}
          />
        </div>
      </div>
    </div>
  );
}

// Componente de botão de navegação
function NavButton({ icon: Icon, label, active, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 rounded-lg min-w-[60px] transition-colors ${
        active ? 'text-teal-600' : 'text-slate-400'
      }`}
    >
      <div className="relative">
        <Icon className={`w-6 h-6 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
        {badge && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full text-white text-xs flex items-center justify-center">
            {badge}
          </span>
        )}
      </div>
      <span className={`text-xs ${active ? 'font-medium' : ''}`}>{label}</span>
    </button>
  );
}
