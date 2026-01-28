"""
Models package for NR-1 Platform
"""
from models.user import User, UserRegister, UserLogin, TokenResponse
from models.empresa import Empresa, Contabilidade, Representante, Avaliacao
from models.billing import (
    CompanySubscription, PaymentRecord, BillingEventLog,
    SubscriptionCreate, PaymentCreate,
    CommissionRule, CommissionLedger, PayoutRequest, PayoutRequestCreate
)
from models.crm import (
    CRMLeadUpdate, CRMTaskCreate, CRMTaskUpdate, FollowUpEmail,
    ContabilidadeParceiraLead, EmpresaLead, RepresentanteLead
)
from models.misc import (
    Treinamento, TreinamentoCreate, TreinamentoUpdate, TreinamentoProgress,
    Material, ContractSignature, CommissionAddendum, AddendumSignature,
    ContactForm, NotificationCreate, BankDataUpdate,
    SendEmailRequest, AcceptanceRequest
)

__all__ = [
    # User
    'User', 'UserRegister', 'UserLogin', 'TokenResponse',
    # Empresa
    'Empresa', 'Contabilidade', 'Representante', 'Avaliacao',
    # Billing
    'CompanySubscription', 'PaymentRecord', 'BillingEventLog',
    'SubscriptionCreate', 'PaymentCreate',
    'CommissionRule', 'CommissionLedger', 'PayoutRequest', 'PayoutRequestCreate',
    # CRM
    'CRMLeadUpdate', 'CRMTaskCreate', 'CRMTaskUpdate', 'FollowUpEmail',
    'ContabilidadeParceiraLead', 'EmpresaLead', 'RepresentanteLead',
    # Misc
    'Treinamento', 'TreinamentoCreate', 'TreinamentoUpdate', 'TreinamentoProgress',
    'Material', 'ContractSignature', 'CommissionAddendum', 'AddendumSignature',
    'ContactForm', 'NotificationCreate', 'BankDataUpdate',
    'SendEmailRequest', 'AcceptanceRequest',
]
