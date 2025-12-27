import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function checkStats() {
    await mongoose.connect(process.env.MONGODB_URI);

    const id = await mongoose.connection.db.collection('gameidentities').findOne({});
    console.log('Identity stats:', JSON.stringify(id.stats, null, 2));
    console.log('Last update:', id.lastStatsUpdate);

    process.exit(0);
}

checkStats();
