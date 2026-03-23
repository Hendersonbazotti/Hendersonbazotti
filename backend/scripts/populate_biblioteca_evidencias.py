"""
Script para popular a Biblioteca de Evidências com dados de demonstração
Cria:
1. Documentos arquivados de exemplo
2. Eventos na trilha de evidências
3. Dossiê de exemplo
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
import uuid
from datetime import datetime, timezone, timedelta
import random
from dotenv import load_dotenv

load_dotenv()

client = None
db = None

def generate_id():
    return str(uuid.uuid4())

async def init_db():
    global client, db
    mongo_url = os.environ.get('MONGO_URL')
    db_name = os.environ.get('DB_NAME', 'nr1social_db')
    print(f"Conectando ao banco: {db_name}")
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    return db

async def get_empresa_e_campanha():
    """Buscar empresa e campanha existentes"""
    empresa = await db.empresas.find_one({}, {"_id": 0})
    campanha = await db.nr1_campaigns.find_one({}, {"_id": 0})
    
    if not empresa:
        print("Nenhuma empresa encontrada. Execute o seed primeiro.")
        return None, None
    
    if not campanha:
        print("Nenhuma campanha encontrada. Execute o seed primeiro.")
        return None, None
    
    return empresa, campanha

async def criar_evidencias_arquivadas(empresa, campanha):
    """Criar documentos arquivados na biblioteca"""
    
    await db.biblioteca_evidencias.delete_many({"empresa_id": empresa["id"]})
    
    setores = [
        {"nome": "Produção", "responsavel": "Carlos Silva", "colaboradores": 25},
        {"nome": "Administrativo", "responsavel": "Maria Santos", "colaboradores": 10},
        {"nome": "Logística", "responsavel": "João Oliveira", "colaboradores": 15}
    ]
    
    evidencias_criadas = []
    now = datetime.now(timezone.utc)
    
    for setor in setores:
        setor_id = generate_id()
        doc_id = generate_id()
        
        # Simular colaboradores que assinaram
        colaboradores_assinados = []
        confirmaram_sim = 0
        confirmaram_nao = 0
        expirados = 0
        
        for i in range(setor["colaboradores"]):
            participou = random.choice([True, True, True, False])  # 75% sim
            status = "assinado" if random.random() > 0.1 else "expirado"  # 10% expirado
            
            if status == "assinado":
                if participou:
                    confirmaram_sim += 1
                else:
                    confirmaram_nao += 1
            else:
                expirados += 1
            
            colaboradores_assinados.append({
                "id": generate_id(),
                "colaborador_nome": f"Colaborador {i+1} - {setor['nome']}",
                "colaborador_email": f"colab{i+1}.{setor['nome'].lower()}@empresa.com.br",
                "participou": participou if status == "assinado" else None,
                "status": status,
                "assinatura": {
                    "data": (now - timedelta(days=random.randint(1, 5))).isoformat(),
                    "tipo": "SIM" if participou else "NAO"
                } if status == "assinado" else None
            })
        
        # Criar evidência arquivada
        evidencia = {
            "id": doc_id,
            "tipo": "plano_acao_arquivado",
            "empresa_id": empresa["id"],
            "campaign_id": campanha["id"],
            "campanha_nome": campanha.get("name", "Avaliação NR-1"),
            "setor_id": setor_id,
            "setor_nome": setor["nome"],
            "titulo": f"Plano de Ação - {setor['nome']}",
            "assinatura_responsavel": {
                "nome": setor["responsavel"],
                "email": f"{setor['responsavel'].lower().replace(' ', '.')}@empresa.com.br",
                "data": (now - timedelta(days=7)).isoformat(),
                "confirmou_execucao": True
            },
            "assinaturas_colaboradores": colaboradores_assinados,
            "total_colaboradores": setor["colaboradores"],
            "confirmaram_participacao": confirmaram_sim,
            "nao_confirmaram": confirmaram_nao,
            "pendentes_expirados": expirados,
            "arquivado_em": (now - timedelta(days=1)).isoformat(),
            "arquivado_em_br": (now - timedelta(days=1)).strftime("%d/%m/%Y %H:%M:%S"),
            "created_at": (now - timedelta(days=14)).isoformat()
        }
        
        await db.biblioteca_evidencias.insert_one(evidencia)
        evidencias_criadas.append(evidencia)
        print(f"  ✅ Evidência arquivada: {setor['nome']} - {confirmaram_sim} SIM / {confirmaram_nao} NÃO / {expirados} expirados")
    
    return evidencias_criadas

async def criar_trilha_evidencias(empresa, campanha, evidencias):
    """Criar eventos na trilha de evidências"""
    
    await db.evidence_trail.delete_many({"campaign_id": campanha["id"]})
    
    now = datetime.now(timezone.utc)
    eventos = []
    
    # Evento 1: Campanha criada
    evento = {
        "id": generate_id(),
        "campaign_id": campanha["id"],
        "empresa_id": empresa["id"],
        "event_type": "campaign_created",
        "description": f"Campanha '{campanha.get('name', 'Avaliação NR-1')}' criada",
        "timestamp": (now - timedelta(days=30)).isoformat(),
        "timestamp_br": (now - timedelta(days=30)).strftime("%d/%m/%Y %H:%M:%S"),
        "metadata": {"campaign_name": campanha.get("name")}
    }
    eventos.append(evento)
    
    # Eventos para cada setor/evidência
    for evidencia in evidencias:
        setor_nome = evidencia["setor_nome"]
        setor_id = evidencia["setor_id"]
        
        # Plano de ação gerado
        eventos.append({
            "id": generate_id(),
            "campaign_id": campanha["id"],
            "empresa_id": empresa["id"],
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "event_type": "action_plan_generated",
            "description": f"Plano de ação gerado para setor '{setor_nome}'",
            "timestamp": (now - timedelta(days=14)).isoformat(),
            "timestamp_br": (now - timedelta(days=14)).strftime("%d/%m/%Y %H:%M:%S"),
            "metadata": {"risk_level": "alto"}
        })
        
        # Documento enviado para responsável
        eventos.append({
            "id": generate_id(),
            "campaign_id": campanha["id"],
            "empresa_id": empresa["id"],
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "event_type": "document_sent_to_responsible",
            "description": f"Documento enviado para {evidencia['assinatura_responsavel']['nome']} - Responsável pelo setor '{setor_nome}'",
            "timestamp": (now - timedelta(days=10)).isoformat(),
            "timestamp_br": (now - timedelta(days=10)).strftime("%d/%m/%Y %H:%M:%S"),
            "user_name": evidencia['assinatura_responsavel']['nome'],
            "metadata": {"document_id": evidencia["id"]}
        })
        
        # Responsável assinou
        eventos.append({
            "id": generate_id(),
            "campaign_id": campanha["id"],
            "empresa_id": empresa["id"],
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "event_type": "responsible_signed",
            "description": f"{evidencia['assinatura_responsavel']['nome']} ASSINOU o plano de ação - Confirmou execução das ações no setor '{setor_nome}'",
            "timestamp": (now - timedelta(days=7)).isoformat(),
            "timestamp_br": (now - timedelta(days=7)).strftime("%d/%m/%Y %H:%M:%S"),
            "user_name": evidencia['assinatura_responsavel']['nome'],
            "metadata": {"document_id": evidencia["id"]}
        })
        
        # Documento enviado para colaboradores
        eventos.append({
            "id": generate_id(),
            "campaign_id": campanha["id"],
            "empresa_id": empresa["id"],
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "event_type": "document_sent_to_collaborators",
            "description": f"Documento distribuído para {evidencia['total_colaboradores']} colaboradores do setor '{setor_nome}'",
            "timestamp": (now - timedelta(days=7)).isoformat(),
            "timestamp_br": (now - timedelta(days=7)).strftime("%d/%m/%Y %H:%M:%S"),
            "metadata": {"document_id": evidencia["id"], "collaborator_count": evidencia['total_colaboradores']}
        })
        
        # Alguns colaboradores confirmaram
        for i in range(min(5, evidencia['confirmaram_participacao'])):
            eventos.append({
                "id": generate_id(),
                "campaign_id": campanha["id"],
                "empresa_id": empresa["id"],
                "setor_id": setor_id,
                "setor_nome": setor_nome,
                "event_type": "collaborator_confirmed",
                "description": f"Colaborador {i+1} confirmou: SIM - Participou",
                "timestamp": (now - timedelta(days=random.randint(2, 6))).isoformat(),
                "timestamp_br": (now - timedelta(days=random.randint(2, 6))).strftime("%d/%m/%Y %H:%M:%S"),
                "user_name": f"Colaborador {i+1}",
                "metadata": {"document_id": evidencia["id"], "participated": True}
            })
        
        # Documento arquivado
        eventos.append({
            "id": generate_id(),
            "campaign_id": campanha["id"],
            "empresa_id": empresa["id"],
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "event_type": "document_archived",
            "description": f"Documento do setor '{setor_nome}' ARQUIVADO na Biblioteca de Evidências",
            "timestamp": (now - timedelta(days=1)).isoformat(),
            "timestamp_br": (now - timedelta(days=1)).strftime("%d/%m/%Y %H:%M:%S"),
            "metadata": {"document_id": evidencia["id"], "archive_id": evidencia["id"]}
        })
    
    # Inserir todos os eventos
    for evento in eventos:
        await db.evidence_trail.insert_one(evento)
    
    print(f"✅ Trilha de evidências criada: {len(eventos)} eventos")
    return eventos

async def main():
    print("\n" + "="*60)
    print("📚 POPULANDO BIBLIOTECA DE EVIDÊNCIAS")
    print("="*60 + "\n")
    
    await init_db()
    
    empresa, campanha = await get_empresa_e_campanha()
    if not empresa or not campanha:
        return
    
    print(f"✅ Usando empresa: {empresa.get('name')}")
    print(f"✅ Usando campanha: {campanha.get('name')}\n")
    
    print("📁 Criando evidências arquivadas...")
    evidencias = await criar_evidencias_arquivadas(empresa, campanha)
    
    print("\n📋 Criando trilha de evidências...")
    await criar_trilha_evidencias(empresa, campanha, evidencias)
    
    print("\n" + "="*60)
    print("✅ BIBLIOTECA DE EVIDÊNCIAS POPULADA COM SUCESSO!")
    print("="*60)
    print("\n📝 Acesse:")
    print("   /dashboard/empresa/biblioteca-evidencias")
    print("="*60 + "\n")

if __name__ == "__main__":
    asyncio.run(main())
