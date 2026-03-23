"""
Script para criar demonstração completa do sistema NR-1 SOCIAL
Inclui: campanhas, atas, treinamentos, denúncias, eventos, famílias
"""

import os
import sys
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import secrets
import random
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

# Conectar ao MongoDB
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

SENHA_PADRAO = "Piloto@2026"
SENHA_HASH = bcrypt.hashpw(SENHA_PADRAO.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def get_empresa_id(nome_fantasia):
    """Busca o ID de uma empresa pelo nome fantasia"""
    emp = db.empresas.find_one({"nome_fantasia": nome_fantasia})
    if emp:
        return str(emp["_id"])
    return None

def get_colaboradores(empresa_id):
    """Busca todos colaboradores de uma empresa"""
    return list(db.colaboradores.find({"empresa_id": empresa_id}))

def get_usuarios(empresa_id):
    """Busca todos usuários de uma empresa"""
    return list(db.users.find({"empresa_id": empresa_id}))

def criar_perguntas_campanha():
    """Retorna lista de perguntas padrão NR-1"""
    return [
        {
            "id": 1,
            "categoria": "Carga de Trabalho",
            "texto": "Com que frequência você se sente sobrecarregado(a) com a quantidade de tarefas?",
            "tipo": "escala",
            "opcoes": ["Nunca", "Raramente", "Às vezes", "Frequentemente", "Sempre"]
        },
        {
            "id": 2,
            "categoria": "Carga de Trabalho",
            "texto": "Você consegue cumprir seus prazos sem comprometer sua saúde?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        },
        {
            "id": 3,
            "categoria": "Relacionamento Interpessoal",
            "texto": "Como você avalia o clima de trabalho com seus colegas?",
            "tipo": "escala",
            "opcoes": ["Excelente", "Bom", "Regular", "Ruim", "Péssimo"]
        },
        {
            "id": 4,
            "categoria": "Relacionamento Interpessoal",
            "texto": "Você se sente respeitado(a) pelos seus superiores?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        },
        {
            "id": 5,
            "categoria": "Autonomia",
            "texto": "Você tem liberdade para tomar decisões no seu trabalho?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        },
        {
            "id": 6,
            "categoria": "Autonomia",
            "texto": "Suas sugestões são ouvidas e consideradas pela gestão?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        },
        {
            "id": 7,
            "categoria": "Suporte Organizacional",
            "texto": "A empresa oferece recursos adequados para você realizar seu trabalho?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        },
        {
            "id": 8,
            "categoria": "Suporte Organizacional",
            "texto": "Você recebe feedback regular sobre seu desempenho?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        },
        {
            "id": 9,
            "categoria": "Bem-estar Geral",
            "texto": "Como você avalia seu nível de estresse no trabalho?",
            "tipo": "escala",
            "opcoes": ["Muito baixo", "Baixo", "Moderado", "Alto", "Muito alto"]
        },
        {
            "id": 10,
            "categoria": "Bem-estar Geral",
            "texto": "Você consegue manter um equilíbrio entre vida pessoal e profissional?",
            "tipo": "escala",
            "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
        }
    ]

def criar_ata_reuniao(empresa_id, empresa_nome, tipo, campanha_id=None):
    """Cria ata de reunião pré ou pós campanha"""
    
    agora = datetime.now(timezone.utc)
    
    if tipo == "pre":
        titulo = f"Ata de Reunião - Abertura da Campanha NR-1 - {empresa_nome}"
        data_reuniao = agora - timedelta(days=65)
        conteudo = f"""
REUNIÃO DE ABERTURA - CAMPANHA DE AVALIAÇÃO DE RISCOS PSICOSSOCIAIS

Data: {data_reuniao.strftime('%d/%m/%Y')}
Empresa: {empresa_nome}
Participantes: Diretoria, RH, Gestores de Setor, Representantes CIPA

PAUTA:
1. Apresentação da NR-1 e suas exigências legais
2. Objetivos da campanha de avaliação de riscos psicossociais
3. Metodologia a ser aplicada
4. Cronograma de execução
5. Garantia de anonimato aos participantes
6. Compromisso com ações corretivas

DELIBERAÇÕES:
- Aprovada a realização da campanha de avaliação
- Definido prazo de 30 dias para coleta de respostas
- Comprometimento de todos os gestores em incentivar a participação
- RH será responsável pela comunicação interna
- Resultados serão apresentados em reunião específica

COMPROMISSOS ASSUMIDOS:
- Gestores: Liberar colaboradores para responder o questionário
- RH: Enviar comunicados semanais sobre a importância da participação
- Diretoria: Garantir sigilo e implementar ações corretivas necessárias

Esta ata será assinada por todos os presentes como comprovação de ciência 
e comprometimento com o processo de avaliação de riscos psicossociais 
conforme exigido pela Norma Regulamentadora NR-1.
"""
    else:
        titulo = f"Ata de Reunião - Encerramento da Campanha NR-1 - {empresa_nome}"
        data_reuniao = agora - timedelta(days=25)
        conteudo = f"""
REUNIÃO DE ENCERRAMENTO - CAMPANHA DE AVALIAÇÃO DE RISCOS PSICOSSOCIAIS

Data: {data_reuniao.strftime('%d/%m/%Y')}
Empresa: {empresa_nome}
Participantes: Diretoria, RH, Gestores de Setor, Representantes CIPA

RESULTADOS DA CAMPANHA:
- Taxa de participação: 100%
- Total de respostas: Conforme relatório anexo
- Principais achados: Identificados riscos em categorias específicas

RISCOS IDENTIFICADOS:
1. Carga de Trabalho - Nível MODERADO no setor de Produção
2. Suporte Organizacional - Nível MODERADO em todos os setores
3. Relacionamento Interpessoal - Nível BAIXO (positivo)

AÇÕES DELIBERADAS:
- Implementação de programa de pausas regulares no setor de Produção
- Revisão da distribuição de tarefas entre equipes
- Fortalecimento dos canais de comunicação interna
- Agendamento de acompanhamento psicológico para setor de alto risco
- Treinamento de gestores em liderança humanizada

PRÓXIMOS PASSOS:
- Plano de ação a ser implementado em 90 dias
- Nova avaliação em 12 meses
- Monitoramento trimestral dos indicadores

Esta ata documenta os resultados e compromissos assumidos conforme 
exigências da NR-1 para gestão de riscos psicossociais.
"""
    
    # Buscar usuários para assinatura
    usuarios = list(db.users.find({"empresa_id": empresa_id}))
    assinaturas = []
    for u in usuarios:
        assinaturas.append({
            "usuario_id": str(u["_id"]),
            "nome": u.get("nome") or u.get("name"),
            "cargo": u.get("cargo"),
            "assinado": tipo == "pre",  # Pré já assinada, pós pendente
            "data_assinatura": data_reuniao if tipo == "pre" else None,
            "ip_assinatura": "192.168.1.100" if tipo == "pre" else None
        })
    
    ata = {
        "empresa_id": empresa_id,
        "campanha_id": campanha_id,
        "tipo": tipo,  # pre ou pos
        "titulo": titulo,
        "conteudo": conteudo,
        "data_reuniao": data_reuniao,
        "local": "Sala de Reuniões - Sede",
        "assinaturas": assinaturas,
        "status": "assinada" if tipo == "pre" else "pendente",
        "created_at": data_reuniao,
        "updated_at": agora
    }
    
    result = db.atas_reuniao.insert_one(ata)
    print(f"  ✓ Ata {tipo.upper()} criada: {titulo}")
    return str(result.inserted_id)

def criar_campanha_completa_demo(empresa_id, empresa_nome, total_colaboradores, status="concluida"):
    """Cria uma campanha completa com todos os dados de demonstração"""
    
    agora = datetime.now(timezone.utc)
    inicio = agora - timedelta(days=60)
    fim = agora - timedelta(days=30)
    
    perguntas = criar_perguntas_campanha()
    
    campanha = {
        "empresa_id": empresa_id,
        "titulo": f"Avaliação de Riscos Psicossociais NR-1 - {empresa_nome}",
        "descricao": "Campanha oficial de avaliação de riscos psicossociais conforme Norma Regulamentadora NR-1. Sua participação é fundamental e suas respostas são totalmente anônimas.",
        "tipo": "nr1_psicossocial",
        "status": status,
        "data_inicio": inicio,
        "data_fim": fim if status == "concluida" else agora + timedelta(days=15),
        "total_colaboradores": total_colaboradores,
        "total_respostas": total_colaboradores if status == "concluida" else int(total_colaboradores * 0.6),
        "taxa_resposta": 100.0 if status == "concluida" else 60.0,
        "anonima": True,
        "perguntas": perguntas,
        "instrucoes": """
Prezado(a) Colaborador(a),

Esta pesquisa faz parte do Programa de Gestão de Riscos Psicossociais da nossa empresa, 
em conformidade com a Norma Regulamentadora NR-1.

IMPORTANTE:
• Suas respostas são TOTALMENTE ANÔNIMAS
• Não há respostas certas ou erradas
• Responda com sinceridade
• O tempo estimado é de 10 minutos

Sua participação é fundamental para identificarmos oportunidades de melhoria 
no ambiente de trabalho e garantir o bem-estar de todos.

Agradecemos sua colaboração!
        """,
        "created_at": inicio,
        "updated_at": agora
    }
    
    result = db.campanhas.insert_one(campanha)
    campanha_id = str(result.inserted_id)
    print(f"  ✓ Campanha criada: {campanha['titulo']}")
    
    # Criar atas pré e pós
    criar_ata_reuniao(empresa_id, empresa_nome, "pre", campanha_id)
    if status == "concluida":
        criar_ata_reuniao(empresa_id, empresa_nome, "pos", campanha_id)
    
    # Criar resultados se concluída
    if status == "concluida":
        criar_resultados_campanha(empresa_id, empresa_nome, campanha_id, total_colaboradores)
    
    return campanha_id

def criar_resultados_campanha(empresa_id, empresa_nome, campanha_id, total_colaboradores):
    """Cria resultados detalhados da campanha com setor de alto risco"""
    
    agora = datetime.now(timezone.utc)
    
    # Resultados por setor - Produção com ALTO RISCO
    resultados_setor = [
        {
            "setor": "Produção",
            "total_colaboradores": 35,
            "total_respostas": 35,
            "riscos": {
                "carga_trabalho": {"nivel": "alto", "score": 78},
                "relacionamento": {"nivel": "moderado", "score": 55},
                "autonomia": {"nivel": "moderado", "score": 52},
                "suporte": {"nivel": "alto", "score": 72}
            },
            "nivel_geral": "alto",
            "score_geral": 75,
            "acoes_requeridas": [
                "Acompanhamento psicológico obrigatório",
                "Revisão imediata da carga de trabalho",
                "Reunião com gestão para plano de ação"
            ]
        },
        {
            "setor": "Comercial",
            "total_colaboradores": 25,
            "total_respostas": 25,
            "riscos": {
                "carga_trabalho": {"nivel": "moderado", "score": 58},
                "relacionamento": {"nivel": "baixo", "score": 28},
                "autonomia": {"nivel": "baixo", "score": 32},
                "suporte": {"nivel": "moderado", "score": 48}
            },
            "nivel_geral": "moderado",
            "score_geral": 45
        },
        {
            "setor": "Administrativo",
            "total_colaboradores": 20,
            "total_respostas": 20,
            "riscos": {
                "carga_trabalho": {"nivel": "baixo", "score": 35},
                "relacionamento": {"nivel": "baixo", "score": 22},
                "autonomia": {"nivel": "baixo", "score": 28},
                "suporte": {"nivel": "baixo", "score": 30}
            },
            "nivel_geral": "baixo",
            "score_geral": 28
        },
        {
            "setor": "RH",
            "total_colaboradores": 10,
            "total_respostas": 10,
            "riscos": {
                "carga_trabalho": {"nivel": "moderado", "score": 52},
                "relacionamento": {"nivel": "baixo", "score": 25},
                "autonomia": {"nivel": "baixo", "score": 30},
                "suporte": {"nivel": "baixo", "score": 32}
            },
            "nivel_geral": "baixo",
            "score_geral": 35
        },
        {
            "setor": "Logística",
            "total_colaboradores": 10,
            "total_respostas": 10,
            "riscos": {
                "carga_trabalho": {"nivel": "moderado", "score": 62},
                "relacionamento": {"nivel": "baixo", "score": 30},
                "autonomia": {"nivel": "moderado", "score": 48},
                "suporte": {"nivel": "moderado", "score": 55}
            },
            "nivel_geral": "moderado",
            "score_geral": 52
        }
    ]
    
    resultados = {
        "campanha_id": campanha_id,
        "empresa_id": empresa_id,
        "total_respostas": total_colaboradores,
        "taxa_resposta": 100.0,
        "data_processamento": agora,
        "resultados_por_setor": resultados_setor,
        "riscos_gerais": [
            {"categoria": "Carga de Trabalho", "nivel": "moderado", "score": 58},
            {"categoria": "Relacionamento Interpessoal", "nivel": "baixo", "score": 32},
            {"categoria": "Autonomia", "nivel": "baixo", "score": 38},
            {"categoria": "Suporte Organizacional", "nivel": "moderado", "score": 50}
        ],
        "setores_alto_risco": ["Produção"],
        "recomendacoes_gerais": [
            "URGENTE: Implementar acompanhamento psicológico no setor de Produção",
            "Revisar distribuição de tarefas no setor de Produção",
            "Implementar programa de pausas regulares",
            "Fortalecer canais de comunicação entre gestão e colaboradores",
            "Realizar treinamento de gestores em liderança humanizada"
        ],
        "plano_acao_gerado": True,
        "created_at": agora
    }
    
    db.resultados_campanhas.insert_one(resultados)
    print(f"  ✓ Resultados da campanha processados (Setor Produção: ALTO RISCO)")
    
    # Criar logs de agendamento psicológico para setor de alto risco
    criar_agendamentos_psicologicos(empresa_id, campanha_id)
    
    # Criar evidências
    criar_evidencias_campanha(empresa_id, empresa_nome, campanha_id)

def criar_agendamentos_psicologicos(empresa_id, campanha_id):
    """Cria logs de agendamentos psicológicos para o setor de alto risco"""
    
    agora = datetime.now(timezone.utc)
    
    # Buscar colaboradores do setor de Produção
    colaboradores_producao = list(db.colaboradores.find({
        "empresa_id": empresa_id,
        "setor": "Produção"
    }).limit(10))
    
    for i, colab in enumerate(colaboradores_producao):
        # Criar agendamento
        agendamento = {
            "empresa_id": empresa_id,
            "campanha_id": campanha_id,
            "colaborador_id": str(colab["_id"]),
            "colaborador_nome": colab.get("nome"),
            "setor": "Produção",
            "tipo": "acompanhamento_psicologico",
            "motivo": "Setor identificado com ALTO RISCO na avaliação de riscos psicossociais",
            "status": "agendado" if i < 5 else "concluido",
            "data_agendamento": agora - timedelta(days=20),
            "data_sessao": agora - timedelta(days=15-i) if i < 5 else agora - timedelta(days=25-i),
            "profissional": "Dra. Ana Paula - Psicóloga CRP 12/12345",
            "observacoes": f"Sessão {i+1} de acompanhamento - Plano de ação NR-1" if i >= 5 else None,
            "created_at": agora - timedelta(days=20)
        }
        db.agendamentos_psicologicos.insert_one(agendamento)
    
    # Log de trilha de evidências
    trilha = {
        "empresa_id": empresa_id,
        "campanha_id": campanha_id,
        "tipo": "agendamento_psicologico_setor",
        "setor": "Produção",
        "descricao": "Agendamentos de acompanhamento psicológico realizados para colaboradores do setor de ALTO RISCO",
        "total_agendamentos": len(colaboradores_producao),
        "status": "em_andamento",
        "evidencias": [
            f"Colaboradores do setor Produção convocados para acompanhamento",
            f"Total de {len(colaboradores_producao)} sessões agendadas",
            f"Profissional responsável: Dra. Ana Paula - Psicóloga CRP 12/12345",
            f"Acompanhamento conforme Plano de Ação NR-1"
        ],
        "created_at": agora - timedelta(days=20),
        "updated_at": agora
    }
    db.trilha_evidencias.insert_one(trilha)
    print(f"  ✓ Agendamentos psicológicos criados para setor de ALTO RISCO (Produção)")

def criar_evidencias_campanha(empresa_id, empresa_nome, campanha_id):
    """Cria evidências e documentos da campanha"""
    
    agora = datetime.now(timezone.utc)
    
    evidencias = [
        {
            "tipo": "relatorio_geral",
            "titulo": f"Relatório Geral - Avaliação NR-1 - {empresa_nome}",
            "descricao": "Relatório completo com análise de riscos psicossociais por setor"
        },
        {
            "tipo": "plano_acao",
            "titulo": f"Plano de Ação - Riscos Identificados - {empresa_nome}",
            "descricao": "Plano de ação para mitigação dos riscos identificados na avaliação"
        },
        {
            "tipo": "ata_abertura",
            "titulo": f"Ata de Reunião de Abertura - {empresa_nome}",
            "descricao": "Registro da reunião de abertura da campanha com assinaturas"
        },
        {
            "tipo": "ata_encerramento",
            "titulo": f"Ata de Reunião de Encerramento - {empresa_nome}",
            "descricao": "Registro da reunião de encerramento com resultados e deliberações"
        },
        {
            "tipo": "logs_agendamentos",
            "titulo": f"Registro de Agendamentos Psicológicos - Setor Produção",
            "descricao": "Logs de agendamentos de acompanhamento psicológico para setor de alto risco"
        }
    ]
    
    for ev in evidencias:
        doc = {
            "empresa_id": empresa_id,
            "campanha_id": campanha_id,
            "tipo": ev["tipo"],
            "titulo": ev["titulo"],
            "descricao": ev["descricao"],
            "arquivo_url": f"/evidencias/{campanha_id}/{ev['tipo']}.pdf",
            "hash_integridade": secrets.token_hex(32),
            "data_geracao": agora,
            "valido_ate": agora + timedelta(days=365 * 5),
            "created_at": agora
        }
        db.evidencias.insert_one(doc)
    
    print(f"  ✓ {len(evidencias)} evidências criadas para a campanha")

def criar_treinamento_gestores(empresa_id, empresa_nome):
    """Cria campanha de treinamento para gestores com certificado"""
    
    agora = datetime.now(timezone.utc)
    inicio = agora - timedelta(days=10)
    
    treinamento = {
        "empresa_id": empresa_id,
        "tipo": "treinamento",
        "titulo": f"Treinamento de Liderança Humanizada - {empresa_nome}",
        "descricao": "Capacitação de gestores em práticas de liderança humanizada e gestão de riscos psicossociais conforme NR-1",
        "carga_horaria": 8,
        "modalidade": "presencial",
        "instrutor": "Dr. Carlos Alberto - Especialista em SST",
        "conteudo": [
            "1. Introdução à NR-1 e Riscos Psicossociais",
            "2. O papel do gestor na saúde mental da equipe",
            "3. Comunicação não-violenta no ambiente de trabalho",
            "4. Identificação de sinais de estresse na equipe",
            "5. Técnicas de feedback construtivo",
            "6. Gestão de conflitos interpessoais",
            "7. Promoção do equilíbrio vida-trabalho",
            "8. Plano de ação individual do gestor"
        ],
        "data_inicio": inicio,
        "data_fim": inicio + timedelta(hours=8),
        "status": "concluido",
        "participantes": [],
        "created_at": inicio
    }
    
    # Buscar gestores da empresa
    gestores = list(db.users.find({
        "empresa_id": empresa_id,
        "role": {"$in": ["admin", "gestor", "rh"]}
    }))
    
    for gestor in gestores:
        participante = {
            "usuario_id": str(gestor["_id"]),
            "nome": gestor.get("nome") or gestor.get("name"),
            "cargo": gestor.get("cargo"),
            "email": gestor.get("email"),
            "presente": True,
            "nota_avaliacao": random.randint(85, 100),
            "certificado_emitido": True,
            "certificado_codigo": f"CERT-{secrets.token_hex(4).upper()}"
        }
        treinamento["participantes"].append(participante)
        
        # Criar certificado
        certificado = {
            "empresa_id": empresa_id,
            "treinamento_id": None,  # será atualizado
            "usuario_id": str(gestor["_id"]),
            "nome_participante": participante["nome"],
            "cargo": participante["cargo"],
            "titulo_treinamento": treinamento["titulo"],
            "carga_horaria": treinamento["carga_horaria"],
            "data_conclusao": inicio + timedelta(hours=8),
            "codigo": participante["certificado_codigo"],
            "instrutor": treinamento["instrutor"],
            "conteudo_programatico": treinamento["conteudo"],
            "nota_final": participante["nota_avaliacao"],
            "status": "emitido",
            "arquivo_url": f"/certificados/{participante['certificado_codigo']}.pdf",
            "created_at": agora
        }
        db.certificados.insert_one(certificado)
    
    result = db.treinamentos.insert_one(treinamento)
    
    # Criar relatório de presença para assinatura
    relatorio = {
        "empresa_id": empresa_id,
        "treinamento_id": str(result.inserted_id),
        "tipo": "lista_presenca",
        "titulo": f"Lista de Presença - {treinamento['titulo']}",
        "data": inicio,
        "participantes": treinamento["participantes"],
        "assinaturas": [
            {
                "usuario_id": p["usuario_id"],
                "nome": p["nome"],
                "assinado": True,
                "data_assinatura": inicio + timedelta(hours=8)
            } for p in treinamento["participantes"]
        ],
        "status": "assinado",
        "created_at": agora
    }
    db.relatorios_treinamento.insert_one(relatorio)
    
    print(f"  ✓ Treinamento de gestores criado com {len(gestores)} participantes e certificados")

def criar_denuncias(empresa_id, empresa_nome):
    """Cria denúncias anônimas e identificadas com procedimentos do ouvidor"""
    
    agora = datetime.now(timezone.utc)
    
    denuncias = [
        {
            "tipo": "anonima",
            "categoria": "assedio_moral",
            "titulo": "Comportamento inadequado de supervisor",
            "descricao": "Venho relatar que o supervisor do setor de Produção tem adotado comportamentos inadequados, como gritar com funcionários e fazer cobranças de forma humilhante na frente de outros colegas.",
            "setor_relacionado": "Produção",
            "data_ocorrencia": agora - timedelta(days=15),
            "status": "em_investigacao",
            "prioridade": "alta"
        },
        {
            "tipo": "identificada",
            "categoria": "condicoes_trabalho",
            "titulo": "Falta de equipamentos adequados",
            "descricao": "Gostaria de reportar que os equipamentos de proteção individual (EPIs) estão em condições precárias. Alguns capacetes estão rachados e as luvas já não oferecem proteção adequada.",
            "denunciante_nome": "Carlos Eduardo Santos",
            "denunciante_email": "colaborador45@empresa.piloto.com",
            "denunciante_setor": "Logística",
            "setor_relacionado": "Logística",
            "data_ocorrencia": agora - timedelta(days=10),
            "status": "resolvida",
            "prioridade": "media"
        },
        {
            "tipo": "anonima",
            "categoria": "discriminacao",
            "titulo": "Tratamento diferenciado",
            "descricao": "Percebi que alguns colaboradores recebem tratamento diferenciado nas escalas de trabalho, sempre ficando com os melhores horários, enquanto outros sempre ficam com os piores.",
            "setor_relacionado": "Comercial",
            "data_ocorrencia": agora - timedelta(days=5),
            "status": "pendente",
            "prioridade": "media"
        }
    ]
    
    for den in denuncias:
        denuncia = {
            "empresa_id": empresa_id,
            "protocolo": f"DEN-{secrets.token_hex(4).upper()}",
            "tipo": den["tipo"],
            "categoria": den["categoria"],
            "titulo": den["titulo"],
            "descricao": den["descricao"],
            "setor_relacionado": den["setor_relacionado"],
            "data_ocorrencia": den["data_ocorrencia"],
            "status": den["status"],
            "prioridade": den["prioridade"],
            "denunciante": {
                "nome": den.get("denunciante_nome"),
                "email": den.get("denunciante_email"),
                "setor": den.get("denunciante_setor"),
                "anonimo": den["tipo"] == "anonima"
            },
            "procedimentos": [],
            "created_at": den["data_ocorrencia"]
        }
        
        # Adicionar procedimentos do ouvidor
        if den["status"] in ["em_investigacao", "resolvida"]:
            denuncia["procedimentos"] = [
                {
                    "data": den["data_ocorrencia"] + timedelta(days=1),
                    "responsavel": "Ouvidor - Maria Helena",
                    "acao": "Registro e classificação da denúncia",
                    "descricao": "Denúncia recebida, classificada e encaminhada para investigação."
                },
                {
                    "data": den["data_ocorrencia"] + timedelta(days=2),
                    "responsavel": "Ouvidor - Maria Helena",
                    "acao": "Início da investigação",
                    "descricao": "Levantamento de informações preliminares e identificação de testemunhas."
                },
                {
                    "data": den["data_ocorrencia"] + timedelta(days=3),
                    "responsavel": "RH - João Paulo",
                    "acao": "Entrevistas realizadas",
                    "descricao": "Realizadas entrevistas com colaboradores do setor para apuração dos fatos."
                }
            ]
        
        if den["status"] == "resolvida":
            denuncia["procedimentos"].extend([
                {
                    "data": den["data_ocorrencia"] + timedelta(days=5),
                    "responsavel": "Ouvidor - Maria Helena",
                    "acao": "Conclusão da investigação",
                    "descricao": "Fatos apurados confirmam a necessidade de substituição dos EPIs."
                },
                {
                    "data": den["data_ocorrencia"] + timedelta(days=7),
                    "responsavel": "Compras - Ana Clara",
                    "acao": "Ação corretiva implementada",
                    "descricao": "Novos EPIs adquiridos e distribuídos. Treinamento sobre uso correto agendado."
                },
                {
                    "data": den["data_ocorrencia"] + timedelta(days=8),
                    "responsavel": "Ouvidor - Maria Helena",
                    "acao": "Encerramento do caso",
                    "descricao": "Caso encerrado com ações corretivas implementadas. Feedback enviado ao denunciante."
                }
            ])
            denuncia["data_resolucao"] = den["data_ocorrencia"] + timedelta(days=8)
            denuncia["resolucao"] = "EPIs substituídos e treinamento realizado. Processo de verificação periódica implementado."
        
        db.denuncias.insert_one(denuncia)
    
    print(f"  ✓ {len(denuncias)} denúncias criadas com procedimentos do ouvidor")

def criar_eventos_palestras_noticias(empresa_id, empresa_nome):
    """Cria eventos, palestras e notícias para o portal"""
    
    agora = datetime.now(timezone.utc)
    
    # Eventos
    eventos = [
        {
            "titulo": "SIPAT 2026 - Semana Interna de Prevenção de Acidentes",
            "descricao": "Participe da nossa SIPAT com palestras, atividades e sorteios. Tema: Saúde Mental no Trabalho",
            "data_inicio": agora + timedelta(days=30),
            "data_fim": agora + timedelta(days=34),
            "local": "Auditório Principal",
            "tipo": "evento",
            "destaque": True
        },
        {
            "titulo": "Ginástica Laboral - Todas as segundas e quartas",
            "descricao": "Cuide da sua saúde! Participe da ginástica laboral às 10h e 15h",
            "data_inicio": agora,
            "data_fim": agora + timedelta(days=365),
            "local": "Área de Convivência",
            "tipo": "recorrente",
            "destaque": False
        }
    ]
    
    for ev in eventos:
        evento = {
            "empresa_id": empresa_id,
            "tipo": ev["tipo"],
            "titulo": ev["titulo"],
            "descricao": ev["descricao"],
            "data_inicio": ev["data_inicio"],
            "data_fim": ev["data_fim"],
            "local": ev["local"],
            "destaque": ev["destaque"],
            "imagem_url": None,
            "inscricoes_abertas": True,
            "max_participantes": 200,
            "inscritos": [],
            "status": "ativo",
            "created_at": agora
        }
        db.eventos.insert_one(evento)
    
    # Palestras
    palestras = [
        {
            "titulo": "Palestra: Como lidar com o estresse no ambiente de trabalho",
            "descricao": "Aprenda técnicas práticas para gerenciar o estresse e melhorar sua qualidade de vida",
            "palestrante": "Dra. Carla Mendes - Psicóloga Organizacional",
            "data": agora + timedelta(days=7),
            "duracao": 90,
            "tipo": "palestra"
        },
        {
            "titulo": "Workshop: Comunicação Não-Violenta",
            "descricao": "Desenvolva habilidades de comunicação para relações mais saudáveis no trabalho",
            "palestrante": "Prof. Roberto Lima - Especialista em CNV",
            "data": agora + timedelta(days=14),
            "duracao": 120,
            "tipo": "workshop"
        }
    ]
    
    for pal in palestras:
        palestra = {
            "empresa_id": empresa_id,
            "tipo": pal["tipo"],
            "titulo": pal["titulo"],
            "descricao": pal["descricao"],
            "palestrante": pal["palestrante"],
            "data": pal["data"],
            "duracao_minutos": pal["duracao"],
            "local": "Auditório",
            "vagas": 50,
            "inscritos": [],
            "material_url": None,
            "status": "confirmado",
            "created_at": agora
        }
        db.palestras.insert_one(palestra)
    
    # Notícias
    noticias = [
        {
            "titulo": "Nova parceria com plano de saúde amplia cobertura",
            "resumo": "A empresa firmou parceria com novo plano de saúde, ampliando a cobertura para todos os colaboradores e dependentes.",
            "conteudo": """
Prezados colaboradores,

Temos o prazer de anunciar uma nova parceria com o Plano de Saúde Premium, 
que amplia significativamente a cobertura de saúde para todos vocês e seus dependentes.

Principais benefícios:
• Consultas ilimitadas em diversas especialidades
• Cobertura de exames e procedimentos
• Rede credenciada ampliada
• Telemedicina 24 horas

A partir do próximo mês, todos os colaboradores terão acesso aos novos benefícios.
Mais informações serão enviadas por e-mail.

Atenciosamente,
Departamento de Recursos Humanos
            """,
            "categoria": "beneficios",
            "destaque": True
        },
        {
            "titulo": "Resultado da Campanha de Avaliação NR-1",
            "resumo": "Confira os principais resultados da nossa avaliação de riscos psicossociais e as ações planejadas.",
            "conteudo": """
A empresa concluiu a Campanha de Avaliação de Riscos Psicossociais com 100% de participação.

Agradecemos a todos que responderam o questionário. Suas respostas foram fundamentais 
para identificarmos oportunidades de melhoria no nosso ambiente de trabalho.

Principais ações em andamento:
• Programa de acompanhamento psicológico
• Revisão das cargas de trabalho
• Treinamento de gestores
• Fortalecimento dos canais de comunicação

Continuamos comprometidos com o bem-estar de todos!
            """,
            "categoria": "institucional",
            "destaque": True
        },
        {
            "titulo": "Calendário de feriados 2026",
            "resumo": "Confira o calendário oficial de feriados e pontos facultativos para 2026.",
            "conteudo": "Calendário completo disponível no portal do colaborador.",
            "categoria": "informativo",
            "destaque": False
        }
    ]
    
    for not_ in noticias:
        noticia = {
            "empresa_id": empresa_id,
            "titulo": not_["titulo"],
            "resumo": not_["resumo"],
            "conteudo": not_["conteudo"],
            "categoria": not_["categoria"],
            "destaque": not_["destaque"],
            "imagem_url": None,
            "autor": "Comunicação Interna",
            "visualizacoes": random.randint(50, 200),
            "data_publicacao": agora - timedelta(days=random.randint(1, 10)),
            "status": "publicado",
            "created_at": agora
        }
        db.noticias.insert_one(noticia)
    
    print(f"  ✓ {len(eventos)} eventos, {len(palestras)} palestras, {len(noticias)} notícias criados")

def criar_familias_telemedicina(empresa_id):
    """Adiciona familiares aos colaboradores para telemedicina"""
    
    agora = datetime.now(timezone.utc)
    
    # Pegar alguns colaboradores
    colaboradores = list(db.colaboradores.find({"empresa_id": empresa_id}).limit(20))
    
    familias_criadas = 0
    for colab in colaboradores:
        # Adicionar 1-3 dependentes aleatórios
        num_dependentes = random.randint(1, 3)
        dependentes = []
        
        parentescos = ["Cônjuge", "Filho(a)", "Pai", "Mãe"]
        
        for i in range(num_dependentes):
            parentesco = parentescos[i % len(parentescos)]
            idade = random.randint(5, 70) if parentesco != "Filho(a)" else random.randint(1, 18)
            
            dependente = {
                "nome": f"Dependente {i+1} de {colab.get('nome', 'Colaborador')}",
                "parentesco": parentesco,
                "data_nascimento": f"{2026 - idade}-{random.randint(1,12):02d}-{random.randint(1,28):02d}",
                "cpf": f"{secrets.randbelow(999):03d}.{secrets.randbelow(999):03d}.{secrets.randbelow(999):03d}-{secrets.randbelow(99):02d}",
                "pode_usar_telemedicina": True,
                "created_at": agora
            }
            dependentes.append(dependente)
        
        # Atualizar colaborador com dependentes
        db.colaboradores.update_one(
            {"_id": colab["_id"]},
            {"$set": {"dependentes": dependentes, "updated_at": agora}}
        )
        familias_criadas += len(dependentes)
    
    print(f"  ✓ {familias_criadas} familiares adicionados aos colaboradores")

def criar_campanha_em_andamento(empresa_id, empresa_nome, total_colaboradores):
    """Cria campanha em andamento com perguntas visíveis no portal"""
    
    agora = datetime.now(timezone.utc)
    inicio = agora - timedelta(days=5)
    
    perguntas = criar_perguntas_campanha()
    
    campanha = {
        "empresa_id": empresa_id,
        "titulo": f"Avaliação de Riscos Psicossociais NR-1 - {empresa_nome}",
        "descricao": "Sua participação é muito importante! Responda com sinceridade. Todas as respostas são anônimas.",
        "tipo": "nr1_psicossocial",
        "status": "em_andamento",
        "data_inicio": inicio,
        "data_fim": agora + timedelta(days=10),
        "total_colaboradores": total_colaboradores,
        "total_respostas": int(total_colaboradores * 0.6),
        "taxa_resposta": 60.0,
        "anonima": True,
        "perguntas": perguntas,
        "instrucoes": """
🔔 CAMPANHA EM ANDAMENTO

Prezado(a) Colaborador(a),

Esta pesquisa faz parte do nosso Programa de Gestão de Riscos Psicossociais.

⏰ Prazo: Você tem até o dia {data_fim} para responder
📝 Tempo estimado: 10 minutos
🔒 Suas respostas são TOTALMENTE ANÔNIMAS

Por favor, responda todas as perguntas com sinceridade.
Sua opinião é fundamental para melhorarmos nosso ambiente de trabalho!
        """,
        "lembretes_enviados": 2,
        "ultimo_lembrete": agora - timedelta(days=2),
        "created_at": inicio,
        "updated_at": agora
    }
    
    result = db.campanhas.insert_one(campanha)
    campanha_id = str(result.inserted_id)
    
    # Criar algumas respostas parciais
    colaboradores = list(db.colaboradores.find({"empresa_id": empresa_id}).limit(int(total_colaboradores * 0.6)))
    
    for colab in colaboradores:
        resposta = {
            "campanha_id": campanha_id,
            "empresa_id": empresa_id,
            "colaborador_hash": secrets.token_hex(16),  # Hash anônimo
            "respostas": [
                {"pergunta_id": p["id"], "resposta": random.choice(p["opcoes"])} 
                for p in perguntas
            ],
            "tempo_resposta_segundos": random.randint(300, 900),
            "data_resposta": agora - timedelta(days=random.randint(0, 4)),
            "created_at": agora
        }
        db.respostas_campanha.insert_one(resposta)
    
    # Criar ata de abertura
    criar_ata_reuniao(empresa_id, empresa_nome, "pre", campanha_id)
    
    print(f"  ✓ Campanha EM ANDAMENTO criada com {len(colaboradores)} respostas")
    return campanha_id

def main():
    print("=" * 60)
    print("CRIAÇÃO DE DEMONSTRAÇÃO COMPLETA - NR-1 SOCIAL")
    print("=" * 60)
    
    # ==================== COOPERATIVA LAR PILOTO ====================
    print("\n📊 COOPERATIVA LAR PILOTO (Campanha Concluída)")
    cooperativa_id = get_empresa_id("Cooperativa Lar Piloto")
    if cooperativa_id:
        criar_campanha_completa_demo(cooperativa_id, "Cooperativa Lar Piloto", 100, "concluida")
        criar_treinamento_gestores(cooperativa_id, "Cooperativa Lar Piloto")
        criar_denuncias(cooperativa_id, "Cooperativa Lar Piloto")
        criar_eventos_palestras_noticias(cooperativa_id, "Cooperativa Lar Piloto")
        criar_familias_telemedicina(cooperativa_id)
    else:
        print("  ❌ Empresa não encontrada")
    
    # ==================== SUPERMERCADO PILOTO ====================
    print("\n📊 SUPERMERCADO PILOTO (Campanha Em Andamento)")
    supermercado_id = get_empresa_id("Supermercado Piloto")
    if supermercado_id:
        criar_campanha_em_andamento(supermercado_id, "Supermercado Piloto", 80)
        criar_eventos_palestras_noticias(supermercado_id, "Supermercado Piloto")
        criar_familias_telemedicina(supermercado_id)
    else:
        print("  ❌ Empresa não encontrada")
    
    print("\n" + "=" * 60)
    print("DEMONSTRAÇÃO COMPLETA CRIADA!")
    print("=" * 60)
    print("\nDados criados:")
    print("✓ Campanhas com perguntas NR-1")
    print("✓ Atas de reunião pré e pós campanha")
    print("✓ Resultados com setor de ALTO RISCO (Produção)")
    print("✓ Agendamentos psicológicos na trilha de evidências")
    print("✓ Treinamentos de gestores com certificados")
    print("✓ Denúncias anônimas e identificadas com procedimentos")
    print("✓ Eventos, palestras e notícias no portal")
    print("✓ Familiares cadastrados para telemedicina")
    print("✓ Campanha em andamento com perguntas no portal")

if __name__ == "__main__":
    main()
