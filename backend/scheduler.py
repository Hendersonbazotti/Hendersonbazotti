"""
Scheduler para tarefas automatizadas do Trial Pipeline.

Este módulo configura um agendador que executa diariamente às 06:00
para processar o ciclo de vida das empresas em trial.

REGRAS DO TRIAL PIPELINE:
- Dia 1-2: Empresa cadastrada, em uso normal
- Dia 3-6: Empresa testando a plataforma  
- Dia 7: Enviar aviso de que o trial está terminando
- Dia 8-9: Último prazo para conversão
- Dia 10: Bloquear acesso da empresa
- Dia 12+: Excluir empresa e todos os dados
"""

import asyncio
import logging
from datetime import datetime, timezone
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
import httpx

logger = logging.getLogger(__name__)

# Scheduler global
scheduler = AsyncIOScheduler()


async def processar_trial_pipeline():
    """
    Processa automaticamente o ciclo de vida das empresas em trial.
    Chamado via HTTP interno para usar a mesma lógica do endpoint.
    """
    logger.info(f"[{datetime.now()}] Iniciando processamento automático do Trial Pipeline...")
    
    try:
        # Chama o endpoint interno
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "http://localhost:8001/api/crm/trial-pipeline/processar-automatico",
                timeout=300  # 5 minutos de timeout
            )
            
            if response.status_code == 200:
                result = response.json()
                stats = result.get("stats", {})
                logger.info(
                    f"[Trial Pipeline] Processamento concluído: "
                    f"{stats.get('processadas', 0)} empresas processadas, "
                    f"{stats.get('avisos_enviados', 0)} avisos enviados, "
                    f"{stats.get('bloqueadas', 0)} bloqueadas, "
                    f"{stats.get('excluidas', 0)} excluídas"
                )
            else:
                logger.error(f"[Trial Pipeline] Erro no processamento: {response.status_code} - {response.text}")
                
    except Exception as e:
        logger.error(f"[Trial Pipeline] Erro durante processamento: {str(e)}")


def iniciar_scheduler():
    """Inicializa o scheduler com as tarefas agendadas."""
    
    # Adiciona a tarefa do Trial Pipeline
    # Executa todos os dias às 06:00 (horário do servidor)
    scheduler.add_job(
        processar_trial_pipeline,
        trigger=CronTrigger(hour=6, minute=0),
        id="trial_pipeline_daily",
        name="Processamento Diário do Trial Pipeline",
        replace_existing=True,
        misfire_grace_time=3600  # 1 hora de tolerância
    )
    
    # Também executa uma vez ao iniciar o servidor (para dev/debug)
    # Comentar em produção se não desejado
    scheduler.add_job(
        processar_trial_pipeline,
        trigger="date",  # Executa uma vez
        run_date=datetime.now(timezone.utc),
        id="trial_pipeline_startup",
        name="Processamento Trial Pipeline (Startup)",
        replace_existing=True
    )
    
    scheduler.start()
    logger.info("[Scheduler] Scheduler iniciado com sucesso!")
    logger.info("[Scheduler] Trial Pipeline agendado para executar diariamente às 06:00")


def parar_scheduler():
    """Para o scheduler."""
    if scheduler.running:
        scheduler.shutdown()
        logger.info("[Scheduler] Scheduler encerrado")


# Para execução standalone (debug)
if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(processar_trial_pipeline())
