"""
Advogado Routes - Painel jurídico para advogados vinculados às empresas
"""
from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone
from bson import ObjectId
from typing import Optional, List
from pydantic import BaseModel
import os

router = APIRouter(prefix="/api/advogado", tags=["advogado"])

# Get MongoDB connection from server
def get_db():
    from server import db
    return db

# Models
class AdvogadoCreate(BaseModel):
    name: str
    email: str
    oab: str  # Número da OAB
    phone: Optional[str] = None
    empresa_ids: List[str] = []  # Empresas vinculadas

class AdvogadoUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    oab: Optional[str] = None

# Helper to convert ObjectId
def serialize_doc(doc):
    if doc is None:
        return None
    doc["id"] = str(doc.pop("_id"))
    return doc

# ==================== ENDPOINTS ====================

@router.get("/dashboard")
async def get_advogado_dashboard(current_user: dict = None):
    """Get dashboard data for advogado"""
    db = get_db()
    
    # For demo purposes, return mock data if no auth
    # In production, this would require authentication
    
    # Get advogado by user email (if authenticated)
    user_email = current_user.get("email") if current_user else "advogado@teste.com"
    
    advogado = db.advogados.find_one({"email": user_email})
    if not advogado:
        # Return demo data
        return {
            "advogado": {
                "name": "Dr. João Silva",
                "email": "advogado@teste.com",
                "oab": "SC 12345"
            },
            "stats": {
                "empresas_vinculadas": 8,
                "documentos_total": 156,
                "compliance_ok": 5,
                "alertas": 2
            },
            "empresas": [],
            "documentos_recentes": [],
            "alertas": []
        }
    
    # Get linked empresas
    empresa_ids = advogado.get("empresa_ids", [])
    empresas = []
    total_docs = 0
    compliance_ok = 0
    alertas_count = 0
    
    for emp_id in empresa_ids:
        try:
            empresa = db.empresas.find_one({"_id": ObjectId(emp_id)})
            if empresa:
                # Get company documents
                docs = list(db.documentos_nr1.find({"empresa_id": str(empresa["_id"])}))
                doc_count = len(docs)
                total_docs += doc_count
                
                # Check compliance status
                last_campaign = db.campanhas.find_one(
                    {"empresa_id": str(empresa["_id"])},
                    sort=[("created_at", -1)]
                )
                
                status = "pending"
                risk_level = "none"
                if last_campaign:
                    days_since = (datetime.now(timezone.utc) - last_campaign.get("created_at", datetime.now(timezone.utc))).days
                    if days_since < 90:
                        status = "compliant"
                        compliance_ok += 1
                    elif days_since < 180:
                        status = "pending"
                    else:
                        status = "alert"
                        alertas_count += 1
                    
                    risk_level = last_campaign.get("risk_level", "none")
                
                empresas.append({
                    "id": str(empresa["_id"]),
                    "name": empresa.get("name", ""),
                    "cnpj": empresa.get("cnpj", ""),
                    "status": status,
                    "risk_level": risk_level,
                    "document_count": doc_count,
                    "last_audit": last_campaign.get("created_at", "").isoformat() if last_campaign else None
                })
        except Exception as e:
            print(f"Error processing empresa {emp_id}: {e}")
            continue
    
    # Get recent documents
    documentos_recentes = list(db.documentos_nr1.find(
        {"empresa_id": {"$in": [str(e["id"]) for e in empresas]}},
        sort=[("created_at", -1)],
        limit=10
    ))
    
    for doc in documentos_recentes:
        doc["id"] = str(doc.pop("_id"))
        empresa = next((e for e in empresas if e["id"] == doc.get("empresa_id")), None)
        doc["empresa_name"] = empresa["name"] if empresa else "Desconhecida"
    
    return {
        "advogado": {
            "id": str(advogado["_id"]),
            "name": advogado.get("name", ""),
            "email": advogado.get("email", ""),
            "oab": advogado.get("oab", "")
        },
        "stats": {
            "empresas_vinculadas": len(empresas),
            "documentos_total": total_docs,
            "compliance_ok": compliance_ok,
            "alertas": alertas_count
        },
        "empresas": empresas,
        "documentos_recentes": documentos_recentes,
        "alertas": []
    }


@router.get("/empresas/{empresa_id}/documentos")
async def get_empresa_documentos(empresa_id: str):
    """Get all documents for a specific empresa"""
    db = get_db()
    
    # Verify empresa exists
    try:
        empresa = db.empresas.find_one({"_id": ObjectId(empresa_id)})
    except:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Get all NR-1 documents
    documentos = list(db.documentos_nr1.find({"empresa_id": empresa_id}))
    
    # Get campaigns (as evidence)
    campanhas = list(db.campanhas.find({"empresa_id": empresa_id}))
    
    # Get atas
    atas = list(db.atas.find({"empresa_id": empresa_id}))
    
    # Get planos de acao
    planos = list(db.planos_acao.find({"empresa_id": empresa_id}))
    
    result = {
        "empresa": {
            "id": str(empresa["_id"]),
            "name": empresa.get("name", ""),
            "cnpj": empresa.get("cnpj", "")
        },
        "documentos": [serialize_doc(d) for d in documentos],
        "campanhas": [serialize_doc(c) for c in campanhas],
        "atas": [serialize_doc(a) for a in atas],
        "planos_acao": [serialize_doc(p) for p in planos]
    }
    
    return result


@router.post("/vincular-empresa")
async def vincular_empresa(advogado_email: str, empresa_id: str):
    """Link an advogado to an empresa"""
    db = get_db()
    
    # Find or create advogado
    advogado = db.advogados.find_one({"email": advogado_email})
    
    if not advogado:
        raise HTTPException(status_code=404, detail="Advogado não encontrado")
    
    # Add empresa to advogado's list
    if empresa_id not in advogado.get("empresa_ids", []):
        db.advogados.update_one(
            {"_id": advogado["_id"]},
            {"$push": {"empresa_ids": empresa_id}}
        )
    
    return {"success": True, "message": "Empresa vinculada com sucesso"}


@router.get("/jurisprudencia")
async def get_jurisprudencia():
    """Get NR-1 related jurisprudence and legal references"""
    # This would typically come from a database
    # For now, return static useful legal information
    return {
        "sumulas": [
            {
                "id": "1",
                "titulo": "Súmulas TST sobre Assédio Moral",
                "descricao": "Compilado de súmulas do Tribunal Superior do Trabalho relacionadas a assédio moral no ambiente de trabalho",
                "tipo": "sumula"
            },
            {
                "id": "2",
                "titulo": "Súmula 443 TST - Dispensa Discriminatória",
                "descricao": "Presume-se discriminatória a despedida de empregado portador de doença grave",
                "tipo": "sumula"
            }
        ],
        "decisoes": [
            {
                "id": "1",
                "titulo": "TRT-12 - Riscos Psicossociais",
                "descricao": "Decisões recentes sobre responsabilidade do empregador em riscos psicossociais",
                "tipo": "decisao"
            },
            {
                "id": "2",
                "titulo": "TST - Indenização por Burnout",
                "descricao": "Jurisprudência sobre síndrome de burnout como doença ocupacional",
                "tipo": "decisao"
            }
        ],
        "pareceres": [
            {
                "id": "1",
                "titulo": "Parecer MTE sobre NR-1",
                "descricao": "Interpretação oficial do Ministério do Trabalho sobre implementação da NR-1",
                "tipo": "parecer"
            }
        ],
        "modelos": [
            {
                "id": "1",
                "titulo": "Modelo de Defesa - Processo Trabalhista",
                "descricao": "Template de contestação para ações envolvendo riscos psicossociais",
                "tipo": "modelo"
            },
            {
                "id": "2",
                "titulo": "Parecer Técnico NR-1",
                "descricao": "Modelo de parecer jurídico sobre conformidade NR-1",
                "tipo": "modelo"
            }
        ]
    }
