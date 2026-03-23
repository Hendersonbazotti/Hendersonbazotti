"""
Test suite for Campaign Results Module - Centro de Resultados de Campanha NR-1
Tests: Campaign results page, document generation, PDF download, signature workflow, signer panel
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test data IDs (seeded by main agent)
TEST_CAMPAIGN_ID = "test-campaign-001"
TEST_EMPRESA_ID = "test-empresa-001"

class TestCampaignResultsPage:
    """Tests for Campaign Results Page API endpoints"""
    
    def test_get_campaign_results_success(self):
        """Test GET /api/campaign-results/{campaign_id} - returns campaign data with stats"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        
        # Verify campaign data structure
        assert "campaign" in data, "Response should have 'campaign' field"
        assert "empresa" in data, "Response should have 'empresa' field"
        assert "documents" in data, "Response should have 'documents' field"
        assert "statistics" in data, "Response should have 'statistics' field"
        assert "pending_signatures" in data, "Response should have 'pending_signatures' field"
        
        # Verify campaign info
        assert data["campaign"]["id"] == TEST_CAMPAIGN_ID
        
        # Verify statistics structure
        stats = data["statistics"]
        assert "total_responses" in stats
        assert "high_risk" in stats
        assert "medium_risk" in stats
        assert "low_risk" in stats
        
        # Verify document types exist
        expected_doc_types = ["risk_report", "evidence_dossier", "action_plan", 
                            "meeting_minutes", "evidence_trail", "recommendations"]
        for doc_type in expected_doc_types:
            assert doc_type in data["documents"], f"Missing document type: {doc_type}"
        
        print(f"✅ Campaign results loaded successfully with {stats['total_responses']} responses")
        print(f"   Risk distribution: High={stats['high_risk']}, Medium={stats['medium_risk']}, Low={stats['low_risk']}")
    
    def test_get_campaign_results_not_found(self):
        """Test GET /api/campaign-results/{campaign_id} - returns 404 for non-existent campaign"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/non-existent-campaign-xyz")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        
        data = response.json()
        assert "detail" in data
        print("✅ 404 returned for non-existent campaign")
    
    def test_campaign_stats_match_responses(self):
        """Test that campaign statistics match the seeded test data (25 responses: 15 low, 7 medium, 3 high)"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}")
        
        assert response.status_code == 200
        
        data = response.json()
        stats = data["statistics"]
        
        # Verify seeded data matches (25 responses: 15 low, 7 medium, 3 high)
        assert stats["total_responses"] == 25, f"Expected 25 total responses, got {stats['total_responses']}"
        assert stats["high_risk"] == 3, f"Expected 3 high risk, got {stats['high_risk']}"
        assert stats["medium_risk"] == 7, f"Expected 7 medium risk, got {stats['medium_risk']}"
        assert stats["low_risk"] == 15, f"Expected 15 low risk, got {stats['low_risk']}"
        
        print(f"✅ Statistics match seeded test data (25 total, 3 high, 7 medium, 15 low)")


class TestDocumentGeneration:
    """Tests for document generation endpoints"""
    
    def test_generate_all_documents(self):
        """Test POST /api/campaign-results/{campaign_id}/generate-all"""
        response = requests.post(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/generate-all")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "documents" in data
        assert len(data["documents"]) == 6, f"Expected 6 documents, got {len(data['documents'])}"
        
        expected_docs = ["risk_report", "evidence_dossier", "action_plan", 
                        "meeting_minutes", "evidence_trail", "recommendations"]
        for doc in expected_docs:
            assert doc in data["documents"], f"Missing document: {doc}"
        
        print(f"✅ All 6 documents generated successfully")
    
    def test_generate_single_document(self):
        """Test POST /api/campaign-results/{campaign_id}/generate/{document_type}"""
        doc_type = "risk_report"
        response = requests.post(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/generate/{doc_type}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "Relatório de Risco Psicossocial" in data["message"]
        assert "generated_at" in data
        
        print(f"✅ Single document '{doc_type}' generated successfully")
    
    def test_generate_invalid_document_type(self):
        """Test POST /api/campaign-results/{campaign_id}/generate/{document_type} - invalid type"""
        response = requests.post(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/generate/invalid_doc_type")
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        
        print("✅ 400 returned for invalid document type")
    
    def test_generate_document_non_existent_campaign(self):
        """Test POST /api/campaign-results/{campaign_id}/generate/{document_type} - non-existent campaign"""
        response = requests.post(f"{BASE_URL}/api/campaign-results/non-existent-id/generate/risk_report")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        
        print("✅ 404 returned for non-existent campaign")


class TestPDFDownload:
    """Tests for PDF download functionality"""
    
    def test_download_pdf_risk_report(self):
        """Test GET /api/campaign-results/{campaign_id}/download/{document_type} - downloads actual PDF"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/download/risk_report")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        # Verify PDF content type
        content_type = response.headers.get("content-type", "")
        assert "application/pdf" in content_type, f"Expected PDF content type, got {content_type}"
        
        # Verify content-disposition header
        content_disposition = response.headers.get("content-disposition", "")
        assert "attachment" in content_disposition, "Should be an attachment download"
        assert ".pdf" in content_disposition, "Should have .pdf extension"
        
        # Verify PDF magic bytes (PDF files start with %PDF-)
        content = response.content
        assert len(content) > 0, "PDF content should not be empty"
        assert content[:4] == b'%PDF', f"Content should start with PDF magic bytes, got {content[:10]}"
        
        print(f"✅ PDF downloaded successfully ({len(content)} bytes)")
    
    def test_download_pdf_all_document_types(self):
        """Test PDF download for all 6 document types"""
        doc_types = ["risk_report", "evidence_dossier", "action_plan", 
                    "meeting_minutes", "evidence_trail", "recommendations"]
        
        for doc_type in doc_types:
            response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/download/{doc_type}")
            
            assert response.status_code == 200, f"Expected 200 for {doc_type}, got {response.status_code}"
            assert "application/pdf" in response.headers.get("content-type", "")
            assert response.content[:4] == b'%PDF', f"{doc_type} should be valid PDF"
            
            print(f"   ✓ {doc_type}: {len(response.content)} bytes")
        
        print(f"✅ All 6 document types downloaded as valid PDFs")
    
    def test_download_pdf_invalid_document_type(self):
        """Test GET /api/campaign-results/{campaign_id}/download/{document_type} - invalid type"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/download/invalid_type")
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        
        print("✅ 400 returned for invalid document type download")
    
    def test_download_pdf_non_existent_campaign(self):
        """Test GET /api/campaign-results/{campaign_id}/download/{document_type} - non-existent campaign"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/non-existent-id/download/risk_report")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        
        print("✅ 404 returned for non-existent campaign PDF download")


class TestSignatureWorkflow:
    """Tests for digital signature workflow"""
    
    def test_sign_document_directly(self):
        """Test POST /api/campaign-results/{campaign_id}/sign/{document_type} - direct signature"""
        doc_type = "action_plan"
        payload = {
            "document_type": doc_type,
            "signer_name": "TEST_Maria Silva",
            "signer_role": "Gerente de RH",
            "signer_cpf": "123.456.789-00"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/sign/{doc_type}",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "signature_hash" in data
        assert "signed_at" in data
        assert "TEST_Maria Silva" in data["message"]
        
        # Verify signature hash format
        assert data["signature_hash"].startswith("SIG-")
        
        print(f"✅ Document signed successfully - Hash: {data['signature_hash']}")
    
    def test_sign_document_missing_fields(self):
        """Test POST /api/campaign-results/{campaign_id}/sign/{document_type} - missing required fields"""
        doc_type = "risk_report"
        payload = {
            "document_type": doc_type,
            # Missing signer_name and signer_role
        }
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/sign/{doc_type}",
            json=payload
        )
        
        # Should return 422 for validation error
        assert response.status_code == 422, f"Expected 422, got {response.status_code}"
        
        print("✅ 422 returned for missing required signature fields")
    
    def test_send_for_signature(self):
        """Test POST /api/campaign-results/{campaign_id}/send-for-signature - creates pending signature"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "document_type": "evidence_dossier",
            "responsible_id": f"TEST_signer_{unique_id}",
            "responsible_name": f"TEST_João Santos {unique_id}",
            "responsible_email": f"test_{unique_id}@example.com",
            "responsible_role": "Diretor Técnico",
            "responsible_sector": "Engenharia"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/send-for-signature",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "signature_request_id" in data
        assert "sent_at" in data
        
        print(f"✅ Signature request created - ID: {data['signature_request_id']}")
        
        # Verify it appears in pending signatures
        results_response = requests.get(f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}")
        results = results_response.json()
        
        # Should have at least one pending signature
        assert len(results["pending_signatures"]) > 0, "Should have pending signatures"
        
        print(f"✅ Signature request appears in pending_signatures list")
        
        return data["signature_request_id"]
    
    def test_return_signed_document(self):
        """Test POST /api/campaign-results/signature-request/{request_id}/return - signer returns signed doc"""
        # First create a signature request
        unique_id = str(uuid.uuid4())[:8]
        create_payload = {
            "document_type": "meeting_minutes",
            "responsible_id": f"TEST_return_signer_{unique_id}",
            "responsible_name": f"TEST_Return Signer {unique_id}",
            "responsible_email": f"return_test_{unique_id}@example.com",
            "responsible_role": "Coordenador",
            "responsible_sector": "Operações"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/send-for-signature",
            json=create_payload
        )
        
        assert create_response.status_code == 200
        request_id = create_response.json()["signature_request_id"]
        
        # Now return it signed
        return_payload = {
            "document_type": "meeting_minutes",
            "signer_name": f"TEST_Return Signer {unique_id}",
            "signer_role": "Coordenador",
            "signer_cpf": "987.654.321-00"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/signature-request/{request_id}/return",
            json=return_payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "signature_hash" in data
        assert "returned_at" in data
        
        print(f"✅ Document returned signed successfully - Hash: {data['signature_hash']}")
    
    def test_return_non_existent_signature_request(self):
        """Test POST /api/campaign-results/signature-request/{request_id}/return - non-existent request"""
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/signature-request/non-existent-id/return",
            json={
                "document_type": "risk_report",
                "signer_name": "Test",
                "signer_role": "Test"
            }
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        
        print("✅ 404 returned for non-existent signature request")


class TestSignerPanel:
    """Tests for Signer Panel (external user view)"""
    
    def test_get_signer_panel_with_pending(self):
        """Test GET /api/campaign-results/signer-panel/{user_id} - returns pending and completed"""
        # First create a signature request for a known user
        unique_id = str(uuid.uuid4())[:8]
        signer_id = f"TEST_panel_user_{unique_id}"
        
        create_payload = {
            "document_type": "recommendations",
            "responsible_id": signer_id,
            "responsible_name": f"TEST_Panel User {unique_id}",
            "responsible_email": f"panel_test_{unique_id}@example.com",
            "responsible_role": "Analista",
            "responsible_sector": "Compliance"
        }
        
        requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/send-for-signature",
            json=create_payload
        )
        
        # Now check the signer panel
        response = requests.get(f"{BASE_URL}/api/campaign-results/signer-panel/{signer_id}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "pending" in data
        assert "completed" in data
        assert "total_pending" in data
        assert "total_completed" in data
        
        # Should have at least one pending
        assert data["total_pending"] >= 1, "Should have at least 1 pending signature"
        
        print(f"✅ Signer panel loaded - Pending: {data['total_pending']}, Completed: {data['total_completed']}")
    
    def test_get_signer_panel_empty(self):
        """Test GET /api/campaign-results/signer-panel/{user_id} - user with no signatures"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/signer-panel/non-existent-user-xyz")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["total_pending"] == 0
        assert data["total_completed"] == 0
        assert len(data["pending"]) == 0
        assert len(data["completed"]) == 0
        
        print("✅ Signer panel returns empty lists for user with no signatures")


class TestResponsibleSigners:
    """Tests for responsible signers management"""
    
    def test_list_signers(self):
        """Test GET /api/campaign-results/tenant/{tenant_id}/signers"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/tenant/{TEST_EMPRESA_ID}/signers")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list)
        
        print(f"✅ Signers list returned ({len(data)} signers)")
    
    def test_create_signer(self):
        """Test POST /api/campaign-results/tenant/{tenant_id}/signers"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "name": f"TEST_New Signer {unique_id}",
            "email": f"new_signer_{unique_id}@example.com",
            "role": "Gerente de Compliance",
            "sector": "Qualidade",
            "cpf": "111.222.333-44"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/tenant/{TEST_EMPRESA_ID}/signers",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "signer_id" in data
        
        print(f"✅ Signer created - ID: {data['signer_id']}")


class TestArchiveAndEmail:
    """Tests for campaign archiving and email sending"""
    
    def test_archive_campaign(self):
        """Test POST /api/campaign-results/{campaign_id}/archive"""
        payload = {
            "campaign_id": TEST_CAMPAIGN_ID,
            "documents": ["risk_report", "evidence_dossier", "action_plan"],
            "send_to_lawyer": False,
            "send_to_storage": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/archive",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "archive_id" in data
        
        print(f"✅ Campaign archived - ID: {data['archive_id']}")
    
    def test_send_campaign_by_email(self):
        """Test POST /api/campaign-results/{campaign_id}/send-email"""
        test_email = "fiscalizacao.teste@example.gov.br"
        
        response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/send-email?email={test_email}"
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert test_email in data["message"]
        
        print(f"✅ Email send recorded for {test_email}")


class TestSignatureTracking:
    """Tests for signature tracking endpoint"""
    
    def test_track_signatures(self):
        """Test GET /api/campaign-results/tenant/{tenant_id}/signatures/tracking"""
        response = requests.get(f"{BASE_URL}/api/campaign-results/tenant/{TEST_EMPRESA_ID}/signatures/tracking")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "all" in data
        assert "pending" in data
        assert "signed" in data
        assert "stats" in data
        
        stats = data["stats"]
        assert "total" in stats
        assert "pending_count" in stats
        assert "signed_count" in stats
        
        print(f"✅ Signature tracking returned - Total: {stats['total']}, Pending: {stats['pending_count']}, Signed: {stats['signed_count']}")


class TestNotifications:
    """Tests for notification endpoints"""
    
    def test_send_signature_reminder(self):
        """Test POST /api/campaign-results/signatures/{signature_id}/notify"""
        # First create a signature request
        unique_id = str(uuid.uuid4())[:8]
        create_payload = {
            "document_type": "evidence_trail",
            "responsible_id": f"TEST_notify_user_{unique_id}",
            "responsible_name": f"TEST_Notify User {unique_id}",
            "responsible_email": f"notify_test_{unique_id}@example.com",
            "responsible_role": "Supervisor",
            "responsible_sector": "Produção"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/campaign-results/{TEST_CAMPAIGN_ID}/send-for-signature",
            json=create_payload
        )
        
        assert create_response.status_code == 200
        signature_id = create_response.json()["signature_request_id"]
        
        # Now send reminder
        response = requests.post(f"{BASE_URL}/api/campaign-results/signatures/{signature_id}/notify")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["success"] == True
        assert "days_pending" in data
        
        print(f"✅ Reminder sent - Days pending: {data['days_pending']}")
    
    def test_send_reminder_non_existent(self):
        """Test POST /api/campaign-results/signatures/{signature_id}/notify - non-existent"""
        response = requests.post(f"{BASE_URL}/api/campaign-results/signatures/non-existent-id/notify")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        
        print("✅ 404 returned for non-existent signature reminder")


# Run tests if executed directly
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
