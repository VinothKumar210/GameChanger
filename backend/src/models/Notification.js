import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: [
            'invite_received',
            'invite_accepted',
            'invite_declined',
            'new_top_performer',
            'rank_change',
            'member_joined',
            'leader_change'
        ],
        required: true
    },
    message: {
        type: String,
        required: true
    },
    reason: {
        type: String,
        default: null
    },
    data: {
        communityId: mongoose.Schema.Types.ObjectId,
        communityName: String,
        fromUsername: String,
        toUsername: String,
        gameId: String,
        category: String,
        oldValue: String,
        newValue: String,
        playerName: String
    },
    read: {
        type: Boolean,
        default: false
    },
    dedupeKey: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { sparse: true });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
