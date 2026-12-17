const { Schema, model } = require('mongoose');

const cardRequestSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true,
    },
}, {
    collection: 'cardRequests',
    timestamps: true,
});

module.exports = model('CardRequest', cardRequestSchema);
