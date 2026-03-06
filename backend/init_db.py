import asyncio
from database import db

async def init_schema():
    await db.connect()
    
    # Create topics table
    await db.execute_query("""
        CREATE TABLE IF NOT EXISTS topics (
            id INT AUTO_INCREMENT PRIMARY KEY,
            subject_id INT NOT NULL,
            name VARCHAR(100) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
            INDEX idx_subject (subject_id)
        )
    """)
    
    # Add topic_id column to questions
    try:
        await db.execute_query("ALTER TABLE questions ADD COLUMN topic_id INT NULL")
    except:
        print("topic_id column might already exist")
    
    # Insert sample topics
    subjects_topics = [
        ('MAT', ['Algebra', 'Geometry', 'Trigonometry', 'Calculus']),
        ('PHY', ['Mechanics', 'Electricity', 'Waves']),
        ('CHE', ['Organic Chemistry', 'Inorganic Chemistry']),
        ('BIO', ['Botany', 'Zoology', 'Ecology'])
    ]
    
    for code, topics in subjects_topics:
        result = await db.execute_one("SELECT id FROM subjects WHERE code = %s", (code,))
        if result:
            for topic in topics:
                try:
                    await db.execute_insert(
                        "INSERT INTO topics (subject_id, name) VALUES (%s, %s)",
                        (result['id'], topic)
                    )
                except:
                    pass
    
    await db.close()
    print("✓ Database schema initialized")

if __name__ == "__main__":
    asyncio.run(init_schema())
