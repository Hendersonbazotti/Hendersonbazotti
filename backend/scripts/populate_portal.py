"""
Script para popular o portal NR-1 SOCIAL com conteúdo realista.
Cria: Campanhas, Notícias, Avaliações, Galeria, Posts Sociais
"""
import os
import sys
import uuid
from datetime import datetime, timezone, timedelta

# Adicionar o path do backend
sys.path.insert(0, '/app/backend')

from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')

client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

EMPRESA_ID = "empresa-prod-teste"
COLABORADOR_ID = "4407b4f3-2df9-4c09-91e6-4e9a11f6b5c5"

# Imagens corporativas para usar no conteúdo
IMAGENS = {
    "reuniao_1": "https://images.unsplash.com/photo-1758518727707-b023e285b709?w=800&q=80",
    "reuniao_2": "https://images.unsplash.com/photo-1758518729685-f88df7890776?w=800&q=80",
    "reuniao_3": "https://images.unsplash.com/photo-1769740333462-9a63bfa914bc?w=800&q=80",
    "equipe_reuniao": "https://images.unsplash.com/photo-1630487656049-6db93a53a7e9?w=800&q=80",
    "celebracao_1": "https://images.unsplash.com/photo-1758691737492-48e8fdd336f7?w=800&q=80",
    "celebracao_2": "https://images.unsplash.com/photo-1758691737584-a8f17fb34475?w=800&q=80",
    "celebracao_3": "https://images.unsplash.com/photo-1758691737538-220c1902b1ca?w=800&q=80",
    "treinamento_1": "https://images.unsplash.com/photo-1768796370577-c6e8b708b980?w=800&q=80",
    "treinamento_2": "https://images.unsplash.com/photo-1765438863717-49fca900f861?w=800&q=80",
    "treinamento_3": "https://images.unsplash.com/photo-1768796371633-ba921e535c48?w=800&q=80",
    "almoco_1": "https://images.unsplash.com/flagged/photo-1564697259541-56f263e4c582?w=800&q=80",
    "almoco_2": "https://images.unsplash.com/photo-1671055997465-10aa1cc908e1?w=800&q=80",
    "almoco_3": "https://images.unsplash.com/photo-1620458930576-3e18328ce1ba?w=800&q=80",
    "confraternizacao": "https://images.unsplash.com/photo-1624710705399-eb255713e4cc?w=800&q=80",
    "escritorio": "https://images.unsplash.com/photo-1758520145408-dedb359d1c49?w=800&q=80",
}

def gerar_id():
    return str(uuid.uuid4())

def agora():
    return datetime.now(timezone.utc)

def data_passada(dias):
    return agora() - timedelta(days=dias)

# ============================================================================
# 1. CAMPANHAS
# ============================================================================

campanhas = [
    {
        "titulo": "Janeiro Branco - Saúde Mental",
        "descricao": """A campanha Janeiro Branco tem como objetivo promover a conscientização sobre a saúde mental no ambiente de trabalho.

Neste mês, teremos diversas atividades:
- Palestras sobre gestão do estresse
- Dinâmicas de grupo
- Atendimento psicológico gratuito
- Materiais educativos

Cuide da sua mente. Sua saúde mental importa!""",
        "tipo": "saude",
        "imagem_capa": IMAGENS["treinamento_1"],
        "solicita_ciencia": True,
        "dias_atras": 5
    },
    {
        "titulo": "Semana Interna de Prevenção de Acidentes - SIPAT 2026",
        "descricao": """Está chegando nossa SIPAT 2026!

De 17 a 21 de março, teremos uma programação especial:

📅 Segunda (17/03): Abertura + Palestra sobre EPIs
📅 Terça (18/03): Ergonomia no trabalho
📅 Quarta (19/03): Primeiros Socorros
📅 Quinta (20/03): Saúde Mental no Trabalho
📅 Sexta (21/03): Encerramento + Sorteio de brindes

Participe de todas as atividades e concorra a prêmios!""",
        "tipo": "seguranca",
        "imagem_capa": IMAGENS["treinamento_2"],
        "solicita_ciencia": True,
        "dias_atras": 2
    },
    {
        "titulo": "Programa Qualidade de Vida",
        "descricao": """Lançamento do nosso Programa Qualidade de Vida!

Benefícios incluídos:
✓ Ginástica laboral 3x por semana
✓ Desconto em academias parceiras
✓ Aulas de yoga às sextas-feiras
✓ Consultoria nutricional mensal

Inscreva-se no RH e comece a cuidar melhor de você!""",
        "tipo": "bem_estar",
        "imagem_capa": IMAGENS["celebracao_2"],
        "solicita_ciencia": False,
        "dias_atras": 10
    },
    {
        "titulo": "Campanha de Engajamento - Indique e Ganhe",
        "descricao": """Conheça nosso programa de indicações!

Indique profissionais para as vagas abertas e ganhe:
- R$ 500 por indicação contratada
- Bônus extra se o indicado completar 90 dias

Como participar:
1. Acesse o portal de vagas
2. Indique um amigo ou familiar
3. Acompanhe o status da indicação
4. Receba sua recompensa!""",
        "tipo": "engajamento",
        "imagem_capa": IMAGENS["celebracao_1"],
        "solicita_ciencia": False,
        "dias_atras": 15
    },
]

def criar_campanhas():
    print("Criando campanhas...")
    for c in campanhas:
        data_criacao = data_passada(c["dias_atras"])
        campanha = {
            "id": gerar_id(),
            "empresa_id": EMPRESA_ID,
            "titulo": c["titulo"],
            "descricao": c["descricao"],
            "tipo": c["tipo"],
            "publico_alvo": [],
            "status": "publicada",
            "data_inicio": data_criacao.isoformat(),
            "data_fim": (data_criacao + timedelta(days=30)).isoformat(),
            "imagem_capa": c["imagem_capa"],
            "anexos": [],
            "solicita_ciencia": c["solicita_ciencia"],
            "ativa_no_feed": True,
            "criado_por": "RH",
            "visualizacoes": 45 + c["dias_atras"] * 5,
            "ciencias_registradas": 12 if c["solicita_ciencia"] else 0,
            "created_at": data_criacao.isoformat(),
            "updated_at": data_criacao.isoformat(),
            "publicada_em": data_criacao.isoformat(),
            "encerrada_em": None
        }
        db.campanhas_nr1.insert_one(campanha)
        print(f"  ✓ {c['titulo']}")

# ============================================================================
# 2. NOTÍCIAS
# ============================================================================

noticias = [
    {
        "titulo": "Empresa conquista certificação Great Place to Work",
        "resumo": "Somos oficialmente uma das melhores empresas para trabalhar no Brasil!",
        "conteudo": """Temos o orgulho de anunciar que nossa empresa conquistou a certificação Great Place to Work (GPTW) 2026!

Este reconhecimento é resultado direto do compromisso de todos os colaboradores em construir um ambiente de trabalho excepcional.

A pesquisa avaliou diversos aspectos:
- Confiança na liderança
- Orgulho do trabalho
- Qualidade das relações
- Respeito e imparcialidade
- Oportunidades de crescimento

Agradecemos a cada colaborador por fazer parte desta conquista. Juntos, continuaremos construindo um lugar onde todos querem trabalhar!

#GreatPlaceToWork #GPTW2026""",
        "categoria": "reconhecimento",
        "imagem_capa": IMAGENS["celebracao_1"],
        "destaque": True,
        "dias_atras": 1
    },
    {
        "titulo": "Novo Benefício: Telemedicina 24h disponível para todos",
        "resumo": "Agora você tem acesso a consultas médicas por vídeo, 24 horas por dia.",
        "conteudo": """Comunicamos que a partir deste mês, todos os colaboradores terão acesso ao serviço de Telemedicina 24 horas!

Como funciona:
1. Acesse o Portal do Colaborador
2. Clique em "Telemedicina"
3. Solicite sua adesão
4. Após aprovação, utilize quando precisar

Benefícios do serviço:
✓ Consultas médicas por vídeo
✓ Disponível 24 horas, 7 dias por semana
✓ Clínico geral e especialidades
✓ Prescrição digital
✓ Sem custo adicional

Dependentes também podem ser incluídos! Acesse o portal e saiba mais.""",
        "categoria": "rh",
        "imagem_capa": IMAGENS["reuniao_1"],
        "destaque": True,
        "dias_atras": 3
    },
    {
        "titulo": "Confraternização de Final de Ano - Veja como foi!",
        "resumo": "Nossa festa de encerramento foi um sucesso! Confira os melhores momentos.",
        "conteudo": """Nossa tradicional confraternização de final de ano aconteceu no último sábado e foi um sucesso!

Mais de 200 colaboradores e familiares participaram do evento que contou com:
- Show ao vivo
- Buffet completo
- Sorteio de prêmios
- Brincadeiras para as crianças
- Muita diversão e integração

Agradecemos a todos que participaram e fizeram deste momento uma celebração inesquecível!

As fotos do evento já estão disponíveis na Galeria do Portal.""",
        "categoria": "eventos",
        "imagem_capa": IMAGENS["confraternizacao"],
        "destaque": False,
        "dias_atras": 20
    },
    {
        "titulo": "Treinamento de Integração - Turma de Março",
        "resumo": "Bem-vindos aos novos colaboradores! Conheça a turma que ingressou este mês.",
        "conteudo": """Damos as boas-vindas aos 15 novos colaboradores que ingressaram em nossa empresa neste mês de março!

O programa de integração incluiu:
- Apresentação institucional
- Tour pelas instalações
- Conhecimento das políticas e procedimentos
- Dinâmicas de integração
- Café de boas-vindas com a liderança

A todos os novos colegas, desejamos muito sucesso nesta nova jornada! Contem conosco para o que precisarem.

#BemVindos #NovosColegas""",
        "categoria": "institucional",
        "imagem_capa": IMAGENS["treinamento_3"],
        "destaque": False,
        "dias_atras": 7
    },
    {
        "titulo": "Comunicado: Novo Horário de Funcionamento do Refeitório",
        "resumo": "A partir de segunda-feira, o refeitório terá novos horários.",
        "conteudo": """Informamos que a partir da próxima segunda-feira, o refeitório da empresa passará a funcionar em novo horário:

Café da manhã: 07h00 às 08h30
Almoço: 11h30 às 13h30
Lanche da tarde: 15h00 às 16h00

O novo horário visa atender melhor as necessidades de todos os turnos.

Qualquer dúvida, entre em contato com o setor de Facilities.

Atenciosamente,
Departamento de Recursos Humanos""",
        "categoria": "comunicado",
        "imagem_capa": IMAGENS["almoco_1"],
        "destaque": False,
        "dias_atras": 4
    },
    {
        "titulo": "Destaque do Mês: Equipe de Vendas bate recorde",
        "resumo": "Parabéns à equipe comercial pelos resultados excepcionais em fevereiro!",
        "conteudo": """Reconhecemos publicamente a equipe de Vendas pelos resultados extraordinários obtidos no mês de fevereiro!

Números alcançados:
📈 135% da meta mensal atingida
📈 47 novos clientes conquistados
📈 Maior faturamento dos últimos 12 meses

Parabéns a todos os membros da equipe:
- Carlos Silva (Gerente)
- Ana Paula Santos
- Roberto Oliveira
- Juliana Costa
- Marcos Ferreira

O sucesso de vocês inspira toda a empresa. Continuem brilhando!

#TimeDeVendas #Sucesso""",
        "categoria": "reconhecimento",
        "imagem_capa": IMAGENS["celebracao_3"],
        "destaque": True,
        "dias_atras": 12
    },
]

def criar_noticias():
    print("Criando notícias...")
    for n in noticias:
        data_criacao = data_passada(n["dias_atras"])
        noticia = {
            "id": gerar_id(),
            "empresa_id": EMPRESA_ID,
            "titulo": n["titulo"],
            "resumo": n["resumo"],
            "conteudo": n["conteudo"],
            "categoria": n["categoria"],
            "imagem_capa": n["imagem_capa"],
            "autor": "Comunicação Interna",
            "destaque": n["destaque"],
            "solicita_ciencia": False,
            "status": "publicada",
            "visualizacoes": 30 + n["dias_atras"] * 3,
            "ciencias_registradas": 0,
            "criado_por": "RH",
            "created_at": data_criacao.isoformat(),
            "updated_at": data_criacao.isoformat(),
            "publicada_em": data_criacao.isoformat()
        }
        db.noticias_nr1.insert_one(noticia)
        print(f"  ✓ {n['titulo']}")

# ============================================================================
# 3. AVALIAÇÕES
# ============================================================================

avaliacoes = [
    {
        "titulo": "Pesquisa de Clima Organizacional 2026",
        "descricao": "Sua opinião é fundamental para melhorarmos nosso ambiente de trabalho. Responda de forma anônima.",
        "tipo": "clima_organizacional",
        "anonima": True,
        "perguntas": [
            {"texto": "Como você avalia o ambiente de trabalho na empresa?", "tipo": "escala", "opcoes": ["1", "2", "3", "4", "5"]},
            {"texto": "Você se sente valorizado pelo seu trabalho?", "tipo": "sim_nao"},
            {"texto": "A comunicação interna é clara e eficiente?", "tipo": "escala", "opcoes": ["1", "2", "3", "4", "5"]},
            {"texto": "Você recomendaria a empresa como um bom lugar para trabalhar?", "tipo": "sim_nao"},
            {"texto": "O que podemos melhorar?", "tipo": "texto_livre"}
        ],
        "dias_atras": 5
    },
    {
        "titulo": "Avaliação do Treinamento de Segurança",
        "descricao": "Avalie o treinamento de segurança que você participou.",
        "tipo": "avaliacao_treinamento",
        "anonima": False,
        "perguntas": [
            {"texto": "O conteúdo do treinamento foi relevante para seu trabalho?", "tipo": "escala", "opcoes": ["1", "2", "3", "4", "5"]},
            {"texto": "O instrutor demonstrou conhecimento do assunto?", "tipo": "escala", "opcoes": ["1", "2", "3", "4", "5"]},
            {"texto": "A carga horária foi adequada?", "tipo": "sim_nao"},
            {"texto": "Você aplicará os conhecimentos aprendidos?", "tipo": "sim_nao"},
            {"texto": "Sugestões para próximos treinamentos:", "tipo": "texto_livre"}
        ],
        "dias_atras": 10
    },
    {
        "titulo": "Enquete: Escolha o tema do próximo café com a diretoria",
        "descricao": "Vote no tema que você gostaria de discutir no próximo encontro!",
        "tipo": "enquete_rapida",
        "anonima": True,
        "perguntas": [
            {
                "texto": "Qual tema você gostaria de discutir?", 
                "tipo": "multipla_escolha", 
                "opcoes": ["Plano de Carreira", "Novos Benefícios", "Cultura e Valores", "Resultados da Empresa", "Projetos Futuros"]
            }
        ],
        "dias_atras": 2
    },
]

def criar_avaliacoes():
    print("Criando avaliações...")
    for a in avaliacoes:
        data_criacao = data_passada(a["dias_atras"])
        perguntas_formatadas = []
        for i, p in enumerate(a["perguntas"]):
            perguntas_formatadas.append({
                "id": gerar_id(),
                "texto": p["texto"],
                "tipo": p["tipo"],
                "opcoes": p.get("opcoes", []),
                "obrigatoria": True,
                "ordem": i
            })
        
        avaliacao = {
            "id": gerar_id(),
            "empresa_id": EMPRESA_ID,
            "titulo": a["titulo"],
            "descricao": a["descricao"],
            "tipo": a["tipo"],
            "anonima": a["anonima"],
            "perguntas": perguntas_formatadas,
            "status": "publicada",
            "data_inicio": data_criacao.isoformat(),
            "data_fim": (data_criacao + timedelta(days=30)).isoformat(),
            "publico_alvo": [],
            "criado_por": "RH",
            "total_respostas": 15 + a["dias_atras"],
            "created_at": data_criacao.isoformat(),
            "updated_at": data_criacao.isoformat(),
            "publicada_em": data_criacao.isoformat(),
            "encerrada_em": None
        }
        db.avaliacoes_nr1.insert_one(avaliacao)
        print(f"  ✓ {a['titulo']}")

# ============================================================================
# 4. GALERIAS
# ============================================================================

galerias = [
    {
        "titulo": "Confraternização de Final de Ano 2025",
        "descricao": "Os melhores momentos da nossa festa de encerramento do ano!",
        "evento_relacionado": "Festa de Final de Ano",
        "data_evento": "2025-12-20",
        "midias": [
            {"url": IMAGENS["celebracao_1"], "descricao": "Equipe comemorando juntos"},
            {"url": IMAGENS["celebracao_2"], "descricao": "Momento de celebração"},
            {"url": IMAGENS["celebracao_3"], "descricao": "Time unido"},
            {"url": IMAGENS["confraternizacao"], "descricao": "Mesa de comes e bebes"},
        ]
    },
    {
        "titulo": "SIPAT 2025 - Semana de Prevenção",
        "descricao": "Registros das atividades da nossa SIPAT!",
        "evento_relacionado": "SIPAT 2025",
        "data_evento": "2025-11-15",
        "midias": [
            {"url": IMAGENS["treinamento_1"], "descricao": "Palestra sobre EPIs"},
            {"url": IMAGENS["treinamento_2"], "descricao": "Dinâmica de grupo"},
            {"url": IMAGENS["treinamento_3"], "descricao": "Atividade prática"},
        ]
    },
    {
        "titulo": "Almoço de Integração - Novos Colaboradores",
        "descricao": "Boas-vindas aos novos membros da equipe!",
        "evento_relacionado": "Integração de Novos Colaboradores",
        "data_evento": "2026-02-28",
        "midias": [
            {"url": IMAGENS["almoco_1"], "descricao": "Almoço de boas-vindas"},
            {"url": IMAGENS["almoco_2"], "descricao": "Equipe reunida"},
            {"url": IMAGENS["almoco_3"], "descricao": "Momento de integração"},
        ]
    },
    {
        "titulo": "Reuniões Estratégicas 2026",
        "descricao": "Registros dos nossos encontros de planejamento estratégico.",
        "evento_relacionado": "Planejamento 2026",
        "data_evento": "2026-01-15",
        "midias": [
            {"url": IMAGENS["reuniao_1"], "descricao": "Reunião de planejamento"},
            {"url": IMAGENS["reuniao_2"], "descricao": "Discussão de estratégias"},
            {"url": IMAGENS["reuniao_3"], "descricao": "Apresentação de resultados"},
            {"url": IMAGENS["equipe_reuniao"], "descricao": "Equipe discutindo projetos"},
        ]
    },
]

def criar_galerias():
    print("Criando galerias...")
    for g in galerias:
        galeria_id = gerar_id()
        data_criacao = agora() - timedelta(days=20)
        
        galeria = {
            "id": galeria_id,
            "empresa_id": EMPRESA_ID,
            "titulo": g["titulo"],
            "descricao": g["descricao"],
            "evento_relacionado": g["evento_relacionado"],
            "data_evento": g["data_evento"],
            "visibilidade": "todos",
            "status": "publicada",
            "total_midias": len(g["midias"]),
            "capa": g["midias"][0]["url"] if g["midias"] else None,
            "criado_por": "RH",
            "created_at": data_criacao.isoformat(),
            "updated_at": data_criacao.isoformat(),
            "publicada_em": data_criacao.isoformat()
        }
        db.galerias_nr1.insert_one(galeria)
        
        # Adicionar mídias
        for i, m in enumerate(g["midias"]):
            midia = {
                "id": gerar_id(),
                "galeria_id": galeria_id,
                "empresa_id": EMPRESA_ID,
                "url": m["url"],
                "tipo": "imagem",
                "descricao": m["descricao"],
                "ordem": i,
                "created_at": data_criacao.isoformat()
            }
            db.midias_galeria_nr1.insert_one(midia)
        
        print(f"  ✓ {g['titulo']} ({len(g['midias'])} fotos)")

# ============================================================================
# 5. POSTS SOCIAIS (FEED)
# ============================================================================

posts_sociais = [
    {
        "tipo": "reconhecimento",
        "autor_nome": "RH - Recursos Humanos",
        "conteudo": "🎉 Parabéns à Ana Paula Silva pelos 5 anos de empresa! Sua dedicação e comprometimento são inspiração para todos. Obrigado por fazer parte do nosso time! #Aniversariante #5Anos",
        "imagem": IMAGENS["celebracao_1"],
        "destaque": True,
        "dias_atras": 1
    },
    {
        "tipo": "institucional",
        "autor_nome": "Comunicação Interna",
        "conteudo": "📢 Lembrete: Amanhã teremos a palestra sobre Ergonomia no Trabalho às 14h no auditório. Não perca! Sua saúde é nossa prioridade. #SIPAT #Ergonomia",
        "imagem": IMAGENS["treinamento_2"],
        "destaque": False,
        "dias_atras": 2
    },
    {
        "tipo": "conquista",
        "autor_nome": "Diretoria",
        "conteudo": "🏆 É com muito orgulho que anunciamos: Conquistamos a certificação ISO 9001:2026! Este resultado é fruto do trabalho de toda a equipe. Parabéns a todos! #ISO9001 #Qualidade",
        "imagem": IMAGENS["celebracao_2"],
        "destaque": True,
        "dias_atras": 5
    },
    {
        "tipo": "aniversario",
        "autor_nome": "RH - Recursos Humanos",
        "conteudo": "🎂 Aniversariantes do mês de Março:\n\n• Carlos Silva - 05/03\n• Maria Santos - 12/03\n• João Oliveira - 18/03\n• Patricia Lima - 25/03\n\nFeliz aniversário a todos! 🎈",
        "imagem": None,
        "destaque": False,
        "dias_atras": 8
    },
    {
        "tipo": "comunicado",
        "autor_nome": "Facilities",
        "conteudo": "🔧 Informamos que neste final de semana haverá manutenção preventiva no ar-condicionado do 3º andar. O trabalho será realizado no sábado das 8h às 12h. Agradecemos a compreensão!",
        "imagem": None,
        "destaque": False,
        "dias_atras": 3
    },
    {
        "tipo": "livre",
        "autor_nome": "Henderson Bazotti",
        "conteudo": "Ótimo dia de trabalho em equipe! A colaboração entre os setores está fazendo toda a diferença nos nossos resultados. 💪 #Trabalho #Equipe",
        "imagem": IMAGENS["reuniao_1"],
        "destaque": False,
        "dias_atras": 4
    },
]

def criar_posts_sociais():
    print("Criando posts sociais...")
    for p in posts_sociais:
        data_criacao = data_passada(p["dias_atras"])
        post = {
            "id": gerar_id(),
            "empresa_id": EMPRESA_ID,
            "autor_id": COLABORADOR_ID if p["autor_nome"] == "Henderson Bazotti" else "sistema",
            "autor_nome": p["autor_nome"],
            "tipo": p["tipo"],
            "conteudo": p["conteudo"],
            "imagem": p.get("imagem"),
            "destaque": p["destaque"],
            "curtidas": 5 + p["dias_atras"] * 2,
            "curtido_por": [],
            "total_comentarios": p["dias_atras"] // 2,
            "ativo": True,
            "created_at": data_criacao.isoformat(),
            "updated_at": data_criacao.isoformat()
        }
        db.posts_sociais_nr1.insert_one(post)
        print(f"  ✓ Post de {p['autor_nome']} ({p['tipo']})")

# ============================================================================
# 6. NOTIFICAÇÕES
# ============================================================================

def criar_notificacoes():
    print("Criando notificações...")
    notifs = [
        {
            "titulo": "Bem-vindo ao Portal do Colaborador!",
            "mensagem": "Explore todas as funcionalidades disponíveis para você.",
            "tipo": "info",
            "lida": True,
            "dias_atras": 30
        },
        {
            "titulo": "Nova campanha disponível",
            "mensagem": "Janeiro Branco - Saúde Mental está disponível. Confira e dê sua ciência!",
            "tipo": "campanha",
            "lida": False,
            "dias_atras": 5
        },
        {
            "titulo": "Certificado disponível",
            "mensagem": "Seu certificado do treinamento de integração está disponível para download.",
            "tipo": "sucesso",
            "lida": False,
            "dias_atras": 7
        },
        {
            "titulo": "Avaliação pendente",
            "mensagem": "A Pesquisa de Clima Organizacional 2026 aguarda sua resposta.",
            "tipo": "aviso",
            "lida": False,
            "dias_atras": 2
        },
    ]
    
    for n in notifs:
        data_criacao = data_passada(n["dias_atras"])
        notif = {
            "id": gerar_id(),
            "colaborador_id": COLABORADOR_ID,
            "empresa_id": EMPRESA_ID,
            "titulo": n["titulo"],
            "mensagem": n["mensagem"],
            "tipo": n["tipo"],
            "lida": n["lida"],
            "created_at": data_criacao.isoformat(),
            "data": data_criacao.isoformat()
        }
        db.portal_notificacoes.insert_one(notif)
        print(f"  ✓ {n['titulo']}")

# ============================================================================
# 7. CERTIFICADOS
# ============================================================================

def criar_certificados():
    print("Criando certificados...")
    certificados = [
        {
            "titulo": "Certificado de Integração",
            "descricao": "Conclusão do programa de integração de novos colaboradores",
            "tipo": "integracao",
            "carga_horaria": 8,
            "dias_atras": 30
        },
        {
            "titulo": "Treinamento NR-12 - Segurança em Máquinas",
            "descricao": "Capacitação em segurança no trabalho com máquinas e equipamentos",
            "tipo": "treinamento",
            "carga_horaria": 16,
            "dias_atras": 45
        },
        {
            "titulo": "Workshop de Comunicação Não-Violenta",
            "descricao": "Técnicas de comunicação assertiva e empática no ambiente corporativo",
            "tipo": "workshop",
            "carga_horaria": 4,
            "dias_atras": 20
        },
    ]
    
    for c in certificados:
        data_emissao = data_passada(c["dias_atras"])
        cert = {
            "id": gerar_id(),
            "colaborador_id": COLABORADOR_ID,
            "empresa_id": EMPRESA_ID,
            "titulo": c["titulo"],
            "descricao": c["descricao"],
            "tipo": c["tipo"],
            "carga_horaria": c["carga_horaria"],
            "emitido_em": data_emissao.isoformat(),
            "valido_ate": (data_emissao + timedelta(days=365)).isoformat(),
            "revogado": False,
            "created_at": data_emissao.isoformat()
        }
        db.certificados_nr1.insert_one(cert)
        print(f"  ✓ {c['titulo']}")

# ============================================================================
# EXECUTAR
# ============================================================================

def limpar_dados_antigos():
    """Remove dados existentes para evitar duplicação"""
    print("Limpando dados antigos...")
    db.campanhas_nr1.delete_many({"empresa_id": EMPRESA_ID})
    db.noticias_nr1.delete_many({"empresa_id": EMPRESA_ID})
    db.avaliacoes_nr1.delete_many({"empresa_id": EMPRESA_ID})
    db.galerias_nr1.delete_many({"empresa_id": EMPRESA_ID})
    db.midias_galeria_nr1.delete_many({"empresa_id": EMPRESA_ID})
    db.posts_sociais_nr1.delete_many({"empresa_id": EMPRESA_ID})
    db.portal_notificacoes.delete_many({"colaborador_id": COLABORADOR_ID})
    db.certificados_nr1.delete_many({"colaborador_id": COLABORADOR_ID})
    print("  ✓ Dados limpos")

def main():
    print("="*60)
    print("POPULANDO PORTAL NR-1 SOCIAL COM CONTEÚDO REALISTA")
    print("="*60)
    print(f"Empresa ID: {EMPRESA_ID}")
    print(f"Colaborador ID: {COLABORADOR_ID}")
    print()
    
    limpar_dados_antigos()
    print()
    
    criar_campanhas()
    print()
    
    criar_noticias()
    print()
    
    criar_avaliacoes()
    print()
    
    criar_galerias()
    print()
    
    criar_posts_sociais()
    print()
    
    criar_notificacoes()
    print()
    
    criar_certificados()
    print()
    
    print("="*60)
    print("POPULAÇÃO CONCLUÍDA COM SUCESSO!")
    print("="*60)

if __name__ == "__main__":
    main()
