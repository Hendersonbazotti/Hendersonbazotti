"""
Script para criar documentos de evidência para empresas piloto
Inclui o fluxo completo de assinaturas e planos de ação
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone, timedelta
import uuid
import hashlib
import os
from bson import ObjectId

# Conexão MongoDB
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)
db = client.contabilidade_nr1

# IDs das empresas piloto
COOPERATIVA_ID = "69b93b88105343918ed84f8d"
SUPERMERCADO_ID = "69b93b88105343918ed85003"

async def get_setores(empresa_id: str):
    """Busca setores da empresa"""
    setores = await db.setores.find({"empresa_id": empresa_id}).to_list(100)
    if not setores:
        # Tentar nr1_departments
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
    }).to_list(50)
    return colabs

async def get_campanha_concluida(empresa_id: str):
    """Busca campanha concluída da empresa"""
    campanha = await db.nr1_campaigns.find_one({
        "empresa_id": empresa_id,
        "status": {"$in": ["concluida", "encerrada", "closed"]}
    })
    if not campanha:
        campanha = await db.campanhas.find_one({
            "empresa_id": empresa_id,
            "status": {"$in": ["concluida", "encerrada", "closed"]}
        })
    return campanha

def gerar_plano_acao_html(setor_nome: str, nivel_risco: str, num_colaboradores: int) -> str:
    """Gera HTML do plano de ação para um setor"""
    
    acoes = {
        "alto": [
            {"acao": "Implementar programa de pausas regulares", "prazo": "30 dias", "responsavel": "Gestor do Setor"},
            {"acao": "Realizar treinamento sobre gestão de estresse", "prazo": "45 dias", "responsavel": "RH"},
            {"acao": "Revisar carga de trabalho e redistribuir demandas", "prazo": "15 dias", "responsavel": "Gestor do Setor"},
            {"acao": "Criar canal de escuta ativa para colaboradores", "prazo": "7 dias", "responsavel": "RH"},
            {"acao": "Implementar rodízio de tarefas", "prazo": "60 dias", "responsavel": "Gestor do Setor"}
        ],
        "medio": [
            {"acao": "Realizar reuniões semanais de feedback", "prazo": "Imediato", "responsavel": "Gestor do Setor"},
            {"acao": "Capacitar gestores em liderança humanizada", "prazo": "60 dias", "responsavel": "RH"},
            {"acao": "Melhorar comunicação interna do setor", "prazo": "30 dias", "responsavel": "Gestor do Setor"}
        ],
        "baixo": [
            {"acao": "Manter práticas atuais de bem-estar", "prazo": "Contínuo", "responsavel": "RH"},
            {"acao": "Realizar pesquisa de satisfação trimestral", "prazo": "90 dias", "responsavel": "RH"}
        ]
    }
    
    acoes_setor = acoes.get(nivel_risco, acoes["medio"])
    
    # Cores por nível de risco
    cores = {
        "alto": {"bg": "#FEE2E2", "text": "#DC2626", "border": "#EF4444"},
        "medio": {"bg": "#FEF3C7", "text": "#D97706", "border": "#F59E0B"},
        "baixo": {"bg": "#D1FAE5", "text": "#059669", "border": "#10B981"}
    }
    cor = cores.get(nivel_risco, cores["medio"])
    
    html = f"""
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; background: #f8fafc;">
        <div style="background: white; border-radius: 12px; padding: 24px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); margin-bottom: 24px;">
            <h1 style="color: #1e293b; margin: 0 0 8px 0; font-size: 24px;">📋 Plano de Ação - {setor_nome}</h1>
            <p style="color: #64748b; margin: 0;">Avaliação de Riscos Psicossociais NR-1</p>
        </div>
        
        <div style="background: {cor['bg']}; border-left: 4px solid {cor['border']}; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
            <div style="display: flex; align-items: center; gap: 12px;">
                <div style="background: {cor['border']}; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold;">
                    RISCO {nivel_risco.upper()}
                </div>
                <div style="color: {cor['text']}; font-weight: 500;">
                    {num_colaboradores} colaboradores avaliados
                </div>
            </div>
        </div>
        
        <div style="background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); margin-bottom: 24px;">
            <h2 style="color: #1e293b; margin: 0 0 16px 0; font-size: 18px; display: flex; align-items: center; gap: 8px;">
                📊 Resumo da Avaliação
            </h2>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
                <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 28px; font-weight: bold; color: #3b82f6;">{num_colaboradores}</div>
                    <div style="color: #64748b; font-size: 14px;">Participantes</div>
                </div>
                <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 28px; font-weight: bold; color: {cor['text']};">{nivel_risco.upper()}</div>
                    <div style="color: #64748b; font-size: 14px;">Nível de Risco</div>
                </div>
                <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 28px; font-weight: bold; color: #10b981;">{len(acoes_setor)}</div>
                    <div style="color: #64748b; font-size: 14px;">Ações Planejadas</div>
                </div>
            </div>
        </div>
        
        <div style="background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); margin-bottom: 24px;">
            <h2 style="color: #1e293b; margin: 0 0 16px 0; font-size: 18px;">✅ Ações do Plano</h2>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #f8fafc;">
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569;">#</th>
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569;">Ação</th>
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569;">Prazo</th>
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569;">Responsável</th>
                    </tr>
                </thead>
                <tbody>
    """
    
    for i, acao in enumerate(acoes_setor, 1):
        html += f"""
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 12px; color: #3b82f6; font-weight: bold;">{i}</td>
                        <td style="padding: 12px; color: #1e293b;">{acao['acao']}</td>
                        <td style="padding: 12px; color: #64748b;">{acao['prazo']}</td>
                        <td style="padding: 12px; color: #64748b;">{acao['responsavel']}</td>
                    </tr>
        """
    
    html += """
                </tbody>
            </table>
        </div>
        
        <div style="background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
            <h2 style="color: #1e293b; margin: 0 0 16px 0; font-size: 18px;">✍️ Assinaturas</h2>
            <p style="color: #64748b; margin-bottom: 16px;">Este documento requer assinatura de todos os colaboradores do setor para confirmar ciência do plano de ação.</p>
            <div style="background: #fffbeb; border: 1px solid #fbbf24; border-radius: 8px; padding: 12px; color: #92400e;">
                <strong>⚠️ Atenção:</strong> Ao assinar, você confirma que leu e compreendeu o plano de ação apresentado.
            </div>
        </div>
    </div>
    """
    
    return html

async def criar_documentos_piloto():
    """Cria documentos de evidência para empresas piloto"""
    
    print("🚀 Iniciando criação de documentos de evidência...")
    
    # Níveis de risco por setor (simulado)
    riscos_por_setor = {
        "Produção": "alto",
        "Logística": "medio",
        "Administrativo": "baixo",
        "Vendas": "medio",
        "RH": "baixo",
        "Financeiro": "baixo",
        "TI": "medio",
        "Manutenção": "alto",
        "Qualidade": "baixo",
        "Compras": "baixo",
        "Açougue": "medio",
        "Padaria": "medio",
        "Caixa": "alto",
        "Estoque": "medio",
        "Limpeza": "medio"
    }
    
    for empresa_id, empresa_nome in [(COOPERATIVA_ID, "Cooperativa Lar Piloto"), (SUPERMERCADO_ID, "Supermercado Piloto")]:
        print(f"\n📁 Processando {empresa_nome}...")
        
        # Buscar campanha
        campanha = await get_campanha_concluida(empresa_id)
        if not campanha:
            print(f"   ⚠️ Nenhuma campanha concluída encontrada para {empresa_nome}")
            continue
        
        campanha_id = str(campanha.get("_id", campanha.get("id", "")))
        campanha_nome = campanha.get("name", campanha.get("titulo", "Campanha NR-1"))
        print(f"   📊 Campanha: {campanha_nome}")
        
        # Buscar setores
        setores = await get_setores(empresa_id)
        print(f"   📂 Setores encontrados: {len(setores)}")
        
        docs_criados = 0
        
        for setor in setores[:7]:  # Limitar a 7 setores para demo
            setor_id = str(setor.get("_id", setor.get("id", "")))
            setor_nome = setor.get("nome", setor.get("name", "Setor"))
            
            # Determinar nível de risco
            nivel_risco = riscos_por_setor.get(setor_nome, "medio")
            
            # Buscar colaboradores do setor
            colaboradores = await get_colaboradores_setor(empresa_id, setor_nome)
            num_colaboradores = len(colaboradores) if colaboradores else setor.get("employee_count", 10)
            
            # Gerar HTML do plano de ação
            html_content = gerar_plano_acao_html(setor_nome, nivel_risco, num_colaboradores)
            
            # Criar documento
            doc_id = str(uuid.uuid4())
            now = datetime.now(timezone.utc)
            
            # Criar signatários (gestor + colaboradores)
            signatarios = []
            
            # Gestor do setor (já assinou)
            gestor_assinatura = {
                "id": str(uuid.uuid4()),
                "name": f"Gestor - {setor_nome}",
                "role": "gestor",
                "email": f"gestor.{setor_nome.lower().replace(' ', '')}@{empresa_nome.lower().replace(' ', '')}.com",
                "phone": f"11999{str(hash(setor_nome))[-6:]}",
                "status": "signed",
                "signature_link": None,
                "signed_at": (now - timedelta(days=2)).isoformat(),
                "signature_method": "draw",
                "ip_address": "192.168.1.100"
            }
            signatarios.append(gestor_assinatura)
            
            # Colaboradores (alguns já assinaram, outros pendentes)
            for i, colab in enumerate(colaboradores[:15]):  # Max 15 colaboradores
                colab_nome = colab.get("nome", f"Colaborador {i+1}")
                colab_email = colab.get("email", f"colab{i+1}@empresa.com")
                
                # 70% já assinaram
                ja_assinou = i < int(len(colaboradores[:15]) * 0.7)
                
                colab_assinatura = {
                    "id": str(uuid.uuid4()),
                    "name": colab_nome,
                    "role": "colaborador",
                    "email": colab_email,
                    "phone": colab.get("telefone", f"11988{str(i).zfill(6)}"),
                    "status": "signed" if ja_assinou else "pending",
                    "signature_link": f"/assinar/{doc_id}/{str(uuid.uuid4())[:8]}",
                    "signed_at": (now - timedelta(hours=i*2)).isoformat() if ja_assinou else None,
                    "signature_method": "draw" if ja_assinou else None,
                    "ip_address": f"192.168.1.{100+i}" if ja_assinou else None
                }
                signatarios.append(colab_assinatura)
            
            # Calcular progresso
            assinados = len([s for s in signatarios if s["status"] == "signed"])
            total_signatarios = len(signatarios)
            progresso = int((assinados / total_signatarios) * 100) if total_signatarios > 0 else 0
            
            # Determinar status do documento
            if progresso == 100:
                doc_status = "signed"
            elif progresso > 0:
                doc_status = "partially_signed"
            else:
                doc_status = "sent_for_signature"
            
            documento = {
                "id": doc_id,
                "empresa_id": empresa_id,
                "type": "plano_acao",
                "title": f"Plano de Ação - {setor_nome}",
                "description": f"Plano de ação para o setor {setor_nome} baseado na avaliação de riscos psicossociais NR-1",
                "sector_id": setor_id,
                "sector_name": setor_nome,
                "campaign_id": campanha_id,
                "campaign_name": campanha_nome,
                "content_source": "html",
                "content": html_content,
                "tags": ["nr-1", "plano-acao", setor_nome.lower(), nivel_risco],
                "visibility": "management",
                "status": doc_status,
                "nivel_risco": nivel_risco,
                "signatarios": signatarios,
                "total_signatarios": total_signatarios,
                "assinaturas_coletadas": assinados,
                "progresso_assinaturas": progresso,
                "created_by": "admin",
                "created_at": (now - timedelta(days=5)).isoformat(),
                "updated_at": now.isoformat(),
                "sent_at": (now - timedelta(days=4)).isoformat(),
                "version": 1,
                "audit_log": [
                    {
                        "action": "created",
                        "user": "admin",
                        "timestamp": (now - timedelta(days=5)).isoformat(),
                        "details": "Documento criado automaticamente após conclusão da campanha"
                    },
                    {
                        "action": "sent_for_signature",
                        "user": "rh",
                        "timestamp": (now - timedelta(days=4)).isoformat(),
                        "details": f"Enviado para {total_signatarios} signatários"
                    }
                ]
            }
            
            # Inserir no banco
            await db.evidencias_documentos.insert_one(documento)
            docs_criados += 1
            print(f"   ✅ Criado: {documento['title']} ({doc_status} - {progresso}%)")
        
        print(f"   📄 Total de documentos criados para {empresa_nome}: {docs_criados}")
    
    print("\n✅ Documentos de evidência criados com sucesso!")

async def criar_documentos_transito():
    """Cria documentos em trânsito hierárquico"""
    
    print("\n🚀 Criando documentos em trânsito hierárquico...")
    
    for empresa_id, empresa_nome in [(COOPERATIVA_ID, "Cooperativa Lar Piloto")]:
        campanha = await get_campanha_concluida(empresa_id)
        if not campanha:
            continue
        
        campanha_id = str(campanha.get("_id", campanha.get("id", "")))
        campanha_nome = campanha.get("name", campanha.get("titulo", "Campanha NR-1"))
        
        setores = await get_setores(empresa_id)
        now = datetime.now(timezone.utc)
        
        for setor in setores[:5]:
            setor_id = str(setor.get("_id", setor.get("id", "")))
            setor_nome = setor.get("nome", setor.get("name", "Setor"))
            
            colaboradores = await get_colaboradores_setor(empresa_id, setor_nome)
            
            doc_transito = {
                "id": str(uuid.uuid4()),
                "empresa_id": empresa_id,
                "campanha_id": campanha_id,
                "campanha_nome": campanha_nome,
                "setor_id": setor_id,
                "setor_nome": setor_nome,
                "tipo": "plano_acao",
                "titulo": f"Plano de Ação - {setor_nome}",
                "status": "aguardando_colaboradores",  # Já passou pelo responsável
                "responsavel": {
                    "nome": f"Gestor {setor_nome}",
                    "email": f"gestor.{setor_nome.lower()}@empresa.com",
                    "assinado": True,
                    "data_assinatura": (now - timedelta(days=1)).isoformat()
                },
                "colaboradores": [
                    {
                        "id": str(c.get("_id", c.get("id", ""))),
                        "nome": c.get("nome", "Colaborador"),
                        "email": c.get("email", ""),
                        "assinado": i < len(colaboradores) // 2,  # 50% já assinaram
                        "data_assinatura": (now - timedelta(hours=i)).isoformat() if i < len(colaboradores) // 2 else None
                    }
                    for i, c in enumerate(colaboradores[:10])
                ],
                "prazo": (now + timedelta(days=7)).isoformat(),
                "created_at": (now - timedelta(days=3)).isoformat(),
                "updated_at": now.isoformat()
            }
            
            await db.documentos_transito.insert_one(doc_transito)
            print(f"   ✅ Doc trânsito: {doc_transito['titulo']}")
    
    print("✅ Documentos em trânsito criados!")

async def main():
    try:
        await criar_documentos_piloto()
        await criar_documentos_transito()
        print("\n🎉 Script concluído com sucesso!")
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(main())
