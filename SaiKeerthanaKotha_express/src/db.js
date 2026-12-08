const { MongoClient } = require('mongodb');

let connection;

function database() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing');
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 5, serverSelectionTimeoutMS: 6000
    });
    connection = client.connect().catch(async error => {
      connection = undefined;
      await client.close();
      throw error;
    });
  }
  return connection;
}

async function chores() {
  const client = await database();
  return client.db(process.env.MONGODB_DB || 'roomie_rotate').collection('chores');
}

async function close() {
  if (connection) await (await connection).close();
  connection = undefined;
}

module.exports = { chores, close };
