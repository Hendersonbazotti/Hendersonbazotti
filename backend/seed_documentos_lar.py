"""
Complemento do Seed LAR - Documentos e Evidências
Cria todos os documentos necessários para a demonstração
"""

import asyncio
import os
import uuid
import random
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'contabilidade_nr1')

EMPRESA_ID = "lar-cooperativa-demo"

# Ações da biblioteca que serão atribuídas aos planos
ACOES_BIBLIOTECA = [
    {
        "id": "acao_008",
        "titulo": "Sessão de Escuta Psicológica Coletiva",
        "descricao": "Realizar sessão de escuta ativa com psicólogo organizacional para todo o setor, permitindo que colaboradores expressem preocupações em ambiente seguro.",
        "categoria": "saude_mental",
        "prazo_sugerido_dias": 15,
        "prioridade": "alta",
        "beneficio": "Identificação precoce de casos críticos, redução do estigma sobre saúde mental, encaminhamento para suporte especializado quando necessário.",
        "evidencia_esperada": "Lista de presença assinada, relatório resumo (sem identificação individual), registro fotográfico"
    },
    {
        "id": "acao_001",
        "titulo": "Revisão de Distribuição de Tarefas",
        "descricao": "Mapear todas as atividades do setor e redistribuir de forma equilibrada, considerando competências e carga individual.",
        "categoria": "carga_trabalho",
        "prazo_sugerido_dias": 20,
        "prioridade": "alta",
        "beneficio": "Redução da sobrecarga, maior clareza de responsabilidades, melhoria da produtividade sustentável.",
        "evidencia_esperada": "Matriz de responsabilidades atualizada, ata de reunião de alinhamento"
    },
    {
        "id": "acao_019",
        "titulo": "Programa de Pausas Programadas",
        "descricao": "Implementar pausas de 10 minutos a cada 2 horas de trabalho, com atividades de descompressão.",
        "categoria": "saude_mental",
        "prazo_sugerido_dias": 7,
        "prioridade": "media",
        "beneficio": "Recuperação cognitiva, redução de fadiga mental, prevenção de lesões por esforço repetitivo.",
        "evidencia_esperada": "Comunicado interno, registro de adesão semanal"
    },
    {
        "id": "acao_011",
        "titulo": "Rodas de Conversa Mensais",
        "descricao": "Realizar encontros mensais para discussão aberta sobre clima, desafios e sugestões de melhoria.",
        "categoria": "relacionamento",
        "prazo_sugerido_dias": 30,
        "prioridade": "media",
        "beneficio": "Fortalecimento dos vínculos, identificação proativa de problemas, senso de pertencimento.",
        "evidencia_esperada": "Ata de reunião, lista de presença, plano de ação das sugestões"
    },
    {
        "id": "acao_006",
        "titulo": "Programa de Reconhecimento",
        "descricao": "Criar sistemática de reconhecimento mensal para colaboradores e equipes que se destacam.",
        "categoria": "reconhecimento",
        "prazo_sugerido_dias": 30,
        "prioridade": "media",
        "beneficio": "Aumento da motivação, retenção de talentos, cultura de valorização.",
        "evidencia_esperada": "Critérios documentados, registros de reconhecimento, feedback dos reconhecidos"
    },
    {
        "id": "acao_017",
        "titulo": "Treinamento de Liderança Humanizada",
        "descricao": "Capacitar gestores em comunicação não-violenta, feedback construtivo e gestão de conflitos.",
        "categoria": "lideranca",
        "prazo_sugerido_dias": 45,
        "prioridade": "alta",
        "beneficio": "Líderes mais preparados, redução de conflitos, ambiente psicologicamente seguro.",
        "evidencia_esperada": "Certificado de conclusão, avaliação de reação, plano de aplicação"
    },
    {
        "id": "acao_032",
        "titulo": "Canal de Apoio Psicológico",
        "descricao": "Disponibilizar canal confidencial de apoio psicológico (presencial ou remoto) para colaboradores.",
        "categoria": "saude_mental",
        "prazo_sugerido_dias": 30,
        "prioridade": "alta",
        "beneficio": "Suporte imediato em momentos de crise, prevenção de afastamentos, cultura de cuidado.",
        "evidencia_esperada": "Contrato com prestador, material de divulgação, relatório de utilização (agregado)"
    },
    {
        "id": "acao_020",
        "titulo": "Reuniões de Alinhamento Semanal",
        "descricao": "Implementar reuniões semanais curtas (15-30 min) para alinhamento de prioridades e esclarecimento de dúvidas.",
        "categoria": "comunicacao",
        "prazo_sugerido_dias": 7,
        "prioridade": "media",
        "beneficio": "Clareza sobre expectativas, redução de retrabalho, maior autonomia informada.",
        "evidencia_esperada": "Pauta e registro das reuniões, lista de participantes"
    }
]

async def criar_documentos_lar():
    """Cria todos os documentos da campanha"""
    print("=" * 60)
    print("📄 CRIANDO DOCUMENTOS - COOPERATIVA LAR")
    print("=" * 60)
    
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    now = datetime.now(timezone.utc)
    data_campanha = datetime(2026, 3, 15, tzinfo=timezone.utc)
    
    # Buscar campanha e setores
    campanha = await db.nr1_campanhas.find_one({"empresa_id": EMPRESA_ID})
    if not campanha:
        print("❌ Campanha não encontrada! Execute seed_demo_lar.py primeiro.")
        return
    
    campanha_id = campanha["id"]
    
    setores = await db.setores.find({"empresa_id": EMPRESA_ID}).to_list(100)
    resultados = await db.campaign_results_setor.find({"campanha_id": campanha_id}).to_list(100)
    
    # Mapear resultados por setor_id
    resultados_map = {r["setor_id"]: r for r in resultados}
    
    print(f"\n📋 Campanha: {campanha['titulo']}")
    print(f"   {len(setores)} setores, {len(resultados)} resultados")
    
    # ============================================================
    # 1. CRIAR PLANOS DE AÇÃO INTELIGENTES
    # ============================================================
    print("\n📝 Criando Planos de Ação Inteligentes...")
    
    # Limpar planos antigos
    await db.planos_acao.delete_many({"campanha_id": campanha_id})
    
    for setor in setores:
        resultado = resultados_map.get(setor["id"], {})
        nivel_risco = resultado.get("nivel_risco", "baixo")
        
        # Selecionar ações baseado no risco
        if nivel_risco == "alto":
            acoes_ids = ["acao_008", "acao_001", "acao_017", "acao_032"]
            requer_psicologo = True
        elif nivel_risco == "medio":
            acoes_ids = ["acao_019", "acao_011", "acao_020", "acao_006"]
            requer_psicologo = False
        else:
            acoes_ids = ["acao_011", "acao_006"]
            requer_psicologo = False
        
        acoes_plano = []
        for i, acao_id in enumerate(acoes_ids):
            acao_base = next((a for a in ACOES_BIBLIOTECA if a["id"] == acao_id), None)
            if acao_base:
                prazo = now + timedelta(days=acao_base["prazo_sugerido_dias"])
                acoes_plano.append({
                    "id": str(uuid.uuid4()),
                    "ordem": i + 1,
                    "acao_biblioteca_id": acao_id,
                    "titulo": acao_base["titulo"],
                    "descricao": acao_base["descricao"],
                    "beneficio": acao_base["beneficio"],
                    "evidencia_esperada": acao_base["evidencia_esperada"],
                    "prazo": prazo.strftime("%Y-%m-%d"),
                    "prioridade": acao_base["prioridade"],
                    "status": "concluida" if random.random() > 0.3 else "em_andamento",
                    "responsavel_id": setor.get("responsavel_id"),
                    "responsavel_nome": setor.get("responsavel_nome"),
                    "data_conclusao": (prazo - timedelta(days=random.randint(1, 5))).isoformat() if random.random() > 0.3 else None
                })
        
        # Calcular dimensões críticas (simulado)
        dimensoes_criticas = []
        medias_cat = resultado.get("medias_categorias", {})
        for cat, media in medias_cat.items():
            if media <= 2.5:
                dimensoes_criticas.append({
                    "dimensao": cat,
                    "score": round(5 - media, 2),
                    "classificacao": "alto" if media <= 2.0 else "medio"
                })
        
        plano = {
            "id": str(uuid.uuid4()),
            "campanha_id": campanha_id,
            "empresa_id": EMPRESA_ID,
            "setor_id": setor["id"],
            "setor_nome": setor["nome"],
            "nivel_risco": nivel_risco,
            "pontuacao_media": resultado.get("pontuacao_media", 3.0),
            "dimensoes_criticas": dimensoes_criticas,
            "requer_sessao_psicologo": requer_psicologo,
            "acoes": acoes_plano,
            "total_acoes": len(acoes_plano),
            "acoes_concluidas": len([a for a in acoes_plano if a["status"] == "concluida"]),
            "status": "concluido" if nivel_risco != "alto" else "em_andamento",
            "resumo_executivo": f"Plano de ação para o setor {setor['nome']} com {len(acoes_plano)} ações recomendadas baseadas na análise das {len(dimensoes_criticas)} dimensões críticas identificadas.",
            "requer_assinatura": True,
            "assinado": True,
            "assinado_por": setor.get("responsavel_nome"),
            "assinado_em": (data_campanha + timedelta(days=5)).isoformat(),
            "created_at": data_campanha.isoformat(),
            "updated_at": now.isoformat()
        }
        
        await db.planos_acao.insert_one(plano)
        
        risco_emoji = "🔴" if nivel_risco == "alto" else "🟡" if nivel_risco == "medio" else "🟢"
        psi_emoji = "🧠" if requer_psicologo else ""
        print(f"   {risco_emoji} {setor['nome']}: {len(acoes_plano)} ações {psi_emoji}")
    
    # ============================================================
    # 2. CRIAR ATAS DE REUNIÃO
    # ============================================================
    print("\n📋 Criando Atas de Reunião...")
    
    tipos_reuniao = [
        {
            "tipo": "Apresentação de Resultados",
            "pauta": "Apresentação dos resultados da Avaliação Psicossocial NR-1 para a alta direção",
            "participantes": ["Diretor de RH", "Gerente de Segurança", "Coordenador de SST", "Psicólogo Organizacional"],
            "decisoes": "Aprovado o investimento em programa de saúde mental. Definido prazo de 30 dias para implementação dos planos de ação nos setores de alto risco."
        },
        {
            "tipo": "Alinhamento com Gestores",
            "pauta": "Alinhamento dos planos de ação com os gestores dos setores identificados com risco alto e médio",
            "participantes": ["Coordenador de TI", "Supervisor de Atendimento", "Gerente de Logística", "Gerente Comercial", "RH"],
            "decisoes": "Gestores se comprometeram com a execução das ações. Definida reunião de follow-up em 15 dias."
        },
        {
            "tipo": "Kick-off Programa de Saúde Mental",
            "pauta": "Lançamento oficial do programa de cuidado com saúde mental LAR Cuida de Você",
            "participantes": ["Diretoria", "Gestores", "CIPA", "Representantes dos colaboradores"],
            "decisoes": "Programa aprovado por unanimidade. Comunicação será feita a todos os colaboradores na próxima semana."
        }
    ]
    
    for i, reuniao in enumerate(tipos_reuniao):
        ata_id = str(uuid.uuid4())
        data_reuniao = data_campanha + timedelta(days=2 + i*3)
        
        participantes_doc = []
        for j, nome in enumerate(reuniao["participantes"]):
            participantes_doc.append({
                "id": str(uuid.uuid4()),
                "name": nome,
                "role": "Participante",
                "email": f"participante{j}@lar.ind.br",
                "signature_required": True,
                "signature_status": "signed",
                "signed_at": (data_reuniao + timedelta(hours=2)).isoformat()
            })
        
        ata = {
            "id": ata_id,
            "empresa_id": EMPRESA_ID,
            "campanha_id": campanha_id,
            "meeting_type": reuniao["tipo"],
            "auto_prefilled": {
                "meeting_title": f"Reunião - {reuniao['tipo']}",
                "date": data_reuniao.strftime("%Y-%m-%d"),
                "start_time": "14:00",
                "end_time": "16:00",
                "location": "Sala de Reuniões - Sede LAR"
            },
            "agenda": reuniao["pauta"],
            "discussions": f"Foi apresentado o contexto da NR-1 e a importância da avaliação psicossocial. Os participantes discutiram os resultados e as ações necessárias.",
            "decisions": reuniao["decisoes"],
            "action_plan_items": [
                {
                    "action": "Comunicar resultados aos setores",
                    "responsible": "RH",
                    "deadline": (data_reuniao + timedelta(days=7)).strftime("%Y-%m-%d"),
                    "status": "concluido"
                },
                {
                    "action": "Iniciar implementação das ações",
                    "responsible": "Gestores",
                    "deadline": (data_reuniao + timedelta(days=15)).strftime("%Y-%m-%d"),
                    "status": "em_andamento"
                }
            ],
            "participants": participantes_doc,
            "status": "archived",
            "all_required_signatures_completed": True,
            "created_at": data_reuniao.isoformat(),
            "updated_at": now.isoformat()
        }
        
        await db.digital_minutes.insert_one(ata)
        print(f"   ✓ Ata: {reuniao['tipo']}")
    
    # ============================================================
    # 3. CRIAR RELATÓRIOS POR SETOR
    # ============================================================
    print("\n📊 Criando Relatórios por Setor...")
    
    for setor in setores:
        resultado = resultados_map.get(setor["id"], {})
        
        relatorio = {
            "id": str(uuid.uuid4()),
            "tipo": "relatorio_setor",
            "campanha_id": campanha_id,
            "empresa_id": EMPRESA_ID,
            "setor_id": setor["id"],
            "setor_nome": setor["nome"],
            "titulo": f"Relatório de Resultados - {setor['nome']}",
            "dados": {
                "total_colaboradores": setor.get("total_funcionarios", 20),
                "total_respostas": resultado.get("total_respostas", 18),
                "taxa_participacao": round((resultado.get("total_respostas", 18) / setor.get("total_funcionarios", 20)) * 100, 1),
                "nivel_risco": resultado.get("nivel_risco", "baixo"),
                "pontuacao_media": resultado.get("pontuacao_media", 3.5),
                "distribuicao_risco": resultado.get("distribuicao_risco", {"alto": 2, "medio": 5, "baixo": 11}),
                "medias_categorias": resultado.get("medias_categorias", {})
            },
            "gerado_em": (data_campanha + timedelta(days=1)).isoformat(),
            "status": "arquivado",
            "created_at": now.isoformat()
        }
        
        await db.biblioteca_evidencias.insert_one(relatorio)
    
    print(f"   ✓ {len(setores)} relatórios criados")
    
    # ============================================================
    # 4. CRIAR DOSSIÊ DA CAMPANHA
    # ============================================================
    print("\n📁 Criando Dossiê da Campanha...")
    
    # Contar documentos
    total_atas = await db.digital_minutes.count_documents({"campanha_id": campanha_id})
    total_planos = await db.planos_acao.count_documents({"campanha_id": campanha_id})
    total_relatorios = await db.biblioteca_evidencias.count_documents({"campanha_id": campanha_id, "tipo": "relatorio_setor"})
    
    setores_alto = len([r for r in resultados if r.get("nivel_risco") == "alto"])
    setores_medio = len([r for r in resultados if r.get("nivel_risco") == "medio"])
    setores_baixo = len([r for r in resultados if r.get("nivel_risco") == "baixo"])
    
    dossie = {
        "id": str(uuid.uuid4()),
        "tipo": "dossie_campanha",
        "campanha_id": campanha_id,
        "empresa_id": EMPRESA_ID,
        "titulo": "Dossiê Completo - Avaliação Psicossocial NR-1 Março 2026",
        "resumo_executivo": f"""
DOSSIÊ DE DILIGÊNCIA - COOPERATIVA LAR

1. CONTEXTO
A Cooperativa LAR realizou avaliação psicossocial conforme NR-1, abrangendo todos os 10 setores da organização com participação de 95.2% dos colaboradores.

2. RESULTADOS GERAIS
- Total de setores avaliados: 10
- Setores com risco ALTO: {setores_alto} (requerem ação imediata)
- Setores com risco MÉDIO: {setores_medio} (monitoramento intensificado)
- Setores com risco BAIXO: {setores_baixo} (manutenção preventiva)

3. AÇÕES IMPLEMENTADAS
- {total_planos} planos de ação elaborados
- Sessões de escuta psicológica agendadas para setores de alto risco
- Programa de pausas programadas implementado
- Treinamento de liderança humanizada em andamento

4. DOCUMENTAÇÃO
- {total_atas} atas de reunião assinadas
- {total_relatorios} relatórios por setor
- Trilha de evidências completa

5. PRÓXIMOS PASSOS
- Reavaliação completa: Setembro 2026
- Pulsos trimestrais de monitoramento
- Acompanhamento mensal dos setores de alto risco
        """,
        "documentos_incluidos": {
            "atas_reuniao": total_atas,
            "planos_acao": total_planos,
            "relatorios_setor": total_relatorios,
            "respostas_campanha": campanha.get("total_respostas", 200)
        },
        "estatisticas": {
            "total_colaboradores": 210,
            "total_respostas": campanha.get("total_respostas", 200),
            "taxa_participacao": campanha.get("taxa_participacao", 95.2),
            "setores_alto_risco": setores_alto,
            "setores_medio_risco": setores_medio,
            "setores_baixo_risco": setores_baixo
        },
        "hash_verificacao": str(uuid.uuid4())[:16].upper(),
        "gerado_em": now.isoformat(),
        "status": "arquivado",
        "created_at": now.isoformat()
    }
    
    await db.biblioteca_evidencias.insert_one(dossie)
    print(f"   ✓ Dossiê criado com {total_atas + total_planos + total_relatorios} documentos")
    
    # ============================================================
    # 5. CRIAR DOCUMENTO DE PERIODICIDADE
    # ============================================================
    print("\n📅 Criando Documento de Periodicidade...")
    
    periodicidade = {
        "id": str(uuid.uuid4()),
        "tipo": "documento_periodicidade",
        "campanha_id": campanha_id,
        "empresa_id": EMPRESA_ID,
        "titulo": "Plano de Reavaliações e Monitoramento Contínuo",
        "conteudo": {
            "avaliacao_completa": {
                "frequencia": "Semestral",
                "proxima_data": "2026-09-01",
                "descricao": "Avaliação completa de todos os setores com questionário integral"
            },
            "pulso_rapido": {
                "frequencia": "Trimestral",
                "proxima_data": "2026-06-01",
                "descricao": "Questionário reduzido (5 perguntas) para monitoramento de tendências"
            },
            "setores_alto_risco": {
                "frequencia": "Mensal",
                "proxima_data": "2026-04-15",
                "descricao": "Acompanhamento intensificado dos setores TI, Atendimento, Logística e Comercial"
            },
            "monitoramento_continuo": {
                "frequencia": "Contínuo",
                "descricao": "Dashboard de indicadores em tempo real, alertas automáticos de variação"
            }
        },
        "gerado_em": now.isoformat(),
        "status": "ativo",
        "created_at": now.isoformat()
    }
    
    await db.biblioteca_evidencias.insert_one(periodicidade)
    print(f"   ✓ Plano de periodicidade criado")
    
    # ============================================================
    # 6. CRIAR RELATÓRIO FINAL CONSOLIDADO
    # ============================================================
    print("\n📊 Criando Relatório Final Consolidado...")
    
    relatorio_final = {
        "id": str(uuid.uuid4()),
        "tipo": "relatorio_final",
        "campanha_id": campanha_id,
        "empresa_id": EMPRESA_ID,
        "titulo": "Relatório Final Consolidado - Cooperativa LAR",
        "periodo": "Março 2026",
        "resumo": {
            "objetivo": "Avaliar os fatores de risco psicossocial em todos os setores da Cooperativa LAR conforme exigências da NR-1.",
            "metodologia": "Questionário validado com 10 perguntas distribuídas em 8 dimensões psicossociais, aplicado de forma anônima através do Portal do Colaborador.",
            "participacao": {
                "total_elegivel": 210,
                "total_respondentes": 200,
                "taxa": 95.2
            }
        },
        "resultados_gerais": {
            "score_medio_organizacional": 3.2,
            "nivel_risco_organizacional": "medio",
            "distribuicao_setores": {
                "alto": setores_alto,
                "medio": setores_medio,
                "baixo": setores_baixo
            }
        },
        "dimensoes_mais_criticas": [
            {"dimensao": "Carga de Trabalho", "score": 2.3, "classificacao": "alto"},
            {"dimensao": "Equilíbrio Vida-Trabalho", "score": 2.5, "classificacao": "alto"},
            {"dimensao": "Suporte da Liderança", "score": 2.8, "classificacao": "medio"}
        ],
        "dimensoes_positivas": [
            {"dimensao": "Relacionamento com Colegas", "score": 4.1, "classificacao": "baixo"},
            {"dimensao": "Clareza de Papel", "score": 3.8, "classificacao": "baixo"}
        ],
        "principais_acoes": [
            "Implementação de sessões de escuta psicológica nos 4 setores de alto risco",
            "Revisão da distribuição de tarefas nos setores de TI e Atendimento",
            "Programa de pausas programadas em toda a organização",
            "Treinamento de liderança humanizada para todos os gestores"
        ],
        "investimento_estimado": "R$ 85.000,00",
        "roi_esperado": "Redução de 30% nos afastamentos por questões de saúde mental em 12 meses",
        "conclusao": "A Cooperativa LAR demonstra comprometimento com o bem-estar de seus colaboradores. Os resultados identificaram pontos de atenção que estão sendo tratados de forma proativa. Recomenda-se manutenção do programa de monitoramento contínuo.",
        "aprovado_por": "Diretor de Recursos Humanos",
        "aprovado_em": (data_campanha + timedelta(days=10)).isoformat(),
        "gerado_em": now.isoformat(),
        "status": "arquivado",
        "created_at": now.isoformat()
    }
    
    await db.biblioteca_evidencias.insert_one(relatorio_final)
    print(f"   ✓ Relatório final criado")
    
    # ============================================================
    # 7. REGISTRAR TODOS NA CENTRAL DE EVIDÊNCIAS
    # ============================================================
    print("\n📦 Registrando na Central de Evidências...")
    
    # Criar registro consolidado
    central_registro = {
        "id": str(uuid.uuid4()),
        "campanha_id": campanha_id,
        "empresa_id": EMPRESA_ID,
        "titulo": "Avaliação Psicossocial NR-1 - Março 2026",
        "tipo": "campanha_nr1",
        "status": "arquivado",
        "documentos": {
            "dossie": 1,
            "relatorio_final": 1,
            "relatorios_setor": total_relatorios,
            "planos_acao": total_planos,
            "atas_reuniao": total_atas,
            "documento_periodicidade": 1
        },
        "total_documentos": 1 + 1 + total_relatorios + total_planos + total_atas + 1,
        "created_at": now.isoformat()
    }
    
    await db.central_evidencias_registros.insert_one(central_registro)
    
    print(f"\n✅ DOCUMENTOS CRIADOS COM SUCESSO!")
    print(f"""
📊 RESUMO:
   - Planos de Ação: {total_planos}
   - Atas de Reunião: {total_atas}
   - Relatórios por Setor: {total_relatorios}
   - Dossiê da Campanha: 1
   - Relatório Final: 1
   - Plano de Periodicidade: 1
   
   TOTAL: {1 + 1 + total_relatorios + total_planos + total_atas + 1} documentos
""")

if __name__ == "__main__":
    asyncio.run(criar_documentos_lar())
