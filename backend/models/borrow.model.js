
const mongoose = require("mongoose");

const borrowSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            required: true,
        },
        userName: {
            type: String,
            required: true,
            trim: true,
        },
        bookId: {
            type: String,
            required: true,
        },
        bookTitle: {
            type: String,
            required: true,
            trim: true,
        },
        requestDate: {
            type: String,
            default: null,
        },
        borrowDate: {
            type: String,
            default: null,
        },
        dueDate: {
            type: String,
            default: null,
        },
        returnDate: {
            type: String,
            default: null,
        },
        status: {
            type: String,
            enum: [
                "pending",
                "rejected",
                "borrowed",
                "returned",
                "overdue",
            ],
            default: "pending",
        },
        rejectReason: {
            type: String,
            trim: true,
            default: null,
        },
        renewalCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        fine: {
            type: Number,
            default: 0,
            min: [0, "Tiền phạt không thể âm"],
        },
        finePaid: {
            type: Boolean,
            default: false,
        },
        finePaidAt: {
            type: String,
            default: null,
        },
        finePaidBy: {
            type: String,
            default: null,
        },
        paymentMethod: {
            type: String,
            trim: true,
            default: null,
        },
        notes: {
            type: String,
            trim: true,
            default: null,
        },
    },
    {
        timestamps: true,
        collection: "borrows",
    }
);

const Borrow = mongoose.model("borrow", borrowSchema);

module.exports = Borrow;
