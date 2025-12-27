import mongoose from 'mongoose';

const pubgPlayerSchema = new mongoose.Schema({
    pubgAccountId: {
        type: String,
        required: true,
        unique: true
    },
    playerName: {
        type: String,
        required: true
    },
    platform: {
        type: String,
        default: 'steam'
    },
    stats: {
        squad: {
            wins: { type: Number, default: 0 },
            top10s: { type: Number, default: 0 },
            kills: { type: Number, default: 0 },
            assists: { type: Number, default: 0 },
            roundsPlayed: { type: Number, default: 0 },
            headshotKills: { type: Number, default: 0 },
            damageDealt: { type: Number, default: 0 },
            longestKill: { type: Number, default: 0 }
        },
        solo: {
            wins: { type: Number, default: 0 },
            top10s: { type: Number, default: 0 },
            kills: { type: Number, default: 0 },
            assists: { type: Number, default: 0 },
            roundsPlayed: { type: Number, default: 0 },
            headshotKills: { type: Number, default: 0 },
            damageDealt: { type: Number, default: 0 },
            longestKill: { type: Number, default: 0 }
        }
    },
    recentMatches: [{
        matchId: String,
        gameMode: String,
        mapName: String,
        duration: Number,
        createdAt: Date
    }],
    lastUpdatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

pubgPlayerSchema.index({ playerName: 1, platform: 1 });

const PubgPlayer = mongoose.model('PubgPlayer', pubgPlayerSchema);

export default PubgPlayer;
