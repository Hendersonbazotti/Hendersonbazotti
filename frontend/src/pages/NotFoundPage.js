import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-4" data-testid="not-found-page">
      <div className="text-center max-w-lg">
        {/* 404 Grande */}
        <div className="mb-8">
          <h1 className="text-9xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500">
            404
          </h1>
        </div>

        {/* Mensagem */}
        <h2 className="text-2xl font-semibold text-white mb-4">
          Pagina nao encontrada
        </h2>
        <p className="text-slate-400 mb-8">
          A pagina que voce esta procurando nao existe ou foi movida. 
          Verifique o endereco ou volte para a pagina inicial.
        </p>

        {/* Botoes */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/">
            <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white" data-testid="404-home-btn">
              <Home className="w-5 h-5 mr-2" />
              Voltar ao Inicio
            </Button>
          </Link>
          <Button 
            variant="outline" 
            size="lg" 
            onClick={() => window.history.back()}
            className="text-white border-slate-600 hover:bg-slate-700"
            data-testid="404-back-btn"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Pagina Anterior
          </Button>
        </div>

        {/* Links uteis */}
        <div className="mt-12 pt-8 border-t border-slate-700">
          <p className="text-slate-500 text-sm mb-4">Links uteis:</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo" className="text-teal-400 hover:text-teal-300 text-sm">
              Ver Demo
            </Link>
            <Link to="/empresas" className="text-slate-400 hover:text-white text-sm">
              Para Empresas
            </Link>
            <Link to="/contabilidade-estrategica" className="text-slate-400 hover:text-white text-sm">
              Para Contabilidades
            </Link>
            <Link to="/planos" className="text-slate-400 hover:text-white text-sm">
              Ver Planos
            </Link>
            <Link to="/contato" className="text-slate-400 hover:text-white text-sm">
              Contato
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
