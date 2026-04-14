require('dotenv').config({ path: '.env.local' });
const { MongoClient } = require('mongodb');

async function check() {
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const db = client.db('chatbot');
    const users = await db.collection('users').find({}).toArray();
    const accounts = await db.collection('accounts').find({}).toArray();
    console.log('USERS:', JSON.stringify(users, null, 2));
    console.log('ACCOUNTS:', JSON.stringify(accounts, null, 2));
  } finally {
    await client.close();
  }
}

check().catch(console.error);
