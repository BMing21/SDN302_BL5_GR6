const mongoose = require("mongoose");

// Định nghĩa cấu trúc dữ liệu
const borrowSchema = new mongoose.Schema({
  userId: String,
  userName: String,
  bookId: String,
  bookTitle: String,
  requestDate: String,
  borrowDate: String,
  dueDate: String,
  returnDate: String,
  status: String,
  rejectReason: String,
  renewalCount: Number,
  fine: Number,
  finePaid: Boolean,
  finePaidAt: String,
  notes: String
});

// Tiến hành khai báo models Class dựa trên Schema
const Borrow = mongoose.model("borrow", borrowSchema);

// Xuất bản
module.exports = Borrow;