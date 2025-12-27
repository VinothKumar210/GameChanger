import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function fixIdentity() {
    await mongoose.connect(process.env.MONGODB_URI);

    const identities = await mongoose.connection.db.collection('gameidentities').find({}).toArray();

    for (const id of identities) {
        const updates = {};

        if (!id.puuid && id.gameAccountId && id.gameId !== 'pubg') {
            updates.puuid = id.gameAccountId;
        }

        if (!id.region && id.platform && id.gameId !== 'pubg') {
            updates.region = id.platform;
            updates.platform = null;
        }

        if (!id.region && id.gameId !== 'pubg') {
            updates.region = 'kr';
        }

        if (Object.keys(updates).length > 0) {
            await mongoose.connection.db.collection('gameidentities').updateOne(
                { _id: id._id },
                { $set: updates }
            );
            console.log('Updated:', id.gamePlayerName, 'with:', updates);
        }
    }

    const updated = await mongoose.connection.db.collection('gameidentities').find({}).toArray();
    for (const id of updated) {
        console.log('Final:', id.gamePlayerName, 'PUUID:', id.puuid?.substring(0, 20), 'Region:', id.region);
    }

    process.exit(0);
}

fixIdentity();
