"""
Pulse Campaigns & Auto Rules Router - NR-1 SOCIAL
Endpoints para campanhas de pulso e regras automáticas
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from typing import Optional
from datetime import datetime, timezone, timedelta
import uuid

from models.meeting_models import (
    PulseCampaign, PulseCreate, PulseTriggerSource, PulseStatus,
    RiskLevel, Meeting, MeetingType, MeetingStatus,
    CompanyMeetingSettings, MEETING_TYPE_LABELS
)

router = APIRouter(prefix="/pulse", tags=["Pulse & Auto Rules"])


def create_pulse_router(db, get_current_user, require_company_access):
    """Factory function para criar router com dependências injetadas"""
    
    # ============ COMPANY SETTINGS ============
    
    @router.get("/company/{company_id}/settings")
    async def get_company_settings(
        company_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Obtém configurações de reuniões da empresa"""
        await require_company_access(company_id, current_user)
        
        settings = await db.company_meeting_settings.find_one(
            {"company_id": company_id},
            {"_id": 0}
        )
        
        if not settings:
            # Retornar configurações padrão
            settings = CompanyMeetingSettings(company_id=company_id).model_dump()
        
        return settings
    
    @router.put("/company/{company_id}/settings")
    async def update_company_settings(
        company_id: str,
        settings_data: dict,
        current_user: dict = Depends(get_current_user)
    ):
        """Atualiza configurações de reuniões da empresa"""
        await require_company_access(company_id, current_user)
        
        settings_data["company_id"] = company_id
        settings_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        await db.company_meeting_settings.update_one(
            {"company_id": company_id},
            {"$set": settings_data},
            upsert=True
        )
        
        return {"message": "Configurações atualizadas"}
    
    # ============ PULSE CAMPAIGNS ============
    
    @router.get("/company/{company_id}/campaigns")
    async def list_pulse_campaigns(
        company_id: str,
        sector_id: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 50,
        current_user: dict = Depends(get_current_user)
    ):
        """Lista campanhas de pulso da empresa"""
        await require_company_access(company_id, current_user)
        
        query = {"company_id": company_id}
        if sector_id:
            query["sector_id"] = sector_id
        if status:
            query["status"] = status
        
        campaigns = await db.pulse_campaigns.find(
            query,
            {"_id": 0}
        ).sort("scheduled_for", -1).limit(limit).to_list(limit)
        
        return campaigns
    
    @router.post("/company/{company_id}/campaigns")
    async def create_pulse_campaign(
        company_id: str,
        pulse_data: PulseCreate,
        current_user: dict = Depends(get_current_user)
    ):
        """Cria uma campanha de pulso manual"""
        await require_company_access(company_id, current_user)
        
        # Buscar nome do setor
        sector = await db.nr1_departments.find_one({"id": pulse_data.sector_id})
        sector_name = sector.get("name") if sector else None
        
        pulse = PulseCampaign(
            company_id=company_id,
            sector_id=pulse_data.sector_id,
            sector_name=sector_name,
            trigger_source=PulseTriggerSource.MANUAL,
            scheduled_for=pulse_data.scheduled_for,
            linked_meeting_id=pulse_data.linked_meeting_id,
            created_by=current_user.get("email")
        )
        
        pulse_dict = pulse.model_dump()
        await db.pulse_campaigns.insert_one(pulse_dict.copy())
        
        return {"message": "Campanha de pulso criada", "pulse": pulse_dict}
    
    @router.get("/company/{company_id}/campaigns/{pulse_id}")
    async def get_pulse_campaign(
        company_id: str,
        pulse_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Obtém detalhes de uma campanha de pulso"""
        await require_company_access(company_id, current_user)
        
        pulse = await db.pulse_campaigns.find_one(
            {"id": pulse_id, "company_id": company_id},
            {"_id": 0}
        )
        
        if not pulse:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        return pulse
    
    @router.post("/company/{company_id}/campaigns/{pulse_id}/send")
    async def send_pulse_campaign(
        company_id: str,
        pulse_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Envia/dispara uma campanha de pulso"""
        await require_company_access(company_id, current_user)
        
        pulse = await db.pulse_campaigns.find_one(
            {"id": pulse_id, "company_id": company_id}
        )
        
        if not pulse:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        if pulse.get("status") != PulseStatus.SCHEDULED.value:
            raise HTTPException(status_code=400, detail="Campanha já foi enviada ou concluída")
        
        # Atualizar status
        await db.pulse_campaigns.update_one(
            {"id": pulse_id},
            {
                "$set": {
                    "status": PulseStatus.SENT.value,
                    "sent_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        # TODO: Integrar com o sistema de campanhas NR-1 real
        # Por enquanto, mockar o envio
        print(f"[MOCK PULSE] Campanha de pulso enviada")
        print(f"  - ID: {pulse_id}")
        print(f"  - Setor: {pulse.get('sector_name')}")
        
        return {"message": "Campanha de pulso enviada"}
    
    @router.post("/company/{company_id}/campaigns/{pulse_id}/complete")
    async def complete_pulse_campaign(
        company_id: str,
        pulse_id: str,
        result_data: dict,
        background_tasks: BackgroundTasks,
        current_user: dict = Depends(get_current_user)
    ):
        """Marca campanha como concluída com resultado"""
        await require_company_access(company_id, current_user)
        
        pulse = await db.pulse_campaigns.find_one(
            {"id": pulse_id, "company_id": company_id}
        )
        
        if not pulse:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        result_risk_level = result_data.get("risk_level", "medium")
        
        await db.pulse_campaigns.update_one(
            {"id": pulse_id},
            {
                "$set": {
                    "status": PulseStatus.COMPLETED.value,
                    "result_risk_level": result_risk_level,
                    "result_score": result_data.get("score"),
                    "responses_count": result_data.get("responses_count"),
                    "completed_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        # Se risco continuar alto, criar reunião automaticamente
        if result_risk_level == RiskLevel.HIGH.value:
            background_tasks.add_task(
                create_auto_meeting_for_high_risk,
                db, company_id, pulse.get("sector_id"), pulse.get("sector_name"), pulse_id
            )
        
        return {"message": "Campanha concluída", "result_risk_level": result_risk_level}
    
    @router.delete("/company/{company_id}/campaigns/{pulse_id}")
    async def cancel_pulse_campaign(
        company_id: str,
        pulse_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Cancela uma campanha de pulso"""
        await require_company_access(company_id, current_user)
        
        result = await db.pulse_campaigns.update_one(
            {"id": pulse_id, "company_id": company_id, "status": PulseStatus.SCHEDULED.value},
            {
                "$set": {
                    "status": "canceled",
                    "canceled_at": datetime.now(timezone.utc).isoformat(),
                    "canceled_by": current_user.get("email")
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Campanha não encontrada ou não pode ser cancelada")
        
        return {"message": "Campanha cancelada"}
    
    # ============ AUTO RULES ============
    
    @router.post("/company/{company_id}/check-auto-rules")
    async def check_auto_rules(
        company_id: str,
        background_tasks: BackgroundTasks,
        current_user: dict = Depends(get_current_user)
    ):
        """Verifica e aplica regras automáticas para a empresa"""
        await require_company_access(company_id, current_user)
        
        # Buscar configurações
        settings = await db.company_meeting_settings.find_one({"company_id": company_id})
        if not settings:
            settings = CompanyMeetingSettings(company_id=company_id).model_dump()
        
        if not settings.get("enable_auto_meetings", True):
            return {"message": "Regras automáticas desabilitadas", "actions": []}
        
        actions_taken = []
        
        # Buscar setores com risco alto sem reunião agendada
        high_risk_sectors = await get_high_risk_sectors_without_meeting(db, company_id)
        
        for sector in high_risk_sectors:
            # Criar reunião de plano de ação
            meeting = await create_auto_meeting_for_high_risk(
                db, company_id, sector["sector_id"], sector["sector_name"], None
            )
            if meeting:
                actions_taken.append({
                    "type": "meeting_created",
                    "meeting_type": "action_plan",
                    "sector": sector["sector_name"],
                    "meeting_id": meeting.get("id")
                })
        
        # Verificar reuniões ACTION_PLAN concluídas sem pulso agendado
        completed_action_meetings = await get_completed_action_meetings_without_pulse(db, company_id)
        
        for meeting in completed_action_meetings:
            days_after = settings.get("pulse_after_action_plan_days", 15)
            scheduled_for = (datetime.now(timezone.utc) + timedelta(days=days_after)).isoformat()
            
            pulse = PulseCampaign(
                company_id=company_id,
                sector_id=meeting.get("sector_id"),
                sector_name=meeting.get("sector_name"),
                trigger_source=PulseTriggerSource.AUTO,
                scheduled_for=scheduled_for,
                linked_meeting_id=meeting.get("id")
            )
            
            await db.pulse_campaigns.insert_one(pulse.model_dump().copy())
            
            actions_taken.append({
                "type": "pulse_scheduled",
                "sector": meeting.get("sector_name"),
                "scheduled_for": scheduled_for,
                "pulse_id": pulse.id
            })
        
        return {
            "message": f"{len(actions_taken)} ação(ões) automática(s) executada(s)",
            "actions": actions_taken
        }
    
    @router.get("/company/{company_id}/pending-actions")
    async def get_pending_auto_actions(
        company_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Lista ações automáticas pendentes"""
        await require_company_access(company_id, current_user)
        
        pending = []
        
        # Setores com risco alto sem reunião
        high_risk = await get_high_risk_sectors_without_meeting(db, company_id)
        for sector in high_risk:
            pending.append({
                "type": "meeting_needed",
                "meeting_type": "action_plan",
                "sector_id": sector["sector_id"],
                "sector_name": sector["sector_name"],
                "risk_level": sector["risk_level"],
                "reason": "Setor com risco alto requer reunião de plano de ação"
            })
        
        # Reuniões concluídas sem pulso
        completed = await get_completed_action_meetings_without_pulse(db, company_id)
        for meeting in completed:
            pending.append({
                "type": "pulse_needed",
                "meeting_id": meeting["id"],
                "sector_id": meeting.get("sector_id"),
                "sector_name": meeting.get("sector_name"),
                "completed_at": meeting.get("actual_end"),
                "reason": "Reunião de plano de ação concluída - agendar pulso de acompanhamento"
            })
        
        return {"pending_actions": pending, "count": len(pending)}
    
    return router


# ============ HELPER FUNCTIONS ============

async def get_high_risk_sectors_without_meeting(db, company_id: str):
    """Busca setores com risco alto sem reunião de plano de ação agendada"""
    # Buscar última campanha
    campaign = await db.nr1_campaigns.find_one(
        {"company_id": company_id, "status": "completed"},
        sort=[("completed_at", -1)]
    )
    
    if not campaign:
        return []
    
    # Buscar setores com risco alto
    high_risk_results = await db.nr1_sector_results.find({
        "campaign_id": campaign.get("id"),
        "risk_level": "high"
    }, {"_id": 0}).to_list(50)
    
    sectors_needing_meeting = []
    
    for result in high_risk_results:
        sector_id = result.get("sector_id")
        
        # Verificar se já existe reunião ACTION_PLAN agendada/em andamento
        existing_meeting = await db.meetings.find_one({
            "company_id": company_id,
            "sector_id": sector_id,
            "meeting_type": MeetingType.ACTION_PLAN.value,
            "status": {"$in": [
                MeetingStatus.DRAFT.value,
                MeetingStatus.SCHEDULED.value,
                MeetingStatus.IN_PROGRESS.value
            ]}
        })
        
        if not existing_meeting:
            sector = await db.nr1_departments.find_one({"id": sector_id})
            sectors_needing_meeting.append({
                "sector_id": sector_id,
                "sector_name": sector.get("name") if sector else "Setor desconhecido",
                "risk_level": result.get("risk_level"),
                "score": result.get("average_score")
            })
    
    return sectors_needing_meeting


async def get_completed_action_meetings_without_pulse(db, company_id: str):
    """Busca reuniões ACTION_PLAN concluídas sem pulso agendado"""
    # Reuniões concluídas
    completed_meetings = await db.meetings.find({
        "company_id": company_id,
        "meeting_type": MeetingType.ACTION_PLAN.value,
        "status": MeetingStatus.COMPLETED.value
    }, {"_id": 0}).to_list(50)
    
    meetings_needing_pulse = []
    
    for meeting in completed_meetings:
        meeting_id = meeting.get("id")
        
        # Verificar se já existe pulso vinculado
        existing_pulse = await db.pulse_campaigns.find_one({
            "linked_meeting_id": meeting_id
        })
        
        if not existing_pulse:
            meetings_needing_pulse.append(meeting)
    
    return meetings_needing_pulse


async def create_auto_meeting_for_high_risk(db, company_id: str, sector_id: str, sector_name: str, pulse_id: str = None):
    """Cria reunião automática para setor de risco alto"""
    # Buscar configurações
    settings = await db.company_meeting_settings.find_one({"company_id": company_id})
    if not settings:
        settings = CompanyMeetingSettings(company_id=company_id).model_dump()
    
    due_days = settings.get("high_risk_action_plan_meeting_due_days", 7)
    scheduled_start = (datetime.now(timezone.utc) + timedelta(days=due_days)).isoformat()
    
    # Buscar snapshot de risco
    campaign = await db.nr1_campaigns.find_one(
        {"company_id": company_id, "status": "completed"},
        sort=[("completed_at", -1)]
    )
    
    risk_snapshot = None
    if campaign:
        sector_result = await db.nr1_sector_results.find_one({
            "campaign_id": campaign.get("id"),
            "sector_id": sector_id
        })
        if sector_result:
            risk_snapshot = {
                "risk_level": sector_result.get("risk_level"),
                "score": sector_result.get("average_score"),
                "total_responses": sector_result.get("responses_count"),
                "high_risk_factors": sector_result.get("high_risk_factors", []),
                "captured_at": datetime.now(timezone.utc).isoformat()
            }
    
    meeting_type = MeetingType.INCIDENT_ALERT if pulse_id else MeetingType.ACTION_PLAN
    
    meeting = Meeting(
        company_id=company_id,
        sector_id=sector_id,
        sector_name=sector_name,
        meeting_type=meeting_type,
        title=f"Reunião de {MEETING_TYPE_LABELS[meeting_type]['label']} - {sector_name}",
        objective=f"Definir ações para redução de risco psicossocial no setor {sector_name}",
        scheduled_start=scheduled_start,
        status=MeetingStatus.SCHEDULED,
        created_by_user_id="system",
        created_by_name="Sistema Automático",
        convoked_by="system",
        related_risk_snapshot=risk_snapshot
    )
    
    meeting_dict = meeting.model_dump()
    await db.meetings.insert_one(meeting_dict.copy())
    
    # Se veio de um pulso, atualizar referência
    if pulse_id:
        await db.pulse_campaigns.update_one(
            {"id": pulse_id},
            {"$set": {"generated_meeting_id": meeting.id}}
        )
    
    # Notificar RH
    notification = {
        "id": str(uuid.uuid4()),
        "type": "auto_meeting_created",
        "title": f"Reunião Automática Criada - {sector_name}",
        "message": f"Uma reunião de {MEETING_TYPE_LABELS[meeting_type]['label']} foi criada automaticamente devido ao risco alto no setor {sector_name}.",
        "data": {
            "meeting_id": meeting.id,
            "sector_id": sector_id,
            "sector_name": sector_name
        },
        "company_id": company_id,
        "for_role": "rh",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification.copy())
    
    print(f"[AUTO MEETING] Reunião criada automaticamente")
    print(f"  - Tipo: {meeting_type.value}")
    print(f"  - Setor: {sector_name}")
    print(f"  - Data: {scheduled_start}")
    
    return meeting_dict
