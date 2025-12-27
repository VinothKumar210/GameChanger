import mongoose from 'mongoose';

const readStateSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    communityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        required: true
    },
    lastReadAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

readStateSchema.index({ userId: 1, communityId: 1 }, { unique: true });

const ReadState = mongoose.model('ReadState', readStateSchema);

export default ReadState;
