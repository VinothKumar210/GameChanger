import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
    communityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        required: true
    },
    authorId: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true,
        maxlength: 2000
    },
    isBot: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

messageSchema.index({ communityId: 1, createdAt: -1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;
