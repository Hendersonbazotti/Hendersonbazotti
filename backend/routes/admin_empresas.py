from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional, List
from datetime import datetime, timedelta
from bson import ObjectId
import os

router = APIRouter(prefix="/api/admin", tags=["Admin Empresas"])

# MongoDB connection
from pymongo import MongoClient
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'contabilidade_nr1')
client = MongoClient(mongo_url)
db = client[db_name]

def serialize_doc(doc):
    """Convert MongoDB document to JSON serializable format"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(d) for d in doc]
    if isinstance(doc, dict):
        result = {}
        for key, value in doc.items():
            if key == '_id':
                result['_id'] = str(value)
            elif isinstance(value, ObjectId):
                result[key] = str(value)
            elif isinstance(value, datetime):
                result[key] = value.isoformat()
            elif isinstance(value, dict):
                result[key] = serialize_doc(value)
            elif isinstance(value, list):
                result[key] = serialize_doc(value)
            else:
                result[key] = value
        return result
    return doc


@router.get("/empresas-clientes")
async def get_empresas_clientes(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    status: Optional[str] = None,
    search: Optional[str] = None
):
    """Get all client companies with pagination and filters"""
    try:
        # Build query
        query = {}
        
        if status and status != 'all':
            query['status'] = status
            
        if search:
            query['$or'] = [
                {'razao_social': {'$regex': search, '$options': 'i'}},
                {'nome': {'$regex': search, '$options': 'i'}},
                {'cnpj': {'$regex': search, '$options': 'i'}},
                {'email': {'$regex': search, '$options': 'i'}}
            ]
        
        # Get total count for pagination
        total = db.empresas.count_documents(query)
        total_pages = max(1, (total + limit - 1) // limit)
        
        # Get paginated results
        skip = (page - 1) * limit
        empresas = list(db.empresas.find(query).skip(skip).limit(limit).sort('created_at', -1))
        
        # Get stats
        stats = {
            'total': db.empresas.count_documents({}),
            'ativas': db.empresas.count_documents({'status': 'ativa'}),
            'pendentes': db.empresas.count_documents({'status': 'pendente'}),
            'inadimplentes': db.empresas.count_documents({'status': 'inadimplente'}),
            'bloqueadas': db.empresas.count_documents({'status': 'bloqueada'})
        }
        
        # Add indicador info to each empresa
        for empresa in empresas:
            if empresa.get('indicado_por'):
                indicador = None
                # Try to find in different collections
                for collection in ['contabilidades', 'empresas_parceiras', 'representantes']:
                    indicador = db[collection].find_one({'_id': ObjectId(empresa['indicado_por'])} if ObjectId.is_valid(str(empresa['indicado_por'])) else {'codigo_indicacao': empresa['indicado_por']})
                    if indicador:
                        empresa['indicado_por_nome'] = indicador.get('nome') or indicador.get('razao_social')
                        break
        
        return {
            'empresas': serialize_doc(empresas),
            'total': total,
            'totalPages': total_pages,
            'currentPage': page,
            'stats': stats
        }
        
    except Exception as e:
        print(f"Error getting empresas: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/empresas-clientes/{empresa_id}/block")
async def block_empresa(empresa_id: str, data: dict = {}):
    """Block a client company"""
    try:
        result = db.empresas.update_one(
            {'_id': ObjectId(empresa_id)},
            {
                '$set': {
                    'status': 'bloqueada',
                    'motivo_bloqueio': data.get('reason', 'Bloqueado pelo administrador'),
                    'bloqueado_em': datetime.utcnow(),
                    'bloqueado_por': 'admin'
                }
            }
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Empresa não encontrada")
            
        return {'success': True, 'message': 'Empresa bloqueada com sucesso'}
        
    except Exception as e:
        print(f"Error blocking empresa: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/empresas-clientes/{empresa_id}/unblock")
async def unblock_empresa(empresa_id: str):
    """Unblock a client company"""
    try:
        result = db.empresas.update_one(
            {'_id': ObjectId(empresa_id)},
            {
                '$set': {
                    'status': 'ativa',
                    'motivo_bloqueio': None,
                    'desbloqueado_em': datetime.utcnow()
                }
            }
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Empresa não encontrada")
            
        return {'success': True, 'message': 'Empresa desbloqueada com sucesso'}
        
    except Exception as e:
        print(f"Error unblocking empresa: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Constants for commission calculation
VALOR_POR_FUNCIONARIO = 29.90
COMISSAO = 0.25  # 25% flat commission for all partners


@router.get("/financeiro-parceiros")
async def get_financeiro_parceiros(
    tipo: Optional[str] = None,
    search: Optional[str] = None,
    mes: Optional[str] = None
):
    """Get all partners (contabilidades, empresas_parceiras, representantes) with their commissions"""
    try:
        parceiros = []
        
        # Collections to search
        collections = {
            'contabilidade': 'contabilidades',
            'empresa_parceira': 'empresas_parceiras',
            'representante': 'representantes'
        }
        
        # Filter by type if specified
        if tipo and tipo != 'all':
            collections = {tipo: collections.get(tipo, tipo + 's')}
        
        total_comissoes = 0
        total_empresas_indicadas = 0
        total_funcionarios = 0
        total_receita = 0  # Receita total (100% da mensalidade)
        
        for tipo_parceiro, collection_name in collections.items():
            # Build query
            query = {'status': {'$ne': 'descadastrado'}}
            
            if search:
                query['$or'] = [
                    {'nome': {'$regex': search, '$options': 'i'}},
                    {'razao_social': {'$regex': search, '$options': 'i'}},
                    {'email': {'$regex': search, '$options': 'i'}},
                    {'cnpj': {'$regex': search, '$options': 'i'}}
                ]
            
            # Get parceiros from this collection
            docs = list(db[collection_name].find(query))
            
            for doc in docs:
                parceiro_id = str(doc['_id'])
                codigo_indicacao = doc.get('codigo_indicacao', parceiro_id)
                
                # Find empresas indicadas by this parceiro
                empresas_indicadas = list(db.empresas.find({
                    '$or': [
                        {'indicado_por': parceiro_id},
                        {'indicado_por': codigo_indicacao},
                        {'codigo_parceiro': codigo_indicacao}
                    ],
                    'status': 'ativa'
                }))
                
                # Calculate commissions
                comissao_total = 0
                empresas_com_comissao = []
                
                for empresa in empresas_indicadas:
                    num_funcionarios = empresa.get('num_funcionarios', 0)
                    valor_mensalidade = num_funcionarios * VALOR_POR_FUNCIONARIO
                    comissao = valor_mensalidade * COMISSAO
                    
                    comissao_total += comissao
                    total_funcionarios += num_funcionarios
                    total_receita += valor_mensalidade  # Adicionar receita total
                    
                    empresas_com_comissao.append({
                        'nome': empresa.get('razao_social') or empresa.get('nome'),
                        'cnpj': empresa.get('cnpj'),
                        'num_funcionarios': num_funcionarios,
                        'mensalidade': valor_mensalidade,
                        'comissao': comissao
                    })
                
                total_comissoes += comissao_total
                total_empresas_indicadas += len(empresas_indicadas)
                
                # Count links generated this month
                mes_atual = mes or datetime.utcnow().strftime('%Y-%m')
                inicio_mes = datetime.strptime(mes_atual + '-01', '%Y-%m-%d')
                fim_mes = (inicio_mes.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
                
                links_gerados = db.indication_links.count_documents({
                    'parceiro_id': parceiro_id,
                    'created_at': {'$gte': inicio_mes, '$lte': fim_mes}
                })
                
                parceiro_data = {
                    '_id': parceiro_id,
                    'nome': doc.get('nome') or doc.get('razao_social'),
                    'razao_social': doc.get('razao_social'),
                    'email': doc.get('email'),
                    'telefone': doc.get('telefone'),
                    'cnpj': doc.get('cnpj'),
                    'cpf': doc.get('cpf'),
                    'tipo': tipo_parceiro,
                    'codigo_indicacao': codigo_indicacao,
                    'empresas_ativas': len(empresas_indicadas),
                    'empresas_indicadas': empresas_com_comissao,
                    'comissao_total': comissao_total,
                    'links_gerados_mes': links_gerados,
                    'dados_bancarios': doc.get('dados_bancarios'),
                    'status': doc.get('status', 'ativo')
                }
                
                parceiros.append(parceiro_data)
        
        # Sort by comissao_total descending
        parceiros.sort(key=lambda x: x['comissao_total'], reverse=True)
        
        stats = {
            'totalParceiros': len(parceiros),
            'totalComissoes': total_comissoes,
            'totalReceita': total_receita,  # Receita total = 4x comissões
            'totalEmpresasIndicadas': total_empresas_indicadas,
            'totalFuncionarios': total_funcionarios,
            'lucroLiquido': total_receita - total_comissoes  # 75% da receita
        }
        
        return {
            'parceiros': serialize_doc(parceiros),
            'stats': stats
        }
        
    except Exception as e:
        print(f"Error getting financeiro parceiros: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/parceiros/{parceiro_id}/descadastrar")
async def descadastrar_parceiro(parceiro_id: str, data: dict = {}):
    """Unregister a partner and send notification email"""
    try:
        from email_module import send_email, get_base_template
        
        tipo = data.get('tipo', 'empresa_parceira')
        
        # Map tipo to collection
        collection_map = {
            'contabilidade': 'contabilidades',
            'empresa_parceira': 'empresas_parceiras',
            'representante': 'representantes'
        }
        collection_name = collection_map.get(tipo, 'empresas_parceiras')
        
        # Try to find by ObjectId or by string id field
        parceiro = None
        try:
            parceiro = db[collection_name].find_one({'_id': ObjectId(parceiro_id)})
        except:
            pass
        
        if not parceiro:
            parceiro = db[collection_name].find_one({'id': parceiro_id})
        
        if not parceiro:
            raise HTTPException(status_code=404, detail="Parceiro não encontrado")
        
        # Get parceiro identifier
        parceiro_mongo_id = parceiro.get('_id')
        
        # Update status
        update_result = db[collection_name].update_one(
            {'_id': parceiro_mongo_id},
            {
                '$set': {
                    'status': 'descadastrado',
                    'descadastrado_em': datetime.now().isoformat(),
                    'motivo_descadastro': 'Inatividade prolongada no sistema de indicações'
                }
            }
        )
        
        # Get parceiro name and email
        parceiro_nome = parceiro.get('nome') or parceiro.get('razao_social') or parceiro.get('name') or 'Parceiro'
        parceiro_email = parceiro.get('email')
        
        # Prepare email content
        email_body = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Aviso de Descadastramento</h2>
            
            <p>Prezado(a) <strong>{parceiro_nome}</strong>,</p>
            
            <p>Constatamos que seu sistema de indicações está há um longo período inativo.</p>
            
            <p><strong>Estaremos realizando o descadastramento em 48h</strong>, bem como a exclusão do quadro de empresas parceiras.</p>
            
            <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Caso haja interesse em continuar a parceria</strong>, entre em contato através do email 
                <a href="mailto:contato@nr1.social.br">contato@nr1.social.br</a></p>
            </div>
            
            <p>Atenciosamente,<br><strong>Equipe NR-1 Social</strong></p>
        </div>
        """
        
        # Send email if email is configured
        email_sent = False
        if parceiro_email:
            try:
                email_result = await send_email(
                    to_email=parceiro_email,
                    to_name=parceiro_nome,
                    subject="Aviso de Descadastramento - NR-1 Social",
                    html_body=get_base_template("Aviso de Descadastramento", email_body),
                    text_body=f"Prezado(a) {parceiro_nome}, constatamos que seu sistema de indicações está inativo. Entraremos em contato em 48h para o descadastramento. Caso queira continuar, entre em contato: contato@nr1.social.br",
                    template_type="descadastramento"
                )
                email_sent = email_result.get('success', False)
            except Exception as email_error:
                print(f"Email error: {email_error}")
                email_sent = False
        
        # Log the action
        db.admin_logs.insert_one({
            'action': 'descadastrar_parceiro',
            'parceiro_id': parceiro_id,
            'tipo': tipo,
            'parceiro_nome': parceiro_nome,
            'parceiro_email': parceiro_email,
            'email_sent': email_sent,
            'created_at': datetime.now().isoformat()
        })
        
        return {
            'success': True,
            'message': f'Parceiro descadastrado{"" if email_sent else " (email não enviado)"}',
            'email_sent': email_sent
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error descadastrando parceiro: {e}")
        raise HTTPException(status_code=500, detail=str(e))
