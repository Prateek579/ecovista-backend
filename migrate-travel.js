// One-time migration: reset travel from old array format to new object format
require('dotenv').config();
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  console.log('Connected to MongoDB');
  
  const result = await mongoose.connection.db.collection('dailyentries').updateMany(
    {},
    { $set: { travel: { bike: {}, car: {}, public_transport: {} } } }
  );
  
  console.log('Updated', result.modifiedCount, 'documents');
  console.log('Migration complete!');
  process.exit(0);
}).catch(e => {
  console.error('Migration failed:', e);
  process.exit(1);
});
