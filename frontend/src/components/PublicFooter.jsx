import React from 'react';
import { Link } from 'react-router-dom';
import TestLoginButton from './TestLoginButton';

function PublicFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4 notranslate">
              <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">NR</span>
              </div>
              <span className="text-lg font-bold text-white" translate="no">NR-1 SOCIAL</span>
            </div>
            <p className="text-sm text-slate-400">
              Telemedicina Empresarial + Conformidade NR-1.
              Benefícios para colaboradores, segurança para a empresa.
            </p>
          </div>

          {/* Para Empresas */}
          <div>
            <h4 className="text-white font-semibold mb-4">Para Empresas</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/empresas" className="hover:text-white transition-colors">Visão Geral</Link></li>
              <li><Link to="/telemedicina" className="hover:text-white transition-colors">Telemedicina 24/7</Link></li>
              <li><Link to="/nr1" className="hover:text-white transition-colors">Conformidade NR-1</Link></li>
              <li><Link to="/trilha-evidencias" className="hover:text-white transition-colors">Trilha de Evidências</Link></li>
              <li><Link to="/precos" className="hover:text-white transition-colors">Preços</Link></li>
              <li><Link to="/demonstracao" className="hover:text-teal-400 transition-colors font-medium">Demonstração Geral</Link></li>
            </ul>
          </div>

          {/* Recursos */}
          <div>
            <h4 className="text-white font-semibold mb-4">Recursos</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/portal-colaborador" className="hover:text-teal-400 transition-colors font-medium">Portal do Colaborador</Link></li>
              <li><Link to="/ajuda" className="hover:text-white transition-colors">Central de Ajuda</Link></li>
              <li><Link to="/nr1-saiba-mais" className="hover:text-white transition-colors">Saiba mais sobre NR-1</Link></li>
              <li><Link to="/guia-colaborador" className="hover:text-white transition-colors">Guia do Colaborador</Link></li>
              <li><Link to="/privacidade-lgpd" className="hover:text-white transition-colors">Privacidade & LGPD</Link></li>
              <li><Link to="/periodicidade" className="hover:text-white transition-colors">Periodicidade & Ciclos</Link></li>
              <li><Link to="/so-nr1" className="hover:text-white transition-colors">Quero Apenas NR-1</Link></li>
              <li><Link to="/quero-contato" className="hover:text-white transition-colors">Falar com Especialista</Link></li>
            </ul>
          </div>

          {/* Documentos */}
          <div>
            <h4 className="text-white font-semibold mb-4">Documentos</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/lgpd-seguranca" className="hover:text-white transition-colors">Checklist LGPD & Segurança</Link></li>
              <li><Link to="/metodologia" className="hover:text-white transition-colors">Metodologia de Avaliação</Link></li>
              <li><Link to="/evidencias" className="hover:text-white transition-colors">Tipos de Evidências</Link></li>
              <li><Link to="/relatorio-exemplo-pgr" className="hover:text-white transition-colors">Exemplo de Relatório PGR</Link></li>
              <li><Link to="/lei-nr1" className="hover:text-white transition-colors">Texto da Lei NR-1</Link></li>
            </ul>
          </div>

          {/* Parceiros */}
          <div>
            <h4 className="text-white font-semibold mb-4">Parceiros</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/parceiros" className="hover:text-white transition-colors">Programa de Parceiros</Link></li>
              <li><Link to="/seja-representante" className="hover:text-white transition-colors">Seja um Representante</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Portal do Parceiro</Link></li>
              <li><Link to="/credenciais-teste" className="hover:text-amber-400 transition-colors text-slate-500 text-xs mt-2 block">🔐 Área de Teste</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} NR-1 SOCIAL Telemedicina Empresarial. Todos os direitos reservados.
          </p>
          <div className="flex items-center gap-6 text-sm">
            <Link to="/politica-privacidade" className="text-slate-400 hover:text-white transition-colors">Política de Privacidade</Link>
            <Link to="/termos-uso" className="text-slate-400 hover:text-white transition-colors">Termos de Uso</Link>
            <Link to="/conformidade-lgpd" className="text-slate-400 hover:text-white transition-colors">LGPD</Link>
          </div>
          <TestLoginButton />
        </div>
      </div>
    </footer>
  );
}

export default PublicFooter;
