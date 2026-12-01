const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("./models/user.model");

function logSecurityEvent(event, details = {}) {
    console.warn(
        JSON.stringify({
            timestamp: new Date().toISOString(),
            level: "warn",
            event,
            ...details,
        })
    );
}

function generateCsrfToken() {
    return crypto.randomBytes(32).toString("hex");
}

function generateSessionId() {
    return crypto.randomBytes(24).toString("hex");
}

function authenticateToken(req, res, next) {
    const token = req.cookies?.accessToken;

    if (!token) {
        logSecurityEvent("auth_missing_token", { ip: req.ip, path: req.originalUrl });
        return res.status(401).json({ error: true, message: "Authentication required" });
    }

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] }, async (err, decoded) => {
        if (err || !decoded?.user?._id || !decoded?.sessionId) {
            logSecurityEvent("auth_invalid_token", { ip: req.ip, path: req.originalUrl });
            return res.status(401).json({ error: true, message: "Invalid or expired token" });
        }

        try {
            const userDoc = await User.findById(decoded.user._id).select("+activeSessions").lean();
            const now = new Date();
            const hasValidSession =
                Array.isArray(userDoc?.activeSessions) &&
                userDoc.activeSessions.some(
                    (session) =>
                        session.sessionId === decoded.sessionId &&
                        new Date(session.expiresAt) > now
                );

            if (!userDoc || !hasValidSession) {
                logSecurityEvent("auth_session_revoked", {
                    ip: req.ip,
                    path: req.originalUrl,
                    userId: decoded.user._id,
                });
                return res.status(401).json({
                    error: true,
                    message: "Session expired or invalidated. Please log in again.",
                });
            }

            req.user = decoded;
            req.dbUser = userDoc;
            next();
        } catch (dbErr) {
            next(dbErr);
        }
    });
}

function csrfProtection(req, res, next) {
    const cookieToken = req.cookies?.csrfToken;
    const headerToken = req.headers["x-csrf-token"];

    if (
        typeof cookieToken !== "string" ||
        typeof headerToken !== "string" ||
        !cookieToken ||
        !headerToken
    ) {
        logSecurityEvent("csrf_missing_token", { ip: req.ip, path: req.originalUrl });
        return res.status(403).json({ error: true, message: "Invalid CSRF token" });
    }

    const cookieBuf = Buffer.from(cookieToken);
    const headerBuf = Buffer.from(headerToken);

    if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
        logSecurityEvent("csrf_token_mismatch", { ip: req.ip, path: req.originalUrl });
        return res.status(403).json({ error: true, message: "Invalid CSRF token" });
    }

    next();
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
    authenticateToken,
    csrfProtection,
    escapeRegex,
    generateCsrfToken,
    generateSessionId,
    logSecurityEvent,
};