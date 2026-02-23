"""
Rate Limiting In-Memory para FastAPI
Solução leve sem dependências externas (Redis/Memcached)

Características:
- Cache TTL com limpeza automática
- Limite por IP e por email
- Thread-safe
- Reinicia se o pod reiniciar (aceitável para produção)
"""

import time
import threading
from typing import Dict, Tuple, Optional
from collections import defaultdict


class RateLimiter:
    """
    Rate limiter in-memory com TTL automático.
    
    Uso:
        limiter = RateLimiter()
        
        # Verificar se pode prosseguir
        allowed, retry_after = limiter.check_rate_limit(
            key="192.168.1.1",  # IP
            max_attempts=5,
            window_seconds=60
        )
        
        if not allowed:
            raise HTTPException(429, f"Aguarde {retry_after}s")
        
        # Se falhou o login, registrar
        limiter.record_attempt(key="192.168.1.1", success=False)
    """
    
    def __init__(self, cleanup_interval: int = 60):
        # Estrutura: {key: [(timestamp, success), ...]}
        self._attempts: Dict[str, list] = defaultdict(list)
        self._lock = threading.Lock()
        self._last_cleanup = time.time()
        self._cleanup_interval = cleanup_interval
    
    def _cleanup_old_entries(self, max_age: int = 600):
        """Remove entradas mais antigas que max_age segundos"""
        now = time.time()
        
        # Só limpa a cada N segundos para performance
        if now - self._last_cleanup < self._cleanup_interval:
            return
        
        self._last_cleanup = now
        cutoff = now - max_age
        
        keys_to_delete = []
        for key, attempts in self._attempts.items():
            # Filtrar tentativas antigas
            self._attempts[key] = [
                (ts, success) for ts, success in attempts 
                if ts > cutoff
            ]
            if not self._attempts[key]:
                keys_to_delete.append(key)
        
        # Remover chaves vazias
        for key in keys_to_delete:
            del self._attempts[key]
    
    def check_rate_limit(
        self, 
        key: str, 
        max_attempts: int, 
        window_seconds: int
    ) -> Tuple[bool, int]:
        """
        Verifica se a chave excedeu o limite de tentativas.
        
        Args:
            key: Identificador (IP, email, etc)
            max_attempts: Número máximo de tentativas falhas
            window_seconds: Janela de tempo em segundos
        
        Returns:
            (allowed: bool, retry_after: int)
            - allowed: True se pode prosseguir
            - retry_after: Segundos para esperar (0 se allowed=True)
        """
        with self._lock:
            self._cleanup_old_entries()
            
            now = time.time()
            cutoff = now - window_seconds
            
            # Contar tentativas falhas na janela
            attempts = self._attempts.get(key, [])
            failed_in_window = [
                (ts, success) for ts, success in attempts 
                if ts > cutoff and not success
            ]
            
            if len(failed_in_window) >= max_attempts:
                # Calcular tempo até a tentativa mais antiga expirar
                oldest_ts = min(ts for ts, _ in failed_in_window)
                retry_after = int((oldest_ts + window_seconds) - now) + 1
                return False, max(1, retry_after)
            
            return True, 0
    
    def record_attempt(self, key: str, success: bool):
        """Registra uma tentativa de login"""
        with self._lock:
            now = time.time()
            self._attempts[key].append((now, success))
            
            # Limitar tamanho da lista por chave (últimas 100 tentativas)
            if len(self._attempts[key]) > 100:
                self._attempts[key] = self._attempts[key][-100:]
    
    def reset(self, key: str):
        """Reseta o contador para uma chave (usado após login bem-sucedido)"""
        with self._lock:
            if key in self._attempts:
                del self._attempts[key]
    
    def get_stats(self) -> dict:
        """Retorna estatísticas do rate limiter (para debug/monitoring)"""
        with self._lock:
            return {
                "total_keys": len(self._attempts),
                "total_attempts": sum(len(v) for v in self._attempts.values())
            }


# Instância global singleton
_rate_limiter: Optional[RateLimiter] = None


def get_rate_limiter() -> RateLimiter:
    """Retorna a instância global do rate limiter"""
    global _rate_limiter
    if _rate_limiter is None:
        _rate_limiter = RateLimiter()
    return _rate_limiter
