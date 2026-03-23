import React from 'react';
import { Link } from 'react-router-dom';
import TestLoginButton from './TestLoginButton';
import { NR1Logo } from './NR1Logo';
import { Handshake } from 'lucide-react';

function PublicFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="mb-4">
              <NR1Logo />
            </div>
            <p className="text-sm text-slate-400 mb-4">
              Telemedicina Empresarial + Conformidade NR-1.
              Benefícios para colaboradores, segurança para a empresa.
            </p>
            {/* Botão Empresas Parceiras - Estilo Emergent */}
            <Link 
              to="/empresas-parceiras"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white text-sm font-semibold rounded-lg transition-all duration-200 shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40"
              data-testid="footer-empresas-parceiras-btn"
            >
              <Handshake className="h-4 w-4" />
              EMPRESAS PARCEIRAS
            </Link>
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
