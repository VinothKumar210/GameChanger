import mongoose from 'mongoose';
import crypto from 'crypto';

const communitySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        default: '',
        maxlength: 500
    },
    type: {
        type: String,
        enum: ['game', 'general'],
        required: true,
        default: 'general'
    },
    gameId: {
        type: String,
        trim: true,
        default: null
    },
    inviteCode: {
        type: String,
        unique: true,
        default: () => crypto.randomBytes(4).toString('hex').toUpperCase()
    },
    ownerId: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

communitySchema.index({ ownerId: 1 });
communitySchema.index({ inviteCode: 1 });
communitySchema.index({ type: 1 });

const Community = mongoose.model('Community', communitySchema);

export default Community;
