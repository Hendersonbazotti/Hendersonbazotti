"""
Digital Signatures Router - NR-1 SOCIAL
Endpoints para assinatura digital de atas
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from datetime import datetime, timezone
import uuid

from models.meeting_models import (
    SignatureStatus, SignatureAudit, MinuteStatus, SignatureRequest
)

router = APIRouter(prefix="/signatures", tags=["Digital Signatures"])


def create_signatures_router(db, get_current_user, require_company_access):
    """Factory function para criar router com dependências injetadas"""
    
    @router.get("/token/{token}")
    async def get_signature_request(token: str):
        """Obtém informações do token de assinatura (público)"""
        token_doc = await db.signature_tokens.find_one(
            {"token": token},
            {"_id": 0}
        )
        
        if not token_doc:
            raise HTTPException(status_code=404, detail="Token inválido ou expirado")
        
        # Verificar expiração
        expires_at = token_doc.get("expires_at")
        if expires_at and datetime.fromisoformat(expires_at.replace("Z", "+00:00")) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Token expirado")
        
        if token_doc.get("used"):
            raise HTTPException(status_code=400, detail="Token já utilizado")
        
        # Buscar ata
        minute = await db.digital_minutes.find_one(
            {"id": token_doc.get("minute_id")},
            {"_id": 0}
        )
        
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        # Buscar participante
        participant = None
        for p in minute.get("participants", []):
            if p.get("id") == token_doc.get("participant_id"):
                participant = p
                break
        
        return {
            "minute_id": minute.get("id"),
            "meeting_title": minute.get("auto_prefilled", {}).get("meeting_title"),
            "meeting_type": minute.get("meeting_type"),
            "meeting_date": minute.get("auto_prefilled", {}).get("date"),
            "sector_name": minute.get("sector_name"),
            "participant": participant,
            "decisions": minute.get("decisions"),
            "next_steps": minute.get("next_steps"),
            "observations": minute.get("observations"),
            "action_plan_items": minute.get("action_plan_items", []),
            "participants_list": [
                {"name": p.get("name"), "role": p.get("role"), "signature_status": p.get("signature_status")}
                for p in minute.get("participants", [])
            ]
        }
    
    @router.post("/token/{token}/sign")
    async def sign_minute(
        token: str,
        request: Request
    ):
        """Assina a ata usando o token (público)"""
        token_doc = await db.signature_tokens.find_one({"token": token})
        
        if not token_doc:
            raise HTTPException(status_code=404, detail="Token inválido")
        
        # Verificar expiração
        expires_at = token_doc.get("expires_at")
        if expires_at and datetime.fromisoformat(expires_at.replace("Z", "+00:00")) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Token expirado")
        
        if token_doc.get("used"):
            raise HTTPException(status_code=400, detail="Token já utilizado")
        
        minute_id = token_doc.get("minute_id")
        participant_id = token_doc.get("participant_id")
        participant_email = token_doc.get("participant_email")
        
        # Obter IP do cliente
        client_ip = request.client.host if request.client else "unknown"
        user_agent = request.headers.get("user-agent", "unknown")
        
        # Criar audit trail
        signature_audit = SignatureAudit(
            ip_address=client_ip,
            signed_at=datetime.now(timezone.utc).isoformat(),
            user_email=participant_email,
            user_agent=user_agent
        )
        
        # Atualizar participante na ata
        result = await db.digital_minutes.update_one(
            {
                "id": minute_id,
                "participants.id": participant_id
            },
            {
                "$set": {
                    "participants.$.signature_status": SignatureStatus.SIGNED.value,
                    "participants.$.signature_audit": signature_audit.model_dump(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Ata ou participante não encontrado")
        
        # Marcar token como usado
        await db.signature_tokens.update_one(
            {"token": token},
            {
                "$set": {
                    "used": True,
                    "used_at": datetime.now(timezone.utc).isoformat(),
                    "used_ip": client_ip
                }
            }
        )
        
        # Verificar se todas as assinaturas obrigatórias foram concluídas
        minute = await db.digital_minutes.find_one({"id": minute_id}, {"_id": 0})
        required_signatures = [
            p for p in minute.get("participants", [])
            if p.get("signature_required")
        ]
        all_signed = all(
            p.get("signature_status") == SignatureStatus.SIGNED.value
            for p in required_signatures
        )
        
        if all_signed:
            await db.digital_minutes.update_one(
                {"id": minute_id},
                {
                    "$set": {
                        "all_required_signatures_completed": True,
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }
                }
            )
        
        # Log de auditoria
        audit_log = {
            "id": str(uuid.uuid4()),
            "type": "signature",
            "action": "minute_signed",
            "minute_id": minute_id,
            "participant_id": participant_id,
            "participant_email": participant_email,
            "ip_address": client_ip,
            "user_agent": user_agent,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await db.audit_logs.insert_one(audit_log.copy())
        
        print(f"[SIGNATURE] Ata assinada digitalmente")
        print(f"  - Ata ID: {minute_id}")
        print(f"  - Participante: {participant_email}")
        print(f"  - IP: {client_ip}")
        print(f"  - Timestamp: {signature_audit.signed_at}")
        
        return {
            "message": "Assinatura registrada com sucesso",
            "all_required_completed": all_signed,
            "signature_audit": signature_audit.model_dump()
        }
    
    @router.post("/token/{token}/decline")
    async def decline_signature(
        token: str,
        reason: str = "",
        request: Request = None
    ):
        """Recusa assinar a ata"""
        token_doc = await db.signature_tokens.find_one({"token": token})
        
        if not token_doc:
            raise HTTPException(status_code=404, detail="Token inválido")
        
        if token_doc.get("used"):
            raise HTTPException(status_code=400, detail="Token já utilizado")
        
        minute_id = token_doc.get("minute_id")
        participant_id = token_doc.get("participant_id")
        participant_email = token_doc.get("participant_email")
        
        client_ip = request.client.host if request and request.client else "unknown"
        
        # Atualizar participante na ata
        result = await db.digital_minutes.update_one(
            {
                "id": minute_id,
                "participants.id": participant_id
            },
            {
                "$set": {
                    "participants.$.signature_status": SignatureStatus.DECLINED.value,
                    "participants.$.decline_reason": reason,
                    "participants.$.declined_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Ata ou participante não encontrado")
        
        # Marcar token como usado
        await db.signature_tokens.update_one(
            {"token": token},
            {
                "$set": {
                    "used": True,
                    "used_at": datetime.now(timezone.utc).isoformat(),
                    "declined": True
                }
            }
        )
        
        # Log de auditoria
        audit_log = {
            "id": str(uuid.uuid4()),
            "type": "signature",
            "action": "signature_declined",
            "minute_id": minute_id,
            "participant_id": participant_id,
            "participant_email": participant_email,
            "reason": reason,
            "ip_address": client_ip,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await db.audit_logs.insert_one(audit_log.copy())
        
        return {"message": "Assinatura recusada"}
    
    @router.get("/minute/{minute_id}/status")
    async def get_signature_status(
        minute_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Obtém status de assinaturas de uma ata"""
        minute = await db.digital_minutes.find_one(
            {"id": minute_id},
            {"_id": 0}
        )
        
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        await require_company_access(minute.get("company_id"), current_user)
        
        participants = minute.get("participants", [])
        
        status_summary = {
            "total": len(participants),
            "required": len([p for p in participants if p.get("signature_required")]),
            "signed": len([p for p in participants if p.get("signature_status") == SignatureStatus.SIGNED.value]),
            "pending": len([p for p in participants if p.get("signature_status") == SignatureStatus.PENDING.value]),
            "declined": len([p for p in participants if p.get("signature_status") == SignatureStatus.DECLINED.value]),
            "all_required_completed": minute.get("all_required_signatures_completed", False)
        }
        
        participants_status = [
            {
                "name": p.get("name"),
                "email": p.get("email"),
                "role": p.get("role"),
                "signature_required": p.get("signature_required"),
                "signature_status": p.get("signature_status"),
                "signature_audit": p.get("signature_audit") if p.get("signature_status") == SignatureStatus.SIGNED.value else None
            }
            for p in participants
        ]
        
        return {
            "minute_id": minute_id,
            "minute_status": minute.get("status"),
            "summary": status_summary,
            "participants": participants_status
        }
    
    @router.get("/minute/{minute_id}/audit-trail")
    async def get_audit_trail(
        minute_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Obtém trilha de auditoria de assinaturas"""
        minute = await db.digital_minutes.find_one(
            {"id": minute_id},
            {"_id": 0}
        )
        
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        await require_company_access(minute.get("company_id"), current_user)
        
        # Buscar logs de auditoria
        audit_logs = await db.audit_logs.find(
            {"minute_id": minute_id, "type": "signature"},
            {"_id": 0}
        ).sort("timestamp", 1).to_list(100)
        
        # Também incluir assinaturas dos participantes
        signatures = []
        for p in minute.get("participants", []):
            if p.get("signature_audit"):
                signatures.append({
                    "participant_name": p.get("name"),
                    "participant_email": p.get("email"),
                    "status": p.get("signature_status"),
                    "audit": p.get("signature_audit")
                })
        
        return {
            "minute_id": minute_id,
            "signatures": signatures,
            "audit_logs": audit_logs
        }
    
    @router.post("/minute/{minute_id}/resend/{participant_id}")
    async def resend_signature_request(
        minute_id: str,
        participant_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Reenvia solicitação de assinatura para um participante"""
        minute = await db.digital_minutes.find_one(
            {"id": minute_id},
            {"_id": 0}
        )
        
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        await require_company_access(minute.get("company_id"), current_user)
        
        # Encontrar participante
        participant = None
        for p in minute.get("participants", []):
            if p.get("id") == participant_id:
                participant = p
                break
        
        if not participant:
            raise HTTPException(status_code=404, detail="Participante não encontrado")
        
        if participant.get("signature_status") == SignatureStatus.SIGNED.value:
            raise HTTPException(status_code=400, detail="Participante já assinou")
        
        # Invalidar tokens anteriores
        await db.signature_tokens.update_many(
            {"minute_id": minute_id, "participant_id": participant_id, "used": False},
            {"$set": {"invalidated": True}}
        )
        
        # Gerar novo token
        from datetime import timedelta
        signature_token = str(uuid.uuid4())
        
        await db.signature_tokens.insert_one({
            "token": signature_token,
            "minute_id": minute_id,
            "participant_id": participant_id,
            "participant_email": participant.get("email"),
            "created_at": datetime.now(timezone.utc).isoformat(),
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "used": False
        })
        
        # Criar notificação
        notification = {
            "id": str(uuid.uuid4()),
            "user_email": participant.get("email"),
            "type": "signature_request",
            "title": "Lembrete: Solicitação de Assinatura de Ata",
            "message": "Você tem uma ata pendente de assinatura. Clique para revisar e assinar.",
            "data": {
                "minute_id": minute_id,
                "signature_token": signature_token
            },
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification.copy())
        
        print(f"[MOCK EMAIL] Lembrete de assinatura reenviado para: {participant.get('email')}")
        
        return {"message": "Solicitação reenviada"}
    
    return router
