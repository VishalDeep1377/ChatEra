require('dotenv').config({ path: '.env.local' });
const { MongoClient } = require('mongodb');

async function fix() {
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const db = client.db('chatbot');
    
    const res1 = await db.collection('accounts').deleteMany({ providerAccountId: "104700871531412053457" });
    const res2 = await db.collection('accounts').deleteMany({ providerAccountId: "102966905510834529166" });
    
    // Also delete any orphan users for these emails so they can be recreated cleanly
    await db.collection('users').deleteMany({ email: "sahinakhan733@gmail.com" });
    await db.collection('users').deleteMany({ email: "vishaldeep6969@gmail.com" });
    
    console.log("Deleted Sahina's mislinked account:", res1.deletedCount);
    console.log("Deleted Vishal6969's mislinked account:", res2.deletedCount);
  } finally {
    await client.close();
  }
}
fix().catch(console.error);
