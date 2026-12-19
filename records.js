import { MongoClient } from 'mongodb';

let cachedClient;
async function getCollection() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  if (!cachedClient) {
    const client = new MongoClient(process.env.MONGODB_URI);
    cachedClient = client.connect();
  }
  const client = await cachedClient;
  return client.db(process.env.MONGODB_DB || 'mba_effort_tracker').collection('daily_records');
}

export default async function handler(req, res) {
  try {
    const collection = await getCollection();
    if (req.method === 'GET') {
      const records = await collection.find({}).sort({ date: 1 }).toArray();
      return res.status(200).json(records.map(({ _id, ...record }) => record));
    }
    if (req.method === 'POST') {
      const record = req.body;
      if (!record?.date || !Array.isArray(record.sections)) return res.status(400).json({ error: 'A date and sections are required.' });
      await collection.updateOne({ date: record.date }, { $set: { ...record, updatedAt: new Date().toISOString() } }, { upsert: true });
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'DELETE') {
      const date = req.query.date;
      if (!date) return res.status(400).json({ error: 'Date is required.' });
      await collection.deleteOne({ date });
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Server error.' });
  }
}
