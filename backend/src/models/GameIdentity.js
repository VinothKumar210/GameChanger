import mongoose from 'mongoose';

const gameIdentitySchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    communityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        required: true
    },
    gameId: {
        type: String,
        required: true,
        enum: ['pubg', 'lol', 'tft', 'valorant', 'lor']
    },
    gameAccountId: {
        type: String,
        required: true
    },
    gamePlayerName: {
        type: String,
        required: true
    },
    puuid: {
        type: String,
        default: null
    },
    region: {
        type: String,
        default: null
    },
    platform: {
        type: String,
        default: null
    },
    verified: {
        type: Boolean,
        default: false
    },
    verifiedAt: {
        type: Date,
        default: null
    },
    stats: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    lastStatsUpdate: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

gameIdentitySchema.index({ userId: 1, communityId: 1 }, { unique: true });
gameIdentitySchema.index({ communityId: 1, gameAccountId: 1 }, { unique: true });
gameIdentitySchema.index({ communityId: 1, puuid: 1 }, { sparse: true });
gameIdentitySchema.index({ communityId: 1 });

const GameIdentity = mongoose.model('GameIdentity', gameIdentitySchema);

export default GameIdentity;
