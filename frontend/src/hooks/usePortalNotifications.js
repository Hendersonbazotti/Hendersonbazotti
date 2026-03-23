import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

/**
 * Hook para notificações em tempo real do portal do colaborador.
 * Usa polling inteligente com intervalo adaptativo.
 * 
 * @param {string} colaboradorId - ID do colaborador
 * @param {string} empresaId - ID da empresa
 * @param {boolean} enabled - Se o polling está habilitado
 * @param {number} interval - Intervalo de polling em ms (default: 30000 = 30s)
 */
export function usePortalNotifications(colaboradorId, empresaId, enabled = true, interval = 30000) {
  const [documentosPendentes, setDocumentosPendentes] = useState(0);
  const [notificacoes, setNotificacoes] = useState([]);
  const [lastCheck, setLastCheck] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const previousCountRef = useRef(0);
  const intervalRef = useRef(null);

  const checkForUpdates = useCallback(async () => {
    if (!colaboradorId || !empresaId || isChecking) return;

    setIsChecking(true);
    try {
      const token = localStorage.getItem('portal_token');
      if (!token) return;

      // Buscar documentos pendentes
      const docsRes = await axios.get(
        `${API}/api/portal-colaborador/documentos/${empresaId}/${colaboradorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const docs = docsRes.data?.documentos || [];
      const pendentes = docs.filter(d => d.status === 'pendente_assinatura');
      const newCount = pendentes.length;

      // Se há novos documentos, mostrar notificação
      if (newCount > previousCountRef.current && previousCountRef.current > 0) {
        const diff = newCount - previousCountRef.current;
        toast.info(
          `📄 ${diff} novo${diff > 1 ? 's' : ''} documento${diff > 1 ? 's' : ''} para assinar!`,
          {
            description: 'Clique aqui para ver seus documentos',
            action: {
              label: 'Ver documentos',
              onClick: () => window.location.href = '/portal-colaborador/documentos'
            },
            duration: 10000,
          }
        );

        // Tocar som de notificação (se permitido pelo browser)
        try {
          const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleEQ4j9npl3xQNmLH6dqDYFNIaLjvyo1jY3Z5ptjXpYpzYWB0jrO0tJ+EcWtue5+zsKyHaF5fcYSfp6OXfWtndoBmjqSfmYtrZ22EmKWhn4lvaGh0g5aglIt2bGtweouYl5GMfHJvd3+NlpOPg3lycoF6h5CQjoZ5cXB2eIGKjIqBdnFzdnmBiImIgXdycHV2foWHhYF4cnJzdnyChoWBd3Jyc3d9goWDf3dycnN2fIKEgn93cnJzdnyCg4J/d3JycnZ8goOCf3dycnJ2fIKDgn93cnJydnyBg4J/d3JycnZ8gYOCf3dycXJ2fIGDgX93cXFydnuBg4F+d3FxcnZ7gYOBfndxcXJ1e4CCgH53cXFydXuAgoB+d3BxcnV7gIGAfXdwcXF1e4CBf313cHBxdXuAgX99d3BwcXV6gIF/fXdwcHF0eoCAf313cHBwdHqAgH59dnBwcHR6f4B+fXZvb3B0eX+Afn11b29wdHl/f318dW9vcHR5fn9+fXVvb29zeH5/fn18dW5vb3N4fn5+fXx1bm5vc3h+fn58fHVubm5zeH5+fnx7dW5ubnN3fX19fHt1bm5uc3d9fX18e3Rubm5zd319fXx7dG5tbXN3fX18e3t0bW1tc3Z8fHx7enRtbW1ydn18fHp6dG1tbXJ2fXx7enp0bW1tcnZ8fHt6enRtbWxydnx8e3p5dGxtbHJ2e3t7enl0bGxscnV7e3t6eXRsbGxydXt7enp5c2xsbHJ1e3t6enl0bGxscXV6ent6eXNsbGxxdXp6enp5c2trbHF1enp6eXlzbGtscXV5enl5eXNra2txdXl5eXl4c2tra3F0eXl5eXhza2trcXR5eXl4eHNra2pxdHh4eHh4c2tqanF0eHh4eHhza2pqcXR4eHh3d3NramtxdHh3d3d3c2tqa3F0d3d3d3dza2pqcHR3d3d3dnNqampwc3d3dnZ2c2pqanBzd3Z2dnZzampqcHN2dnZ2dnNqampwc3Z2dnZ1c2ppanBzdnZ1dXVzamppcHN2dXV1dXNpaWlwc3V1dXV1c2lpaXBydXV1dHRzaWlpcHJ1dHR0dHJpaWlwcnR0dHR0cmlpaXByc3R0dHRyaWlpcHJzdHNzc3JpaWhwcnNzc3NzcmhoaHByc3Nzc3NyaGhoUGNzc3NycnJoaGhQY3JycnJycmhoaFBjcnJycnJyaGhoUA==');
          audio.volume = 0.3;
          audio.play().catch(() => {});
        } catch (e) {}
      }

      previousCountRef.current = newCount;
      setDocumentosPendentes(newCount);
      setLastCheck(new Date());

      // Buscar notificações gerais também
      try {
        const notifsRes = await axios.get(
          `${API}/api/portal-colaborador/notificacoes/${colaboradorId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setNotificacoes(notifsRes.data?.notificacoes || notifsRes.data || []);
      } catch (e) {
        // Ignorar erro de notificações
      }

    } catch (error) {
      console.error('Erro ao verificar atualizações:', error);
    } finally {
      setIsChecking(false);
    }
  }, [colaboradorId, empresaId, isChecking]);

  // Iniciar polling
  useEffect(() => {
    if (!enabled || !colaboradorId || !empresaId) return;

    // Check imediato
    checkForUpdates();

    // Configurar intervalo
    intervalRef.current = setInterval(checkForUpdates, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, colaboradorId, empresaId, interval, checkForUpdates]);

  // Função para forçar verificação manual
  const forceCheck = useCallback(() => {
    checkForUpdates();
  }, [checkForUpdates]);

  return {
    documentosPendentes,
    notificacoes,
    lastCheck,
    isChecking,
    forceCheck,
    totalNotificacoes: documentosPendentes + notificacoes.length
  };
}

export default usePortalNotifications;
