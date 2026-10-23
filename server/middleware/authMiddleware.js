const jwt = require("jsonwebtoken");


// ========================================
// PROTECT ROUTES
// ========================================

const protect = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {
        console.error("Authentication error:", error);

        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }
};


// ========================================
// OWNER ONLY
// ========================================

const ownerOnly = (req, res, next) => {

    if (!req.user || req.user.role !== "owner") {
        return res.status(403).json({
            message: "Owner access required",
        });
    }

    next();
};


module.exports = {
    protect,
    ownerOnly,
};