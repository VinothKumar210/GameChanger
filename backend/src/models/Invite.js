import mongoose from 'mongoose';

const inviteSchema = new mongoose.Schema({
    fromUserId: {
        type: String,
        required: true
    },
    toUserId: {
        type: String,
        required: true
    },
    communityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'declined'],
        default: 'pending'
    }
}, {
    timestamps: true
});

inviteSchema.index({ toUserId: 1, status: 1 });
inviteSchema.index({ fromUserId: 1, communityId: 1, toUserId: 1 }, { unique: true });

const Invite = mongoose.model('Invite', inviteSchema);

export default Invite;
