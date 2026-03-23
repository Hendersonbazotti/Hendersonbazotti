"""
Models centralizados - Pydantic Models para a aplicação NR-1 SOCIAL
"""

from .auth import User, UserRegister, UserLogin, TokenResponse
from .entities import Representante, Contabilidade, Empresa, Avaliacao
from .training import Treinamento, Material, TreinamentoProgress, TreinamentoCreate, TreinamentoUpdate
from .contracts import ContractSignature, CommissionAddendum, AddendumSignature
from .billing import CompanySubscription, PaymentRecord, BillingEventLog, SubscriptionCreate, PaymentCreate
from .commissions import CommissionRule, CommissionLedger, PayoutRequest, PayoutRequestCreate
from .crm import CRMLeadUpdate, CRMTaskCreate, CRMTaskUpdate, ContactForm, ContabilidadeParceiraLead
from .registration import SelfRegistrationCreate, SelfRegistrationWithContract, SelfRegistration, AvaliacaoToken
from .assessment import AvaliacaoNR1Completa, AvaliacaoNR1Create
from .misc import FamilyMemberRequest, AsaasConfig, AsaasConfigCreate, AsaasConfigResponse, OwnershipReassignRequest, CreateAddendumRequest, CheckoutRequest

__all__ = [
    # Auth
    'User', 'UserRegister', 'UserLogin', 'TokenResponse',
    # Entities
    'Representante', 'Contabilidade', 'Empresa', 'Avaliacao',
    # Training
    'Treinamento', 'Material', 'TreinamentoProgress', 'TreinamentoCreate', 'TreinamentoUpdate',
    # Contracts
    'ContractSignature', 'CommissionAddendum', 'AddendumSignature',
    # Billing
    'CompanySubscription', 'PaymentRecord', 'BillingEventLog', 'SubscriptionCreate', 'PaymentCreate',
    # Commissions
    'CommissionRule', 'CommissionLedger', 'PayoutRequest', 'PayoutRequestCreate',
    # CRM
    'CRMLeadUpdate', 'CRMTaskCreate', 'CRMTaskUpdate', 'ContactForm', 'ContabilidadeParceiraLead',
    # Registration
    'SelfRegistrationCreate', 'SelfRegistrationWithContract', 'SelfRegistration', 'AvaliacaoToken',
    # Assessment
    'AvaliacaoNR1Completa', 'AvaliacaoNR1Create',
    # Misc
    'FamilyMemberRequest', 'AsaasConfig', 'AsaasConfigCreate', 'AsaasConfigResponse', 
    'OwnershipReassignRequest', 'CreateAddendumRequest', 'CheckoutRequest',
]
