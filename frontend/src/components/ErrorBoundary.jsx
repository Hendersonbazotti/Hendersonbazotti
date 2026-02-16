/**
 * ErrorBoundary Component - EPIC B
 * Padrão único de tratamento de erros do sistema
 * - Exibe ID do erro e timestamp para auditoria
 * - Botão "Tentar novamente" e "Voltar"
 * - "Voltar" retorna para o fluxo correto, não para login
 */
import React, { Component } from 'react';
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      errorId: null,
      timestamp: null
    };
  }

  static getDerivedStateFromError(error) {
    return { 
      hasError: true,
      errorId: `ERR-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString()
    };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
    
    // Log error to console for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    // Reset error state and retry
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onRetry) {
      this.props.onRetry();
    } else {
      window.location.reload();
    }
  };

  handleGoBack = () => {
    // Voltar para o fluxo correto (fallbackPath ou history)
    if (this.props.fallbackPath) {
      window.location.href = this.props.fallbackPath;
    } else if (window.history.length > 2) {
      window.history.back();
    } else {
      // Detect context and go to appropriate dashboard
      const path = window.location.pathname;
      if (path.includes('/admin')) {
        window.location.href = '/dashboard/admin';
      } else if (path.includes('/empresa') || path.includes('/colaboradores')) {
        window.location.href = '/dashboard/empresa';
      } else if (path.includes('/parceiro')) {
        window.location.href = '/dashboard/parceiro';
      } else {
        window.location.href = '/';
      }
    }
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4" data-testid="error-boundary-page">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-lg text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            
            <h2 className="text-2xl font-bold text-slate-900 mb-3">
              Erro do Sistema
            </h2>
            
            <p className="text-slate-600 mb-6">
              Ocorreu um erro inesperado. Por favor, tente novamente ou volte para a página anterior.
            </p>

            {/* Error ID and Timestamp for audit - EPIC B */}
            <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left border border-slate-200">
              <p className="text-xs text-slate-500 mb-1">ID do Erro:</p>
              <p className="text-sm font-mono text-slate-700 mb-2">{this.state.errorId}</p>
              <p className="text-xs text-slate-500 mb-1">Timestamp:</p>
              <p className="text-sm font-mono text-slate-700">{this.state.timestamp}</p>
            </div>
            
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-left overflow-auto max-h-40">
                <p className="text-xs text-red-600 font-mono">
                  {this.state.error.toString()}
                </p>
              </div>
            )}
            
            <div className="flex gap-3 justify-center">
              <Button 
                onClick={this.handleRetry}
                className="bg-blue-600 hover:bg-blue-700"
                data-testid="error-retry-btn"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Tentar Novamente
              </Button>
              <Button 
                onClick={this.handleGoBack}
                variant="outline"
                data-testid="error-back-btn"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200">
              <button 
                onClick={this.handleGoHome}
                className="text-sm text-slate-500 hover:text-slate-700 flex items-center justify-center gap-2 mx-auto"
              >
                <Home className="h-4 w-4" />
                Ir para a página inicial
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
