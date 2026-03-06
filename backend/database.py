from motor.motor_asyncio import AsyncIOMotorClient
import os
from typing import Optional
import logging

logger = logging.getLogger(__name__)

class Database:
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.db = None
    
    async def connect(self):
        """Create database connection"""
        try:
            mongo_url = os.environ['MONGO_URL']
            self.client = AsyncIOMotorClient(mongo_url)
            self.db = self.client[os.environ['DB_NAME']]
            logger.info("Database connection established successfully")
        except Exception as e:
            logger.error(f"Failed to create database connection: {e}")
            raise
    
    async def close(self):
        """Close database connection"""
        if self.client:
            self.client.close()
            logger.info("Database connection closed")
    
    # Helper methods for MongoDB operations
    async def get_next_sequence(self, collection_name: str) -> int:
        """Get next auto-increment ID for a collection"""
        result = await self.db.counters.find_one_and_update(
            {'_id': collection_name},
            {'$inc': {'seq': 1}},
            upsert=True,
            return_document=True
        )
        return result['seq'] if result else 1

db = Database()
