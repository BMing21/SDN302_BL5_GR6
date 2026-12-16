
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
    authenticate,
    authorize,
} = require("../middlewares/auth.middleware");

const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

router.post(
    "/",
    authenticate,
    authorize("librarian", "admin"),
    asyncHandler(borrowBook)
);

router.get(
    "/",
    authenticate,
    authorize("librarian", "admin"),
    asyncHandler(getBorrows)
);

router.get(
    "/my",
    authenticate,
    authorize("member"),
    asyncHandler(getMyBorrows)
);

router.post(
    "/request",
    authenticate,
    authorize("member"),
    asyncHandler(requestBorrow)
);

router.patch(
    "/:id/approve",
    authenticate,
    authorize("librarian", "admin"),
    asyncHandler(approveRequest)
);

router.patch(
    "/:id/reject",
    authenticate,
    authorize("librarian", "admin"),
    asyncHandler(rejectRequest)
);

router.delete(
    "/:id",
    authenticate,
    authorize("member"),
    asyncHandler(cancelRequest)
);

router.put(
    "/:id/return",
    authenticate,
    authorize("librarian", "admin"),
    asyncHandler(returnBook)
);

router.patch(
    "/:id/extend",
    authenticate,
    authorize("member"),
    asyncHandler(extendBorrow)
);

router.patch(
    "/:id/pay-fine",
    authenticate,
    authorize("librarian", "admin"),
    asyncHandler(payFine)
);


module.exports = router;
