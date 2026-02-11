"""
Dashboard router for NR-1 Platform
/dashboard/* endpoints - Admin, Representative, and Accounting dashboards
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timezone, timedelta

from config import db
from dependencies import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/admin")
async def get_admin_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    total_reps = await db.representantes.count_documents({})
    total_conts = await db.contabilidades.count_documents({})
    total_empresas = await db.empresas.count_documents({})
    active_empresas = await db.empresas.count_documents({"is_active": True})
    
    top_reps = await db.empresas.aggregate([
        {"$match": {"rep_id": {"$ne": None}}},
        {"$group": {"_id": "$rep_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    top_conts = await db.empresas.aggregate([
        {"$match": {"cont_id": {"$ne": None}}},
        {"$group": {"_id": "$cont_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]).to_list(5)
    
    return {
        "total_representantes": total_reps,
        "total_contabilidades": total_conts,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "top_representantes": top_reps,
        "top_contabilidades": top_conts
    }


@router.get("/representante")
async def get_rep_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "representante":
        raise HTTPException(status_code=403, detail="Representante only")
    
    rep = await db.representantes.find_one({"email": current_user["email"]}, {"_id": 0})
    if not rep:
        raise HTTPException(status_code=404, detail="Representante not found")
    
    contabilidades = await db.contabilidades.find({"rep_id": rep["id"]}, {"_id": 0}).to_list(100)
    total_empresas = await db.empresas.count_documents({"rep_id": rep["id"]})
    active_empresas = await db.empresas.count_documents({"rep_id": rep["id"], "is_active": True})
    
    commission = active_empresas * 100 * rep.get("commission_rate", 0.10)
    
    funil = [
        {"status": "pre_lead", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "pre_lead"})},
        {"status": "confirmado", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "confirmado"})},
        {"status": "reuniao", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "reuniao"})},
        {"status": "proposta", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "proposta"})},
        {"status": "ativa", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "ativa"})},
        {"status": "perdida", "count": await db.contabilidades.count_documents({"rep_id": rep["id"], "status": "perdida"})}
    ]
    
    return {
        "contabilidades": contabilidades,
        "total_empresas": total_empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission,
        "funil": funil
    }


@router.get("/contabilidade")
async def get_cont_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "contabilidade":
        raise HTTPException(status_code=403, detail="Contabilidade only")
    
    cont = await db.contabilidades.find_one({"email": current_user["email"]}, {"_id": 0})
    if not cont:
        raise HTTPException(status_code=404, detail="Contabilidade not found")
    
    empresas = await db.empresas.find({"cont_id": cont["id"]}, {"_id": 0}).to_list(1000)
    active_empresas = sum(1 for e in empresas if e.get("is_active"))
    
    commission = active_empresas * 150 * cont.get("commission_rate", 0.15)
    
    return {
        "empresas": empresas,
        "active_empresas": active_empresas,
        "commission_prevista": commission
    }
