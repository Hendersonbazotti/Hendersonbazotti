"""
SCRIPT DE LIMPEZA TOTAL E RECRIAÇÃO DAS EMPRESAS PILOTO
Execute: python limpar_e_recriar_piloto.py
"""

from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, timezone, timedelta
import bcrypt
import secrets
import random
import os

# Conectar ao MongoDB
MONGO_URL = os.environ.get('MONGO_URL')
DB_NAME = os.environ.get('DB_NAME', 'nr1_social')
client = MongoClient(MONGO_URL)
db = client[DB_NAME]

SENHA_PADRAO = "Piloto@2026"
SENHA_HASH = bcrypt.hashpw(SENHA_PADRAO.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

SENHA_COLAB = "Colab@2026"
SENHA_COLAB_HASH = bcrypt.hashpw(SENHA_COLAB.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

# IDs das empresas piloto
PILOTO_IDS = [
    '69b93b88105343918ed84f8d',  # Cooperativa Lar Piloto
    '69b93b88105343918ed84ffb',  # Construtora Piloto
    '69b93b88105343918ed85003',  # Supermercado Piloto
    '69b93b88105343918ed8505b'   # Incorporadora Piloto
]

def limpar_tudo():
    """Limpa TODAS as collections relacionadas"""
    print("="*60)
    print("ETAPA 1: LIMPEZA TOTAL")
    print("="*60)
    
    collections = [
        'campanhas', 'nr1_campaigns', 'campanhas_nr1', 'survey_campaigns',
        'setores', 'nr1_departments', 'departments',
        'nr1_responses', 'respostas_campanha', 'respostas_avaliacoes_nr1',
        'atas_reuniao', 'atas',
        'resultados_campanhas', 'nr1_company_results', 'nr1_sector_results',
        'treinamentos', 'treinamentos_gestores', 'relatorios_treinamento',
        'certificados', 'certificados_nr1', 'certificados_treinamento',
        'denuncias', 'complaints',
        'eventos', 'events',
        'palestras',
        'noticias', 'noticias_nr1',
        'agendamentos_psicologicos',
        'trilha_evidencias', 'trilhas_evidencias', 'evidence_trail',
        'evidencias', 'evidencias_nr1_documentos',
        'portal_colaboradores', 'portal_notificacoes', 'portal_publicacoes',
        'planos_acao', 'planos_acao_nr1', 'action_items',
        'biblioteca_evidencias',
        'documentos_plano_acao', 'campaign_documents',
        'nr1_shifts', 'shifts',
        'high_risk_sectors'
    ]
    
    for col_name in collections:
        if col_name in db.list_collection_names():
            result = db[col_name].delete_many({})
            if result.deleted_count > 0:
                print(f"   Limpo: {col_name} ({result.deleted_count})")

def criar_perguntas_nr1():
    """Retorna as 10 perguntas padrão NR-1"""
    return [
        {"id": 1, "categoria": "Carga de Trabalho", "texto": "Com que frequência você se sente sobrecarregado(a) com a quantidade de tarefas?", "tipo": "escala", "opcoes": ["Nunca", "Raramente", "Às vezes", "Frequentemente", "Sempre"]},
        {"id": 2, "categoria": "Carga de Trabalho", "texto": "Você consegue cumprir seus prazos sem comprometer sua saúde?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]},
        {"id": 3, "categoria": "Relacionamento", "texto": "Como você avalia o clima de trabalho com seus colegas?", "tipo": "escala", "opcoes": ["Excelente", "Bom", "Regular", "Ruim", "Péssimo"]},
        {"id": 4, "categoria": "Relacionamento", "texto": "Você se sente respeitado(a) pelos seus superiores?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]},
        {"id": 5, "categoria": "Autonomia", "texto": "Você tem liberdade para tomar decisões no seu trabalho?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]},
        {"id": 6, "categoria": "Autonomia", "texto": "Suas sugestões são ouvidas e consideradas pela gestão?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]},
        {"id": 7, "categoria": "Suporte", "texto": "A empresa oferece recursos adequados para você realizar seu trabalho?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]},
        {"id": 8, "categoria": "Suporte", "texto": "Você recebe feedback regular sobre seu desempenho?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]},
        {"id": 9, "categoria": "Bem-estar", "texto": "Como você avalia seu nível de estresse no trabalho?", "tipo": "escala", "opcoes": ["Muito baixo", "Baixo", "Moderado", "Alto", "Muito alto"]},
        {"id": 10, "categoria": "Bem-estar", "texto": "Você consegue manter equilíbrio entre vida pessoal e profissional?", "tipo": "escala", "opcoes": ["Sempre", "Frequentemente", "Às vezes", "Raramente", "Nunca"]}
    ]

def criar_setores(empresa_id, empresa_nome):
    """Cria setores para uma empresa"""
    print(f"\n   Criando setores para {empresa_nome}...")
    
    # Pegar setores únicos dos colaboradores
    setores_colab = db.colaboradores.distinct('setor', {'empresa_id': empresa_id})
    
    setores_criados = []
    for setor_nome in setores_colab:
        if not setor_nome:
            continue
        
        total = db.colaboradores.count_documents({'empresa_id': empresa_id, 'setor': setor_nome})
        
        # Collection setores
        setor_doc = {
            'empresa_id': empresa_id,
            'nome': setor_nome,
            'descricao': f'Setor de {setor_nome}',
            'total_colaboradores': total,
            'ativo': True,
            'created_at': datetime.now(timezone.utc)
        }
        result = db.setores.insert_one(setor_doc)
        
        # Collection nr1_departments (formato usado pela página NR1)
        dept_doc = {
            'empresa_id': empresa_id,
            'company_id': empresa_id,
            'name': setor_nome,
            'description': f'Setor de {setor_nome}',
            'employee_count': total,
            'is_active': True,
            'created_at': datetime.now(timezone.utc)
        }
        db.nr1_departments.insert_one(dept_doc)
        
        setores_criados.append({'id': str(result.inserted_id), 'nome': setor_nome, 'total': total})
        print(f"      + {setor_nome}: {total} colaboradores")
    
    # Atualizar empresa com setores
    db.empresas.update_one(
        {'_id': ObjectId(empresa_id)},
        {'$set': {'setores': setores_criados, 'total_setores': len(setores_criados)}}
    )
    
    return setores_criados

def criar_campanha_completa(empresa_id, empresa_nome, total_colaboradores, status):
    """Cria campanha NR-1 completa com todos os dados"""
    print(f"\n   Criando campanha para {empresa_nome} ({status})...")
    
    agora = datetime.now(timezone.utc)
    inicio = agora - timedelta(days=60) if status == 'concluida' else agora - timedelta(days=5)
    fim = agora - timedelta(days=30) if status == 'concluida' else agora + timedelta(days=10)
    
    perguntas = criar_perguntas_nr1()
    respostas = total_colaboradores if status == 'concluida' else int(total_colaboradores * 0.6)
    taxa = 100.0 if status == 'concluida' else 60.0
    
    # Collection campanhas (formato interno)
    campanha = {
        'empresa_id': empresa_id,
        'titulo': f'Avaliação de Riscos Psicossociais NR-1 - {empresa_nome}',
        'descricao': 'Avaliação oficial conforme Norma Regulamentadora NR-1',
        'tipo': 'nr1_psicossocial',
        'status': status,
        'data_inicio': inicio,
        'data_fim': fim,
        'total_colaboradores': total_colaboradores,
        'total_respostas': respostas,
        'taxa_resposta': taxa,
        'anonima': True,
        'perguntas': perguntas,
        'created_at': inicio,
        'updated_at': agora
    }
    result = db.campanhas.insert_one(campanha)
    campanha_id = str(result.inserted_id)
    
    # Collection nr1_campaigns (formato usado pela página NR1)
    nr1_camp = {
        'empresa_id': empresa_id,
        'company_id': empresa_id,
        'name': f'Avaliação NR-1 - {empresa_nome}',
        'description': 'Avaliação de Riscos Psicossociais conforme NR-1',
        'status': status,
        'start_date': inicio,
        'end_date': fim,
        'total_employees': total_colaboradores,
        'total_responses': respostas,
        'response_rate': taxa,
        'is_anonymous': True,
        'questions': perguntas,
        'created_at': inicio
    }
    db.nr1_campaigns.insert_one(nr1_camp)
    
    print(f"      ✓ Campanha criada: {status}, {respostas}/{total_colaboradores} respostas")
    
    return campanha_id

def criar_resultados_setor_alto_risco(empresa_id, campanha_id, empresa_nome):
    """Cria resultados com setor Produção como ALTO RISCO"""
    print(f"   Criando resultados com setor ALTO RISCO...")
    
    agora = datetime.now(timezone.utc)
    
    resultados_setor = [
        {"setor": "Produção", "nivel": "alto", "score": 78, "acoes": ["Acompanhamento psicológico URGENTE", "Revisão de carga de trabalho"]},
        {"setor": "Logística", "nivel": "moderado", "score": 55},
        {"setor": "Comercial", "nivel": "moderado", "score": 48},
        {"setor": "Administrativo", "nivel": "baixo", "score": 32},
        {"setor": "Financeiro", "nivel": "baixo", "score": 30},
        {"setor": "RH", "nivel": "baixo", "score": 28},
        {"setor": "TI", "nivel": "baixo", "score": 25}
    ]
    
    resultado = {
        'empresa_id': empresa_id,
        'campanha_id': campanha_id,
        'data_processamento': agora,
        'resultados_por_setor': resultados_setor,
        'setores_alto_risco': ['Produção'],
        'recomendacoes': [
            'URGENTE: Acompanhamento psicológico para setor Produção',
            'Revisão da distribuição de tarefas',
            'Treinamento de gestores em liderança humanizada'
        ],
        'created_at': agora
    }
    db.resultados_campanhas.insert_one(resultado)
    
    # Marcar setor como alto risco
    db.high_risk_sectors.insert_one({
        'empresa_id': empresa_id,
        'campanha_id': campanha_id,
        'setor': 'Produção',
        'nivel': 'alto',
        'score': 78,
        'created_at': agora
    })
    
    print(f"      ✓ Setor Produção marcado como ALTO RISCO")

def criar_agendamentos_psicologicos(empresa_id, campanha_id):
    """Cria agendamentos psicológicos para setor de alto risco"""
    print(f"   Criando agendamentos psicológicos...")
    
    agora = datetime.now(timezone.utc)
    
    # Pegar colaboradores do setor Produção
    colabs = list(db.colaboradores.find({'empresa_id': empresa_id, 'setor': 'Produção'}).limit(10))
    
    for i, colab in enumerate(colabs):
        agendamento = {
            'empresa_id': empresa_id,
            'campanha_id': campanha_id,
            'colaborador_id': str(colab['_id']),
            'colaborador_nome': colab.get('nome'),
            'setor': 'Produção',
            'tipo': 'acompanhamento_psicologico',
            'motivo': 'Setor identificado com ALTO RISCO na avaliação NR-1',
            'status': 'concluido' if i < 5 else 'agendado',
            'data_sessao': agora - timedelta(days=10-i) if i < 5 else agora + timedelta(days=i),
            'profissional': 'Dra. Ana Paula - Psicóloga CRP 12/12345',
            'created_at': agora - timedelta(days=15)
        }
        db.agendamentos_psicologicos.insert_one(agendamento)
    
    # Trilha de evidências
    db.trilha_evidencias.insert_one({
        'empresa_id': empresa_id,
        'campanha_id': campanha_id,
        'tipo': 'agendamento_psicologico',
        'setor': 'Produção',
        'descricao': 'Agendamentos de acompanhamento psicológico para setor de ALTO RISCO',
        'total': len(colabs),
        'created_at': agora
    })
    
    print(f"      ✓ {len(colabs)} agendamentos criados")

def criar_atas_reuniao(empresa_id, campanha_id, empresa_nome):
    """Cria atas de reunião pré e pós campanha"""
    print(f"   Criando atas de reunião...")
    
    agora = datetime.now(timezone.utc)
    usuarios = list(db.users.find({'empresa_id': empresa_id}))
    
    # Ata PRÉ campanha
    ata_pre = {
        'empresa_id': empresa_id,
        'campanha_id': campanha_id,
        'tipo': 'pre',
        'titulo': f'Ata de Reunião - Abertura Campanha NR-1 - {empresa_nome}',
        'data_reuniao': agora - timedelta(days=65),
        'conteudo': '''REUNIÃO DE ABERTURA - CAMPANHA NR-1

Pauta:
1. Apresentação da NR-1 e exigências legais
2. Objetivos da campanha
3. Metodologia e cronograma
4. Garantia de anonimato

Deliberações:
- Aprovada realização da campanha
- Prazo de 30 dias para coleta
- RH responsável pela comunicação''',
        'assinaturas': [{'usuario_id': str(u['_id']), 'nome': u.get('nome'), 'assinado': True, 'data': agora - timedelta(days=65)} for u in usuarios],
        'status': 'assinada',
        'created_at': agora - timedelta(days=65)
    }
    db.atas_reuniao.insert_one(ata_pre)
    
    # Ata PÓS campanha
    ata_pos = {
        'empresa_id': empresa_id,
        'campanha_id': campanha_id,
        'tipo': 'pos',
        'titulo': f'Ata de Reunião - Encerramento Campanha NR-1 - {empresa_nome}',
        'data_reuniao': agora - timedelta(days=25),
        'conteudo': '''REUNIÃO DE ENCERRAMENTO - CAMPANHA NR-1

Resultados:
- Taxa de participação: 100%
- Setor Produção: ALTO RISCO identificado

Ações deliberadas:
- Acompanhamento psicológico URGENTE para Produção
- Revisão de carga de trabalho
- Treinamento de gestores''',
        'assinaturas': [{'usuario_id': str(u['_id']), 'nome': u.get('nome'), 'assinado': True, 'data': agora - timedelta(days=25)} for u in usuarios],
        'status': 'assinada',
        'created_at': agora - timedelta(days=25)
    }
    db.atas_reuniao.insert_one(ata_pos)
    
    print(f"      ✓ 2 atas criadas (pré e pós)")

def criar_treinamento_certificados(empresa_id, empresa_nome):
    """Cria treinamento de gestores com certificados"""
    print(f"   Criando treinamento e certificados...")
    
    agora = datetime.now(timezone.utc)
    gestores = list(db.users.find({'empresa_id': empresa_id, 'role': {'$in': ['admin_empresa', 'gestor', 'rh']}}))
    
    participantes = []
    for g in gestores:
        codigo_cert = f"CERT-{secrets.token_hex(4).upper()}"
        participantes.append({
            'usuario_id': str(g['_id']),
            'nome': g.get('nome'),
            'cargo': g.get('cargo'),
            'nota': random.randint(85, 100),
            'certificado_codigo': codigo_cert
        })
        
        # Criar certificado
        db.certificados.insert_one({
            'empresa_id': empresa_id,
            'usuario_id': str(g['_id']),
            'nome': g.get('nome'),
            'titulo': 'Treinamento de Liderança Humanizada - NR-1',
            'carga_horaria': 8,
            'codigo': codigo_cert,
            'data_conclusao': agora - timedelta(days=5),
            'created_at': agora
        })
    
    # Criar treinamento
    db.treinamentos.insert_one({
        'empresa_id': empresa_id,
        'titulo': f'Treinamento de Liderança Humanizada - {empresa_nome}',
        'descricao': 'Capacitação de gestores em liderança humanizada conforme NR-1',
        'carga_horaria': 8,
        'instrutor': 'Dr. Carlos Alberto - Especialista em SST',
        'data': agora - timedelta(days=5),
        'status': 'concluido',
        'participantes': participantes,
        'created_at': agora
    })
    
    print(f"      ✓ Treinamento + {len(gestores)} certificados")

def criar_denuncias(empresa_id):
    """Cria denúncias com procedimentos do ouvidor"""
    print(f"   Criando denúncias...")
    
    agora = datetime.now(timezone.utc)
    
    denuncias = [
        {
            'protocolo': f'DEN-{secrets.token_hex(4).upper()}',
            'tipo': 'anonima',
            'categoria': 'assedio_moral',
            'titulo': 'Comportamento inadequado de supervisor',
            'descricao': 'Supervisor do setor Produção tem adotado comportamentos inadequados.',
            'setor': 'Produção',
            'status': 'em_investigacao',
            'prioridade': 'alta',
            'procedimentos': [
                {'data': agora - timedelta(days=5), 'acao': 'Registro da denúncia', 'responsavel': 'Ouvidor'},
                {'data': agora - timedelta(days=4), 'acao': 'Início da investigação', 'responsavel': 'Ouvidor'},
                {'data': agora - timedelta(days=2), 'acao': 'Entrevistas realizadas', 'responsavel': 'RH'}
            ]
        },
        {
            'protocolo': f'DEN-{secrets.token_hex(4).upper()}',
            'tipo': 'identificada',
            'categoria': 'condicoes_trabalho',
            'titulo': 'EPIs em condições precárias',
            'descricao': 'Equipamentos de proteção estão danificados.',
            'setor': 'Logística',
            'status': 'resolvida',
            'prioridade': 'media',
            'denunciante': 'Carlos Eduardo',
            'procedimentos': [
                {'data': agora - timedelta(days=10), 'acao': 'Registro', 'responsavel': 'Ouvidor'},
                {'data': agora - timedelta(days=8), 'acao': 'Investigação', 'responsavel': 'Ouvidor'},
                {'data': agora - timedelta(days=5), 'acao': 'Compra de novos EPIs', 'responsavel': 'Compras'},
                {'data': agora - timedelta(days=3), 'acao': 'Caso encerrado', 'responsavel': 'Ouvidor'}
            ],
            'resolucao': 'Novos EPIs adquiridos e distribuídos.'
        }
    ]
    
    for d in denuncias:
        d['empresa_id'] = empresa_id
        d['created_at'] = agora - timedelta(days=10)
        db.denuncias.insert_one(d)
    
    print(f"      ✓ {len(denuncias)} denúncias criadas")

def criar_eventos_noticias(empresa_id):
    """Cria eventos, palestras e notícias"""
    print(f"   Criando eventos e notícias...")
    
    agora = datetime.now(timezone.utc)
    
    # Eventos
    db.eventos.insert_many([
        {'empresa_id': empresa_id, 'titulo': 'SIPAT 2026', 'descricao': 'Semana de Prevenção de Acidentes', 'data': agora + timedelta(days=30), 'tipo': 'evento', 'created_at': agora},
        {'empresa_id': empresa_id, 'titulo': 'Ginástica Laboral', 'descricao': 'Segunda e quarta às 10h', 'data': agora, 'tipo': 'recorrente', 'created_at': agora}
    ])
    
    # Palestras
    db.palestras.insert_many([
        {'empresa_id': empresa_id, 'titulo': 'Estresse no Trabalho', 'palestrante': 'Dra. Carla Mendes', 'data': agora + timedelta(days=7), 'created_at': agora},
        {'empresa_id': empresa_id, 'titulo': 'Comunicação Não-Violenta', 'palestrante': 'Prof. Roberto Lima', 'data': agora + timedelta(days=14), 'created_at': agora}
    ])
    
    # Notícias
    db.noticias.insert_many([
        {'empresa_id': empresa_id, 'titulo': 'Resultado da Campanha NR-1', 'resumo': 'Confira os resultados', 'categoria': 'institucional', 'created_at': agora},
        {'empresa_id': empresa_id, 'titulo': 'Nova parceria com plano de saúde', 'resumo': 'Cobertura ampliada', 'categoria': 'beneficios', 'created_at': agora}
    ])
    
    print(f"      ✓ Eventos, palestras e notícias criados")

def criar_portal_colaboradores(empresa_id):
    """Cria acesso ao portal para todos colaboradores"""
    print(f"   Criando acesso ao portal...")
    
    agora = datetime.now(timezone.utc)
    colaboradores = list(db.colaboradores.find({'empresa_id': empresa_id}))
    
    for colab in colaboradores:
        db.portal_colaboradores.insert_one({
            'empresa_id': empresa_id,
            'colaborador_id': str(colab['_id']),
            'nome': colab.get('nome'),
            'email': colab.get('email'),
            'cpf': colab.get('cpf'),
            'setor': colab.get('setor'),
            'cargo': colab.get('cargo'),
            'senha_hash': SENHA_COLAB_HASH,
            'senha_texto': SENHA_COLAB,
            'ativo': True,
            'created_at': agora
        })
    
    print(f"      ✓ {len(colaboradores)} acessos ao portal")

def criar_respostas_campanha(empresa_id, campanha_id, total, is_completa):
    """Cria respostas da campanha"""
    print(f"   Criando respostas da campanha...")
    
    agora = datetime.now(timezone.utc)
    perguntas = criar_perguntas_nr1()
    qtd = total if is_completa else int(total * 0.6)
    
    for i in range(qtd):
        resposta = {
            'empresa_id': empresa_id,
            'campanha_id': campanha_id,
            'colaborador_hash': secrets.token_hex(16),
            'respostas': [{'pergunta_id': p['id'], 'resposta': random.choice(p['opcoes'])} for p in perguntas],
            'data_resposta': agora - timedelta(days=random.randint(1, 30)),
            'created_at': agora
        }
        db.respostas_campanha.insert_one(resposta)
    
    print(f"      ✓ {qtd} respostas criadas")

def main():
    print("="*60)
    print("LIMPEZA TOTAL E RECRIAÇÃO - EMPRESAS PILOTO")
    print("="*60)
    
    # ETAPA 1: Limpar tudo
    limpar_tudo()
    
    # ETAPA 2: Processar Cooperativa Lar Piloto (COMPLETA)
    print("\n" + "="*60)
    print("ETAPA 2: COOPERATIVA LAR PILOTO (100 colaboradores)")
    print("="*60)
    
    coop_id = '69b93b88105343918ed84f8d'
    coop_nome = 'Cooperativa Lar Piloto'
    
    criar_setores(coop_id, coop_nome)
    campanha_id = criar_campanha_completa(coop_id, coop_nome, 100, 'concluida')
    criar_resultados_setor_alto_risco(coop_id, campanha_id, coop_nome)
    criar_agendamentos_psicologicos(coop_id, campanha_id)
    criar_atas_reuniao(coop_id, campanha_id, coop_nome)
    criar_treinamento_certificados(coop_id, coop_nome)
    criar_denuncias(coop_id)
    criar_eventos_noticias(coop_id)
    criar_portal_colaboradores(coop_id)
    criar_respostas_campanha(coop_id, campanha_id, 100, True)
    
    # ETAPA 3: Processar Supermercado Piloto (EM ANDAMENTO)
    print("\n" + "="*60)
    print("ETAPA 3: SUPERMERCADO PILOTO (80 colaboradores)")
    print("="*60)
    
    super_id = '69b93b88105343918ed85003'
    super_nome = 'Supermercado Piloto'
    
    criar_setores(super_id, super_nome)
    campanha_id_super = criar_campanha_completa(super_id, super_nome, 80, 'em_andamento')
    criar_eventos_noticias(super_id)
    criar_portal_colaboradores(super_id)
    criar_respostas_campanha(super_id, campanha_id_super, 80, False)
    
    # RESUMO FINAL
    print("\n" + "="*60)
    print("RECRIAÇÃO CONCLUÍDA!")
    print("="*60)
    print(f"\nSetores: {db.setores.count_documents({})}")
    print(f"nr1_departments: {db.nr1_departments.count_documents({})}")
    print(f"Campanhas: {db.campanhas.count_documents({})}")
    print(f"nr1_campaigns: {db.nr1_campaigns.count_documents({})}")
    print(f"Resultados: {db.resultados_campanhas.count_documents({})}")
    print(f"Atas: {db.atas_reuniao.count_documents({})}")
    print(f"Treinamentos: {db.treinamentos.count_documents({})}")
    print(f"Certificados: {db.certificados.count_documents({})}")
    print(f"Denúncias: {db.denuncias.count_documents({})}")
    print(f"Eventos: {db.eventos.count_documents({})}")
    print(f"Palestras: {db.palestras.count_documents({})}")
    print(f"Notícias: {db.noticias.count_documents({})}")
    print(f"Agendamentos Psico: {db.agendamentos_psicologicos.count_documents({})}")
    print(f"Portal Colaboradores: {db.portal_colaboradores.count_documents({})}")
    print(f"Respostas: {db.respostas_campanha.count_documents({})}")
    
    print("\n" + "="*60)
    print("CREDENCIAIS")
    print("="*60)
    print(f"Admin Geral: admin@nr1.social / Admin@2026")
    print(f"Admin Cooperativa: admin@cooperativa.piloto.com / {SENHA_PADRAO}")
    print(f"Admin Supermercado: admin@supermercado.piloto.com / {SENHA_PADRAO}")
    print(f"Portal Colaborador: [qualquer email] / {SENHA_COLAB}")

if __name__ == "__main__":
    main()
