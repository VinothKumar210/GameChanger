import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    firebaseUid: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true
    },
    username: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true,
        minlength: 3,
        maxlength: 20,
        match: /^[a-z0-9_]+$/
    },
    nickname: {
        type: String,
        default: '',
        maxlength: 50
    },
    displayName: {
        type: String,
        default: ''
    },
    photoURL: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

userSchema.index({ username: 1 });

const User = mongoose.model('User', userSchema);

export default User;
