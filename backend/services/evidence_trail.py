"""
Sistema de Trilha de Evidências (Evidence Trail)

Registra automaticamente todos os eventos do ciclo de vida de uma campanha NR-1.
Cada evento é registrado com timestamp, tipo, descrição e metadados.

Tipos de eventos:
- campaign_created: Campanha criada
- response_collected: Resposta coletada
- action_plan_generated: Plano de ação gerado
- document_sent_to_responsible: Documento enviado para responsável
- responsible_signed: Responsável assinou
- document_sent_to_collaborators: Documento enviado para colaboradores
- collaborator_confirmed: Colaborador confirmou participação
- document_expired: Documento expirou
- document_archived: Documento arquivado
- dossier_generated: Dossiê de evidências gerado
"""

from datetime import datetime, timezone
from typing import Optional, Dict, Any
import uuid


class EvidenceTrailService:
    """Serviço para gerenciar a trilha de evidências"""
    
    def __init__(self, db):
        self.db = db
        self.collection = db.evidence_trail
    
    async def log_event(
        self,
        campaign_id: str,
        event_type: str,
        description: str,
        empresa_id: Optional[str] = None,
        setor_id: Optional[str] = None,
        setor_nome: Optional[str] = None,
        user_id: Optional[str] = None,
        user_name: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Registra um evento na trilha de evidências
        
        Returns:
            ID do evento criado
        """
        event_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        
        event = {
            "id": event_id,
            "campaign_id": campaign_id,
            "empresa_id": empresa_id,
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "event_type": event_type,
            "description": description,
            "user_id": user_id,
            "user_name": user_name,
            "metadata": metadata or {},
            "timestamp": now.isoformat(),
            "timestamp_br": now.strftime("%d/%m/%Y %H:%M:%S")
        }
        
        await self.collection.insert_one(event)
        return event_id
    
    async def get_trail(
        self,
        campaign_id: str,
        setor_id: Optional[str] = None
    ) -> list:
        """
        Obtém a trilha de evidências de uma campanha
        
        Args:
            campaign_id: ID da campanha
            setor_id: Opcional - filtrar por setor específico
        
        Returns:
            Lista de eventos ordenados por timestamp
        """
        query = {"campaign_id": campaign_id}
        if setor_id:
            query["setor_id"] = setor_id
        
        events = await self.collection.find(
            query,
            {"_id": 0}
        ).sort("timestamp", 1).to_list(10000)
        
        return events
    
    async def get_trail_summary(self, campaign_id: str) -> dict:
        """
        Obtém um resumo da trilha de evidências
        
        Returns:
            Dicionário com contagens e estatísticas
        """
        events = await self.get_trail(campaign_id)
        
        summary = {
            "total_events": len(events),
            "by_type": {},
            "first_event": events[0] if events else None,
            "last_event": events[-1] if events else None,
            "timeline": []
        }
        
        for event in events:
            event_type = event.get("event_type", "unknown")
            if event_type not in summary["by_type"]:
                summary["by_type"][event_type] = 0
            summary["by_type"][event_type] += 1
            
            # Timeline simplificada
            summary["timeline"].append({
                "timestamp_br": event.get("timestamp_br"),
                "type": event_type,
                "description": event.get("description")
            })
        
        return summary


# Funções helper para uso direto nos endpoints

async def log_campaign_created(db, campaign_id: str, empresa_id: str, campaign_name: str):
    """Registra criação de campanha"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        event_type="campaign_created",
        description=f"Campanha '{campaign_name}' criada",
        metadata={"campaign_name": campaign_name}
    )


async def log_response_collected(db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str, count: int = 1):
    """Registra coleta de resposta"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="response_collected",
        description=f"Resposta coletada no setor {setor_nome}",
        metadata={"count": count}
    )


async def log_action_plan_generated(db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str, risk_level: str):
    """Registra geração de plano de ação"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="action_plan_generated",
        description=f"Plano de ação gerado para setor '{setor_nome}' - Risco: {risk_level.upper()}",
        metadata={"risk_level": risk_level}
    )


async def log_document_sent_to_responsible(
    db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str,
    responsible_name: str, responsible_email: str, document_id: str
):
    """Registra envio de documento para responsável"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="document_sent_to_responsible",
        description=f"Documento enviado para {responsible_name} ({responsible_email}) - Responsável pelo setor '{setor_nome}'",
        user_name=responsible_name,
        metadata={
            "document_id": document_id,
            "responsible_email": responsible_email
        }
    )


async def log_responsible_signed(
    db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str,
    responsible_name: str, document_id: str
):
    """Registra assinatura do responsável"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="responsible_signed",
        description=f"{responsible_name} ASSINOU o plano de ação - Confirmou execução das ações no setor '{setor_nome}'",
        user_name=responsible_name,
        metadata={"document_id": document_id}
    )


async def log_document_sent_to_collaborators(
    db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str,
    collaborator_count: int, document_id: str
):
    """Registra envio de documento para colaboradores"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="document_sent_to_collaborators",
        description=f"Documento distribuído para {collaborator_count} colaboradores do setor '{setor_nome}'",
        metadata={
            "document_id": document_id,
            "collaborator_count": collaborator_count
        }
    )


async def log_collaborator_confirmed(
    db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str,
    collaborator_name: str, participated: bool, document_id: str
):
    """Registra confirmação de colaborador"""
    service = EvidenceTrailService(db)
    status = "SIM - Participou" if participated else "NÃO - Não participou"
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="collaborator_confirmed",
        description=f"{collaborator_name} confirmou: {status}",
        user_name=collaborator_name,
        metadata={
            "document_id": document_id,
            "participated": participated
        }
    )


async def log_document_expired(
    db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str,
    collaborator_name: str, document_id: str
):
    """Registra expiração de documento"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="document_expired",
        description=f"Prazo de assinatura EXPIROU para {collaborator_name} no setor '{setor_nome}'",
        user_name=collaborator_name,
        metadata={"document_id": document_id}
    )


async def log_document_archived(
    db, campaign_id: str, empresa_id: str, setor_id: str, setor_nome: str,
    document_id: str, archive_id: str
):
    """Registra arquivamento de documento"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        setor_id=setor_id,
        setor_nome=setor_nome,
        event_type="document_archived",
        description=f"Documento do setor '{setor_nome}' ARQUIVADO na Biblioteca de Evidências",
        metadata={
            "document_id": document_id,
            "archive_id": archive_id
        }
    )


async def log_dossier_generated(
    db, campaign_id: str, empresa_id: str, dossier_id: str,
    total_documents: int, total_signatures: int
):
    """Registra geração do dossiê de evidências"""
    service = EvidenceTrailService(db)
    await service.log_event(
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        event_type="dossier_generated",
        description=f"Dossiê de Evidências GERADO - {total_documents} documentos, {total_signatures} assinaturas",
        metadata={
            "dossier_id": dossier_id,
            "total_documents": total_documents,
            "total_signatures": total_signatures
        }
    )
