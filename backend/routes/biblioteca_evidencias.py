"""
Biblioteca de Evidências - API Routes

Gerencia o arquivamento de documentos e geração de:
- Dossiê de Evidências (documento consolidado)
- Trilha de Evidências (log completo)

Organização:
- Por Campanha: todos os documentos + dossiê + trilha
- Por Setor: documentos específicos do setor
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timezone
from typing import Optional
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient

# Import evidence trail service
from services.evidence_trail import (
    EvidenceTrailService,
    log_document_archived,
    log_dossier_generated
)

router = APIRouter(prefix="/biblioteca-evidencias", tags=["Biblioteca de Evidências"])
security = HTTPBearer()

# Database connection
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "nr1social_db")
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]


@router.get("/")
async def listar_evidencias(
    empresa_id: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista todas as evidências arquivadas
    Organizada por Campanha → Setor
    """
    query = {}
    if empresa_id:
        query["empresa_id"] = empresa_id
    
    # Buscar todos os arquivos
    arquivos = await db.biblioteca_evidencias.find(
        query,
        {"_id": 0}
    ).sort("arquivado_em", -1).to_list(1000)
    
    # Organizar por campanha
    por_campanha = {}
    for arquivo in arquivos:
        campaign_id = arquivo.get("campaign_id", "sem_campanha")
        campanha_nome = arquivo.get("campanha_nome", "Campanha")
        
        if campaign_id not in por_campanha:
            por_campanha[campaign_id] = {
                "id": campaign_id,
                "nome": campanha_nome,
                "documentos": [],
                "dossie": None,
                "trilha": None,
                "total_documentos": 0,
                "total_assinaturas": 0
            }
        
        # Verificar tipo de documento
        if arquivo.get("tipo") == "dossie_evidencias":
            por_campanha[campaign_id]["dossie"] = arquivo
        elif arquivo.get("tipo") == "trilha_evidencias":
            por_campanha[campaign_id]["trilha"] = arquivo
        else:
            por_campanha[campaign_id]["documentos"].append(arquivo)
            por_campanha[campaign_id]["total_documentos"] += 1
            por_campanha[campaign_id]["total_assinaturas"] += arquivo.get("total_colaboradores", 0)
    
    return {
        "total": len(arquivos),
        "por_campanha": list(por_campanha.values())
    }


@router.get("/campanha/{campaign_id}")
async def listar_evidencias_campanha(
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Lista evidências de uma campanha específica
    Inclui: documentos por setor, dossiê e trilha
    """
    arquivos = await db.biblioteca_evidencias.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).sort("arquivado_em", -1).to_list(1000)
    
    # Separar por tipo
    documentos = []
    dossie = None
    trilha = None
    
    for arquivo in arquivos:
        if arquivo.get("tipo") == "dossie_evidencias":
            dossie = arquivo
        elif arquivo.get("tipo") == "trilha_evidencias":
            trilha = arquivo
        else:
            documentos.append(arquivo)
    
    # Organizar documentos por setor
    por_setor = {}
    for doc in documentos:
        setor_id = doc.get("setor_id", "sem_setor")
        setor_nome = doc.get("setor_nome", "Setor")
        
        if setor_id not in por_setor:
            por_setor[setor_id] = {
                "id": setor_id,
                "nome": setor_nome,
                "documentos": []
            }
        por_setor[setor_id]["documentos"].append(doc)
    
    return {
        "campaign_id": campaign_id,
        "documentos_por_setor": list(por_setor.values()),
        "dossie": dossie,
        "trilha": trilha,
        "total_documentos": len(documentos)
    }


@router.get("/trilha/{campaign_id}")
async def obter_trilha_evidencias(
    campaign_id: str,
    setor_id: Optional[str] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Obtém a trilha de evidências completa de uma campanha
    """
    service = EvidenceTrailService(db)
    
    events = await service.get_trail(campaign_id, setor_id)
    summary = await service.get_trail_summary(campaign_id)
    
    return {
        "campaign_id": campaign_id,
        "setor_id": setor_id,
        "total_eventos": len(events),
        "eventos": events,
        "resumo": summary
    }


@router.post("/gerar-dossie/{campaign_id}")
async def gerar_dossie_evidencias(
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Gera o Dossiê de Evidências consolidado para uma campanha
    
    O Dossiê inclui:
    - Capa com dados da empresa e campanha
    - Resumo executivo (estatísticas)
    - Lista de todos os documentos arquivados
    - Trilha de evidências completa
    - Lista de todos os assinantes
    """
    now = datetime.now(timezone.utc)
    
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    empresa_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    
    # Buscar todos os documentos arquivados desta campanha
    documentos_arquivados = await db.biblioteca_evidencias.find({
        "campaign_id": campaign_id,
        "tipo": {"$ne": "dossie_evidencias"}
    }, {"_id": 0}).to_list(1000)
    
    # Buscar trilha de evidências
    service = EvidenceTrailService(db)
    trilha = await service.get_trail(campaign_id)
    summary = await service.get_trail_summary(campaign_id)
    
    # Coletar todas as assinaturas
    todas_assinaturas = []
    for doc in documentos_arquivados:
        if doc.get("assinatura_responsavel"):
            todas_assinaturas.append({
                "tipo": "responsavel",
                "nome": doc["assinatura_responsavel"].get("nome"),
                "data": doc["assinatura_responsavel"].get("data"),
                "setor": doc.get("setor_nome")
            })
        
        for colab in doc.get("assinaturas_colaboradores", []):
            if colab.get("assinatura"):
                todas_assinaturas.append({
                    "tipo": "colaborador",
                    "nome": colab.get("colaborador_nome"),
                    "data": colab.get("assinatura", {}).get("data"),
                    "setor": doc.get("setor_nome"),
                    "participou": colab.get("participou")
                })
    
    # Estatísticas
    total_setores = len(set([d.get("setor_id") for d in documentos_arquivados]))
    total_colaboradores = sum([d.get("total_colaboradores", 0) for d in documentos_arquivados])
    confirmaram_sim = sum([d.get("confirmaram_participacao", 0) for d in documentos_arquivados])
    confirmaram_nao = sum([d.get("nao_confirmaram", 0) for d in documentos_arquivados])
    expirados = sum([d.get("pendentes_expirados", 0) for d in documentos_arquivados])
    
    # Criar dossiê
    dossie_id = str(uuid.uuid4())
    dossie = {
        "id": dossie_id,
        "tipo": "dossie_evidencias",
        "campaign_id": campaign_id,
        "empresa_id": empresa_id,
        
        # Capa
        "titulo": f"Dossiê de Evidências - {campaign.get('name', 'Campanha NR-1')}",
        "empresa": {
            "nome": empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa",
            "cnpj": empresa.get("cnpj") if empresa else None,
            "cidade": empresa.get("cidade") if empresa else None,
            "estado": empresa.get("estado") if empresa else None
        },
        "campanha": {
            "nome": campaign.get("name"),
            "inicio": campaign.get("start_date"),
            "fim": campaign.get("end_date"),
            "status": campaign.get("status")
        },
        
        # Resumo executivo
        "resumo_executivo": {
            "total_setores": total_setores,
            "total_documentos": len(documentos_arquivados),
            "total_colaboradores": total_colaboradores,
            "confirmaram_participacao": confirmaram_sim,
            "nao_confirmaram": confirmaram_nao,
            "expirados": expirados,
            "taxa_confirmacao": round((confirmaram_sim / total_colaboradores * 100), 1) if total_colaboradores > 0 else 0
        },
        
        # Documentos incluídos
        "documentos_incluidos": [
            {
                "id": d.get("id"),
                "tipo": d.get("tipo"),
                "setor": d.get("setor_nome"),
                "arquivado_em": d.get("arquivado_em")
            }
            for d in documentos_arquivados
        ],
        
        # Trilha de evidências resumida
        "trilha_resumo": {
            "total_eventos": summary.get("total_events", 0),
            "primeiro_evento": summary.get("first_event", {}).get("timestamp_br"),
            "ultimo_evento": summary.get("last_event", {}).get("timestamp_br"),
            "eventos_por_tipo": summary.get("by_type", {})
        },
        
        # Todas as assinaturas
        "assinaturas": todas_assinaturas,
        "total_assinaturas": len(todas_assinaturas),
        
        # Metadados
        "gerado_em": now.isoformat(),
        "gerado_em_br": now.strftime("%d/%m/%Y %H:%M:%S")
    }
    
    # Verificar se já existe um dossiê para esta campanha
    existing = await db.biblioteca_evidencias.find_one({
        "campaign_id": campaign_id,
        "tipo": "dossie_evidencias"
    })
    
    if existing:
        # Atualizar existente
        await db.biblioteca_evidencias.update_one(
            {"id": existing.get("id")},
            {"$set": dossie}
        )
        dossie["id"] = existing.get("id")
    else:
        # Inserir novo
        await db.biblioteca_evidencias.insert_one(dossie)
    
    # Remove MongoDB _id from response (not JSON serializable)
    if "_id" in dossie:
        del dossie["_id"]
    
    # Registrar na trilha
    await log_dossier_generated(
        db=db,
        campaign_id=campaign_id,
        empresa_id=empresa_id,
        dossier_id=dossie_id,
        total_documents=len(documentos_arquivados),
        total_signatures=len(todas_assinaturas)
    )
    
    return {
        "success": True,
        "message": "Dossiê de Evidências gerado com sucesso",
        "dossie": dossie
    }


@router.post("/arquivar-trilha/{campaign_id}")
async def arquivar_trilha_evidencias(
    campaign_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Arquiva a trilha de evidências como documento na biblioteca
    """
    now = datetime.now(timezone.utc)
    
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    empresa_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    # Buscar trilha completa
    service = EvidenceTrailService(db)
    events = await service.get_trail(campaign_id)
    summary = await service.get_trail_summary(campaign_id)
    
    # Criar documento da trilha
    trilha_id = str(uuid.uuid4())
    trilha_doc = {
        "id": trilha_id,
        "tipo": "trilha_evidencias",
        "campaign_id": campaign_id,
        "empresa_id": empresa_id,
        "campanha_nome": campaign.get("name"),
        
        "titulo": f"Trilha de Evidências - {campaign.get('name', 'Campanha NR-1')}",
        "descricao": "Log completo de todas as ações e eventos da campanha",
        
        # Eventos completos
        "eventos": events,
        "total_eventos": len(events),
        
        # Resumo
        "resumo": {
            "primeiro_evento": summary.get("first_event"),
            "ultimo_evento": summary.get("last_event"),
            "eventos_por_tipo": summary.get("by_type", {}),
            "timeline": summary.get("timeline", [])
        },
        
        # Metadados
        "arquivado_em": now.isoformat(),
        "arquivado_em_br": now.strftime("%d/%m/%Y %H:%M:%S")
    }
    
    # Verificar se já existe
    existing = await db.biblioteca_evidencias.find_one({
        "campaign_id": campaign_id,
        "tipo": "trilha_evidencias"
    })
    
    if existing:
        await db.biblioteca_evidencias.update_one(
            {"id": existing.get("id")},
            {"$set": trilha_doc}
        )
        trilha_doc["id"] = existing.get("id")
    else:
        await db.biblioteca_evidencias.insert_one(trilha_doc)
    
    return {
        "success": True,
        "message": "Trilha de Evidências arquivada com sucesso",
        "trilha": trilha_doc
    }


@router.delete("/{evidencia_id}")
async def excluir_evidencia(
    evidencia_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Exclui uma evidência da biblioteca
    """
    result = await db.biblioteca_evidencias.delete_one({"id": evidencia_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Evidência não encontrada")
    
    return {"success": True, "message": "Evidência excluída"}
