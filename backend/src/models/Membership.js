import mongoose from 'mongoose';

const preferencesSchema = new mongoose.Schema({
    showStatsToSquad: {
        type: Boolean,
        default: true
    },
    notifyStatChanges: {
        type: Boolean,
        default: true
    },
    notifySquadActivity: {
        type: Boolean,
        default: true
    }
}, { _id: false });

const membershipSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    communityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        required: true
    },
    role: {
        type: String,
        enum: ['leader', 'captain', 'player'],
        default: 'player'
    },
    joinedAt: {
        type: Date,
        default: Date.now
    },
    preferences: {
        type: preferencesSchema,
        default: () => ({})
    }
});

membershipSchema.index({ userId: 1, communityId: 1 }, { unique: true });
membershipSchema.index({ communityId: 1 });

const Membership = mongoose.model('Membership', membershipSchema);

export default Membership;
