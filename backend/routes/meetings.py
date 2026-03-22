"""
Meetings Router - NR-1 SOCIAL
Endpoints para gerenciamento de reuniões
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid

from models.meeting_models import (
    Meeting, MeetingCreate, MeetingUpdate, MeetingType, MeetingStatus,
    Participant, ParticipantAdd, AttendanceStatus, AgendaItem,
    RiskSnapshot, RiskLevel, MEETING_TYPE_LABELS
)

router = APIRouter(prefix="/meetings", tags=["Meetings"])


# ============ HELPER FUNCTIONS ============

def get_meeting_type_info():
    """Retorna informações sobre tipos de reunião"""
    return [
        {
            "value": mt.value,
            "label": MEETING_TYPE_LABELS[mt]["label"],
            "description": MEETING_TYPE_LABELS[mt]["description"],
            "color": MEETING_TYPE_LABELS[mt]["color"]
        }
        for mt in MeetingType
    ]


async def send_meeting_notification(db, meeting: dict, participants: list):
    """Envia notificação de reunião (mockado)"""
    for participant in participants:
        # Criar notificação na plataforma
        notification = {
            "id": str(uuid.uuid4()),
            "user_email": participant.get("email"),
            "type": "meeting_invite",
            "title": f"Convocação: {meeting.get('title')}",
            "message": f"Você foi convidado para a reunião '{meeting.get('title')}' agendada para {meeting.get('scheduled_start')}",
            "data": {
                "meeting_id": meeting.get("id"),
                "meeting_type": meeting.get("meeting_type"),
                "scheduled_start": meeting.get("scheduled_start")
            },
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification.copy())
        
        # Log do email mockado
        print(f"[MOCK EMAIL] Convocação de reunião enviada para: {participant.get('email')}")
        print(f"  - Reunião: {meeting.get('title')}")
        print(f"  - Tipo: {meeting.get('meeting_type')}")
        print(f"  - Data: {meeting.get('scheduled_start')}")
    
    return True


async def get_sector_risk_snapshot(db, company_id: str, sector_id: str) -> Optional[dict]:
    """Obtém snapshot do risco atual do setor"""
    # Buscar última campanha do setor
    campaign = await db.nr1_campaigns.find_one(
        {"company_id": company_id, "status": "completed"},
        sort=[("completed_at", -1)]
    )
    
    if not campaign:
        return None
    
    # Buscar resultados por setor
    results = await db.nr1_sector_results.find_one({
        "campaign_id": campaign.get("id"),
        "sector_id": sector_id
    })
    
    if not results:
        return None
    
    return {
        "risk_level": results.get("risk_level", "low"),
        "score": results.get("average_score"),
        "total_responses": results.get("responses_count"),
        "high_risk_factors": results.get("high_risk_factors", []),
        "captured_at": datetime.now(timezone.utc).isoformat()
    }


def create_meetings_router(db, get_current_user, require_company_access):
    """Factory function para criar router com dependências injetadas"""
    
    @router.get("/types")
    async def get_meeting_types():
        """Lista tipos de reunião disponíveis"""
        return get_meeting_type_info()
    
    @router.get("/company/{company_id}")
    async def list_company_meetings(
        company_id: str,
        meeting_type: Optional[str] = None,
        status: Optional[str] = None,
        sector_id: Optional[str] = None,
        from_date: Optional[str] = None,
        to_date: Optional[str] = None,
        limit: int = 50,
        current_user: dict = Depends(get_current_user)
    ):
        """Lista reuniões de uma empresa com filtros"""
        await require_company_access(company_id, current_user)
        
        query = {"company_id": company_id}
        
        if meeting_type:
            query["meeting_type"] = meeting_type
        if status:
            query["status"] = status
        if sector_id:
            query["sector_id"] = sector_id
        if from_date:
            query["scheduled_start"] = {"$gte": from_date}
        if to_date:
            if "scheduled_start" in query:
                query["scheduled_start"]["$lte"] = to_date
            else:
                query["scheduled_start"] = {"$lte": to_date}
        
        meetings = await db.meetings.find(
            query,
            {"_id": 0}
        ).sort("scheduled_start", -1).limit(limit).to_list(limit)
        
        # Enriquecer com labels
        for m in meetings:
            mt = m.get("meeting_type")
            if mt and mt in [t.value for t in MeetingType]:
                m["meeting_type_label"] = MEETING_TYPE_LABELS[MeetingType(mt)]["label"]
                m["meeting_type_color"] = MEETING_TYPE_LABELS[MeetingType(mt)]["color"]
        
        return meetings
    
    @router.get("/company/{company_id}/stats")
    async def get_meetings_stats(
        company_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Retorna estatísticas de reuniões"""
        await require_company_access(company_id, current_user)
        
        pipeline = [
            {"$match": {"company_id": company_id}},
            {"$group": {
                "_id": "$status",
                "count": {"$sum": 1}
            }}
        ]
        
        status_counts = {}
        async for doc in db.meetings.aggregate(pipeline):
            status_counts[doc["_id"]] = doc["count"]
        
        # Contar por tipo
        type_pipeline = [
            {"$match": {"company_id": company_id}},
            {"$group": {
                "_id": "$meeting_type",
                "count": {"$sum": 1}
            }}
        ]
        
        type_counts = {}
        async for doc in db.meetings.aggregate(type_pipeline):
            type_counts[doc["_id"]] = doc["count"]
        
        # Próximas reuniões
        now = datetime.now(timezone.utc).isoformat()
        upcoming = await db.meetings.count_documents({
            "company_id": company_id,
            "status": {"$in": ["scheduled", "draft"]},
            "scheduled_start": {"$gte": now}
        })
        
        return {
            "total": sum(status_counts.values()),
            "by_status": status_counts,
            "by_type": type_counts,
            "upcoming": upcoming
        }
    
    @router.post("/company/{company_id}")
    async def create_meeting(
        company_id: str,
        meeting_data: MeetingCreate,
        request: Request,
        current_user: dict = Depends(get_current_user)
    ):
        """Cria uma nova reunião"""
        await require_company_access(company_id, current_user)
        
        # Buscar nome do setor se informado
        sector_name = None
        if meeting_data.sector_id:
            sector = await db.nr1_departments.find_one({"id": meeting_data.sector_id})
            sector_name = sector.get("name") if sector else None
        
        # Criar snapshot de risco se tiver setor
        risk_snapshot = None
        if meeting_data.sector_id:
            risk_data = await get_sector_risk_snapshot(db, company_id, meeting_data.sector_id)
            if risk_data:
                risk_snapshot = risk_data
        
        # Processar agenda items
        agenda_items = []
        for item in meeting_data.agenda_items:
            agenda_items.append(AgendaItem(
                title=item.get("title", ""),
                description=item.get("description"),
                duration_minutes=item.get("duration_minutes")
            ).model_dump())
        
        # Processar participantes
        participants = []
        for p in meeting_data.participants:
            participants.append(Participant(
                name=p.get("name", ""),
                email=p.get("email", ""),
                role=p.get("role"),
                cpf=p.get("cpf"),
                signature_required=p.get("signature_required", False)
            ).model_dump())
        
        meeting = Meeting(
            company_id=company_id,
            unit_id=meeting_data.unit_id,
            sector_id=meeting_data.sector_id,
            sector_name=sector_name,
            meeting_type=meeting_data.meeting_type,
            title=meeting_data.title,
            objective=meeting_data.objective,
            agenda_items=agenda_items,
            scheduled_start=meeting_data.scheduled_start,
            scheduled_end=meeting_data.scheduled_end,
            status=MeetingStatus.DRAFT,
            created_by_user_id=current_user.get("id", ""),
            created_by_name=current_user.get("name", current_user.get("email")),
            convoked_by="manual",
            participants=participants,
            related_risk_snapshot=risk_snapshot
        )
        
        meeting_dict = meeting.model_dump()
        await db.meetings.insert_one(meeting_dict.copy())
        
        return {"message": "Reunião criada", "meeting": meeting_dict}
    
    @router.get("/company/{company_id}/{meeting_id}")
    async def get_meeting(
        company_id: str,
        meeting_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Obtém detalhes de uma reunião"""
        await require_company_access(company_id, current_user)
        
        meeting = await db.meetings.find_one(
            {"id": meeting_id, "company_id": company_id},
            {"_id": 0}
        )
        
        if not meeting:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        # Adicionar labels
        mt = meeting.get("meeting_type")
        if mt and mt in [t.value for t in MeetingType]:
            meeting["meeting_type_label"] = MEETING_TYPE_LABELS[MeetingType(mt)]["label"]
            meeting["meeting_type_color"] = MEETING_TYPE_LABELS[MeetingType(mt)]["color"]
        
        return meeting
    
    @router.put("/company/{company_id}/{meeting_id}")
    async def update_meeting(
        company_id: str,
        meeting_id: str,
        meeting_data: MeetingUpdate,
        current_user: dict = Depends(get_current_user)
    ):
        """Atualiza uma reunião"""
        await require_company_access(company_id, current_user)
        
        update_data = {k: v for k, v in meeting_data.model_dump().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        # Processar agenda items se fornecidos
        if "agenda_items" in update_data and update_data["agenda_items"]:
            processed_items = []
            for item in update_data["agenda_items"]:
                if isinstance(item, dict):
                    processed_items.append(AgendaItem(
                        id=item.get("id", str(uuid.uuid4())),
                        title=item.get("title", ""),
                        description=item.get("description"),
                        duration_minutes=item.get("duration_minutes"),
                        completed=item.get("completed", False)
                    ).model_dump())
            update_data["agenda_items"] = processed_items
        
        result = await db.meetings.update_one(
            {"id": meeting_id, "company_id": company_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        return {"message": "Reunião atualizada"}
    
    @router.delete("/company/{company_id}/{meeting_id}")
    async def delete_meeting(
        company_id: str,
        meeting_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Remove uma reunião (soft delete)"""
        await require_company_access(company_id, current_user)
        
        result = await db.meetings.update_one(
            {"id": meeting_id, "company_id": company_id},
            {"$set": {
                "status": MeetingStatus.CANCELED.value,
                "canceled_at": datetime.now(timezone.utc).isoformat(),
                "canceled_by": current_user.get("email")
            }}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        return {"message": "Reunião cancelada"}
    
    @router.post("/company/{company_id}/{meeting_id}/participants")
    async def add_participant(
        company_id: str,
        meeting_id: str,
        participant_data: ParticipantAdd,
        current_user: dict = Depends(get_current_user)
    ):
        """Adiciona participante à reunião"""
        await require_company_access(company_id, current_user)
        
        participant = Participant(
            name=participant_data.name,
            email=participant_data.email,
            role=participant_data.role,
            cpf=participant_data.cpf,
            signature_required=participant_data.signature_required
        )
        
        result = await db.meetings.update_one(
            {"id": meeting_id, "company_id": company_id},
            {
                "$push": {"participants": participant.model_dump()},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        return {"message": "Participante adicionado", "participant": participant.model_dump()}
    
    @router.delete("/company/{company_id}/{meeting_id}/participants/{participant_id}")
    async def remove_participant(
        company_id: str,
        meeting_id: str,
        participant_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Remove participante da reunião"""
        await require_company_access(company_id, current_user)
        
        result = await db.meetings.update_one(
            {"id": meeting_id, "company_id": company_id},
            {
                "$pull": {"participants": {"id": participant_id}},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        return {"message": "Participante removido"}
    
    @router.put("/company/{company_id}/{meeting_id}/participants/{participant_id}/attendance")
    async def update_participant_attendance(
        company_id: str,
        meeting_id: str,
        participant_id: str,
        attendance_status: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Atualiza status de presença do participante"""
        await require_company_access(company_id, current_user)
        
        if attendance_status not in [s.value for s in AttendanceStatus]:
            raise HTTPException(status_code=400, detail="Status inválido")
        
        result = await db.meetings.update_one(
            {
                "id": meeting_id,
                "company_id": company_id,
                "participants.id": participant_id
            },
            {
                "$set": {
                    "participants.$.attendance_status": attendance_status,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião ou participante não encontrado")
        
        return {"message": "Presença atualizada"}
    
    @router.post("/company/{company_id}/{meeting_id}/send-invites")
    async def send_meeting_invites(
        company_id: str,
        meeting_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Envia convites para todos os participantes"""
        await require_company_access(company_id, current_user)
        
        meeting = await db.meetings.find_one(
            {"id": meeting_id, "company_id": company_id},
            {"_id": 0}
        )
        
        if not meeting:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        participants = meeting.get("participants", [])
        if not participants:
            raise HTTPException(status_code=400, detail="Nenhum participante cadastrado")
        
        # Enviar notificações
        await send_meeting_notification(db, meeting, participants)
        
        # Atualizar status
        await db.meetings.update_one(
            {"id": meeting_id},
            {
                "$set": {
                    "notification_sent": True,
                    "status": MeetingStatus.SCHEDULED.value,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {
            "message": f"Convites enviados para {len(participants)} participante(s)",
            "participants_notified": len(participants)
        }
    
    @router.post("/company/{company_id}/{meeting_id}/start")
    async def start_meeting(
        company_id: str,
        meeting_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Inicia uma reunião"""
        await require_company_access(company_id, current_user)
        
        result = await db.meetings.update_one(
            {"id": meeting_id, "company_id": company_id},
            {
                "$set": {
                    "status": MeetingStatus.IN_PROGRESS.value,
                    "actual_start": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        return {"message": "Reunião iniciada"}
    
    @router.post("/company/{company_id}/{meeting_id}/complete")
    async def complete_meeting(
        company_id: str,
        meeting_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Finaliza uma reunião"""
        await require_company_access(company_id, current_user)
        
        result = await db.meetings.update_one(
            {"id": meeting_id, "company_id": company_id},
            {
                "$set": {
                    "status": MeetingStatus.COMPLETED.value,
                    "actual_end": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        return {"message": "Reunião finalizada"}
    
    return router
