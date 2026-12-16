
const express = require("express");
const router = express.Router();

const {
    getBorrows,
    getMyBorrows,
    requestBorrow,
    cancelRequest,
    approveRequest,
    rejectRequest,
    borrowBook,
    returnBook,
    extendBorrow,
    payFine,
} = require("../controllers/borrow.controller");
const {
    verifyToken,
    authorize,
} = require("../middlewares/auth.middleware");

const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

router.post(
    "/",
    verifyToken,
    authorize("librarian", "admin"),
    asyncHandler(borrowBook)
);

router.get(
    "/",
    verifyToken,
    authorize("librarian", "admin"),
    asyncHandler(getBorrows)
);

router.get(
    "/my",
    verifyToken,
    authorize("member"),
    asyncHandler(getMyBorrows)
);

router.post(
    "/request",
    verifyToken,
    authorize("member"),
    asyncHandler(requestBorrow)
);

router.patch(
    "/:id/approve",
    verifyToken,
    authorize("librarian", "admin"),
    asyncHandler(approveRequest)
);

router.patch(
    "/:id/reject",
    verifyToken,
    authorize("librarian", "admin"),
    asyncHandler(rejectRequest)
);

router.delete(
    "/:id",
    verifyToken,
    authorize("member"),
    asyncHandler(cancelRequest)
);

router.put(
    "/:id/return",
    verifyToken,
    authorize("librarian", "admin"),
    asyncHandler(returnBook)
);

router.patch(
    "/:id/extend",
    verifyToken,
    authorize("member"),
    asyncHandler(extendBorrow)
);

router.patch(
    "/:id/pay-fine",
    verifyToken,
    authorize("librarian", "admin"),
    asyncHandler(payFine)
);


module.exports = router;
