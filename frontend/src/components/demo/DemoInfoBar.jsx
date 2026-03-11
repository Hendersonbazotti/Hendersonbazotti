/**
 * Demo Info Bar
 * Barra institucional fixa na parte inferior com informações sobre a plataforma
 */

import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Shield, FileCheck, Users, GraduationCap, CheckCircle2, X } from 'lucide-react';

export default function DemoInfoBar() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  if (isDismissed) return null;

  return (
    <div 
      className="fixed bottom-0 left-0 md:left-64 right-0 z-40 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white shadow-2xl border-t border-slate-700"
      data-testid="demo-info-bar"
    >
      {/* Barra Colapsável */}
      <div 
        className="flex items-center justify-between px-6 py-3 cursor-pointer hover:bg-slate-800/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-teal-400" />
            <span className="font-semibold text-teal-400">NR-1 Social</span>
          </div>
          <span className="text-slate-300 text-sm hidden md:inline">
            Plataforma completa de conformidade e gestão de riscos psicossociais
          </span>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={(e) => { e.stopPropagation(); setIsDismissed(true); }}
            className="p-1 hover:bg-slate-700 rounded-full transition-colors"
            title="Fechar"
          >
            <X className="h-4 w-4 text-slate-400" />
          </button>
          <div className="flex items-center gap-1 text-sm text-slate-400">
            {isExpanded ? (
              <>
                <span>Fechar</span>
                <ChevronDown className="h-4 w-4" />
              </>
            ) : (
              <>
                <span>Saiba mais</span>
                <ChevronUp className="h-4 w-4" />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Conteúdo Expandido */}
      {isExpanded && (
        <div className="px-6 pb-6 pt-2 border-t border-slate-700/50 animate-in slide-in-from-bottom-2 duration-200">
          <div className="max-w-5xl mx-auto">
            {/* Texto Principal */}
            <p className="text-slate-300 leading-relaxed mb-6 text-sm">
              A plataforma é <strong className="text-white">totalmente automatizada em conformidade com a NR-1</strong>, 
              oferecendo recursos completos para gerar evidências fiscais e jurídicas, identificar e tratar 
              problemas físicos e psicossociais, garantindo governança, compliance e planos de ação personalizados 
              com trilhas de evidências integradas.
            </p>

            {/* Destaques em Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                <Users className="h-6 w-6 text-teal-400 mb-2" />
                <h4 className="font-semibold text-white text-sm mb-1">Portal do Colaborador</h4>
                <p className="text-xs text-slate-400">
                  Comunicação individualizada entre administração, gestores, RH e colaboradores.
                </p>
              </div>

              <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                <FileCheck className="h-6 w-6 text-blue-400 mb-2" />
                <h4 className="font-semibold text-white text-sm mb-1">Execução Simplificada</h4>
                <p className="text-xs text-slate-400">
                  Campanhas e avaliações com poucos cliques, sem redigir textos ou imprimir documentos.
                </p>
              </div>

              <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                <GraduationCap className="h-6 w-6 text-amber-400 mb-2" />
                <h4 className="font-semibold text-white text-sm mb-1">Treinamento Completo</h4>
                <p className="text-xs text-slate-400">
                  10 vídeos de 30 min para capacitação de gestores, com emissão de certificados.
                </p>
              </div>

              <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                <CheckCircle2 className="h-6 w-6 text-green-400 mb-2" />
                <h4 className="font-semibold text-white text-sm mb-1">Evidências Assinadas</h4>
                <p className="text-xs text-slate-400">
                  Assinatura digital de documentos, arquivados e armazenados por anos.
                </p>
              </div>
            </div>

            {/* Frase de Impacto */}
            <div className="bg-gradient-to-r from-teal-900/30 to-blue-900/30 rounded-xl p-4 border border-teal-700/30">
              <p className="text-center text-slate-200 text-sm italic">
                "Na NR-1 Social, não dizemos apenas que foi feito. 
                <strong className="text-teal-400"> Mostramos as evidências assinadas</strong>, 
                com a tranquilidade de comprovar qualquer ação com um clique."
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
