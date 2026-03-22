import React, { useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

function RefRedirect() {
  const { refCode } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Determinar o tipo de parceiro baseado na URL
    const path = location.pathname;
    
    if (path.startsWith('/c/')) {
      // Contabilidade parceira
      navigate(`/empresa/cadastro?cont_ref=${refCode}`, { replace: true });
    } else if (path.startsWith('/r/')) {
      // Representante
      navigate(`/empresa/cadastro?rep_ref=${refCode}`, { replace: true });
    } else {
      // Fallback
      navigate('/empresa/cadastro', { replace: true });
    }
  }, [refCode, navigate, location.pathname]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center" data-testid="ref-redirect">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-slate-600">Redirecionando...</p>
      </div>
    </div>
  );
}

export default RefRedirect;
