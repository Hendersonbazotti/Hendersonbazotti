"""
Notification service for NR-1 Platform
"""
from datetime import datetime, timezone
import uuid

from config import db


async def create_notification(
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str,
    related_entity_id: str = None,
    related_entity_type: str = None
):
    """Helper function to create notifications"""
    notification = {
        "id": str(uuid.uuid4()),
        "recipient_id": recipient_id,
        "title": title,
        "message": message,
        "type": notification_type,
        "related_entity_id": related_entity_id,
        "related_entity_type": related_entity_type,
        "read": False,
        "read_at": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification)
    return notification
