"""
Router de Materiais e Kits
Gerencia upload de materiais, biblioteca e kits para parceiros
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import FileResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from datetime import datetime, timezone
import os
import uuid
import jwt

router = APIRouter(tags=["Materiais e Kits"])
security = HTTPBearer()

# Dependencies
db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"

# Diretórios
MATERIALS_UPLOAD_DIR = "/app/backend/uploads/materials"
KITS_DIR = "/app/backend/generated_kits"


def set_dependencies(database, jwt_secret):
    """Injeta dependências do módulo"""
    global db, JWT_SECRET
    db = database
    JWT_SECRET = jwt_secret
    # Criar diretórios se não existirem
    os.makedirs(MATERIALS_UPLOAD_DIR, exist_ok=True)
    os.makedirs(KITS_DIR, exist_ok=True)


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


# Mapeamento de kits disponíveis
KITS_DISPONIVEIS = {
    "kit_contabilidade": {
        "filename": "kit_contabilidade_v1.pdf",
        "title": "Kit Parceira Contábil",
        "description": "Material completo para contabilidades parceiras",
        "roles_allowed": ["contabilidade", "admin"]
    },
    "kit_representante": {
        "filename": "kit_representante_v1.pdf",
        "title": "Kit Representante Comercial",
        "description": "Playbook e materiais para representantes",
        "roles_allowed": ["representante", "admin"]
    },
    "kit_empresa": {
        "filename": "kit_empresa_v1.pdf",
        "title": "Kit Empresa - NR-1 Psicossocial",
        "description": "Apresentação e informações para empresas",
        "roles_allowed": ["empresa", "admin", "contabilidade", "representante"]
    },
    "kit_telemedicina_empresa": {
        "filename": "kit_telemedicina_empresa_v1.pdf",
        "title": "Kit Telemedicina - Para Empresas",
        "description": "Informações sobre telemedicina corporativa",
        "roles_allowed": ["empresa", "admin", "contabilidade", "representante"]
    },
    "kit_telemedicina_contabilidade": {
        "filename": "kit_telemedicina_contabilidade_v1.pdf",
        "title": "Kit Telemedicina - Para Contabilidades",
        "description": "Cross-sell de telemedicina para contabilidades",
        "roles_allowed": ["contabilidade", "admin"]
    },
    "kit_telemedicina_representante": {
        "filename": "kit_telemedicina_representante_v1.pdf",
        "title": "Kit Telemedicina - Para Representantes",
        "description": "Cross-sell de telemedicina para representantes",
        "roles_allowed": ["representante", "admin"]
    }
}


# ============ MATERIAIS / BIBLIOTECA ============

@router.post("/materials/upload")
async def upload_material(
    file: UploadFile = File(...),
    title: str = Form(""),
    description: str = Form(""),
    category: str = Form("geral"),
    tags: str = Form(""),
    current_user: dict = Depends(get_current_user)
):
    """Upload de material para biblioteca (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Validar tipo de arquivo
    allowed_types = [".pdf", ".doc", ".docx", ".xlsx", ".xls", ".pptx", ".ppt", ".txt", ".jpg", ".png"]
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in allowed_types:
        raise HTTPException(status_code=400, detail=f"Tipo de arquivo não permitido. Permitidos: {', '.join(allowed_types)}")
    
    # Gerar nome único
    file_id = str(uuid.uuid4())
    safe_filename = f"{file_id}{file_ext}"
    file_path = os.path.join(MATERIALS_UPLOAD_DIR, safe_filename)
    
    # Salvar arquivo
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
            file_size = len(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar arquivo: {str(e)}")
    
    # Criar registro no banco
    material = {
        "id": file_id,
        "title": title or file.filename,
        "description": description,
        "file_name": safe_filename,
        "original_name": file.filename,
        "file_type": file_ext.replace(".", ""),
        "file_size": file_size,
        "category": category,
        "tags": [t.strip() for t in tags.split(",") if t.strip()],
        "is_active": True,
        "download_count": 0,
        "uploaded_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.materials.insert_one(material)
    
    return {
        "message": "Material enviado com sucesso",
        "material": {k: v for k, v in material.items() if k != "_id"}
    }


@router.get("/materials")
async def list_materials(
    category: Optional[str] = None,
    tag: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lista materiais da biblioteca"""
    query = {"is_active": True}
    
    # Filtrar por categoria baseado no role
    if current_user["role"] == "contabilidade":
        query["category"] = {"$in": ["kit_contabilidade", "geral"]}
    elif current_user["role"] == "representante":
        query["category"] = {"$in": ["kit_representante", "geral"]}
    elif current_user["role"] == "empresa":
        query["category"] = {"$in": ["kit_empresa", "geral"]}
    elif current_user["role"] == "admin":
        if category:
            query["category"] = category
    else:
        query["category"] = "geral"
    
    if tag:
        query["tags"] = tag
    
    materials = await db.materials.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return materials


@router.get("/materials/admin")
async def list_all_materials(current_user: dict = Depends(get_current_user)):
    """Lista todos os materiais (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    materials = await db.materials.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    stats = {
        "total": len(materials),
        "by_category": {},
        "total_downloads": sum(m.get("download_count", 0) for m in materials)
    }
    for m in materials:
        cat = m.get("category", "geral")
        stats["by_category"][cat] = stats["by_category"].get(cat, 0) + 1
    
    return {"materials": materials, "stats": stats}


@router.get("/materials/download/{material_id}")
async def download_material(material_id: str, current_user: dict = Depends(get_current_user)):
    """Download de material"""
    material = await db.materials.find_one({"id": material_id}, {"_id": 0})
    if not material:
        raise HTTPException(status_code=404, detail="Material não encontrado")
    
    # Verificar permissão
    user_role = current_user["role"]
    mat_category = material.get("category", "geral")
    
    if user_role != "admin":
        allowed_categories = {
            "contabilidade": ["kit_contabilidade", "geral"],
            "representante": ["kit_representante", "geral"],
            "empresa": ["kit_empresa", "geral"]
        }
        if mat_category not in allowed_categories.get(user_role, ["geral"]):
            raise HTTPException(status_code=403, detail="Você não tem permissão para baixar este material")
    
    file_path = os.path.join(MATERIALS_UPLOAD_DIR, material["file_name"])
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado no servidor")
    
    # Incrementar contador
    await db.materials.update_one(
        {"id": material_id},
        {"$inc": {"download_count": 1}}
    )
    
    return FileResponse(
        file_path,
        filename=material.get("original_name", material["file_name"]),
        media_type="application/octet-stream"
    )


@router.put("/materials/{material_id}")
async def update_material(
    material_id: str,
    title: Optional[str] = None,
    description: Optional[str] = None,
    category: Optional[str] = None,
    tags: Optional[str] = None,
    is_active: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    """Atualiza material (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    material = await db.materials.find_one({"id": material_id})
    if not material:
        raise HTTPException(status_code=404, detail="Material não encontrado")
    
    update_fields = {}
    if title is not None:
        update_fields["title"] = title
    if description is not None:
        update_fields["description"] = description
    if category is not None:
        update_fields["category"] = category
    if tags is not None:
        update_fields["tags"] = [t.strip() for t in tags.split(",") if t.strip()]
    if is_active is not None:
        update_fields["is_active"] = is_active
    
    if update_fields:
        await db.materials.update_one({"id": material_id}, {"$set": update_fields})
    
    return {"message": "Material atualizado", "updated_fields": list(update_fields.keys())}


@router.delete("/materials/{material_id}")
async def delete_material(material_id: str, current_user: dict = Depends(get_current_user)):
    """Remove material (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    material = await db.materials.find_one({"id": material_id})
    if not material:
        raise HTTPException(status_code=404, detail="Material não encontrado")
    
    # Remover arquivo físico
    file_path = os.path.join(MATERIALS_UPLOAD_DIR, material["file_name"])
    if os.path.exists(file_path):
        os.remove(file_path)
    
    await db.materials.delete_one({"id": material_id})
    
    return {"message": "Material removido com sucesso"}


# ============ KITS PARA PARCEIROS ============

@router.get("/kit/contabilidade")
async def get_kit_contabilidade(current_user: dict = Depends(get_current_user)):
    """Retorna kit da contabilidade com materiais e link de indicação"""
    if current_user["role"] not in ["contabilidade", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    materials = await db.materials.find(
        {"category": "kit_contabilidade", "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    user = await db.users.find_one({"email": current_user["email"]}, {"_id": 0})
    
    ref_code = None
    indicator_link = None
    contract_signed = False
    
    if cont:
        ref_code = cont.get("ref_code") or cont["id"][:8]
        app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
        indicator_link = f"{app_url}/c/{ref_code}"
        contract_signed = cont.get("contract_accepted", False)
    
    if user:
        contract_signed = user.get("contract_signed", False) or contract_signed
    
    return {
        "materials": materials,
        "indicator_link": indicator_link,
        "ref_code": ref_code,
        "contract_signed": contract_signed,
        "kit_info": {
            "title": "Kit do Parceiro Contabilidade",
            "description": "Materiais exclusivos para você apresentar a solução NR-1 aos seus clientes",
            "items": [
                {"label": "Proposta Comercial", "tag": "proposta"},
                {"label": "Pitch de Vendas", "tag": "pitch"},
                {"label": "Roteiro de Apresentação", "tag": "roteiro"},
                {"label": "FAQ - Perguntas Frequentes", "tag": "faq"},
                {"label": "Contrato de Parceria", "tag": "contrato"},
                {"label": "Exemplos e Cases", "tag": "exemplos"}
            ]
        }
    }


@router.get("/kit/representante")
async def get_kit_representante(current_user: dict = Depends(get_current_user)):
    """Retorna kit do representante com materiais e link de indicação"""
    if current_user["role"] not in ["representante", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    materials = await db.materials.find(
        {"category": "kit_representante", "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    user = await db.users.find_one({"email": current_user["email"]}, {"_id": 0})
    
    ref_code = None
    indicator_link = None
    contract_signed = False
    
    if rep:
        ref_code = rep.get("ref_code") or rep["id"][:8]
        app_url = os.environ.get("APP_URL", "https://nr1psicossocial.com.br")
        indicator_link = f"{app_url}/r/{ref_code}"
        contract_signed = rep.get("contract_accepted", False)
    
    if user:
        contract_signed = user.get("contract_signed", False) or contract_signed
    
    return {
        "materials": materials,
        "indicator_link": indicator_link,
        "ref_code": ref_code,
        "contract_signed": contract_signed,
        "kit_info": {
            "title": "Kit do Representante Comercial",
            "description": "Materiais para prospectar e converter contabilidades parceiras",
            "items": [
                {"label": "Scripts de Abordagem", "tag": "script"},
                {"label": "Contrato de Representação", "tag": "contrato"},
                {"label": "Regras do Programa", "tag": "regras"},
                {"label": "Proposta para Contabilidades", "tag": "proposta"}
            ]
        }
    }


@router.get("/kit/empresa")
async def get_kit_empresa(current_user: dict = Depends(get_current_user)):
    """Retorna kit da empresa com materiais"""
    if current_user["role"] not in ["empresa", "admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    materials = await db.materials.find(
        {"category": "kit_empresa", "is_active": True},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    user = await db.users.find_one({"email": current_user["email"]}, {"_id": 0})
    contract_signed = user.get("contract_signed", False) if user else False
    
    return {
        "materials": materials,
        "contract_signed": contract_signed,
        "kit_info": {
            "title": "Kit da Empresa",
            "description": "Materiais de apoio para implementação da NR-1 Psicossocial",
            "items": [
                {"label": "Manual de Implementação", "tag": "manual"},
                {"label": "Guia de Aplicação", "tag": "guia"},
                {"label": "Templates de Comunicação", "tag": "templates"}
            ]
        }
    }


# ============ KITS PDF ============

@router.get("/kits/list")
async def list_available_kits(current_user: dict = Depends(get_current_user)):
    """Lista kits disponíveis para o usuário baseado no role"""
    user_role = current_user["role"]
    
    available = []
    for kit_id, kit_info in KITS_DISPONIVEIS.items():
        if user_role in kit_info["roles_allowed"]:
            available.append({
                "id": kit_id,
                "title": kit_info["title"],
                "description": kit_info["description"],
                "download_url": f"/api/kits/download/{kit_id}"
            })
    
    return {"kits": available, "user_role": user_role}


@router.get("/kits/download/{kit_id}")
async def download_kit_pdf(kit_id: str, current_user: dict = Depends(get_current_user)):
    """Download de kit PDF"""
    if kit_id not in KITS_DISPONIVEIS:
        raise HTTPException(status_code=404, detail="Kit não encontrado")
    
    kit_info = KITS_DISPONIVEIS[kit_id]
    user_role = current_user["role"]
    
    if user_role not in kit_info["roles_allowed"]:
        raise HTTPException(status_code=403, detail="Você não tem permissão para baixar este kit")
    
    # Verificar contrato
    if user_role != "admin":
        user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
        if user and not user.get("contract_signed", False):
            if user_role == "contabilidade":
                entity = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
                if not (entity and entity.get("contract_accepted", False)):
                    raise HTTPException(status_code=403, detail="Assine o contrato para baixar os kits")
            elif user_role == "representante":
                entity = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
                if not (entity and entity.get("contract_accepted", False)):
                    raise HTTPException(status_code=403, detail="Assine o contrato para baixar os kits")
    
    file_path = os.path.join(KITS_DIR, kit_info["filename"])
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Arquivo do kit não encontrado")
    
    # Log de download
    await db.billing_events.insert_one({
        "id": str(uuid.uuid4()),
        "type": "kit_download",
        "user_id": current_user["id"],
        "kit_id": kit_id,
        "message": f"Kit {kit_info['title']} baixado por {current_user['email']}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return FileResponse(
        file_path,
        filename=kit_info["filename"],
        media_type="application/pdf"
    )


@router.post("/kits/regenerate")
async def regenerate_kits(current_user: dict = Depends(get_current_user)):
    """Regenera todos os PDFs dos kits (Admin only)"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    try:
        from kit_pdf_generator import gerar_todos_os_kits
        generated = gerar_todos_os_kits(KITS_DIR)
        return {
            "message": "Kits regenerados com sucesso",
            "generated": generated
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao regenerar kits: {str(e)}")
