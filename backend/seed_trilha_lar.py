"""
Seed Trilha de Evidências - Cooperativa LAR
Cria uma trilha completa com todas as etapas e logs de atividade
"""

import asyncio
import os
import uuid
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'nr1_social')


async def main():
    print("=" * 60)
    print("🛤️  CRIANDO TRILHA DE EVIDÊNCIAS - COOPERATIVA LAR")
    print("=" * 60)
    
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    # Buscar empresa LAR
    empresa = await db.empresas.find_one({"razao_social": {"$regex": "LAR", "$options": "i"}})
    if not empresa:
        print("❌ Empresa LAR não encontrada!")
        return
    
    empresa_id = str(empresa["_id"])
    print(f"\n🏢 Empresa: {empresa.get('razao_social')}")
    print(f"   ID: {empresa_id}")
    
    # Buscar campanha
    campanha = await db.nr1_campanhas.find_one({})  # Pegar qualquer campanha da LAR
    if not campanha:
        print("❌ Campanha não encontrada!")
        return
    
    campanha_id = str(campanha["_id"])
    # Usar o empresa_id da campanha para consistência
    if campanha.get("empresa_id"):
        empresa_id = campanha.get("empresa_id")
    print(f"\n📋 Campanha: {campanha.get('titulo')}")
    
    # Criar Trilha
    trilha_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    # Buscar documentos já criados
    docs = await db.evidencias_nr1.find({"empresa_id": empresa_id}).to_list(100)
    print(f"\n📄 Documentos encontrados: {len(docs)}")
    
    # Logs de atividade da trilha
    activity_logs = []
    
    # =====================
    # ETAPA 1: ABERTURA
    # =====================
    etapa1_data = now - timedelta(days=25)
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": etapa1_data.isoformat(),
        "etapa_id": "abertura",
        "action": "etapa_iniciada",
        "description": "Etapa de Abertura da Campanha iniciada automaticamente",
        "user": "Sistema",
        "details": {"gatilho": "campaign_created"}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa1_data + timedelta(hours=2)).isoformat(),
        "etapa_id": "abertura",
        "action": "documento_gerado",
        "description": "Ata de Abertura gerada automaticamente",
        "user": "Sistema",
        "details": {"documento_tipo": "ata_abertura"}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa1_data + timedelta(days=1)).isoformat(),
        "etapa_id": "abertura",
        "action": "assinatura_coletada",
        "description": "Documento assinado por Maria Santos (RH)",
        "user": "Maria Santos",
        "details": {"role": "rh", "method": "digital"}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa1_data + timedelta(days=1, hours=1)).isoformat(),
        "etapa_id": "abertura",
        "action": "etapa_concluida",
        "description": "Etapa de Abertura concluída com sucesso",
        "user": "Sistema",
        "details": {"status": "completed"}
    })
    
    # =====================
    # ETAPA 2: CAMPANHA ATIVA
    # =====================
    etapa2_data = etapa1_data + timedelta(days=2)
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": etapa2_data.isoformat(),
        "etapa_id": "campanha",
        "action": "etapa_iniciada",
        "description": "Campanha de avaliação iniciada",
        "user": "Sistema",
        "details": {"total_colaboradores": 210}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa2_data + timedelta(days=3)).isoformat(),
        "etapa_id": "campanha",
        "action": "progresso_atualizado",
        "description": "50% de participação atingida",
        "user": "Sistema",
        "details": {"respostas": 105, "participacao": "50%"}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa2_data + timedelta(days=7)).isoformat(),
        "etapa_id": "campanha",
        "action": "lembrete_enviado",
        "description": "Lembrete enviado para 58 colaboradores pendentes",
        "user": "Sistema",
        "details": {"canal": "email", "destinatarios": 58}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa2_data + timedelta(days=10)).isoformat(),
        "etapa_id": "campanha",
        "action": "progresso_atualizado",
        "description": "90% de participação atingida",
        "user": "Sistema",
        "details": {"respostas": 189, "participacao": "90%"}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa2_data + timedelta(days=14)).isoformat(),
        "etapa_id": "campanha",
        "action": "etapa_concluida",
        "description": "Campanha encerrada com 92.9% de participação",
        "user": "Sistema",
        "details": {"respostas_finais": 195, "participacao_final": "92.9%"}
    })
    
    # =====================
    # ETAPA 3: RESULTADOS
    # =====================
    etapa3_data = etapa2_data + timedelta(days=15)
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": etapa3_data.isoformat(),
        "etapa_id": "resultados",
        "action": "etapa_iniciada",
        "description": "Processamento de resultados iniciado",
        "user": "Sistema",
        "details": {}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa3_data + timedelta(hours=2)).isoformat(),
        "etapa_id": "resultados",
        "action": "analise_concluida",
        "description": "Análise estatística concluída para 10 setores",
        "user": "Sistema",
        "details": {"setores_alto_risco": 4, "setores_medio_risco": 3, "setores_baixo_risco": 3}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa3_data + timedelta(hours=4)).isoformat(),
        "etapa_id": "resultados",
        "action": "documento_gerado",
        "description": "Relatório Consolidado de Resultados gerado",
        "user": "Sistema",
        "details": {"paginas": 45, "graficos": 28}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa3_data + timedelta(days=2)).isoformat(),
        "etapa_id": "resultados",
        "action": "reuniao_agendada",
        "description": "Reunião de apresentação agendada com gestores",
        "user": "Maria Santos",
        "details": {"data": (etapa3_data + timedelta(days=5)).strftime("%Y-%m-%d"), "participantes": 12}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa3_data + timedelta(days=5)).isoformat(),
        "etapa_id": "resultados",
        "action": "reuniao_realizada",
        "description": "Apresentação de resultados realizada para gestores",
        "user": "Maria Santos",
        "details": {"presentes": 10, "duracao_minutos": 90}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa3_data + timedelta(days=5, hours=2)).isoformat(),
        "etapa_id": "resultados",
        "action": "assinatura_coletada",
        "description": "Ata de Apresentação assinada por participantes",
        "user": "Sistema",
        "details": {"assinaturas": 10}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa3_data + timedelta(days=6)).isoformat(),
        "etapa_id": "resultados",
        "action": "etapa_concluida",
        "description": "Etapa de Resultados concluída",
        "user": "Sistema",
        "details": {}
    })
    
    # =====================
    # ETAPA 4: PLANO DE AÇÃO
    # =====================
    etapa4_data = etapa3_data + timedelta(days=7)
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": etapa4_data.isoformat(),
        "etapa_id": "plano_acao",
        "action": "etapa_iniciada",
        "description": "Elaboração do Plano de Ação iniciada",
        "user": "Sistema",
        "details": {}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa4_data + timedelta(days=2)).isoformat(),
        "etapa_id": "plano_acao",
        "action": "acoes_sugeridas",
        "description": "Sistema sugeriu 34 ações da biblioteca",
        "user": "Sistema",
        "details": {"acoes_sugeridas": 34, "baseado_em": "riscos identificados"}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa4_data + timedelta(days=5)).isoformat(),
        "etapa_id": "plano_acao",
        "action": "acoes_selecionadas",
        "description": "RH selecionou 34 ações para os 10 setores",
        "user": "Maria Santos",
        "details": {"acoes_selecionadas": 34, "setores_cobertos": 10}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa4_data + timedelta(days=7)).isoformat(),
        "etapa_id": "plano_acao",
        "action": "documento_gerado",
        "description": "10 Planos de Ação Inteligentes gerados",
        "user": "Sistema",
        "details": {"planos": 10}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa4_data + timedelta(days=8)).isoformat(),
        "etapa_id": "plano_acao",
        "action": "assinatura_coletada",
        "description": "Planos assinados pelos gestores de cada setor",
        "user": "Sistema",
        "details": {"assinaturas": 10}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa4_data + timedelta(days=9)).isoformat(),
        "etapa_id": "plano_acao",
        "action": "etapa_concluida",
        "description": "Planos de Ação aprovados e publicados",
        "user": "Sistema",
        "details": {}
    })
    
    # =====================
    # ETAPA 5: DOSSIÊ
    # =====================
    etapa5_data = etapa4_data + timedelta(days=10)
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": etapa5_data.isoformat(),
        "etapa_id": "dossie",
        "action": "etapa_iniciada",
        "description": "Compilação do Dossiê Final iniciada",
        "user": "Sistema",
        "details": {}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa5_data + timedelta(hours=4)).isoformat(),
        "etapa_id": "dossie",
        "action": "documento_gerado",
        "description": "Dossiê compilado com 26 documentos",
        "user": "Sistema",
        "details": {"documentos": 26, "paginas_total": 180}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa5_data + timedelta(days=1)).isoformat(),
        "etapa_id": "dossie",
        "action": "assinatura_solicitada",
        "description": "Solicitação de assinatura enviada para diretoria",
        "user": "Maria Santos",
        "details": {"destinatarios": ["Diretor Administrativo", "Diretor de RH"]}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa5_data + timedelta(days=2)).isoformat(),
        "etapa_id": "dossie",
        "action": "assinatura_coletada",
        "description": "Dossiê assinado pela Diretoria",
        "user": "Diretoria LAR",
        "details": {"method": "digital", "certificado": True}
    })
    
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa5_data + timedelta(days=2, hours=1)).isoformat(),
        "etapa_id": "dossie",
        "action": "etapa_concluida",
        "description": "Dossiê Final arquivado na Central de Evidências",
        "user": "Sistema",
        "details": {"arquivo_permanente": True}
    })
    
    # =====================
    # ETAPA 6: TRILHA CONCLUÍDA
    # =====================
    activity_logs.append({
        "id": str(uuid.uuid4()),
        "timestamp": (etapa5_data + timedelta(days=2, hours=2)).isoformat(),
        "etapa_id": "conclusao",
        "action": "trilha_concluida",
        "description": "🎉 Trilha NR-1 concluída com sucesso! Empresa em conformidade.",
        "user": "Sistema",
        "details": {
            "duracao_dias": 52,
            "documentos_gerados": 26,
            "assinaturas_coletadas": 35,
            "setores_avaliados": 10,
            "acoes_definidas": 34,
            "status_final": "Em Conformidade"
        }
    })
    
    # Definir etapas da trilha
    etapas = [
        {
            "id": "abertura",
            "ordem": 1,
            "nome": "Abertura da Campanha",
            "status": "completed",
            "data_inicio": etapa1_data.isoformat(),
            "data_conclusao": (etapa1_data + timedelta(days=1, hours=1)).isoformat(),
            "documento_id": None,
            "assinaturas": [{"role": "rh", "nome": "Maria Santos", "data": (etapa1_data + timedelta(days=1)).isoformat(), "status": "signed"}]
        },
        {
            "id": "campanha",
            "ordem": 2,
            "nome": "Execução da Campanha",
            "status": "completed",
            "data_inicio": etapa2_data.isoformat(),
            "data_conclusao": (etapa2_data + timedelta(days=14)).isoformat(),
            "metricas": {"participacao": "92.9%", "respostas": 195}
        },
        {
            "id": "resultados",
            "ordem": 3,
            "nome": "Análise de Resultados",
            "status": "completed",
            "data_inicio": etapa3_data.isoformat(),
            "data_conclusao": (etapa3_data + timedelta(days=6)).isoformat(),
            "documento_id": None,
            "assinaturas": [
                {"role": "rh", "nome": "Maria Santos", "data": (etapa3_data + timedelta(days=5)).isoformat(), "status": "signed"},
                {"role": "gestores", "nome": "10 Gestores", "data": (etapa3_data + timedelta(days=5)).isoformat(), "status": "signed"}
            ]
        },
        {
            "id": "plano_acao",
            "ordem": 4,
            "nome": "Plano de Ação",
            "status": "completed",
            "data_inicio": etapa4_data.isoformat(),
            "data_conclusao": (etapa4_data + timedelta(days=9)).isoformat(),
            "metricas": {"acoes_definidas": 34, "setores_cobertos": 10}
        },
        {
            "id": "dossie",
            "ordem": 5,
            "nome": "Dossiê Final",
            "status": "completed",
            "data_inicio": etapa5_data.isoformat(),
            "data_conclusao": (etapa5_data + timedelta(days=2, hours=1)).isoformat(),
            "assinaturas": [
                {"role": "rh", "nome": "Maria Santos", "data": (etapa5_data + timedelta(days=1)).isoformat(), "status": "signed"},
                {"role": "diretoria", "nome": "Diretoria LAR", "data": (etapa5_data + timedelta(days=2)).isoformat(), "status": "signed"}
            ]
        }
    ]
    
    # Criar documento da trilha
    trilha = {
        "id": trilha_id,
        "empresa_id": empresa_id,
        "campanha_id": campanha_id,
        "tipo": "nr1_padrao",
        "nome": f"Trilha NR-1 - {campanha.get('titulo')}",
        "descricao": "Ciclo completo de avaliação psicossocial NR-1 da Cooperativa LAR",
        "status": "completed",
        "data_criacao": etapa1_data.isoformat(),
        "data_inicio": etapa1_data.isoformat(),
        "data_conclusao": (etapa5_data + timedelta(days=2, hours=2)).isoformat(),
        "etapas": etapas,
        "activity_logs": activity_logs,
        "metricas": {
            "duracao_dias": 52,
            "documentos_gerados": 26,
            "assinaturas_coletadas": 35,
            "participacao_campanha": "92.9%",
            "setores_avaliados": 10,
            "setores_alto_risco": 4,
            "setores_medio_risco": 3,
            "setores_baixo_risco": 3,
            "acoes_definidas": 34
        },
        "created_at": etapa1_data.isoformat(),
        "updated_at": now.isoformat()
    }
    
    # Salvar trilha
    await db.trilhas_evidencias.delete_many({"empresa_id": empresa_id})
    await db.trilhas_evidencias.insert_one(trilha)
    
    print(f"\n✅ TRILHA CRIADA COM SUCESSO!")
    print(f"\n📊 RESUMO DA TRILHA:")
    print(f"   - ID: {trilha_id}")
    print(f"   - Etapas: {len(etapas)}")
    print(f"   - Logs de atividade: {len(activity_logs)}")
    print(f"   - Status: CONCLUÍDA")
    print(f"\n📝 LOGS DE ATIVIDADE:")
    for log in activity_logs[-5:]:
        print(f"   [{log['timestamp'][:10]}] {log['description']}")
    
    print(f"\n🎉 Trilha de evidências da LAR pronta para demonstração!")
    
    client.close()


if __name__ == "__main__":
    asyncio.run(main())
