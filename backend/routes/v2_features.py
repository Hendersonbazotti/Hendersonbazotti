"""
Router de V2 Features - Painel de Risco e Filtros Avançados
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import io
import logging

router = APIRouter(prefix="/api/v2", tags=["V2 Features"])
security = HTTPBearer()
logger = logging.getLogger(__name__)

# Dependencies container
class Dependencies:
    db = None
    get_current_user = None
    require_company_access = None

deps = Dependencies()

def set_dependencies(database, get_user_func, require_access_func):
    """Set database and auth dependencies"""
    deps.db = database
    deps.get_current_user = get_user_func
    deps.require_company_access = require_access_func

# Wrapper for dependency injection
async def get_current_user_wrapper(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper for get_current_user that uses injected dependency"""
    return await deps.get_current_user(credentials)

async def _get_user(credentials):
    return await deps.get_current_user(credentials)

async def _require_access(company_id, user):
    return await deps.require_company_access(company_id, user)

# SLA Config for complaints
SLA_CONFIG = {
    "urgente": {
        "first_contact_hours": 4,
        "resolution_days": 3,
        "priority": 1
    },
    "alta": {
        "first_contact_hours": 12,
        "resolution_days": 7,
        "priority": 2
    },
    "media": {
        "first_contact_hours": 24,
        "resolution_days": 15,
        "priority": 3
    },
    "baixa": {
        "first_contact_hours": 48,
        "resolution_days": 30,
        "priority": 4
    }
}


@router.get("/risk/sectors/{tenant_id}")
async def get_risk_sectors_dashboard(
    tenant_id: str,
    period: str = "30",
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get risk dashboard by sector with trends"""
    try:
        # Get all departments for tenant
        departments = await deps.db.departments.find({"tenant_id": tenant_id}).to_list(1000)
        
        # Get latest campaigns with responses
        campaigns = await deps.db.survey_campaigns.find({
            "tenant_id": tenant_id,
            "campaign_type": {"$in": ["baseline", "pulse"]}
        }).sort("created_at", -1).to_list(100)
        
        sectors_data = []
        
        for dept in departments:
            dept_id = str(dept["_id"])
            dept_name = dept.get("name", "Sem nome")
            
            # Get responses for this department
            dept_responses = await deps.db.survey_responses.find({
                "tenant_id": tenant_id,
                "department_id": dept_id
            }).sort("completed_at", -1).to_list(500)
            
            if not dept_responses:
                continue
            
            # Calculate current score (average of latest responses)
            recent_responses = dept_responses[:50]  # Last 50 responses
            scores = [r.get("score", 50) for r in recent_responses if r.get("score")]
            current_score = sum(scores) / len(scores) if scores else 50
            
            # Determine risk level
            if current_score >= 71:
                risk_level = "high"
            elif current_score >= 41:
                risk_level = "medium"
            else:
                risk_level = "low"
            
            # Calculate trends
            now = datetime.now(timezone.utc)
            
            def get_trend(days):
                cutoff = now - timedelta(days=days)
                old_responses = [r for r in dept_responses if r.get("completed_at") and r["completed_at"] < cutoff]
                if not old_responses:
                    return 0
                old_scores = [r.get("score", 50) for r in old_responses[:30] if r.get("score")]
                old_avg = sum(old_scores) / len(old_scores) if old_scores else current_score
                return round(current_score - old_avg, 1)
            
            trend_30d = get_trend(30)
            trend_60d = get_trend(60)
            trend_90d = get_trend(90)
            
            # Count high risk individuals
            high_risk_count = len([r for r in recent_responses if r.get("score", 0) >= 71])
            
            # Get top risk factors from responses
            factors = []
            for r in recent_responses[:20]:
                if r.get("category_scores"):
                    for cat, score in r["category_scores"].items():
                        if score >= 70:
                            if cat not in factors:
                                factors.append(cat)
            
            # Get employee count
            employee_count = await deps.db.colaboradores.count_documents({
                "tenant_id": tenant_id,
                "department_id": dept_id
            })
            
            # Get last evaluation date
            last_eval = recent_responses[0].get("completed_at") if recent_responses else None
            
            sectors_data.append({
                "id": dept_id,
                "name": dept_name,
                "employees": employee_count or len(set([r.get("colaborador_id") for r in dept_responses if r.get("colaborador_id")])),
                "current_score": round(current_score, 1),
                "risk_level": risk_level,
                "trend_30d": trend_30d,
                "trend_60d": trend_60d,
                "trend_90d": trend_90d,
                "last_evaluation": last_eval.isoformat() if last_eval else None,
                "high_risk_count": high_risk_count,
                "factors": factors[:3],
                "total_responses": len(dept_responses)
            })
        
        # Sort by risk level (high first) then by score
        risk_order = {"high": 0, "medium": 1, "low": 2}
        sectors_data.sort(key=lambda x: (risk_order.get(x["risk_level"], 3), -x["current_score"]))
        
        # Calculate totals
        total_employees = sum(s["employees"] for s in sectors_data)
        total_high_risk = sum(s["high_risk_count"] for s in sectors_data)
        avg_score = sum(s["current_score"] for s in sectors_data) / len(sectors_data) if sectors_data else 0
        
        return {
            "status": "success",
            "tenant_id": tenant_id,
            "period": period,
            "summary": {
                "total_sectors": len(sectors_data),
                "total_employees": total_employees,
                "total_high_risk": total_high_risk,
                "avg_score": round(avg_score, 1),
                "sectors_by_risk": {
                    "high": len([s for s in sectors_data if s["risk_level"] == "high"]),
                    "medium": len([s for s in sectors_data if s["risk_level"] == "medium"]),
                    "low": len([s for s in sectors_data if s["risk_level"] == "low"])
                }
            },
            "sectors": sectors_data,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting risk sectors dashboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/risk/sector/{sector_id}/history")
async def get_sector_risk_history(
    sector_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get historical risk data for a specific sector"""
    try:
        # Get department info
        dept = await deps.db.departments.find_one({"_id": ObjectId(sector_id)})
        if not dept:
            raise HTTPException(status_code=404, detail="Setor não encontrado")
        
        tenant_id = dept.get("tenant_id")
        
        # Get all responses for this department
        responses = await deps.db.survey_responses.find({
            "tenant_id": tenant_id,
            "department_id": sector_id
        }).sort("completed_at", -1).to_list(1000)
        
        # Group by month
        monthly_data = {}
        for r in responses:
            if not r.get("completed_at"):
                continue
            month_key = r["completed_at"].strftime("%Y-%m")
            if month_key not in monthly_data:
                monthly_data[month_key] = []
            monthly_data[month_key].append(r.get("score", 50))
        
        history = []
        for month, scores in sorted(monthly_data.items()):
            avg_score = sum(scores) / len(scores) if scores else 0
            risk_level = "high" if avg_score >= 71 else "medium" if avg_score >= 41 else "low"
            history.append({
                "month": month,
                "avg_score": round(avg_score, 1),
                "risk_level": risk_level,
                "response_count": len(scores)
            })
        
        return {
            "status": "success",
            "sector_id": sector_id,
            "sector_name": dept.get("name"),
            "history": history[-12:],  # Last 12 months
            "total_responses": len(responses)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting sector history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/comparative/{campaign_id}")
async def get_comparative_report(
    campaign_id: str,
    group_by: str = "sector",
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get comparative report grouped by sector, shift, unit, or role"""
    try:
        # Get campaign
        campaign = await deps.db.survey_campaigns.find_one({"_id": ObjectId(campaign_id)})
        if not campaign:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        tenant_id = campaign.get("tenant_id")
        
        # Get all responses for this campaign
        responses = await deps.db.survey_responses.find({
            "campaign_id": campaign_id
        }).to_list(10000)
        
        if not responses:
            return {
                "status": "success",
                "campaign_id": campaign_id,
                "group_by": group_by,
                "data": [],
                "total_responses": 0
            }
        
        # Determine grouping field
        group_field_map = {
            "sector": "department_id",
            "shift": "shift_id",
            "unit": "unit_id",
            "role": "role_id"
        }
        group_field = group_field_map.get(group_by, "department_id")
        
        # Group responses
        grouped = {}
        for r in responses:
            group_id = r.get(group_field, "unknown")
            if group_id not in grouped:
                grouped[group_id] = []
            grouped[group_id].append(r)
        
        # Get group names
        name_collection_map = {
            "sector": "departments",
            "shift": "shifts",
            "unit": "units",
            "role": "roles"
        }
        collection_name = name_collection_map.get(group_by, "departments")
        
        # Calculate stats for each group
        comparative_data = []
        for group_id, group_responses in grouped.items():
            scores = [r.get("score", 50) for r in group_responses if r.get("score")]
            avg_score = sum(scores) / len(scores) if scores else 50
            
            # Get group name
            group_name = "Não especificado"
            if group_id and group_id != "unknown":
                try:
                    group_doc = await db[collection_name].find_one({"_id": ObjectId(group_id)})
                    if group_doc:
                        group_name = group_doc.get("name", "Sem nome")
                except:
                    pass
            
            # Calculate risk distribution
            high_risk = len([s for s in scores if s >= 71])
            medium_risk = len([s for s in scores if 41 <= s < 71])
            low_risk = len([s for s in scores if s < 41])
            
            risk_level = "high" if avg_score >= 71 else "medium" if avg_score >= 41 else "low"
            
            comparative_data.append({
                "group_id": group_id,
                "group_name": group_name,
                "avg_score": round(avg_score, 1),
                "risk_level": risk_level,
                "total_responses": len(group_responses),
                "risk_distribution": {
                    "high": high_risk,
                    "medium": medium_risk,
                    "low": low_risk
                }
            })
        
        # Sort by score descending
        comparative_data.sort(key=lambda x: x["avg_score"], reverse=True)
        
        # Add ranking
        for i, item in enumerate(comparative_data, 1):
            item["rank"] = i
        
        return {
            "status": "success",
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "group_by": group_by,
            "data": comparative_data,
            "total_responses": len(responses),
            "total_groups": len(comparative_data),
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting comparative report: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/filters/{tenant_id}")
async def get_available_filters(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get available filter options for a tenant"""
    try:
        # Get all filter options
        departments = await deps.db.departments.find({"tenant_id": tenant_id}).to_list(100)
        shifts = await deps.db.shifts.find({"tenant_id": tenant_id}).to_list(100)
        units = await deps.db.units.find({"tenant_id": tenant_id}).to_list(100)
        roles = await deps.db.roles.find({"tenant_id": tenant_id}).to_list(100)
        
        return {
            "status": "success",
            "tenant_id": tenant_id,
            "filters": {
                "sectors": [{"id": str(d["_id"]), "name": d.get("name")} for d in departments],
                "shifts": [{"id": str(s["_id"]), "name": s.get("name")} for s in shifts],
                "units": [{"id": str(u["_id"]), "name": u.get("name")} for u in units],
                "roles": [{"id": str(r["_id"]), "name": r.get("name")} for r in roles]
            }
        }
    except Exception as e:
        logger.error(f"Error getting filters: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - CHECKLISTS
# =============================================================================

# Checklist Templates System
CHECKLIST_TEMPLATES = {
    "industria": {
        "name": "Indústria",
        "description": "Checklist focado em EPIs, turnos, ruído e calor",
        "icon": "🏭",
        "sections": [
            {
                "id": "epis",
                "title": "EPIs e Segurança",
                "items": [
                    {"id": "epi1", "text": "Verificação de EPIs fornecidos", "required": True},
                    {"id": "epi2", "text": "Treinamento de uso de EPIs", "required": True},
                    {"id": "epi3", "text": "Manutenção de equipamentos de segurança", "required": False}
                ]
            },
            {
                "id": "turnos",
                "title": "Gestão de Turnos",
                "items": [
                    {"id": "turno1", "text": "Escalas de trabalho publicadas", "required": True},
                    {"id": "turno2", "text": "Intervalos respeitados", "required": True},
                    {"id": "turno3", "text": "Horas extras controladas", "required": True}
                ]
            },
            {
                "id": "ambiente",
                "title": "Ambiente de Trabalho",
                "items": [
                    {"id": "amb1", "text": "Medição de ruído realizada", "required": True},
                    {"id": "amb2", "text": "Controle de temperatura", "required": True},
                    {"id": "amb3", "text": "Iluminação adequada", "required": False}
                ]
            }
        ]
    },
    "call_center": {
        "name": "Call Center",
        "description": "Checklist focado em metas, pausas e ergonomia",
        "icon": "📞",
        "sections": [
            {
                "id": "metas",
                "title": "Gestão de Metas",
                "items": [
                    {"id": "meta1", "text": "Metas realistas definidas", "required": True},
                    {"id": "meta2", "text": "Feedback regular aos operadores", "required": True},
                    {"id": "meta3", "text": "Reconhecimento de desempenho", "required": False}
                ]
            },
            {
                "id": "pausas",
                "title": "Pausas e Descanso",
                "items": [
                    {"id": "pausa1", "text": "Pausas obrigatórias cumpridas", "required": True},
                    {"id": "pausa2", "text": "Sala de descanso disponível", "required": True},
                    {"id": "pausa3", "text": "Flexibilidade em situações críticas", "required": False}
                ]
            },
            {
                "id": "ergonomia",
                "title": "Ergonomia",
                "items": [
                    {"id": "ergo1", "text": "Mobiliário adequado", "required": True},
                    {"id": "ergo2", "text": "Headsets de qualidade", "required": True},
                    {"id": "ergo3", "text": "Ginástica laboral oferecida", "required": False}
                ]
            }
        ]
    },
    "hospital": {
        "name": "Hospital",
        "description": "Checklist focado em plantões, estresse e carga emocional",
        "icon": "🏥",
        "sections": [
            {
                "id": "plantoes",
                "title": "Gestão de Plantões",
                "items": [
                    {"id": "plant1", "text": "Escalas publicadas com antecedência", "required": True},
                    {"id": "plant2", "text": "Tempo de descanso entre plantões", "required": True},
                    {"id": "plant3", "text": "Equipe de cobertura disponível", "required": True}
                ]
            },
            {
                "id": "estresse",
                "title": "Gestão de Estresse",
                "items": [
                    {"id": "stress1", "text": "Apoio psicológico disponível", "required": True},
                    {"id": "stress2", "text": "Protocolos de debriefing", "required": True},
                    {"id": "stress3", "text": "Ambiente de descompressão", "required": False}
                ]
            }
        ]
    },
    "escritorio": {
        "name": "Escritório",
        "description": "Checklist focado em ergonomia e carga cognitiva",
        "icon": "🏢",
        "sections": [
            {
                "id": "ergonomia",
                "title": "Ergonomia",
                "items": [
                    {"id": "ergo1", "text": "Cadeiras ergonômicas", "required": True},
                    {"id": "ergo2", "text": "Monitores em altura adequada", "required": True},
                    {"id": "ergo3", "text": "Iluminação adequada", "required": True}
                ]
            },
            {
                "id": "cognitiva",
                "title": "Carga Cognitiva",
                "items": [
                    {"id": "cog1", "text": "Reuniões com pauta definida", "required": False},
                    {"id": "cog2", "text": "Horários de foco respeitados", "required": False},
                    {"id": "cog3", "text": "Workload distribuído", "required": True}
                ]
            }
        ]
    }
}


class ChecklistCreate(BaseModel):
    template_id: str
    name: Optional[str] = None


class ChecklistItemUpdate(BaseModel):
    completed: bool
    notes: Optional[str] = None
    evidence_url: Optional[str] = None


@router.get("/checklists/templates")
async def get_checklist_templates(current_user: dict = Depends(get_current_user_wrapper)):
    """Get all available checklist templates"""
    templates = []
    for template_id, template in CHECKLIST_TEMPLATES.items():
        total_items = sum(len(section["items"]) for section in template["sections"])
        templates.append({
            "id": template_id,
            "name": template["name"],
            "description": template["description"],
            "icon": template["icon"],
            "total_items": total_items,
            "sections_count": len(template["sections"])
        })
    return {"status": "success", "templates": templates}


@router.get("/checklists/{tenant_id}")
async def get_company_checklists(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get all checklists for a company"""
    try:
        checklists = await deps.db.company_checklists.find({"tenant_id": tenant_id}).to_list(100)
        
        result = []
        for checklist in checklists:
            items = checklist.get("items", [])
            completed = len([i for i in items if i.get("completed")])
            total = len(items)
            
            result.append({
                "id": str(checklist["_id"]),
                "name": checklist.get("name"),
                "template_id": checklist.get("template_id"),
                "progress": {
                    "total": total,
                    "completed": completed,
                    "percentage": round(completed / total * 100) if total > 0 else 0
                },
                "status": "completed" if completed == total and total > 0 else "in_progress",
                "created_at": checklist.get("created_at"),
                "updated_at": checklist.get("updated_at")
            })
        
        return {"status": "success", "checklists": result}
    except Exception as e:
        logger.error(f"Error getting checklists: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/checklists")
async def create_checklist(
    data: ChecklistCreate,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Create a new checklist from template"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        template = CHECKLIST_TEMPLATES.get(data.template_id)
        if not template:
            raise HTTPException(status_code=404, detail="Template não encontrado")
        
        # Build items from template
        items = []
        for section in template["sections"]:
            for item in section["items"]:
                items.append({
                    "id": item["id"],
                    "section_id": section["id"],
                    "section_title": section["title"],
                    "text": item["text"],
                    "required": item.get("required", False),
                    "completed": False,
                    "completed_at": None,
                    "completed_by": None,
                    "evidence_url": None,
                    "notes": None
                })
        
        checklist_doc = {
            "tenant_id": tenant_id,
            "template_id": data.template_id,
            "name": data.name or template["name"],
            "items": items,
            "status": "in_progress",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
            "created_by": current_user.get("id")
        }
        
        result = await deps.db.company_checklists.insert_one(checklist_doc)
        
        return {
            "status": "success",
            "message": "Checklist criado com sucesso",
            "checklist_id": str(result.inserted_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating checklist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/checklists/detail/{checklist_id}")
async def get_checklist_detail(
    checklist_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get checklist detail with all items"""
    try:
        checklist = await deps.db.company_checklists.find_one({"_id": ObjectId(checklist_id)})
        if not checklist:
            raise HTTPException(status_code=404, detail="Checklist não encontrado")
        
        items = checklist.get("items", [])
        completed = len([i for i in items if i.get("completed")])
        total = len(items)
        
        # Group items by section
        sections = {}
        for item in items:
            section_id = item.get("section_id", "other")
            if section_id not in sections:
                sections[section_id] = {
                    "id": section_id,
                    "title": item.get("section_title", "Outros"),
                    "items": []
                }
            sections[section_id]["items"].append(item)
        
        return {
            "status": "success",
            "checklist": {
                "id": str(checklist["_id"]),
                "name": checklist.get("name"),
                "template_id": checklist.get("template_id"),
                "sections": list(sections.values()),
                "progress": {
                    "total": total,
                    "completed": completed,
                    "percentage": round(completed / total * 100) if total > 0 else 0
                },
                "status": "completed" if completed == total and total > 0 else "in_progress",
                "created_at": checklist.get("created_at"),
                "updated_at": checklist.get("updated_at")
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting checklist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/checklists/{checklist_id}/item/{item_id}")
async def update_checklist_item(
    checklist_id: str,
    item_id: str,
    data: ChecklistItemUpdate,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Update a checklist item"""
    try:
        checklist = await deps.db.company_checklists.find_one({"_id": ObjectId(checklist_id)})
        if not checklist:
            raise HTTPException(status_code=404, detail="Checklist não encontrado")
        
        items = checklist.get("items", [])
        updated = False
        
        for item in items:
            if item.get("id") == item_id:
                item["completed"] = data.completed
                item["completed_at"] = datetime.now(timezone.utc) if data.completed else None
                item["completed_by"] = current_user.get("name") if data.completed else None
                if data.notes:
                    item["notes"] = data.notes
                if data.evidence_url:
                    item["evidence_url"] = data.evidence_url
                updated = True
                break
        
        if not updated:
            raise HTTPException(status_code=404, detail="Item não encontrado")
        
        # Check if all items completed
        completed_count = len([i for i in items if i.get("completed")])
        status = "completed" if completed_count == len(items) else "in_progress"
        
        await deps.db.company_checklists.update_one(
            {"_id": ObjectId(checklist_id)},
            {
                "$set": {
                    "items": items,
                    "status": status,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )
        
        return {
            "status": "success",
            "message": "Item atualizado com sucesso",
            "item_completed": data.completed,
            "checklist_status": status
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating checklist item: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - COMMUNICATION LOG
# =============================================================================

class CommunicationSend(BaseModel):
    type: str = "email"  # email, sms, push, portal
    subject: str
    body: str
    recipient_ids: List[str] = []
    campaign_id: Optional[str] = None


@router.get("/communications/{tenant_id}")
async def get_communications_log(
    tenant_id: str,
    type_filter: Optional[str] = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get communication log for a tenant"""
    try:
        query = {"tenant_id": tenant_id}
        if type_filter:
            query["type"] = type_filter
        
        communications = await deps.db.communication_log.find(query).sort("created_at", -1).limit(limit).to_list(limit)
        
        result = []
        for comm in communications:
            recipients = comm.get("recipients", [])
            read_confirmations = comm.get("read_confirmations", [])
            
            result.append({
                "id": str(comm["_id"]),
                "type": comm.get("type"),
                "subject": comm.get("content", {}).get("subject"),
                "sent_at": comm.get("delivery", {}).get("sent_at"),
                "sent_by": comm.get("delivery", {}).get("sent_by"),
                "status": comm.get("delivery", {}).get("status"),
                "recipients_count": len(recipients),
                "read_count": len(read_confirmations),
                "campaign_id": comm.get("campaign_id")
            })
        
        return {
            "status": "success",
            "communications": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting communications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/communications/send")
async def send_communication(
    data: CommunicationSend,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Send a new communication and log it"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        # Get recipients
        recipients = []
        for rid in data.recipient_ids:
            try:
                colab = await deps.db.colaboradores.find_one({"_id": ObjectId(rid)})
                if colab:
                    recipients.append({
                        "id": str(colab["_id"]),
                        "name": colab.get("name"),
                        "email": colab.get("email"),
                        "phone": colab.get("phone")
                    })
            except:
                pass
        
        comm_doc = {
            "tenant_id": tenant_id,
            "type": data.type,
            "campaign_id": data.campaign_id,
            "content": {
                "subject": data.subject,
                "body": data.body
            },
            "recipients": recipients,
            "delivery": {
                "sent_at": datetime.now(timezone.utc),
                "sent_by": current_user.get("name"),
                "status": "sent"
            },
            "read_confirmations": [],
            "created_at": datetime.now(timezone.utc)
        }
        
        result = await deps.db.communication_log.insert_one(comm_doc)
        
        # TODO: Actually send email/SMS via integration
        # For now, just log it
        
        return {
            "status": "success",
            "message": f"Comunicação enviada para {len(recipients)} destinatários",
            "communication_id": str(result.inserted_id)
        }
    except Exception as e:
        logger.error(f"Error sending communication: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/communications/{comm_id}/confirmations")
async def get_read_confirmations(
    comm_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get read confirmations for a communication"""
    try:
        comm = await deps.db.communication_log.find_one({"_id": ObjectId(comm_id)})
        if not comm:
            raise HTTPException(status_code=404, detail="Comunicação não encontrada")
        
        return {
            "status": "success",
            "recipients": comm.get("recipients", []),
            "confirmations": comm.get("read_confirmations", []),
            "total_recipients": len(comm.get("recipients", [])),
            "total_read": len(comm.get("read_confirmations", []))
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting confirmations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - COMPLAINTS SLA
# =============================================================================

SLA_CONFIG = {
    "alta": {"first_response_hours": 4, "resolution_days": 5},
    "media": {"first_response_hours": 24, "resolution_days": 15},
    "baixa": {"first_response_hours": 48, "resolution_days": 30}
}


@router.get("/complaints/sla-report/{tenant_id}")
async def get_sla_report(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get SLA compliance report for complaints"""
    try:
        complaints = await deps.db.complaints.find({"tenant_id": tenant_id}).to_list(1000)
        
        now = datetime.now(timezone.utc)
        
        stats = {
            "total": len(complaints),
            "on_time": 0,
            "warning": 0,
            "breached": 0,
            "by_urgency": {
                "alta": {"total": 0, "on_time": 0, "breached": 0},
                "media": {"total": 0, "on_time": 0, "breached": 0},
                "baixa": {"total": 0, "on_time": 0, "breached": 0}
            },
            "avg_resolution_time_hours": 0
        }
        
        resolution_times = []
        
        for complaint in complaints:
            urgency = complaint.get("urgency", "media").lower()
            if urgency not in stats["by_urgency"]:
                urgency = "media"
            
            stats["by_urgency"][urgency]["total"] += 1
            
            # Check SLA status
            created_at = complaint.get("created_at")
            status = complaint.get("status", "recebida")
            
            if created_at:
                # Ensure created_at is timezone aware
                if created_at.tzinfo is None:
                    created_at = created_at.replace(tzinfo=timezone.utc)
                
                sla_config = SLA_CONFIG.get(urgency, SLA_CONFIG["media"])
                first_response_deadline = created_at + timedelta(hours=sla_config["first_response_hours"])
                resolution_deadline = created_at + timedelta(days=sla_config["resolution_days"])
                
                # Check if resolved
                if status in ["concluida", "arquivada"]:
                    resolved_at = complaint.get("updated_at") or now
                    # Ensure resolved_at is timezone aware
                    if resolved_at.tzinfo is None:
                        resolved_at = resolved_at.replace(tzinfo=timezone.utc)
                    resolution_time = (resolved_at - created_at).total_seconds() / 3600
                    resolution_times.append(resolution_time)
                    
                    if resolved_at <= resolution_deadline:
                        stats["on_time"] += 1
                        stats["by_urgency"][urgency]["on_time"] += 1
                    else:
                        stats["breached"] += 1
                        stats["by_urgency"][urgency]["breached"] += 1
                else:
                    # Still open
                    if now > resolution_deadline:
                        stats["breached"] += 1
                        stats["by_urgency"][urgency]["breached"] += 1
                    elif now > first_response_deadline - timedelta(hours=2):
                        stats["warning"] += 1
                    else:
                        stats["on_time"] += 1
                        stats["by_urgency"][urgency]["on_time"] += 1
        
        if resolution_times:
            stats["avg_resolution_time_hours"] = round(sum(resolution_times) / len(resolution_times), 1)
        
        # Calculate compliance rate
        stats["compliance_rate"] = round(stats["on_time"] / stats["total"] * 100) if stats["total"] > 0 else 100
        
        return {
            "status": "success",
            "tenant_id": tenant_id,
            "report": stats,
            "sla_config": SLA_CONFIG,
            "generated_at": now.isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting SLA report: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/complaints/{complaint_id}/timeline")
async def get_complaint_timeline(
    complaint_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get full timeline for a complaint"""
    try:
        complaint = await deps.db.complaints.find_one({"_id": ObjectId(complaint_id)})
        if not complaint:
            raise HTTPException(status_code=404, detail="Denúncia não encontrada")
        
        # Build timeline from audit entries
        timeline = []
        
        # Created event
        timeline.append({
            "type": "created",
            "timestamp": complaint.get("created_at"),
            "details": {"protocol": complaint.get("protocol")}
        })
        
        # Add audit entries
        for entry in complaint.get("audit_trail", []):
            timeline.append({
                "type": entry.get("action"),
                "timestamp": entry.get("timestamp"),
                "actor": entry.get("actor_name"),
                "details": entry.get("details", {})
            })
        
        # Add messages
        for msg in complaint.get("messages", []):
            timeline.append({
                "type": "message",
                "timestamp": msg.get("timestamp"),
                "actor": msg.get("sender_name"),
                "details": {"content": msg.get("content")[:100] + "..." if len(msg.get("content", "")) > 100 else msg.get("content", "")}
            })
        
        # Sort by timestamp
        timeline.sort(key=lambda x: x.get("timestamp") or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
        
        return {
            "status": "success",
            "complaint_id": complaint_id,
            "protocol": complaint.get("protocol"),
            "timeline": timeline,
            "current_status": complaint.get("status")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting timeline: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - CENTRO DE EVIDÊNCIAS (DOSSIÊ)
# =============================================================================

@router.get("/evidence/dossier/{campaign_id}")
async def get_campaign_dossier(
    campaign_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get complete evidence dossier for a campaign"""
    try:
        # Get campaign
        campaign = await deps.db.survey_campaigns.find_one({"_id": ObjectId(campaign_id)})
        if not campaign:
            raise HTTPException(status_code=404, detail="Campanha não encontrada")
        
        tenant_id = campaign.get("tenant_id")
        
        # Get responses for this campaign
        responses = await deps.db.survey_responses.find({"campaign_id": campaign_id}).to_list(10000)
        
        # Calculate metrics
        total_invited = campaign.get("total_invited", 0) or len(responses)
        total_responses = len(responses)
        adhesion_rate = round(total_responses / total_invited * 100) if total_invited > 0 else 0
        
        scores = [r.get("score", 50) for r in responses if r.get("score")]
        avg_score = round(sum(scores) / len(scores)) if scores else 0
        
        # Risk distribution
        high_risk = len([s for s in scores if s >= 71])
        medium_risk = len([s for s in scores if 41 <= s < 71])
        low_risk = len([s for s in scores if s < 41])
        
        # Get related action plan
        action_plan = await deps.db.action_plans.find_one({
            "tenant_id": tenant_id,
            "campaign_id": campaign_id
        })
        
        action_plan_summary = None
        if action_plan:
            items = action_plan.get("items", [])
            completed = len([i for i in items if i.get("status") == "completed"])
            action_plan_summary = {
                "id": str(action_plan["_id"]),
                "total_items": len(items),
                "completed_items": completed,
                "status": "completed" if completed == len(items) and len(items) > 0 else "in_progress"
            }
        
        # Get related atas
        atas = await deps.db.atas.find({
            "tenant_id": tenant_id,
            "campaign_id": campaign_id
        }).to_list(100)
        
        atas_summary = [{
            "id": str(a["_id"]),
            "title": a.get("title"),
            "type": a.get("type"),
            "date": a.get("date"),
            "status": a.get("status"),
            "signed": a.get("status") == "signed"
        } for a in atas]
        
        # Get reevaluations (subsequent campaigns)
        reevaluations = await deps.db.survey_campaigns.find({
            "tenant_id": tenant_id,
            "created_at": {"$gt": campaign.get("created_at")},
            "campaign_type": "pulse"
        }).sort("created_at", 1).limit(5).to_list(5)
        
        reevaluations_data = []
        for reeval in reevaluations:
            reeval_responses = await deps.db.survey_responses.find({
                "campaign_id": str(reeval["_id"])
            }).to_list(1000)
            reeval_scores = [r.get("score", 50) for r in reeval_responses if r.get("score")]
            reeval_avg = round(sum(reeval_scores) / len(reeval_scores)) if reeval_scores else 0
            
            reevaluations_data.append({
                "campaign_id": str(reeval["_id"]),
                "campaign_name": reeval.get("name"),
                "date": reeval.get("created_at"),
                "avg_score": reeval_avg,
                "score_change": reeval_avg - avg_score
            })
        
        dossier = {
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "campaign_type": campaign.get("campaign_type"),
            "created_at": campaign.get("created_at"),
            "dispatch_info": {
                "sent_at": campaign.get("created_at"),
                "method": campaign.get("dispatch_method", "link"),
                "target_sectors": campaign.get("target_departments", [])
            },
            "metrics": {
                "total_invited": total_invited,
                "total_responses": total_responses,
                "adhesion_rate": adhesion_rate,
                "avg_score": avg_score,
                "risk_distribution": {
                    "high": high_risk,
                    "medium": medium_risk,
                    "low": low_risk
                }
            },
            "action_plan": action_plan_summary,
            "atas": atas_summary,
            "reevaluations": reevaluations_data,
            "attachments": [],
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
        
        return {
            "status": "success",
            "dossier": dossier
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting dossier: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/evidence/dossiers/{tenant_id}")
async def list_campaign_dossiers(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """List all campaign dossiers for a tenant"""
    try:
        campaigns = await deps.db.survey_campaigns.find({
            "tenant_id": tenant_id
        }).sort("created_at", -1).to_list(100)
        
        dossiers = []
        for campaign in campaigns:
            campaign_id = str(campaign["_id"])
            
            # Quick response count
            response_count = await deps.db.survey_responses.count_documents({"campaign_id": campaign_id})
            
            dossiers.append({
                "campaign_id": campaign_id,
                "campaign_name": campaign.get("name"),
                "campaign_type": campaign.get("campaign_type"),
                "created_at": campaign.get("created_at"),
                "response_count": response_count,
                "has_action_plan": False,  # Would need to check
                "status": campaign.get("status", "active")
            })
        
        return {
            "status": "success",
            "dossiers": dossiers,
            "total": len(dossiers)
        }
    except Exception as e:
        logger.error(f"Error listing dossiers: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - TRILHA DE TREINAMENTOS
# =============================================================================

# Pre-defined training modules with educational video URLs
TRAINING_MODULES = [
    {
        "id": "mod-1",
        "order": 1,
        "title": "Introdução à NR-1",
        "description": "Fundamentos da Norma Regulamentadora e riscos psicossociais",
        "duration_minutes": 45,
        "thumbnail": "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400",
        "videos": [
            {"id": "v1-1", "order": 1, "title": "O que é a NR-1?", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Introdução geral à Norma Regulamentadora nº 1"},
            {"id": "v1-2", "order": 2, "title": "Riscos Psicossociais no Trabalho", "duration_minutes": 12, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "O que são e como identificar riscos psicossociais"},
            {"id": "v1-3", "order": 3, "title": "Responsabilidades do Empregador", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Obrigações legais das empresas"},
            {"id": "v1-4", "order": 4, "title": "Direitos do Trabalhador", "duration_minutes": 13, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Proteções garantidas pela NR-1"}
        ],
        "quiz": {
            "questions": [
                {"id": "q1-1", "question": "O que são riscos psicossociais?", "options": ["Riscos físicos no ambiente", "Fatores que afetam a saúde mental", "Riscos de acidentes", "Riscos químicos"], "correct_index": 1},
                {"id": "q1-2", "question": "Quem é responsável pela gestão de riscos?", "options": ["Apenas o RH", "Apenas o SESMT", "O empregador", "Os colaboradores"], "correct_index": 2},
                {"id": "q1-3", "question": "A NR-1 é obrigatória para:", "options": ["Apenas grandes empresas", "Apenas indústrias", "Todas as empresas com CLT", "Apenas hospitais"], "correct_index": 2}
            ],
            "passing_score": 70
        }
    },
    {
        "id": "mod-2",
        "order": 2,
        "title": "Identificação de Riscos",
        "description": "Como identificar e classificar riscos psicossociais",
        "duration_minutes": 50,
        "thumbnail": "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400",
        "videos": [
            {"id": "v2-1", "order": 1, "title": "Tipos de Riscos Psicossociais", "duration_minutes": 15, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Categorias e exemplos de riscos"},
            {"id": "v2-2", "order": 2, "title": "Métodos de Avaliação", "duration_minutes": 12, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Ferramentas e técnicas de avaliação"},
            {"id": "v2-3", "order": 3, "title": "Aplicação de Questionários", "duration_minutes": 13, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Como conduzir avaliações anônimas"},
            {"id": "v2-4", "order": 4, "title": "Análise de Resultados", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Interpretação de dados e métricas"}
        ],
        "quiz": {
            "questions": [
                {"id": "q2-1", "question": "Qual fator NÃO é considerado risco psicossocial?", "options": ["Sobrecarga de trabalho", "Temperatura ambiente", "Assédio moral", "Falta de autonomia"], "correct_index": 1},
                {"id": "q2-2", "question": "Qual método é mais indicado para avaliação inicial?", "options": ["Entrevistas individuais", "Questionários anônimos", "Observação direta", "Análise documental"], "correct_index": 1}
            ],
            "passing_score": 70
        }
    },
    {
        "id": "mod-3",
        "order": 3,
        "title": "Plano de Ação",
        "description": "Elaboração e implementação de planos de ação",
        "duration_minutes": 40,
        "thumbnail": "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400",
        "videos": [
            {"id": "v3-1", "order": 1, "title": "Estruturando o Plano de Ação", "duration_minutes": 12, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Passo a passo para criar planos eficazes"},
            {"id": "v3-2", "order": 2, "title": "Definindo Prioridades", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Como priorizar ações por impacto"},
            {"id": "v3-3", "order": 3, "title": "Acompanhamento e Métricas", "duration_minutes": 10, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "KPIs e indicadores de sucesso"},
            {"id": "v3-4", "order": 4, "title": "Reavaliação Periódica", "duration_minutes": 8, "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ", "description": "Ciclo de melhoria contínua"}
        ],
        "quiz": {
            "questions": [
                {"id": "q3-1", "question": "Qual é a frequência mínima recomendada de reavaliação?", "options": ["Mensal", "Trimestral", "Semestral", "Anual"], "correct_index": 2}
            ],
            "passing_score": 70
        }
    }
]


@router.get("/training/modules")
async def get_training_modules(current_user: dict = Depends(get_current_user_wrapper)):
    """Get all training modules"""
    modules = []
    for mod in TRAINING_MODULES:
        modules.append({
            "id": mod["id"],
            "order": mod["order"],
            "title": mod["title"],
            "description": mod["description"],
            "duration_minutes": mod["duration_minutes"],
            "videos_count": len(mod["videos"]),
            "has_quiz": len(mod.get("quiz", {}).get("questions", [])) > 0
        })
    
    return {
        "status": "success",
        "modules": modules,
        "total": len(modules)
    }


@router.get("/training/modules/{module_id}")
async def get_training_module_detail(
    module_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get detailed training module with videos and quiz"""
    module = next((m for m in TRAINING_MODULES if m["id"] == module_id), None)
    if not module:
        raise HTTPException(status_code=404, detail="Módulo não encontrado")
    
    return {
        "status": "success",
        "module": module
    }


@router.get("/training/progress/{tenant_id}")
async def get_training_progress(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get training progress for all users in tenant"""
    try:
        user_id = current_user.get("id")
        
        # Get user's progress
        progress = await deps.db.training_progress.find({
            "tenant_id": tenant_id,
            "user_id": user_id
        }).to_list(100)
        
        progress_by_module = {}
        for p in progress:
            progress_by_module[p.get("module_id")] = {
                "module_id": p.get("module_id"),
                "videos_completed": p.get("videos_completed", []),
                "quiz_passed": p.get("completed", False),
                "quiz_score": p.get("quiz_attempts", [{}])[-1].get("score", 0) if p.get("quiz_attempts") else 0,
                "completed": p.get("completed", False),
                "certificate_id": p.get("certificate_id")
            }
        
        return {
            "status": "success",
            "user_id": user_id,
            "progress": progress_by_module,
            "total_modules": len(TRAINING_MODULES),
            "completed_modules": len([p for p in progress if p.get("completed")])
        }
    except Exception as e:
        logger.error(f"Error getting training progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class VideoProgressUpdate(BaseModel):
    module_id: str
    video_id: str


@router.post("/training/progress/video")
async def mark_video_completed(
    data: VideoProgressUpdate,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Mark a video as completed"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        user_id = current_user.get("id")
        
        # Find or create progress record
        progress = await deps.db.training_progress.find_one({
            "tenant_id": tenant_id,
            "user_id": user_id,
            "module_id": data.module_id
        })
        
        if progress:
            videos_completed = progress.get("videos_completed", [])
            if data.video_id not in videos_completed:
                videos_completed.append(data.video_id)
            
            await deps.db.training_progress.update_one(
                {"_id": progress["_id"]},
                {
                    "$set": {
                        "videos_completed": videos_completed,
                        "updated_at": datetime.now(timezone.utc)
                    }
                }
            )
        else:
            await deps.db.training_progress.insert_one({
                "tenant_id": tenant_id,
                "user_id": user_id,
                "user_name": current_user.get("name"),
                "module_id": data.module_id,
                "videos_completed": [data.video_id],
                "quiz_attempts": [],
                "completed": False,
                "started_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            })
        
        return {
            "status": "success",
            "message": "Vídeo marcado como assistido"
        }
    except Exception as e:
        logger.error(f"Error marking video: {e}")
        raise HTTPException(status_code=500, detail=str(e))


class QuizSubmission(BaseModel):
    module_id: str
    answers: Dict[str, int]  # question_id -> selected_index


@router.post("/training/progress/quiz")
async def submit_quiz(
    data: QuizSubmission,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Submit quiz answers and calculate score"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        user_id = current_user.get("id")
        
        # Get module
        module = next((m for m in TRAINING_MODULES if m["id"] == data.module_id), None)
        if not module:
            raise HTTPException(status_code=404, detail="Módulo não encontrado")
        
        quiz = module.get("quiz", {})
        questions = quiz.get("questions", [])
        passing_score = quiz.get("passing_score", 70)
        
        # Calculate score
        correct = 0
        for q in questions:
            if data.answers.get(q["id"]) == q["correct_index"]:
                correct += 1
        
        score = round(correct / len(questions) * 100) if questions else 0
        passed = score >= passing_score
        
        # Update progress
        progress = await deps.db.training_progress.find_one({
            "tenant_id": tenant_id,
            "user_id": user_id,
            "module_id": data.module_id
        })
        
        quiz_attempt = {
            "attempted_at": datetime.now(timezone.utc),
            "score": score,
            "passed": passed,
            "answers": data.answers
        }
        
        certificate_id = None
        if passed:
            # Generate certificate
            certificate_id = f"CERT-{datetime.now().year}-{uuid.uuid4().hex[:8].upper()}"
            
            await deps.db.training_certificates.insert_one({
                "id": certificate_id,
                "tenant_id": tenant_id,
                "user_id": user_id,
                "user_name": current_user.get("name"),
                "module_id": data.module_id,
                "module_title": module["title"],
                "quiz_score": score,
                "issued_at": datetime.now(timezone.utc),
                "validation_hash": hashlib.sha256(f"{certificate_id}{user_id}{data.module_id}".encode()).hexdigest()
            })
        
        if progress:
            quiz_attempts = progress.get("quiz_attempts", [])
            quiz_attempts.append(quiz_attempt)
            
            await deps.db.training_progress.update_one(
                {"_id": progress["_id"]},
                {
                    "$set": {
                        "quiz_attempts": quiz_attempts,
                        "completed": passed,
                        "completed_at": datetime.now(timezone.utc) if passed else None,
                        "certificate_id": certificate_id,
                        "updated_at": datetime.now(timezone.utc)
                    }
                }
            )
        else:
            await deps.db.training_progress.insert_one({
                "tenant_id": tenant_id,
                "user_id": user_id,
                "user_name": current_user.get("name"),
                "module_id": data.module_id,
                "videos_completed": [],
                "quiz_attempts": [quiz_attempt],
                "completed": passed,
                "completed_at": datetime.now(timezone.utc) if passed else None,
                "certificate_id": certificate_id,
                "started_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            })
        
        return {
            "status": "success",
            "score": score,
            "passed": passed,
            "passing_score": passing_score,
            "certificate_id": certificate_id,
            "message": "Parabéns! Você passou no quiz!" if passed else f"Você precisa de {passing_score}% para passar. Tente novamente!"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error submitting quiz: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/training/certificates/{tenant_id}")
async def get_certificates(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get all certificates for a tenant/user"""
    try:
        user_id = current_user.get("id")
        
        certificates = await deps.db.training_certificates.find({
            "tenant_id": tenant_id,
            "user_id": user_id
        }).sort("issued_at", -1).to_list(100)
        
        result = [{
            "id": c.get("id"),
            "module_id": c.get("module_id"),
            "module_title": c.get("module_title"),
            "quiz_score": c.get("quiz_score"),
            "issued_at": c.get("issued_at"),
            "validation_hash": c.get("validation_hash")[:16] + "..."
        } for c in certificates]
        
        return {
            "status": "success",
            "certificates": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting certificates: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - AÇÕES AUTOMÁTICAS
# =============================================================================

# Default automation rules
DEFAULT_AUTO_RULES = [
    {
        "id": "rule-high-risk-individual",
        "name": "Colaborador Alto Risco",
        "description": "Quando um colaborador apresenta score >= 71",
        "trigger": {"type": "risk_level", "condition": {"risk_level": "high"}},
        "actions": [
            {"type": "create_task", "config": {"task_title": "Avaliar colaborador em alto risco", "task_assignee": "rh"}},
            {"type": "suggest_intervention", "config": {"intervention_type": "telepsicologia"}}
        ]
    },
    {
        "id": "rule-sector-decline",
        "name": "Setor em Declínio",
        "description": "Quando o score médio do setor piora > 10% em 30 dias",
        "trigger": {"type": "trend", "condition": {"trend_decline": 10}},
        "actions": [
            {"type": "notify", "config": {"notify_roles": ["rh", "gestor"]}},
            {"type": "schedule_reevaluation", "config": {"reevaluation_days": 30}}
        ]
    }
]


class AutoRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    trigger: Dict[str, Any]
    actions: List[Dict[str, Any]]
    is_active: bool = True


@router.get("/auto-actions/rules/{tenant_id}")
async def get_auto_action_rules(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get automation rules for a tenant"""
    try:
        rules = await deps.db.auto_action_rules.find({"tenant_id": tenant_id}).to_list(100)
        
        if not rules:
            # Return default rules for new tenants
            result = DEFAULT_AUTO_RULES
        else:
            result = [{
                "id": str(r["_id"]),
                "name": r.get("name"),
                "description": r.get("description"),
                "trigger": r.get("trigger"),
                "actions": r.get("actions"),
                "is_active": r.get("is_active", True),
                "created_at": r.get("created_at")
            } for r in rules]
        
        return {
            "status": "success",
            "rules": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting auto rules: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/auto-actions/rules")
async def create_auto_action_rule(
    data: AutoRuleCreate,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Create a new automation rule"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        rule_doc = {
            "tenant_id": tenant_id,
            "name": data.name,
            "description": data.description,
            "trigger": data.trigger,
            "actions": data.actions,
            "is_active": data.is_active,
            "created_at": datetime.now(timezone.utc),
            "created_by": current_user.get("id")
        }
        
        result = await deps.db.auto_action_rules.insert_one(rule_doc)
        
        return {
            "status": "success",
            "message": "Regra criada com sucesso",
            "rule_id": str(result.inserted_id)
        }
    except Exception as e:
        logger.error(f"Error creating rule: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/auto-actions/rules/{rule_id}")
async def update_auto_action_rule(
    rule_id: str,
    data: AutoRuleCreate,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Update an automation rule"""
    try:
        result = await deps.db.auto_action_rules.update_one(
            {"_id": ObjectId(rule_id)},
            {
                "$set": {
                    "name": data.name,
                    "description": data.description,
                    "trigger": data.trigger,
                    "actions": data.actions,
                    "is_active": data.is_active,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Regra não encontrada")
        
        return {
            "status": "success",
            "message": "Regra atualizada com sucesso"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating rule: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/auto-actions/rules/{rule_id}")
async def delete_auto_action_rule(
    rule_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Delete an automation rule"""
    try:
        result = await deps.db.auto_action_rules.delete_one({"_id": ObjectId(rule_id)})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Regra não encontrada")
        
        return {
            "status": "success",
            "message": "Regra excluída com sucesso"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting rule: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/auto-actions/log/{tenant_id}")
async def get_auto_action_log(
    tenant_id: str,
    limit: int = 50,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get log of executed automation actions"""
    try:
        logs = await deps.db.auto_action_log.find({
            "tenant_id": tenant_id
        }).sort("triggered_at", -1).limit(limit).to_list(limit)
        
        result = [{
            "id": str(log["_id"]),
            "rule_id": log.get("rule_id"),
            "rule_name": log.get("rule_name"),
            "triggered_by": log.get("triggered_by"),
            "actions_executed": log.get("actions_executed"),
            "triggered_at": log.get("triggered_at")
        } for log in logs]
        
        return {
            "status": "success",
            "logs": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting action log: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - AI COMPLIANCE ASSISTANT
# =============================================================================

# Import LLM integration
try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    AI_AVAILABLE = True
except ImportError:
    AI_AVAILABLE = False
    logger.warning("AI integration not available - emergentintegrations not installed")

# AI System prompts
AI_SYSTEM_PROMPTS = {
    "compliance": """Você é um assistente especializado em conformidade NR-1 (Norma Regulamentadora de Gerenciamento de Riscos Psicossociais) do Brasil.

Suas responsabilidades:
- Explicar relatórios de avaliação de riscos psicossociais
- Sugerir ações preventivas e corretivas
- Ajudar a interpretar dados e tendências
- Orientar sobre melhores práticas de compliance

IMPORTANTE:
- NUNCA forneça diagnósticos médicos
- NUNCA crie receitas ou prescrições
- NUNCA sugira tratamentos médicos específicos
- Sempre recomende consulta profissional quando apropriado
- Foque em ações organizacionais e preventivas

Responda sempre em português brasileiro, de forma clara e profissional.""",

    "communication": """Você é um assistente especializado em comunicação corporativa para RH.

Sua função é ajudar a criar:
- Comunicados internos sobre bem-estar e saúde mental
- Convites para treinamentos e avaliações
- Mensagens de sensibilização sobre NR-1
- Atas de reunião sobre compliance

IMPORTANTE:
- Use linguagem profissional e empática
- Evite termos médicos técnicos
- Não mencione diagnósticos individuais
- Foque no coletivo e na prevenção

Responda sempre em português brasileiro.""",

    "analysis": """Você é um analista de dados especializado em riscos psicossociais ocupacionais.

Sua função é:
- Interpretar métricas de risco (scores, tendências, distribuição)
- Identificar padrões preocupantes
- Sugerir prioridades de intervenção
- Comparar resultados entre setores/períodos

IMPORTANTE:
- Base suas análises apenas nos dados fornecidos
- Não faça diagnósticos de indivíduos
- Foque em ações organizacionais
- Destaque urgências de forma clara

Responda sempre em português brasileiro, usando bullet points quando apropriado."""
}


class AIMessageRequest(BaseModel):
    message: str
    context_type: str = "compliance"  # compliance, communication, analysis
    context_data: Optional[Dict[str, Any]] = None
    session_id: Optional[str] = None


class AICommunicationRequest(BaseModel):
    type: str  # convite, comunicado, ata, alerta
    subject: str
    details: Optional[str] = None
    target_audience: Optional[str] = None


class AIAnalysisRequest(BaseModel):
    data_type: str  # campaign, sector, trend
    data: Dict[str, Any]


@router.post("/ai/chat")
async def ai_chat(
    data: AIMessageRequest,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Chat with AI compliance assistant"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        user_id = current_user.get("id")
        
        # Get or create session
        session_id = data.session_id or f"ai-{tenant_id}-{user_id}-{datetime.now().strftime('%Y%m%d')}"
        
        # Get system prompt based on context type
        system_prompt = AI_SYSTEM_PROMPTS.get(data.context_type, AI_SYSTEM_PROMPTS["compliance"])
        
        # Add context data to the message if provided
        full_message = data.message
        if data.context_data:
            context_str = "\n\nContexto dos dados:\n"
            for key, value in data.context_data.items():
                context_str += f"- {key}: {value}\n"
            full_message = context_str + "\n\nPergunta do usuário:\n" + data.message
        
        # Initialize AI chat
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")
        
        # Send message
        user_message = UserMessage(text=full_message)
        response = await chat.send_message(user_message)
        
        # Log the interaction
        await deps.db.ai_chat_log.insert_one({
            "tenant_id": tenant_id,
            "user_id": user_id,
            "user_name": current_user.get("name"),
            "session_id": session_id,
            "context_type": data.context_type,
            "user_message": data.message,
            "ai_response": response,
            "created_at": datetime.now(timezone.utc)
        })
        
        return {
            "status": "success",
            "response": response,
            "session_id": session_id
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI chat error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro no assistente: {str(e)}")


@router.post("/ai/generate-communication")
async def ai_generate_communication(
    data: AICommunicationRequest,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Generate corporate communication using AI"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        # Build prompt based on communication type
        prompts = {
            "convite": f"""Crie um convite profissional para:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}
Público-alvo: {data.target_audience or 'Todos os colaboradores'}

O convite deve ser cordial, claro sobre data/hora/local se aplicável, e motivador para participação.""",

            "comunicado": f"""Crie um comunicado interno sobre:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}
Público-alvo: {data.target_audience or 'Todos os colaboradores'}

O comunicado deve ser profissional, objetivo e informativo.""",

            "ata": f"""Crie um modelo de ata de reunião sobre:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}

A ata deve incluir seções para: participantes, pauta, discussões, deliberações, e encaminhamentos.""",

            "alerta": f"""Crie um alerta/aviso interno sobre:
Assunto: {data.subject}
Detalhes: {data.details or 'Não especificados'}
Público-alvo: {data.target_audience or 'Gestores e RH'}

O alerta deve ser direto, destacar a urgência se necessário, e incluir próximos passos recomendados."""
        }
        
        prompt = prompts.get(data.type, prompts["comunicado"])
        
        # Initialize AI chat
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"comm-{tenant_id}-{uuid.uuid4().hex[:8]}",
            system_message=AI_SYSTEM_PROMPTS["communication"]
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {
            "status": "success",
            "type": data.type,
            "subject": data.subject,
            "generated_content": response
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI communication generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro na geração: {str(e)}")


@router.post("/ai/analyze-data")
async def ai_analyze_data(
    data: AIAnalysisRequest,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Analyze risk data using AI"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        # Format data for analysis
        data_str = json.dumps(data.data, indent=2, default=str, ensure_ascii=False)
        
        prompts = {
            "campaign": f"""Analise os resultados desta campanha de avaliação NR-1:

{data_str}

Forneça:
1. Resumo executivo (3-4 linhas)
2. Principais pontos de atenção
3. Setores/grupos prioritários
4. Ações recomendadas
5. Comparação com benchmarks (se disponível)""",

            "sector": f"""Analise a situação de risco psicossocial deste setor:

{data_str}

Forneça:
1. Avaliação geral do setor
2. Tendência (melhorando/piorando/estável)
3. Fatores de risco identificados
4. Ações prioritárias recomendadas
5. Indicadores para monitoramento""",

            "trend": f"""Analise a tendência dos dados de risco ao longo do tempo:

{data_str}

Forneça:
1. Evolução geral (melhora/piora)
2. Padrões identificados
3. Correlações possíveis
4. Projeção para próximos meses
5. Ações preventivas sugeridas"""
        }
        
        prompt = prompts.get(data.data_type, prompts["campaign"])
        
        # Initialize AI chat
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"analysis-{tenant_id}-{uuid.uuid4().hex[:8]}",
            system_message=AI_SYSTEM_PROMPTS["analysis"]
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {
            "status": "success",
            "data_type": data.data_type,
            "analysis": response
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro na análise: {str(e)}")


@router.get("/ai/suggestions/{tenant_id}")
async def get_ai_suggestions(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get AI-generated suggestions based on current risk data"""
    if not AI_AVAILABLE:
        raise HTTPException(status_code=503, detail="Serviço de IA não disponível")
    
    try:
        # Get latest campaign data
        latest_campaign = await deps.db.survey_campaigns.find_one(
            {"tenant_id": tenant_id},
            sort=[("created_at", -1)]
        )
        
        if not latest_campaign:
            return {
                "status": "success",
                "suggestions": [],
                "message": "Nenhuma campanha encontrada para gerar sugestões"
            }
        
        campaign_id = str(latest_campaign["_id"])
        
        # Get responses and calculate metrics
        responses = await deps.db.survey_responses.find({"campaign_id": campaign_id}).to_list(1000)
        
        if not responses:
            return {
                "status": "success",
                "suggestions": [],
                "message": "Nenhuma resposta encontrada na última campanha"
            }
        
        scores = [r.get("score", 50) for r in responses if r.get("score")]
        avg_score = sum(scores) / len(scores) if scores else 50
        high_risk_count = len([s for s in scores if s >= 71])
        
        # Build context for AI
        context = {
            "campaign_name": latest_campaign.get("name"),
            "total_responses": len(responses),
            "avg_score": round(avg_score, 1),
            "high_risk_count": high_risk_count,
            "high_risk_percentage": round(high_risk_count / len(responses) * 100, 1) if responses else 0
        }
        
        # Generate suggestions
        prompt = f"""Com base nestes dados da última campanha NR-1:
- Campanha: {context['campaign_name']}
- Total de respostas: {context['total_responses']}
- Score médio de risco: {context['avg_score']}/100 (quanto maior, maior o risco)
- Colaboradores em alto risco (>=71): {context['high_risk_count']} ({context['high_risk_percentage']}%)

Gere 3 a 5 sugestões práticas e acionáveis para o RH. Cada sugestão deve ter:
- Título curto
- Descrição (2-3 frases)
- Prioridade (alta/média/baixa)
- Tipo de ação (prevenção/intervenção/monitoramento)

Formate como JSON array com campos: title, description, priority, action_type"""

        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Chave de IA não configurada")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"suggestions-{tenant_id}",
            system_message="Você é um consultor de RH especializado em NR-1. Responda APENAS com JSON válido, sem explicações adicionais."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Try to parse JSON response
        suggestions = []
        try:
            # Clean up response - remove markdown if present
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            suggestions = json.loads(clean_response)
        except json.JSONDecodeError:
            # If JSON parsing fails, create a single suggestion from text
            suggestions = [{
                "title": "Análise de IA",
                "description": response[:500],
                "priority": "média",
                "action_type": "análise"
            }]
        
        return {
            "status": "success",
            "context": context,
            "suggestions": suggestions,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI suggestions error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro nas sugestões: {str(e)}")


@router.get("/ai/chat-history/{tenant_id}")
async def get_ai_chat_history(
    tenant_id: str,
    limit: int = 20,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get AI chat history for the tenant"""
    try:
        user_id = current_user.get("id")
        
        history = await deps.db.ai_chat_log.find({
            "tenant_id": tenant_id,
            "user_id": user_id
        }).sort("created_at", -1).limit(limit).to_list(limit)
        
        result = [{
            "id": str(h["_id"]),
            "session_id": h.get("session_id"),
            "context_type": h.get("context_type"),
            "user_message": h.get("user_message"),
            "ai_response": h.get("ai_response")[:200] + "..." if len(h.get("ai_response", "")) > 200 else h.get("ai_response"),
            "created_at": h.get("created_at")
        } for h in history]
        
        return {
            "status": "success",
            "history": result,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting AI history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - NOTIFICATIONS SYSTEM
# =============================================================================

class NotificationCreate(BaseModel):
    type: str  # sla_warning, sla_breach, high_risk, training_due, action_required
    title: str
    message: str
    priority: str = "medium"  # low, medium, high, critical
    link: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


@router.get("/notifications/{tenant_id}")
async def get_notifications(
    tenant_id: str,
    unread_only: bool = False,
    limit: int = 50,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Get notifications for a tenant"""
    try:
        user_id = current_user.get("id")
        
        query = {
            "tenant_id": tenant_id,
            "$or": [
                {"user_id": user_id},
                {"user_id": None}  # Broadcast notifications
            ]
        }
        
        if unread_only:
            query["read"] = False
        
        notifications = await deps.db.notifications.find(query).sort("created_at", -1).limit(limit).to_list(limit)
        
        result = [{
            "id": str(n["_id"]),
            "type": n.get("type"),
            "title": n.get("title"),
            "message": n.get("message"),
            "priority": n.get("priority"),
            "read": n.get("read", False),
            "link": n.get("link"),
            "created_at": n.get("created_at")
        } for n in notifications]
        
        unread_count = await deps.db.notifications.count_documents({
            **query,
            "read": False
        })
        
        return {
            "status": "success",
            "notifications": result,
            "unread_count": unread_count,
            "total": len(result)
        }
    except Exception as e:
        logger.error(f"Error getting notifications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/notifications")
async def create_notification(
    data: NotificationCreate,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Create a notification"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        notification_doc = {
            "tenant_id": tenant_id,
            "user_id": None,  # Broadcast to all
            "type": data.type,
            "title": data.title,
            "message": data.message,
            "priority": data.priority,
            "link": data.link,
            "metadata": data.metadata or {},
            "read": False,
            "created_at": datetime.now(timezone.utc)
        }
        
        result = await deps.db.notifications.insert_one(notification_doc)
        
        return {
            "status": "success",
            "message": "Notificação criada",
            "notification_id": str(result.inserted_id)
        }
    except Exception as e:
        logger.error(f"Error creating notification: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Mark a notification as read"""
    try:
        result = await deps.db.notifications.update_one(
            {"_id": ObjectId(notification_id)},
            {"$set": {"read": True, "read_at": datetime.now(timezone.utc)}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Notificação não encontrada")
        
        return {"status": "success", "message": "Notificação marcada como lida"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marking notification: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/notifications/{tenant_id}/mark-all-read")
async def mark_all_notifications_read(
    tenant_id: str,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Mark all notifications as read"""
    try:
        user_id = current_user.get("id")
        
        result = await deps.db.notifications.update_many(
            {
                "tenant_id": tenant_id,
                "$or": [{"user_id": user_id}, {"user_id": None}],
                "read": False
            },
            {"$set": {"read": True, "read_at": datetime.now(timezone.utc)}}
        )
        
        return {
            "status": "success",
            "message": f"{result.modified_count} notificações marcadas como lidas"
        }
    except Exception as e:
        logger.error(f"Error marking all notifications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - AUTO ACTIONS EXECUTION
# =============================================================================

async def execute_auto_actions(tenant_id: str, trigger_type: str, trigger_data: dict):
    """Execute automation rules based on triggers"""
    try:
        # Get active rules for this tenant
        rules = await deps.db.auto_action_rules.find({
            "tenant_id": tenant_id,
            "is_active": True,
            "trigger.type": trigger_type
        }).to_list(100)
        
        if not rules:
            # Check default rules
            rules = [r for r in DEFAULT_AUTO_RULES if r.get("trigger", {}).get("type") == trigger_type]
        
        executed_actions = []
        
        for rule in rules:
            rule_id = str(rule.get("_id", rule.get("id")))
            rule_name = rule.get("name")
            trigger = rule.get("trigger", {})
            actions = rule.get("actions", [])
            
            # Check if trigger condition is met
            condition_met = False
            
            if trigger_type == "risk_level":
                required_level = trigger.get("condition", {}).get("risk_level")
                actual_level = trigger_data.get("risk_level")
                condition_met = required_level == actual_level
                
            elif trigger_type == "trend":
                required_decline = trigger.get("condition", {}).get("trend_decline", 10)
                actual_decline = trigger_data.get("trend_decline", 0)
                condition_met = actual_decline >= required_decline
                
            elif trigger_type == "sla_breach":
                condition_met = trigger_data.get("breached", False)
            
            if not condition_met:
                continue
            
            # Execute actions
            for action in actions:
                action_type = action.get("type")
                config = action.get("config", {})
                
                if action_type == "create_task":
                    # Create a task in the system
                    await deps.db.tasks.insert_one({
                        "tenant_id": tenant_id,
                        "title": config.get("task_title", "Nova tarefa"),
                        "description": f"Tarefa criada automaticamente pela regra: {rule_name}",
                        "assignee_role": config.get("task_assignee", "rh"),
                        "status": "pending",
                        "priority": "high",
                        "source": "auto_action",
                        "rule_id": rule_id,
                        "trigger_data": trigger_data,
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "task_created", "rule": rule_name})
                
                elif action_type == "notify":
                    # Create notifications
                    roles = config.get("notify_roles", ["rh"])
                    await deps.db.notifications.insert_one({
                        "tenant_id": tenant_id,
                        "user_id": None,
                        "type": "auto_action",
                        "title": f"Alerta: {rule_name}",
                        "message": f"Uma ação automática foi disparada: {rule_name}. Verifique os detalhes.",
                        "priority": "high",
                        "link": "/dashboard/empresa/acoes-automaticas",
                        "metadata": {"rule_id": rule_id, "trigger_data": trigger_data},
                        "read": False,
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "notification_sent", "rule": rule_name})
                
                elif action_type == "suggest_intervention":
                    intervention_type = config.get("intervention_type", "acompanhamento")
                    await deps.db.intervention_suggestions.insert_one({
                        "tenant_id": tenant_id,
                        "type": intervention_type,
                        "rule_id": rule_id,
                        "trigger_data": trigger_data,
                        "status": "pending",
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "intervention_suggested", "rule": rule_name})
                
                elif action_type == "schedule_reevaluation":
                    days = config.get("reevaluation_days", 30)
                    await deps.db.scheduled_reevaluations.insert_one({
                        "tenant_id": tenant_id,
                        "scheduled_for": datetime.now(timezone.utc) + timedelta(days=days),
                        "rule_id": rule_id,
                        "trigger_data": trigger_data,
                        "status": "scheduled",
                        "created_at": datetime.now(timezone.utc)
                    })
                    executed_actions.append({"type": "reevaluation_scheduled", "rule": rule_name, "days": days})
            
            # Log the execution
            await deps.db.auto_action_log.insert_one({
                "tenant_id": tenant_id,
                "rule_id": rule_id,
                "rule_name": rule_name,
                "trigger_type": trigger_type,
                "trigger_data": trigger_data,
                "actions_executed": executed_actions,
                "triggered_at": datetime.now(timezone.utc)
            })
        
        return executed_actions
    except Exception as e:
        logger.error(f"Error executing auto actions: {e}")
        return []


@router.post("/auto-actions/trigger")
async def trigger_auto_action(
    trigger_type: str,
    trigger_data: dict,
    current_user: dict = Depends(get_current_user_wrapper)
):
    """Manually trigger an automation check"""
    try:
        tenant_id = current_user.get("tenant_id") or current_user.get("empresa_id")
        
        executed = await execute_auto_actions(tenant_id, trigger_type, trigger_data)
        
        return {
            "status": "success",
            "message": f"{len(executed)} ações executadas",
            "actions": executed
        }
    except Exception as e:
        logger.error(f"Error triggering auto action: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# V2 FEATURES - SLA MONITORING (Background check)
# =============================================================================

async def check_sla_deadlines():
    """Check SLA deadlines and create notifications for near breaches"""
    try:
        now = datetime.now(timezone.utc)
        
        # Get all tenants with active complaints
        tenants = await deps.db.complaints.distinct("tenant_id")
        
        for tenant_id in tenants:
            # Get open complaints
            complaints = await deps.db.complaints.find({
                "tenant_id": tenant_id,
                "status": {"$nin": ["concluida", "arquivada"]}
            }).to_list(1000)
            
            for complaint in complaints:
                created_at = complaint.get("created_at")
                if not created_at:
                    continue
                
                if created_at.tzinfo is None:
                    created_at = created_at.replace(tzinfo=timezone.utc)
                
                urgency = complaint.get("urgency", "media").lower()
                sla_config = SLA_CONFIG.get(urgency, SLA_CONFIG["media"])
                resolution_deadline = created_at + timedelta(days=sla_config["resolution_days"])
                
                # Warning: 24h before deadline
                warning_threshold = resolution_deadline - timedelta(hours=24)
                
                # Check if we need to send warning
                if warning_threshold <= now < resolution_deadline:
                    # Check if warning already sent
                    existing = await deps.db.notifications.find_one({
                        "tenant_id": tenant_id,
                        "type": "sla_warning",
                        "metadata.complaint_id": str(complaint["_id"])
                    })
                    
                    if not existing:
                        hours_left = (resolution_deadline - now).total_seconds() / 3600
                        await deps.db.notifications.insert_one({
                            "tenant_id": tenant_id,
                            "user_id": None,
                            "type": "sla_warning",
                            "title": "⚠️ SLA próximo do prazo",
                            "message": f"Denúncia {complaint.get('protocol')} vence em {int(hours_left)} horas.",
                            "priority": "high",
                            "link": f"/dashboard/empresa/gestao-sla?complaint={str(complaint['_id'])}",
                            "metadata": {"complaint_id": str(complaint["_id"]), "deadline": resolution_deadline.isoformat()},
                            "read": False,
                            "created_at": now
                        })
                
                # Breach: past deadline
                elif now >= resolution_deadline:
                    existing = await deps.db.notifications.find_one({
                        "tenant_id": tenant_id,
                        "type": "sla_breach",
                        "metadata.complaint_id": str(complaint["_id"])
                    })
                    
                    if not existing:
                        await deps.db.notifications.insert_one({
                            "tenant_id": tenant_id,
                            "user_id": None,
                            "type": "sla_breach",
                            "title": "🔴 SLA violado!",
                            "message": f"Denúncia {complaint.get('protocol')} ultrapassou o prazo de {sla_config['resolution_days']} dias.",
                            "priority": "critical",
                            "link": f"/dashboard/empresa/gestao-sla?complaint={str(complaint['_id'])}",
                            "metadata": {"complaint_id": str(complaint["_id"]), "deadline": resolution_deadline.isoformat()},
                            "read": False,
                            "created_at": now
                        })
                        
                        # Trigger auto action for SLA breach
                        await execute_auto_actions(tenant_id, "sla_breach", {
                            "complaint_id": str(complaint["_id"]),
                            "protocol": complaint.get("protocol"),
                            "breached": True,
                            "days_overdue": (now - resolution_deadline).days
                        })
        
        logger.info("[SLA Monitor] Check completed")
    except Exception as e:
        logger.error(f"[SLA Monitor] Error: {e}")


# Schedule SLA check (runs with the scheduler)
# Note: This should be integrated with the existing APScheduler

