const bcrypt = require('bcrypt');

async function createAdmin() {
  const passwordHash = await bcrypt.hash('admin123', 10);
  console.log('Password hash:', passwordHash);
  
  const query = `
    INSERT INTO users (
      id, email, name, nickname, role, status, 
      passwordHash, provider, emailVerified, 
      createdAt, updatedAt
    ) VALUES (
      'admin-' || extract(epoch from now()),
      'admin@runandclaim.com',
      'Administrator', 
      'admin',
      'ADMIN',
      'ACTIVE',
      '${passwordHash}',
      'LOCAL',
      true,
      now(),
      now()
    );
  `;
  
  console.log('SQL Query:');
  console.log(query);
}

createAdmin().catch(console.error);
