
const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function testConnection() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI not found");
    return;
  }
  console.log("Attempting to connect to:", uri.replace(/:([^@]+)@/, ":****@"));
  
  const client = new MongoClient(uri, {
    tlsAllowInvalidCertificates: true, // Only for debugging
    connectTimeoutMS: 5000,
  });
  try {
    await client.connect();
    console.log("Connected successfully to server");
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } catch (err) {
    console.error("Connection failed:");
    console.error(err);
  } finally {
    await client.close();
  }
}

testConnection();
