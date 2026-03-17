"""
Script para criar documentos de plano de ação para a demonstração
Usa a collection documentos_plano_acao que é lida pelo fluxo hierárquico
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone, timedelta
import uuid
import os

# Conexão MongoDB
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)
db = client.contabilidade_nr1

COOPERATIVA_ID = "69b93b88105343918ed84f8d"

async def get_campanha(empresa_id: str):
    """Busca campanha concluída"""
    campanha = await db.nr1_campaigns.find_one({
        "empresa_id": empresa_id,
        "status": {"$in": ["concluida", "encerrada", "closed"]}
    })
    return campanha

async def get_setores(empresa_id: str):
    """Busca setores da empresa"""
    setores = await db.setores.find({"empresa_id": empresa_id}).to_list(100)
    if not setores:
        setores = await db.nr1_departments.find({"empresa_id": empresa_id}).to_list(100)
    return setores

async def get_colaboradores_setor(empresa_id: str, setor_nome: str):
    """Busca colaboradores de um setor"""
    colabs = await db.colaboradores.find({
        "empresa_id": empresa_id,
        "$or": [
            {"setor": setor_nome},
            {"setor_nome": setor_nome},
            {"departamento": setor_nome}
        ]
    }).to_list(30)
    return colabs

async def criar_documentos_plano_acao():
    """Cria documentos de plano de ação na collection correta"""
    
    print("🚀 Criando documentos de plano de ação...")
    
    # Limpar documentos antigos
    await db.documentos_plano_acao.delete_many({"empresa_id": COOPERATIVA_ID})
    await db.documentos_plano_acao_colaboradores.delete_many({"empresa_id": COOPERATIVA_ID})
    print("   🗑️ Documentos antigos removidos")
    
    campanha = await get_campanha(COOPERATIVA_ID)
    if not campanha:
        print("   ⚠️ Nenhuma campanha encontrada")
        return
    
    campanha_id = str(campanha.get("_id", campanha.get("id", "")))
    campanha_nome = campanha.get("name", campanha.get("titulo", "Campanha NR-1"))
    print(f"   📊 Campanha: {campanha_nome}")
    
    setores = await get_setores(COOPERATIVA_ID)
    print(f"   📂 Setores: {len(setores)}")
    
    # Níveis de risco por setor
    riscos = {
        "Produção": ("alto", 3.8),
        "Logística": ("medio", 2.5),
        "Administrativo": ("baixo", 1.8),
        "Comercial": ("medio", 2.6),
        "Financeiro": ("baixo", 1.5),
        "RH": ("baixo", 1.2),
        "TI": ("medio", 2.3)
    }
    
    now = datetime.now(timezone.utc)
    docs_criados = 0
    
    for setor in setores[:7]:
        setor_id = str(setor.get("_id", setor.get("id", "")))
        setor_nome = setor.get("nome", setor.get("name", "Setor"))
        
        nivel, score = riscos.get(setor_nome, ("medio", 2.5))
        colaboradores = await get_colaboradores_setor(COOPERATIVA_ID, setor_nome)
        
        # Definir status baseado no índice
        idx = docs_criados
        if idx < 2:
            status = "arquivado"  # Já concluído e arquivado
        elif idx < 4:
            status = "aguardando_colaboradores"  # Responsável assinou, aguardando colaboradores
        else:
            status = "aguardando_responsavel"  # Novo, aguardando responsável
        
        # Criar documento principal
        doc_id = str(uuid.uuid4())
        
        # Ações do plano baseadas no nível de risco
        acoes = []
        if nivel == "alto":
            acoes = [
                {"id": "acao_001", "descricao": "Implementar programa de pausas regulares", "prazo": "30 dias", "responsavel": "Gestor"},
                {"id": "acao_002", "descricao": "Realizar treinamento sobre gestão de estresse", "prazo": "45 dias", "responsavel": "RH"},
                {"id": "acao_003", "descricao": "Revisar carga de trabalho e redistribuir demandas", "prazo": "15 dias", "responsavel": "Gestor"},
                {"id": "acao_008", "descricao": "Criar canal de escuta ativa", "prazo": "7 dias", "responsavel": "RH"},
            ]
        elif nivel == "medio":
            acoes = [
                {"id": "acao_011", "descricao": "Realizar reuniões semanais de feedback", "prazo": "Imediato", "responsavel": "Gestor"},
                {"id": "acao_016", "descricao": "Capacitar gestores em liderança humanizada", "prazo": "60 dias", "responsavel": "RH"},
            ]
        else:
            acoes = [
                {"id": "acao_020", "descricao": "Manter práticas atuais de bem-estar", "prazo": "Contínuo", "responsavel": "RH"},
            ]
        
        documento = {
            "id": doc_id,
            "empresa_id": COOPERATIVA_ID,
            "campaign_id": campanha_id,
            "campaign_name": campanha_nome,
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "tipo": "plano_acao",
            "titulo": f"Plano de Ação - {setor_nome}",
            "status": status,
            "risco_geral": {
                "nivel": nivel,
                "score_geral": score,
                "prazo_reavaliacao_dias": 30 if nivel == "alto" else 60 if nivel == "medio" else 90
            },
            "dimensoes_criticas": [
                {"nome": "Carga de Trabalho", "classificacao": nivel, "score": score},
                {"nome": "Saúde Mental", "classificacao": "medio" if nivel != "baixo" else "baixo", "score": score - 0.3}
            ],
            "acoes_recomendadas": acoes,
            "total_respostas": len(colaboradores) or 15,
            "responsavel_setor": {
                "nome": f"Gestor {setor_nome}",
                "email": f"gestor.{setor_nome.lower().replace(' ', '')}@cooperativa.piloto.com",
                "cargo": "Gestor de Setor"
            },
            "assinatura_responsavel": {
                "assinado": status != "aguardando_responsavel",
                "data": (now - timedelta(days=2)).isoformat() if status != "aguardando_responsavel" else None,
                "nome": f"Gestor {setor_nome}" if status != "aguardando_responsavel" else None
            },
            "total_colaboradores": len(colaboradores) or 15,
            "colaboradores_confirmados": 0 if status == "aguardando_responsavel" else (len(colaboradores) // 2 if status == "aguardando_colaboradores" else len(colaboradores)),
            "prazo_execucao_dias": 30 if nivel == "alto" else 60,
            "data_envio": (now - timedelta(days=5)).isoformat(),
            "created_at": (now - timedelta(days=7)).isoformat(),
            "updated_at": now.isoformat()
        }
        
        await db.documentos_plano_acao.insert_one(documento)
        
        # Criar documentos para colaboradores (se já passou da fase do responsável)
        if status in ["aguardando_colaboradores", "arquivado"]:
            for i, colab in enumerate(colaboradores[:15]):
                colab_doc = {
                    "id": str(uuid.uuid4()),
                    "documento_pai_id": doc_id,
                    "empresa_id": COOPERATIVA_ID,
                    "setor_id": setor_id,
                    "setor_nome": setor_nome,
                    "colaborador_id": str(colab.get("_id", colab.get("id", ""))),
                    "nome": colab.get("nome", f"Colaborador {i+1}"),
                    "email": colab.get("email", f"colab{i}@empresa.com"),
                    "cpf": colab.get("cpf", ""),
                    "confirmado": status == "arquivado" or i < len(colaboradores) // 2,
                    "data_confirmacao": (now - timedelta(hours=i*2)).isoformat() if (status == "arquivado" or i < len(colaboradores) // 2) else None,
                    "created_at": (now - timedelta(days=3)).isoformat()
                }
                await db.documentos_plano_acao_colaboradores.insert_one(colab_doc)
        
        docs_criados += 1
        print(f"   ✅ {documento['titulo']} ({status})")
    
    print(f"\n✅ Total de documentos criados: {docs_criados}")

async def main():
    try:
        await criar_documentos_plano_acao()
        print("\n🎉 Concluído!")
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(main())
