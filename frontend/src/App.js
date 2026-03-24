import '@/App.css';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect } from 'react';
import { ConnectionProvider } from './context/ConnectionContext';
// Public Pages - NR-1 SOCIAL B2B
import HomePage from './pages/HomePage';
import TelemedicinFormularioPage from './pages/TelemedicinFormularioPage';
import DemoPage from './pages/DemoPage';
import EmpresasPageB2B from './pages/EmpresasPageB2B';
import ContabilidadeEstrategica from './pages/ContabilidadeEstrategica';
import ContabilidadeObrigado from './pages/ContabilidadeObrigado';
import Contato from './pages/Contato';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import RefRedirect from './pages/RefRedirect';
// New B2B public pages
import TelemedicinaPaginaB2B from './pages/TelemedicinaPaginaB2B';
import NR1PaginaB2B from './pages/NR1PaginaB2B';
import NR1SaibaMaisPage from './pages/NR1SaibaMaisPage';
import TrilhaEvidenciasPage from './pages/TrilhaEvidenciasPage';
import PrivacidadeLGPDPageB2B from './pages/PrivacidadeLGPDPageB2B';
import PeriodicidadePage from './pages/PeriodicidadePage';
import PrecosPage from './pages/PrecosPage';
import SoNR1Page from './pages/SoNR1Page';
import QueroContatoPage from './pages/QueroContatoPage';
import SejaRepresentantePageB2B from './pages/SejaRepresentantePageB2B';
import ParaContabilidadesPageB2B from './pages/ParaContabilidadesPageB2B';
// Legacy pages (kept for compatibility)
import TelemedicinePage from './pages/TelemedicinePage';
import NR1PsicossocialPage from './pages/NR1PsicossocialPage';
import SejaRepresentantePage from './pages/SejaRepresentantePage';
import ParaContabilidadesPage from './pages/ParaContabilidadesPage';
import EmpresasPage from './pages/EmpresasPage';
// Portal SESI/FIEP
import PortalSESIFIEP from './pages/PortalSESIFIEP';
import LeiNR1Page from './pages/LeiNR1Page';
// Legacy public pages (kept for compatibility)
import LandingPage from './pages/LandingPage';
import Planos from './pages/Planos';
import Parceiros from './pages/Parceiros';
// TAREFA 8: Checkout e Treinamento Onboarding
import CheckoutPage from './pages/CheckoutPage';
import TreinamentoOnboardingPage from './pages/TreinamentoOnboardingPage';
// TAREFA 10 & 11: Páginas públicas LGPD, Metodologia, Evidências
import LGPDSegurancaPage from './pages/LGPDSegurancaPage';
import MetodologiaPage from './pages/MetodologiaPage';
import EvidenciasPage from './pages/EvidenciasPage';
import RelatorioExemploPGRPage from './pages/RelatorioExemploPGRPage';
// TAREFA 12 & 13: Lead Magnet Planner NR-1
import PlannerNR1Page from './pages/PlannerNR1Page';
// TAREFA 14: Diagnóstico Rápido NR-1
import DiagnosticoRapidoPage from './pages/DiagnosticoRapidoPage';
// Self-Service Registration
import RegistrarEmpresaSelfService from './pages/RegistrarEmpresaSelfService';
// Internal app pages
import RegistrarEmpresa from './pages/RegistrarEmpresa';
import CadastroEmpresa from './pages/CadastroEmpresa';
import EmpresaTreinamentos from './pages/EmpresaTreinamentos';
import AdminTreinamentos from './pages/AdminTreinamentos';
import DashboardEmpresa from './pages/DashboardEmpresa';
import DashboardAdmin from './pages/DashboardAdmin';
import CRMPage from './pages/CRMPage';
import AceiteLGPDPage from './pages/AceiteLGPDPage';
import AutomationPage from './pages/AutomationPage';
import DashboardRepresentante from './pages/DashboardRepresentante';
import DashboardContabilidade from './pages/DashboardContabilidade';
import EmpresaDetalhes from './pages/EmpresaDetalhes';
import AvaliacaoPublica from './pages/AvaliacaoPublica';
import EmpresaNR1 from './pages/EmpresaNR1';
import EmpresaAvaliacaoNR1 from './pages/EmpresaAvaliacaoNR1';
import BibliotecaAcoes from './pages/BibliotecaAcoes';
import EmpresaFinanceiroPage from './pages/EmpresaFinanceiroPage';
import DashboardInadimplencia from './pages/DashboardInadimplencia';
import Comissoes from './pages/Comissoes';
import DashboardResgates from './pages/DashboardResgates';
import DashboardRelatorios from './pages/DashboardRelatorios';
import AdminSelfRegistrations from './pages/AdminSelfRegistrations';
import PortalColaborador from './pages/PortalColaborador';
import CentralAjuda from './pages/CentralAjuda';
import GuiaColaboradorPage from './pages/GuiaColaboradorPage';
import PortalDocumentosPage from './pages/PortalDocumentosPage';
import PortalGaleriaPage from './pages/PortalGaleriaPage';
import PortalFamiliaresPage from './pages/PortalFamiliaresPage';
import KioskAvaliacao from './pages/KioskAvaliacao';
import EmpresaAplicacoes from './pages/EmpresaAplicacoes';
import DashboardConfiguracoes from './pages/DashboardConfiguracoes';
// NR-1 Module pages
import EmpresaConfiguracoes from './pages/EmpresaConfiguracoes';
import ColaboradoresPage from './pages/ColaboradoresPage';
import EmpresaCampanhas from './pages/EmpresaCampanhas';
import NR1Kiosk from './pages/NR1Kiosk';
import NR1Resultados from './pages/NR1Resultados';
import ResponderCampanha from './pages/ResponderCampanha';
import NotFoundPage from './pages/NotFoundPage';
import AceitePage from './pages/AceitePage';
import AdminEmails from './pages/AdminEmails';
// RBAC Module pages
import UserManagementPage from './pages/UserManagementPage';
import AuditLogsPage from './pages/AuditLogsPage';
import OwnershipAdmin from './pages/OwnershipAdmin';
import MaterialsAdmin from './pages/MaterialsAdmin';
import ContractsAdmin from './pages/ContractsAdmin';
import KitsContabilidadePage from './pages/KitsContabilidadePage';
import KitsRepresentantePage from './pages/KitsRepresentantePage';
import KitsEmpresaPage from './pages/KitsEmpresaPage';
// Canal de Denúncias
import CanalDenunciasPage from './pages/CanalDenunciasPage';
import DashboardOuvidoria from './pages/DashboardOuvidoria';
// Advogado Dashboard
import DashboardAdvogado from './pages/DashboardAdvogado';
// Evidências RH
import DashboardColaborador from './pages/DashboardColaborador';
import EmpresaPoliticas from './pages/EmpresaPoliticas';
import EmpresaPlanoAcao from './pages/EmpresaPlanoAcao';
import BibliotecaAcoesPage from './pages/BibliotecaAcoesPage';
import ReunioesPage from './pages/ReunioesPage';
import ReuniaoDetalhePage from './pages/ReuniaoDetalhePage';
import BibliotecaEvidenciasPage from './pages/BibliotecaEvidenciasPage';
import EmpresaEventos from './pages/EmpresaEventos';
import EmpresaAlertas from './pages/EmpresaAlertas';
// Telepsicologia
import EmpresaSetoresRisco from './pages/EmpresaSetoresRisco';
import EmpresaPlanoPreventivo from './pages/EmpresaPlanoPreventivo';
import EmpresaRelatorioTelepsico from './pages/EmpresaRelatorioTelepsico';
import EmpresaHistoricoCampanhas from './pages/EmpresaHistoricoCampanhas';
import EmpresaAtasReuniao from './pages/EmpresaAtasReuniao';
import CentroEvidenciasPage from './pages/CentroEvidenciasPage';
import TrilhasGerenciamentoPage from './pages/TrilhasGerenciamentoPage';
import TrilhaTreinamentosPage from './pages/TrilhaTreinamentosPage';
import PainelRiscoSetorPage from './pages/PainelRiscoSetorPage';
import AcoesAutomaticasPage from './pages/AcoesAutomaticasPage';
import ChecklistsEmpresaPage from './pages/ChecklistsEmpresaPage';
import FiltrosAvancadosPage from './pages/FiltrosAvancadosPage';
import LivroAtasDigitalPage from './pages/LivroAtasDigitalPage';
import AssistenteCompliancePage from './pages/AssistenteCompliancePage';
import TreinamentoGestoresPage from './pages/TreinamentoGestoresPage';
import PainelRHPage from './pages/PainelRHPage';
import TendenciasPage from './pages/TendenciasPage';
import DashboardExecutivoPage from './pages/DashboardExecutivoPage';
import ProcessoTelemedicinaPage from './pages/ProcessoTelemedicinaPage';
import TelemedicinaCadastrosPage from './pages/TelemedicinaCadastrosPage';
import CertificadoTreinamentoPage from './pages/CertificadoTreinamentoPage';
import DemoSimulatorPage from './pages/DemoSimulatorPage';
import DemoDenunciaPage from './pages/DemoDenunciaPage';
import TestCredentialsPage from './pages/TestCredentialsPage';
import CheckinPage from './pages/CheckinPage';
import GestaoSLAPage from './pages/GestaoSLAPage';
import LogComunicacoesPage from './pages/LogComunicacoesPage';
import RedefinirSenhaPage from './pages/RedefinirSenhaPage';
import CriarContaPage from './pages/CriarContaPage';
import GerenciarUsuariosPage from './pages/GerenciarUsuariosPage';
import EmpresaAprovacoesPortal from './pages/EmpresaAprovacoesPortal';
import AceitarConvitePage from './pages/AceitarConvitePage';
import AssinaturaPublicaPage from './pages/AssinaturaPublicaPage';
import AssinaturaEvidenciaPage from './pages/AssinaturaEvidenciaPage';
import AssinaturaAtaPage from './pages/AssinaturaAtaPage';
import CentralEvidenciasPage from './pages/CentralEvidenciasPage';
import CampanhaPassoAPassoPage from './pages/CampanhaPassoAPassoPage';
import DossieDiligenciaPage from './pages/DossieDiligenciaPage';
import ArquivoCampanhasPage from './pages/ArquivoCampanhasPage';
import GestaoUsuariosPage from './pages/GestaoUsuariosPage';
import PortalColaboradorAdminPage from './pages/PortalColaboradorAdminPage';
import MetodologiaEmpresaPage from './pages/MetodologiaEmpresaPage';
import DocumentosTransitoPage from './pages/DocumentosTransitoPage';
import DocumentosTransitoHierarquicoPage from './pages/DocumentosTransitoHierarquicoPage';
import DashboardTempoRealPage from './pages/DashboardTempoRealPage';
import DemonstracaoGeralPage from './pages/DemonstracaoGeralPage';
import PoliticaPrivacidadePage from './pages/PoliticaPrivacidadePage';
import TermosUsoPage from './pages/TermosUsoPage';
import ConformidadeLGPDPage from './pages/ConformidadeLGPDPage';
import WhatsAppButton from './components/WhatsAppButton';
import CookieBanner from './components/CookieBanner';
import PortalColaboradorLoginPage from './pages/PortalColaboradorLoginPage';
import PortalColaboradorHomePage from './pages/PortalColaboradorHomePage';
import PortalMobileHomePage from './pages/PortalMobileHomePage';
import PortalTelemedicinaMobilePage from './pages/PortalTelemedicinaMobilePage';
import PortalCertificadosPage from './pages/PortalCertificadosPage';
import PortalAlterarSenhaPage from './pages/PortalAlterarSenhaPage';
import PortalMeuCadastroPage from './pages/PortalMeuCadastroPage';
import PortalTelemedicinaBeneficiosPage from './pages/PortalTelemedicinaBeneficiosPage';
import PortalTelemediciaAdesaoPage from './pages/PortalTelemediciaAdesaoPage';
import PortalNotificacoesPage from './pages/PortalNotificacoesPage';
import CredenciaisTestePage from './pages/CredenciaisTestePage';
import DemoEmpresaPage from './pages/DemoEmpresaPage';
import DemoContabilidadePage from './pages/DemoContabilidadePage';
import DemoRepresentantePage from './pages/DemoRepresentantePage';
import DemoColaboradorPage from './pages/DemoColaboradorPage';
import DemoOuvidoriaPage from './pages/DemoOuvidoriaPage';
import DemoAdvogadoPage from './pages/DemoAdvogadoPage';
import MaintenancePage from './pages/MaintenancePage';
import CapacityAdminPage from './pages/CapacityAdminPage';
import CampaignResultsPage from './pages/CampaignResultsPage';
import ViewerUsersPage from './pages/ViewerUsersPage';
import LawyerApprovalPage from './pages/LawyerApprovalPage';
import StoragePage from './pages/StoragePage';
import SignaturesTrackingPage from './pages/SignaturesTrackingPage';
import SignerPanelPage from './pages/SignerPanelPage';
import EmpresasParceirasPage from './pages/EmpresasParceirasPage';
import CadastroParceiroPage from './pages/CadastroParceiroPage';
import AdminEmpresasParceirasPage from './pages/AdminEmpresasParceirasPage';
import AdminNotificacoesPage from './pages/AdminNotificacoesPage';
import DashboardParceiro from './pages/DashboardParceiro';
import GuiaParceiroPage from './pages/GuiaParceiroPage';
import TrialPipelinePage from './pages/TrialPipelinePage';
import ApresentacaoParceiro from './pages/ApresentacaoParceiro';
import CadastroRepresentantePage from './pages/CadastroRepresentantePage';
import DashboardRepresentanteNovo from './pages/DashboardRepresentanteNovo';
import AdminRepresentantesPage from './pages/AdminRepresentantesPage';
import AdminEmpresasClientes from './pages/admin/AdminEmpresasClientes';
import AdminFinanceiroParceiros from './pages/admin/AdminFinanceiroParceiros';
import AdminGestaoFinanceiraRepresentantes from './pages/AdminGestaoFinanceiraRepresentantes';
import AdminCampanhasNR1 from './pages/admin/AdminCampanhasNR1';
import AdminTelemedicinePage from './pages/admin/AdminTelemedicinePage';
import TelemedicinaSolicitacoesRHPage from './pages/admin/TelemedicinaSolicitacoesRHPage';
import TelemedicinaSolicitacoesAdminPage from './pages/admin/TelemedicinaSolicitacoesAdminPage';
import LandingPageParceiros from './pages/LandingPageParceiros';
import CadastroParceiro from './pages/CadastroParceiro';
import CadastroParceiroOficialPage from './pages/CadastroParceiroOficialPage';
import DashboardParceiroOficialPage from './pages/DashboardParceiroOficialPage';
import AdminParceirosOficiaisPage from './pages/admin/AdminParceirosOficiaisPage';
import AdminResumoGeralPage from './pages/admin/AdminResumoGeralPage';
import AdminSugestoesPage from './pages/admin/AdminSugestoesPage';
import AdminSenhasPage from './pages/admin/AdminSenhasPage';
import ConviteParceiroPage from './pages/ConviteParceiroPage';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DemoModeProvider } from './context/DemoModeContext';
import { DemoModeWrapper } from './components/demo';

// ScrollToTop component - Scrolls to top on route change
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function PrivateRoute({ children, role }) {
  const { user, loading, authReady, isAuthenticated } = useAuth();
  const location = useLocation();
  
  // CRÍTICO: Aguardar authReady antes de tomar qualquer decisão
  // Isso evita flash de redirecionamento durante o boot
  if (!authReady || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto"></div>
          <p className="text-slate-400 mt-4">Carregando...</p>
        </div>
      </div>
    );
  }
  
  // Após authReady=true, verificar autenticação
  if (!isAuthenticated || !user) {
    console.log('[PrivateRoute] Não autenticado, redirecionando para login');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Allow admin, superadmin, and super_admin roles for admin routes
  if (role === 'admin' && ['admin', 'superadmin', 'super_admin'].includes(user.role)) {
    return children;
  }
  
  // Allow both 'empresa' and 'rh' roles for empresa routes
  if (role === 'empresa' && ['empresa', 'rh', 'admin_empresa'].includes(user.role)) {
    return children;
  }
  
  // Support array of roles
  if (Array.isArray(role) && role.some(r => {
    if (r === 'empresa') return ['empresa', 'rh', 'admin_empresa'].includes(user.role);
    if (r === 'admin') return ['admin', 'superadmin', 'super_admin'].includes(user.role);
    return user.role === r;
  })) {
    return children;
  }
  
  // Allow ouvidoria role
  if (role === 'ouvidoria' && user.role === 'ouvidoria') {
    return children;
  }
  
  // Allow parceiro and contabilidade roles for contabilidade routes
  if (role === 'contabilidade' && ['contabilidade', 'parceiro'].includes(user.role)) {
    return children;
  }
  
  // Allow empresa_parceira role for partner dashboard
  if (role === 'empresa_parceira' && user.role === 'empresa_parceira') {
    return children;
  }
  
  // Allow representante role for representante dashboard
  if (role === 'representante' && user.role === 'representante') {
    return children;
  }
  
  if (role && user.role !== role) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
}

// Wrapper for DashboardOuvidoria to pass token
function DashboardOuvidoriaWrapper() {
  const { token } = useAuth();
  return <DashboardOuvidoria token={token} />;
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DemoModeProvider>
          <ConnectionProvider>
            <DemoModeWrapper>
              <div className="App">
                <BrowserRouter>
                <ScrollToTop />
                <Routes>
              {/* NR-1 SOCIAL B2B Public Routes */}
              <Route path="/" element={<Navigate to="/empresas" replace />} />
              <Route path="/empresas" element={<EmpresasPageB2B />} />
              <Route path="/telemedicina" element={<TelemedicinaPaginaB2B />} />
              <Route path="/nr1" element={<NR1PaginaB2B />} />
              <Route path="/trilha-evidencias" element={<TrilhaEvidenciasPage />} />
              <Route path="/privacidade-lgpd" element={<PrivacidadeLGPDPageB2B />} />
              <Route path="/periodicidade" element={<PeriodicidadePage />} />
            <Route path="/precos" element={<PrecosPage />} />
            <Route path="/so-nr1" element={<SoNR1Page />} />
            <Route path="/nr1-saiba-mais" element={<NR1SaibaMaisPage />} />
            <Route path="/quero-contato" element={<QueroContatoPage />} />
            <Route path="/demo" element={<DemoPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/esqueci-senha" element={<ForgotPassword />} />
            <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
            <Route path="/criar-conta" element={<CriarContaPage />} />
            <Route path="/aceitar-convite" element={<AceitarConvitePage />} />
            <Route path="/assinar/:token" element={<AssinaturaPublicaPage />} />
            <Route path="/assinar-evidencia/:token" element={<AssinaturaEvidenciaPage />} />
            <Route path="/assinar-ata/:token" element={<AssinaturaAtaPage />} />
            <Route path="/registrar" element={<RegistrarEmpresaSelfService />} />
            <Route path="/empresa/cadastro" element={<RegistrarEmpresaSelfService />} />
            <Route path="/parceiro/cadastro" element={<CriarContaPage />} />
            <Route path="/apresentacao/:codigo" element={<ApresentacaoParceiro />} />
            <Route path="/representante/cadastro" element={<CriarContaPage />} />
            <Route path="/ajuda" element={<CentralAjuda />} />
            <Route path="/guia-colaborador" element={<GuiaColaboradorPage />} />
            {/* Empresas Parceiras - Formulário unificado */}
            <Route path="/empresas-parceiras" element={<EmpresasParceirasPage />} />
            <Route path="/cadastro-parceiro" element={<CadastroParceiro />} />
            {/* Parceiros Oficiais por Convite */}
            <Route path="/cadastro-parceiro-oficial" element={<CadastroParceiroOficialPage />} />
            <Route path="/convite/:codigo" element={<ConviteParceiroPage />} />
            {/* Representantes Autônomos */}
            <Route path="/cadastro-representante" element={<CadastroRepresentantePage />} />
            {/* Partner Pages - Nova Landing Page Unificada */}
            <Route path="/parceiros" element={<LandingPageParceiros />} />
            {/* Legacy Partner Pages (redirect to new) */}
            <Route path="/para-contabilidades" element={<LandingPageParceiros />} />
            <Route path="/seja-representante" element={<LandingPageParceiros />} />
            {/* Legacy routes kept for compatibility */}
            <Route path="/nr1-psicossocial" element={<NR1PaginaB2B />} />
            <Route path="/planos" element={<PrecosPage />} />
            <Route path="/contabilidade-estrategica" element={<ParaContabilidadesPageB2B />} />
            <Route path="/contabilidade-estrategica/obrigado" element={<ContabilidadeObrigado />} />
            <Route path="/contato" element={<QueroContatoPage />} />
            <Route path="/demonstracao" element={<DemonstracaoGeralPage />} />
            {/* Legal Pages */}
            <Route path="/politica-privacidade" element={<PoliticaPrivacidadePage />} />
            <Route path="/termos-uso" element={<TermosUsoPage />} />
            <Route path="/conformidade-lgpd" element={<ConformidadeLGPDPage />} />
            <Route path="/portal-colaborador" element={<PortalColaboradorLoginPage />} />
            <Route path="/portal-colaborador/home" element={<PortalColaboradorHomePage />} />
            <Route path="/portal-colaborador/mobile" element={<PortalMobileHomePage />} />
            <Route path="/portal-colaborador/certificados" element={<PortalCertificadosPage />} />
            <Route path="/portal-colaborador/alterar-senha" element={<PortalAlterarSenhaPage />} />
            <Route path="/portal-colaborador/meu-cadastro" element={<PortalMeuCadastroPage />} />
            <Route path="/portal-colaborador/telemedicina" element={<PortalTelemedicinaMobilePage />} />
            <Route path="/portal-colaborador/telemedicina/adesao" element={<PortalTelemediciaAdesaoPage />} />
            <Route path="/portal-colaborador/notificacoes" element={<PortalNotificacoesPage />} />
            <Route path="/portal-colaborador/documentos" element={<PortalDocumentosPage />} />
            <Route path="/portal-colaborador/galeria" element={<PortalGaleriaPage />} />
            <Route path="/portal-colaborador/familiares" element={<PortalFamiliaresPage />} />
            <Route path="/telemedicina-formulario/:empresaId" element={<TelemedicinFormularioPage />} />
            <Route path="/credenciais-teste" element={<CredenciaisTestePage />} />
            <Route path="/demo/empresa" element={<DemoEmpresaPage />} />
            <Route path="/demo/contabilidade" element={<DemoContabilidadePage />} />
            <Route path="/demo/representante" element={<DemoRepresentantePage />} />
            <Route path="/demo/colaborador" element={<DemoColaboradorPage />} />
            <Route path="/demo/ouvidoria" element={<DemoOuvidoriaPage />} />
            <Route path="/demo/advogado" element={<DemoAdvogadoPage />} />
            <Route path="/manutencao" element={<MaintenancePage />} />
            {/* Portal SESI/FIEP */}
            <Route path="/portal-sesi" element={<PortalSESIFIEP />} />
            <Route path="/lei-nr1" element={<LeiNR1Page />} />
            {/* TAREFA 8: Checkout (acesso direto somente) e Treinamento */}
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/treinamento-inicio" element={<TreinamentoOnboardingPage />} />
            {/* TAREFA 10 & 11: Páginas públicas LGPD, Metodologia, Evidências */}
            <Route path="/lgpd-seguranca" element={<LGPDSegurancaPage />} />
            <Route path="/metodologia" element={<MetodologiaPage />} />
            <Route path="/evidencias" element={<EvidenciasPage />} />
            <Route path="/relatorio-exemplo-pgr" element={<RelatorioExemploPGRPage />} />
            {/* TAREFA 12 & 13: Lead Magnet Planner NR-1 */}
            <Route path="/planner-nr1" element={<PlannerNR1Page />} />
            {/* TAREFA 14: Diagnóstico Rápido NR-1 */}
            <Route path="/diagnostico-rapido" element={<DiagnosticoRapidoPage />} />
            {/* Canal de Denúncias */}
            <Route path="/canal-denuncias/:tenantId" element={<CanalDenunciasPage />} />
            <Route path="/canal-denuncias/:tenantId/acompanhar" element={<CanalDenunciasPage />} />
            {/* Referral Routes (Clean URLs for Partners) */}
            <Route path="/c/:refCode" element={<RefRedirect />} />
            <Route path="/r/:refCode" element={<RefRedirect />} />
            {/* Legacy routes (kept for compatibility) */}
            <Route path="/home-old" element={<LandingPage />} />
            <Route path="/parceiros" element={<SejaRepresentantePage />} />
            <Route path="/parceiros/contabilidade" element={<ParaContabilidadesPage />} />
            <Route path="/parceiros/contabilidade/obrigado" element={<ContabilidadeObrigado />} />
            <Route path="/registrar-empresa" element={<RegistrarEmpresa />} />
            <Route path="/empresa/cadastro" element={<CadastroEmpresa />} />
            <Route path="/avaliacao/:empresaId" element={<AvaliacaoPublica />} />
            <Route path="/kiosk/:token" element={<KioskAvaliacao />} />
            {/* Acceptance Pages (Tokens) */}
            <Route path="/aceite/:type/:token" element={<AceitePage />} />
            <Route path="/aceite/lgpd/:token" element={<AceiteLGPDPage />} />
            <Route path="/aceite/contrato/:type/:token" element={<AceitePage />} />
            {/* NR-1 Module Routes */}
            <Route path="/responder/:token" element={<ResponderCampanha />} />
            <Route path="/nr1/kiosk/:companyId/:campaignId" element={<NR1Kiosk />} />
            <Route path="/nr1/survey/:companyId/:campaignId" element={<NR1Kiosk />} />
            {/* Public Checkin Page - Atas e Treinamentos */}
            <Route path="/checkin/:ataId" element={<CheckinPage />} />
            {/* Public Signer Panel - Assinatura Digital */}
            <Route path="/signer-panel/:userId" element={<SignerPanelPage />} />
            <Route 
              path="/empresa/configuracoes" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaConfiguracoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/usuarios" 
              element={
                <PrivateRoute role="empresa">
                  <GerenciarUsuariosPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/auditoria" 
              element={
                <PrivateRoute role="empresa">
                  <AuditLogsPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/colaboradores" 
              element={
                <PrivateRoute role="empresa">
                  <ColaboradoresPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/portal-colaborador" 
              element={
                <PrivateRoute>
                  <PortalColaborador />
                </PrivateRoute>
              } 
            />
            {/* Rota removida conforme solicitação: /empresa/nr1/campanhas */}
            <Route 
              path="/empresa/nr1/avaliacao" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaAvaliacaoNR1 />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/telemedicina" 
              element={
                <PrivateRoute role="empresa">
                  <TelemedicinaPaginaB2B />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/biblioteca-acoes" 
              element={
                <PrivateRoute role="empresa">
                  <BibliotecaAcoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/nr1/resultados/:campaignId" 
              element={
                <PrivateRoute role="empresa">
                  <NR1Resultados />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/admin" 
              element={
                <PrivateRoute role="admin">
                  <DashboardAdmin />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/crm" 
              element={
                <PrivateRoute role="admin">
                  <CRMPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/automation" 
              element={
                <PrivateRoute role="admin">
                  <AutomationPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/emails" 
              element={
                <PrivateRoute role="admin">
                  <AdminEmails />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/capacidade" 
              element={
                <PrivateRoute role="admin">
                  <CapacityAdminPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/lawyer-approvals" 
              element={
                <PrivateRoute role="admin">
                  <LawyerApprovalPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/empresas-parceiras" 
              element={
                <PrivateRoute role="admin">
                  <AdminEmpresasParceirasPage />
                </PrivateRoute>
              } 
            />
            {/* Admin Parceiros Oficiais por Convite */}
            <Route 
              path="/admin/parceiros-oficiais" 
              element={
                <PrivateRoute role="admin">
                  <AdminParceirosOficiaisPage />
                </PrivateRoute>
              } 
            />
            {/* Admin Resumo Geral */}
            <Route 
              path="/admin/resumo-geral" 
              element={
                <PrivateRoute role="admin">
                  <AdminResumoGeralPage />
                </PrivateRoute>
              } 
            />
            {/* Admin Senhas */}
            <Route 
              path="/admin/senhas" 
              element={
                <PrivateRoute role="admin">
                  <AdminSenhasPage />
                </PrivateRoute>
              } 
            />
            {/* Admin Sugestoes Empresas */}
            <Route 
              path="/admin/sugestoes-empresas" 
              element={
                <PrivateRoute role="admin">
                  <AdminSugestoesPage />
                </PrivateRoute>
              } 
            />
            {/* Trial Pipeline - REMOVIDO conforme documento */}
            {/* Admin Notificacoes */}
            <Route 
              path="/admin/notificacoes" 
              element={
                <PrivateRoute role="admin">
                  <AdminNotificacoesPage />
                </PrivateRoute>
              } 
            />
            {/* Admin Representantes */}
            <Route 
              path="/admin/representantes" 
              element={
                <PrivateRoute role="admin">
                  <AdminRepresentantesPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/empresas-clientes" 
              element={
                <PrivateRoute role="admin">
                  <AdminEmpresasClientes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/financeiro-parceiros" 
              element={
                <PrivateRoute role="admin">
                  <AdminFinanceiroParceiros />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/financeiro-representantes" 
              element={
                <PrivateRoute role="admin">
                  <AdminGestaoFinanceiraRepresentantes />
                </PrivateRoute>
              } 
            />
            {/* Campanhas NR1 Admin - REMOVIDO conforme documento */}
            <Route 
              path="/admin/telemedicina" 
              element={
                <PrivateRoute role="admin">
                  <AdminTelemedicinePage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/telemedicina/solicitacoes-rh" 
              element={
                <PrivateRoute role={["admin", "empresa", "rh"]}>
                  <TelemedicinaSolicitacoesRHPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/telemedicina/solicitacoes-admin" 
              element={
                <PrivateRoute role={["admin", "super_admin"]}>
                  <TelemedicinaSolicitacoesAdminPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/telemedicina/solicitacoes" 
              element={
                <PrivateRoute role={["empresa", "rh"]}>
                  <TelemedicinaSolicitacoesRHPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/representante" 
              element={
                <PrivateRoute role="representante">
                  <DashboardRepresentanteNovo />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/contabilidade" 
              element={
                <PrivateRoute role="contabilidade">
                  <DashboardContabilidade />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa" 
              element={
                <PrivateRoute role="empresa">
                  <DashboardEmpresa />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/ouvidoria" 
              element={
                <PrivateRoute role={["ouvidoria", "empresa", "admin", "admin_empresa"]}>
                  <DashboardOuvidoriaWrapper />
                </PrivateRoute>
              } 
            />
            {/* Dashboard Advogado */}
            <Route 
              path="/dashboard/advogado" 
              element={
                <PrivateRoute role="advogado">
                  <DashboardAdvogado />
                </PrivateRoute>
              } 
            />
            {/* Dashboard Empresa Parceira */}
            <Route 
              path="/dashboard/parceiro" 
              element={
                <PrivateRoute role="empresa_parceira">
                  <DashboardParceiro />
                </PrivateRoute>
              } 
            />
            {/* Guia do Parceiro */}
            <Route 
              path="/dashboard/parceiro/guia" 
              element={
                <PrivateRoute role="empresa_parceira">
                  <GuiaParceiroPage />
                </PrivateRoute>
              } 
            />
            {/* Dashboard Parceiro Oficial por Convite */}
            <Route 
              path="/dashboard/parceiro-oficial" 
              element={<DashboardParceiroOficialPage />}
            />
            {/* Dashboard Colaborador */}
            <Route 
              path="/dashboard/colaborador" 
              element={
                <PrivateRoute role="colaborador">
                  <DashboardColaborador />
                </PrivateRoute>
              } 
            />
            {/* Evidências RH Routes */}
            <Route 
              path="/dashboard/empresa/evidencias" 
              element={
                <PrivateRoute role="empresa">
                  <CentralEvidenciasPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/dossie/:campanhaId" 
              element={
                <PrivateRoute role="empresa">
                  <DossieDiligenciaPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/campanha-passo-a-passo" 
              element={
                <PrivateRoute role="empresa">
                  <CampanhaPassoAPassoPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/politicas" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaPoliticas />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/plano-acao" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaPlanoAcao />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/biblioteca-acoes" 
              element={
                <PrivateRoute role="empresa">
                  <BibliotecaAcoesPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/reunioes" 
              element={
                <PrivateRoute role="empresa">
                  <ReunioesPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/reunioes/:meetingId" 
              element={
                <PrivateRoute role="empresa">
                  <ReuniaoDetalhePage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/financeiro" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaFinanceiroPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/biblioteca-evidencias" 
              element={
                <PrivateRoute role="empresa">
                  <BibliotecaEvidenciasPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/trilhas-evidencias" 
              element={
                <PrivateRoute role="empresa">
                  <TrilhasGerenciamentoPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/arquivo-campanhas" 
              element={
                <PrivateRoute role="empresa">
                  <ArquivoCampanhasPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/gestao-usuarios" 
              element={
                <PrivateRoute role="empresa">
                  <GestaoUsuariosPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/portal-colaborador" 
              element={
                <PrivateRoute role="empresa">
                  <PortalColaboradorAdminPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/metodologia" 
              element={
                <PrivateRoute role="empresa">
                  <MetodologiaEmpresaPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/documentos-transito" 
              element={
                <PrivateRoute role="empresa">
                  <DocumentosTransitoPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/documentos-transito-hierarquico" 
              element={
                <PrivateRoute role="empresa">
                  <DocumentosTransitoHierarquicoPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/eventos" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaEventos />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/alertas" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaAlertas />
                </PrivateRoute>
              } 
            />
            {/* Telepsicologia Routes */}
            <Route 
              path="/dashboard/empresa/setores-risco" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaSetoresRisco />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/setores-risco/:planId" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaPlanoPreventivo />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/relatorio-telepsico" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaRelatorioTelepsico />
                </PrivateRoute>
              } 
            />
            {/* Rota para campanhas - redireciona para página unificada de avaliação */}
            <Route 
              path="/dashboard/empresa/campanhas" 
              element={<Navigate to="/empresa/nr1/avaliacao" replace />} 
            />
            <Route 
              path="/dashboard/empresa/historico-campanhas" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaHistoricoCampanhas />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/atas" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaAtasReuniao />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/evidencias/:campaignId" 
              element={
                <PrivateRoute role="empresa">
                  <CentroEvidenciasPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/trilha-treinamentos" 
              element={
                <PrivateRoute role="empresa">
                  <TrilhaTreinamentosPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/painel-risco" 
              element={
                <PrivateRoute role="empresa">
                  <PainelRiscoSetorPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/tempo-real" 
              element={
                <PrivateRoute role="empresa">
                  <DashboardTempoRealPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/acoes-automaticas" 
              element={
                <PrivateRoute role="empresa">
                  <AcoesAutomaticasPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/aprovacoes-portal" 
              element={
                <PrivateRoute role="empresa">
                  <EmpresaAprovacoesPortal />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/checklists" 
              element={
                <PrivateRoute role="empresa">
                  <ChecklistsEmpresaPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/filtros-avancados" 
              element={
                <PrivateRoute role="empresa">
                  <FiltrosAvancadosPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/gestao-sla" 
              element={
                <PrivateRoute role="empresa">
                  <GestaoSLAPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/log-comunicacoes" 
              element={
                <PrivateRoute role="empresa">
                  <LogComunicacoesPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/livro-atas" 
              element={
                <PrivateRoute role="empresa">
                  <LivroAtasDigitalPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/campanhas/:campaignId/resultados" 
              element={
                <PrivateRoute role="empresa">
                  <CampaignResultsPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/nr1/plano-acao/:campaignId/department/:departmentId" 
              element={
                <PrivateRoute role="empresa">
                  <CampaignResultsPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/armazenamento" 
              element={
                <PrivateRoute role="empresa">
                  <StoragePage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/sub-usuarios" 
              element={
                <PrivateRoute role="empresa">
                  <ViewerUsersPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/assinaturas" 
              element={
                <PrivateRoute role="empresa">
                  <SignaturesTrackingPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/assistente-compliance" 
              element={
                <PrivateRoute role="empresa">
                  <AssistenteCompliancePage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/treinamento-gestores" 
              element={
                <PrivateRoute role="empresa">
                  <TreinamentoGestoresPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/painel-rh" 
              element={
                <PrivateRoute role="empresa">
                  <PainelRHPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/tendencias" 
              element={
                <PrivateRoute role="empresa">
                  <TendenciasPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/executivo" 
              element={
                <PrivateRoute role="empresa">
                  <DashboardExecutivoPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/processo-telemedicina" 
              element={
                <PrivateRoute role="empresa">
                  <ProcessoTelemedicinaPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa/telemedicina-cadastros" 
              element={
                <PrivateRoute role="empresa">
                  <TelemedicinaCadastrosPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/certificado/:certificadoId" 
              element={<CertificadoTreinamentoPage />} 
            />
            <Route 
              path="/demo/simulator/:campaignId" 
              element={<DemoSimulatorPage />} 
            />
            <Route 
              path="/demo/denuncia" 
              element={<DemoDenunciaPage />} 
            />
            <Route 
              path="/test-credentials" 
              element={<TestCredentialsPage />} 
            />
            <Route 
              path="/empresa/:empresaId" 
              element={
                <PrivateRoute>
                  <EmpresaDetalhes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/nr1" 
              element={
                <PrivateRoute>
                  <EmpresaNR1 />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/financeiro" 
              element={
                <PrivateRoute>
                  <EmpresaFinanceiroPage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/treinamentos" 
              element={
                <PrivateRoute>
                  <EmpresaTreinamentos />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/treinamentos" 
              element={
                <PrivateRoute role="admin">
                  <AdminTreinamentos />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/inadimplencia" 
              element={
                <PrivateRoute role="admin">
                  <DashboardInadimplencia />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/comissoes" 
              element={
                <PrivateRoute>
                  <Comissoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/resgates" 
              element={
                <PrivateRoute role="admin">
                  <DashboardResgates />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/relatorios" 
              element={
                <PrivateRoute role="admin">
                  <DashboardRelatorios />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/aplicacoes" 
              element={
                <PrivateRoute>
                  <EmpresaAplicacoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/configuracoes" 
              element={
                <PrivateRoute role="admin">
                  <DashboardConfiguracoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/ownership" 
              element={
                <PrivateRoute role="admin">
                  <OwnershipAdmin />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/materials" 
              element={
                <PrivateRoute role="admin">
                  <MaterialsAdmin />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/contracts" 
              element={
                <PrivateRoute role="admin">
                  <ContractsAdmin />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/self-registrations" 
              element={
                <PrivateRoute role="admin">
                  <AdminSelfRegistrations />
                </PrivateRoute>
              } 
            />
            {/* Rotas de Kits de Marketing */}
            <Route 
              path="/kits/contabilidade" 
              element={
                <PrivateRoute role="contabilidade">
                  <KitsContabilidadePage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/kits/representante" 
              element={
                <PrivateRoute role="representante">
                  <KitsRepresentantePage />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/kits/empresa" 
              element={
                <PrivateRoute role="empresa">
                  <KitsEmpresaPage />
                </PrivateRoute>
              } 
            />
            {/* Legacy routes removed - already defined above with new pages */}
            {/* 404 - Deve ser a ultima rota */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <WhatsAppButton />
          <CookieBanner />
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </div>
    </DemoModeWrapper>
    </ConnectionProvider>
    </DemoModeProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
