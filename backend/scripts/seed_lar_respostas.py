#!/usr/bin/env python3
"""
Script para simular respostas reais dos 50 colaboradores da Cooperativa Lar
na campanha NR-1 de Março 2026.

As respostas serão variadas para gerar diferentes níveis de risco por setor.
"""

import asyncio
import os
import uuid
import random
from datetime import datetime, timezone, timedelta
from motor.motor_asyncio import AsyncIOMotorClient

# Configurações
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "contabilidade_nr1")
EMPRESA_ID = "4dd9d5be-d5c2-4b95-a676-b29891fb0470"
CAMPAIGN_ID = "5608a623-e6f4-41b0-8dc9-a4a011f71d56"

# IDs dos setores
SETORES = {
    "269bbb82-bbc5-4c09-937a-127e93b5d486": "Administrativo",
    "a376a304-f67d-4321-aace-bd37fb672e64": "Produção",
    "fa34627a-8575-4d95-828c-1f2f808da85d": "Logística",
    "5a13329f-3a23-43c0-b65b-077e8a52ac04": "Comercial",
    "c6e78735-b798-4ff1-a52a-869633f2a2cb": "Recursos Humanos"
}

# Perfis de risco por setor (para simular cenários realistas)
# Score vai de 1 (discordo totalmente) a 5 (concordo totalmente)
# Quanto MAIOR o score, MAIOR o risco
PERFIS_RISCO = {
    "Produção": {"media": 3.8, "variacao": 0.8},      # Risco ALTO
    "Logística": {"media": 3.5, "variacao": 0.7},    # Risco MÉDIO-ALTO
    "Comercial": {"media": 2.8, "variacao": 0.6},    # Risco MÉDIO
    "Administrativo": {"media": 2.3, "variacao": 0.5}, # Risco BAIXO
    "Recursos Humanos": {"media": 2.0, "variacao": 0.4} # Risco BAIXO
}

# As 15 perguntas do questionário NR-1 Psicossocial
PERGUNTAS = [
    "Minha carga de trabalho está acima do que consigo cumprir no horário normal",
    "Tenho dificuldade em equilibrar trabalho e vida pessoal",
    "Sinto pressão excessiva para atingir metas",
    "Meu trabalho me causa estresse frequentemente",
    "Não tenho autonomia para tomar decisões no meu trabalho",
    "A comunicação na empresa é falha ou confusa",
    "Não recebo feedback adequado sobre meu desempenho",
    "Sinto insegurança em relação ao meu emprego",
    "O ambiente de trabalho é hostil ou conflituoso",
    "Não tenho oportunidades de crescimento profissional",
    "Sofro ou presencio situações de assédio moral",
    "Minha saúde física foi afetada pelo trabalho",
    "Tenho dificuldade para dormir por causa do trabalho",
    "Sinto que meu trabalho não é valorizado",
    "Gostaria de mudar de emprego se tivesse oportunidade"
]


async def simular_respostas(db):
    """Simula respostas realistas para todos os colaboradores"""
    print("\n" + "="*60)
    print("SIMULANDO RESPOSTAS NR-1 - COOPERATIVA LAR")
    print("="*60)
    
    # Buscar todos os colaboradores
    colaboradores = await db.colaboradores.find(
        {"empresa_id": EMPRESA_ID},
        {"_id": 0}
    ).to_list(100)
    
    print(f"Colaboradores encontrados: {len(colaboradores)}")
    
    respostas_criadas = 0
    resultados_setor = {setor: [] for setor in SETORES.values()}
    
    for colab in colaboradores:
        setor_id = colab.get("setor_id")
        setor_nome = SETORES.get(setor_id, "Desconhecido")
        perfil = PERFIS_RISCO.get(setor_nome, {"media": 3.0, "variacao": 0.5})
        
        # Gerar respostas para as 15 perguntas
        respostas = {}
        total_score = 0
        
        for i in range(1, 16):
            # Score baseado no perfil do setor + variação individual
            base = perfil["media"]
            var = perfil["variacao"]
            score = max(1, min(5, round(random.gauss(base, var))))
            respostas[f"q{i}"] = score
            total_score += score
        
        # Calcular nível de risco
        media = total_score / 15
        if media >= 3.5:
            nivel_risco = "alto"
        elif media >= 2.5:
            nivel_risco = "medio"
        else:
            nivel_risco = "baixo"
        
        # Criar documento de resposta
        resposta = {
            "id": str(uuid.uuid4()),
            "campaign_id": CAMPAIGN_ID,
            "company_id": EMPRESA_ID,
            "tenant_id": EMPRESA_ID,
            "employee_id": colab["id"],
            "department_id": setor_id,
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "shift_id": colab.get("turno_id"),
            "answers": respostas,
            "total_score": total_score,
            "average_score": round(media, 2),
            "risk_level": nivel_risco,
            "is_anonymous": True,
            "submitted_at": (datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 72))).isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.nr1_responses.update_one(
            {"id": resposta["id"]},
            {"$set": resposta},
            upsert=True
        )
        
        resultados_setor[setor_nome].append(media)
        respostas_criadas += 1
    
    print(f"\n✅ {respostas_criadas} respostas criadas")
    
    # Mostrar estatísticas por setor
    print("\n📊 Estatísticas por Setor:")
    for setor, scores in resultados_setor.items():
        if scores:
            media_setor = sum(scores) / len(scores)
            nivel = "ALTO" if media_setor >= 3.5 else "MÉDIO" if media_setor >= 2.5 else "BAIXO"
            print(f"   {setor}: {len(scores)} respostas, média {media_setor:.2f} - Risco {nivel}")
    
    return respostas_criadas


async def calcular_resultados_setor(db):
    """Calcula e salva resultados consolidados por setor"""
    print("\n" + "="*60)
    print("CALCULANDO RESULTADOS POR SETOR")
    print("="*60)
    
    for setor_id, setor_nome in SETORES.items():
        # Buscar respostas do setor
        respostas = await db.nr1_responses.find(
            {"campaign_id": CAMPAIGN_ID, "setor_id": setor_id},
            {"_id": 0}
        ).to_list(100)
        
        if len(respostas) < 5:
            print(f"⚠️ {setor_nome}: {len(respostas)} respostas (mínimo 5 para anonimato)")
            continue
        
        # Calcular médias
        scores = [r["average_score"] for r in respostas]
        media_setor = sum(scores) / len(scores)
        
        # Determinar faixa de risco
        if media_setor >= 3.5:
            faixa = "alto"
            fatores = ["Sobrecarga de trabalho", "Pressão por metas", "Estresse frequente"]
        elif media_setor >= 2.5:
            faixa = "medio"
            fatores = ["Comunicação deficiente", "Falta de feedback"]
        else:
            faixa = "baixo"
            fatores = []
        
        # Salvar resultado do setor
        resultado = {
            "id": f"sr-lar-{setor_id}",
            "campaign_id": CAMPAIGN_ID,
            "empresa_id": EMPRESA_ID,
            "company_id": EMPRESA_ID,
            "setor_id": setor_id,
            "setor_nome": setor_nome,
            "sector_id": setor_id,
            "sector_name": setor_nome,
            "total_colaboradores_setor": len(respostas),
            "total_respondentes_setor": len(respostas),
            "employee_count": len(respostas),
            "response_count": len(respostas),
            "taxa_participacao_setor": 100.0,
            "score_setor": round(media_setor * 20, 1),  # Convertendo para escala 0-100
            "risk_score": round(media_setor * 20, 1),
            "faixa_risco_setor": faixa,
            "risk_level": faixa,
            "fatores_criticos": fatores,
            "anonimato_ok": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.nr1_sector_results.update_one(
            {"id": resultado["id"]},
            {"$set": resultado},
            upsert=True
        )
        
        # Também salvar em high_risk_sectors se for alto risco
        if faixa in ["alto", "medio"]:
            hrs = {
                "id": f"hrs-lar-{setor_id}",
                "sector_id": setor_id,
                "sector_name": setor_nome,
                "company_id": EMPRESA_ID,
                "round_id": CAMPAIGN_ID,
                "round_name": "Avaliação NR-1 Março 2026",
                "risk_level": "critico" if media_setor >= 4.0 else faixa,
                "risk_score": round(media_setor * 20, 1),
                "employee_count": len(respostas),
                "response_count": len(respostas),
                "has_preventive_plan": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.high_risk_sectors.update_one(
                {"id": hrs["id"]},
                {"$set": hrs},
                upsert=True
            )
        
        nivel_txt = "🔴 ALTO" if faixa == "alto" else "🟡 MÉDIO" if faixa == "medio" else "🟢 BAIXO"
        print(f"   {setor_nome}: Score {resultado['score_setor']} - {nivel_txt}")
    
    # Atualizar campanha com contagem de respostas
    total_respostas = await db.nr1_responses.count_documents({"campaign_id": CAMPAIGN_ID})
    await db.nr1_campaigns.update_one(
        {"id": CAMPAIGN_ID},
        {"$set": {
            "responses_count": total_respostas,
            "status": "encerrada",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    print(f"\n✅ Campanha atualizada com {total_respostas} respostas")


async def main():
    print("\n" + "="*60)
    print("🚀 SIMULAÇÃO DE RESPOSTAS NR-1 - COOPERATIVA LAR")
    print("="*60)
    
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    try:
        await simular_respostas(db)
        await calcular_resultados_setor(db)
        
        print("\n" + "="*60)
        print("✅ SIMULAÇÃO CONCLUÍDA!")
        print("="*60)
        print("\nAgora você pode acessar:")
        print("  - Campanha NR-1: /empresa/nr1/avaliacao")
        print("  - Setores de Risco: /dashboard/empresa/setores-risco")
        print("  - Plano de Ação: /dashboard/empresa/plano-acao")
        print("\n")
        
    except Exception as e:
        print(f"\n❌ Erro: {e}")
        import traceback
        traceback.print_exc()
        raise
    finally:
        client.close()


if __name__ == "__main__":
    asyncio.run(main())
