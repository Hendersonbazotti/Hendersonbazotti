import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Heart, ChevronRight, Sparkles, 
  Shield, Users, Bell, FileText, Settings
} from 'lucide-react';

// URL provisória da telemedicina - FACILMENTE SUBSTITUÍVEL
// TODO: Substituir pela URL definitiva quando o novo sistema estiver pronto
const TELEMEDICINA_URL_PROVISORIA = null; // null = sistema em migração
const TELEMEDICINA_EM_MIGRACAO = true;

export default function PortalMobileNav({ colaborador, onNavigate }) {
  const navigate = useNavigate();

  const handleTelemedicinaTap = () => {
    // Navegar para página de telemedicina (mobile)
    navigate('/portal-colaborador/telemedicina');
  };

  const handlePortalTap = () => {
    navigate('/portal-colaborador/mobile');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Header Mobile */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-sm">NR</span>
            </div>
            <span className="font-semibold text-lg">NR-1 SOCIAL</span>
          </div>
          <button 
            onClick={() => navigate('/portal-colaborador/configuracoes')}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
        
        {/* Saudação */}
        <div className="mt-4">
          <p className="text-slate-400 text-sm">Olá,</p>
          <h1 className="text-2xl font-bold">
            {colaborador?.nome_completo?.split(' ')[0] || 'Colaborador'}
          </h1>
        </div>
      </div>

      {/* Botões Principais - Portal e Telemedicina */}
      <div className="px-4 space-y-4">
        {/* Botão PORTAL */}
        <button
          onClick={handlePortalTap}
          className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 rounded-2xl p-5 active:scale-[0.98] transition-transform"
          data-testid="mobile-btn-portal"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <LayoutDashboard className="w-7 h-7 text-white" />
              </div>
              <div className="text-left">
                <h2 className="text-xl font-bold text-white">Portal</h2>
                <p className="text-sm text-white/80">
                  Campanhas, notícias e avaliações
                </p>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-white/60" />
          </div>
        </button>

        {/* Botão TELEMEDICINA */}
        <button
          onClick={handleTelemedicinaTap}
          className="w-full bg-gradient-to-r from-rose-600 to-pink-600 rounded-2xl p-5 active:scale-[0.98] transition-transform"
          data-testid="mobile-btn-telemedicina"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <Heart className="w-7 h-7 text-white" />
              </div>
              <div className="text-left">
                <h2 className="text-xl font-bold text-white">Telemedicina</h2>
                <p className="text-sm text-white/80">
                  Consultas médicas 24h
                </p>
                {TELEMEDICINA_EM_MIGRACAO && (
                  <span className="inline-block mt-1 px-2 py-0.5 bg-white/20 rounded text-xs">
                    Em atualização
                  </span>
                )}
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-white/60" />
          </div>
        </button>
      </div>

      {/* Menu Rápido */}
      <div className="px-4 mt-8">
        <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wide">
          Acesso rápido
        </h3>
        <div className="grid grid-cols-4 gap-3">
          <QuickButton 
            icon={Bell} 
            label="Alertas" 
            onClick={() => navigate('/portal-colaborador/notificacoes')}
          />
          <QuickButton 
            icon={Users} 
            label="Familiares" 
            onClick={() => navigate('/portal-colaborador/telemedicina/adesao')}
          />
          <QuickButton 
            icon={FileText} 
            label="Cadastro" 
            onClick={() => navigate('/portal-colaborador/meu-cadastro')}
          />
          <QuickButton 
            icon={Shield} 
            label="Termos" 
            onClick={() => navigate('/portal-colaborador/telemedicina/adesao')}
          />
        </div>
      </div>

      {/* Card Informativo */}
      <div className="px-4 mt-8">
        <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-amber-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h4 className="font-medium text-white mb-1">Dica do dia</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Mantenha seus dados atualizados para aproveitar todos os benefícios disponíveis.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-8 mt-8">
        <p className="text-center text-xs text-slate-500">
          {colaborador?.empresa || 'Empresa'} • NR-1 SOCIAL
        </p>
      </div>
    </div>
  );
}

// Componente de botão rápido
function QuickButton({ icon: Icon, label, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-3 bg-white/5 rounded-xl active:bg-white/10 transition-colors relative"
    >
      <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center">
        <Icon className="w-5 h-5 text-slate-300" />
      </div>
      <span className="text-xs text-slate-400 text-center leading-tight">{label}</span>
      {badge && (
        <span className="absolute top-2 right-2 w-5 h-5 bg-rose-500 rounded-full text-xs flex items-center justify-center">
          {badge}
        </span>
      )}
    </button>
  );
}
