require("dotenv").config();
const bcrypt = require("bcryptjs");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const express = require("express");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { z } = require("zod");

const Note = require("./models/note.model");
const User = require("./models/user.model");
const {
    authenticateToken,
    csrfProtection,
    generateCsrfToken,
    generateSessionId,
    logSecurityEvent,
} = require("./utilities");
const {
    validateEncryptionConfig,
    encryptText,
    decryptText,
    encryptTags,
    decryptNote,
} = require("./utils/encryption");

const IS_PROD = process.env.NODE_ENV === "production";
const COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const REQUIRED_ENV = [
    "PORT",
    "CONNECTION_STRING",
    "ACCESS_TOKEN_SECRET",
    "CORS_ORIGIN",
    "NOTES_ENCRYPTION_KEY",
    "MAX_ACTIVE_SESSIONS",
];
for (const key of REQUIRED_ENV) {
    if (!process.env[key]) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
}
if (process.env.ACCESS_TOKEN_SECRET.length < 32) {
    throw new Error("ACCESS_TOKEN_SECRET must be at least 32 characters long");
}

const PORT = Number.parseInt(process.env.PORT, 10);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error("PORT must be a valid integer between 1 and 65535");
}

const MAX_ACTIVE_SESSIONS = Number.parseInt(process.env.MAX_ACTIVE_SESSIONS, 10);
if (!Number.isInteger(MAX_ACTIVE_SESSIONS) || MAX_ACTIVE_SESSIONS < 1) {
    throw new Error("MAX_ACTIVE_SESSIONS must be a positive integer");
}

validateEncryptionConfig();

const ALLOWED_COLORS = ["#FFFFFF", "#F3E5F5", "#FFFDE7", "#E1F5FE", "#FFEBEE"];
const ALLOWED_ORIGINS = process.env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const SECURITY_QUESTIONS = [
    "What was the name of your first pet?",
    "What is your mother's maiden name?",
    "What city were you born in?",
    "What was the name of your elementary school?",
    "What is your favorite childhood book?",
];

const registerSchema = z.object({
    fullName: z.string().trim().min(1, "Full name is required").max(100),
    email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    securityQuestion: z.enum(SECURITY_QUESTIONS, {
        message: "Please select a valid security question",
    }),
    securityAnswer: z.string().trim().min(1, "Security answer is required").max(200),
});

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
    password: z.string().min(1, "Password is required").max(128),
});

const resetPasswordSchema = z
    .object({
        email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
        securityQuestion: z.enum(SECURITY_QUESTIONS, {
            message: "Please select a valid security question",
        }),
        securityAnswer: z.string().trim().min(1, "Security answer is required").max(200),
        newPassword: z.string().min(8, "New password must be at least 8 characters").max(128),
        confirmPassword: z.string().min(1, "Please confirm your new password").max(128),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

const addNoteSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(200),
    content: z.string().trim().min(1, "Content is required").max(10000),
    tags: z.array(z.string().trim().min(1).max(30)).max(20).optional().default([]),
    bgColor: z.enum(ALLOWED_COLORS),
});

const editNoteSchema = z.object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    content: z.string().trim().min(1, "Content cannot be empty").max(10000).optional(),
    tags: z.array(z.string().trim().min(1).max(30)).max(20).optional(),
    isPinned: z.boolean().optional(),
    bgColor: z.enum(ALLOWED_COLORS).optional(),
});

const pinNoteSchema = z.object({
    isPinned: z.boolean(),
});

const app = express();
app.set("trust proxy", 1);

app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || ALLOWED_ORIGINS.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE"],
        allowedHeaders: ["Content-Type", "X-CSRF-Token"],
    })
);

const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 150,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === "/ping",
    message: { error: true, message: "Too many requests, please try again later." },
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: true, message: "Too many failed login attempts, please try again later." },
});

const accountActionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: true, message: "Too many attempts, please try again later." },
});

app.use(globalLimiter);

function getCookieOptions(httpOnly) {
    return {
        httpOnly,
        secure: IS_PROD,
        sameSite: IS_PROD ? "none" : "lax",
        partitioned: IS_PROD,
        maxAge: COOKIE_MAX_AGE_MS,
        path: "/",
    };
}

function signAccessToken(userDoc, sessionId) {
    const safeUser = {
        _id: userDoc._id,
        fullName: userDoc.fullName,
        email: userDoc.email,
    };
    return jwt.sign({ user: safeUser, sessionId }, process.env.ACCESS_TOKEN_SECRET, {
        algorithm: "HS256",
        expiresIn: "1d",
    });
}

function normalizeSecurityAnswer(answer) {
    return answer.trim().toLowerCase();
}

function validateObjectId(req, res, next) {
    if (!mongoose.Types.ObjectId.isValid(req.params.noteId)) {
        return res.status(400).json({ error: true, message: "Invalid note ID" });
    }
    next();
}

app.post("/create-account", accountActionLimiter, async (req, res, next) => {
    try {
        const parsed = registerSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: true,
                message: parsed.error.issues[0]?.message || "Invalid input",
            });
        }

        const { fullName, email, password, securityQuestion, securityAnswer } = parsed.data;
        const existingUser = await User.findOne({ email }).lean();

        if (existingUser) {
            return res.status(409).json({ error: true, message: "User already exists" });
        }

        const [passwordHash, securityAnswerHash] = await Promise.all([
            bcrypt.hash(password, 12),
            bcrypt.hash(normalizeSecurityAnswer(securityAnswer), 12),
        ]);

        const user = await User.create({
            fullName,
            email,
            password: passwordHash,
            securityQuestion,
            securityAnswer: securityAnswerHash,
            activeSessions: [],
        });

        return res.status(201).json({
            error: false,
            user: {
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                createdOn: user.createdOn,
            },
            message: "Registration Successful",
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ error: true, message: "User already exists" });
        }
        next(error);
    }
});

app.post("/login", loginLimiter, async (req, res, next) => {
    try {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: true,
                message: parsed.error.issues[0]?.message || "Invalid input",
            });
        }

        const { email, password } = parsed.data;
        const userInfo = await User.findOne({ email }).select("+password +activeSessions");

        if (!userInfo) {
            logSecurityEvent("login_failed", { ip: req.ip, reason: "user_not_found" });
            return res.status(401).json({ error: true, message: "Invalid credentials" });
        }

        const isPasswordValid = await bcrypt.compare(password, userInfo.password);
        if (!isPasswordValid) {
            logSecurityEvent("login_failed", { ip: req.ip, userId: userInfo._id.toString() });
            return res.status(401).json({ error: true, message: "Invalid credentials" });
        }

        const now = new Date();
        const validSessions = (userInfo.activeSessions || []).filter(
            (session) => new Date(session.expiresAt) > now
        );

        if (validSessions.length >= MAX_ACTIVE_SESSIONS) {
            logSecurityEvent("login_session_limit_reached", {
                ip: req.ip,
                userId: userInfo._id.toString(),
                limit: MAX_ACTIVE_SESSIONS,
            });
            return res.status(403).json({
                error: true,
                code: "SESSION_LIMIT_REACHED",
                message: `Maximum active sessions (${MAX_ACTIVE_SESSIONS}) reached. Please log out from another device or reset your password.`,
            });
        }

        const sessionId = generateSessionId();
        validSessions.push({
            sessionId,
            createdAt: now,
            expiresAt: new Date(now.getTime() + COOKIE_MAX_AGE_MS),
        });

        userInfo.activeSessions = validSessions;
        await userInfo.save();

        const accessToken = signAccessToken(userInfo, sessionId);
        const csrfToken = generateCsrfToken();

        res.cookie("accessToken", accessToken, getCookieOptions(true));
        res.cookie("csrfToken", csrfToken, getCookieOptions(false));

        return res.json({
            error: false,
            message: "Login Successful",
            email: userInfo.email,
            csrfToken,
        });
    } catch (error) {
        next(error);
    }
});

app.post("/reset-password", accountActionLimiter, async (req, res, next) => {
    try {
        const parsed = resetPasswordSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: true,
                message: parsed.error.issues[0]?.message || "Invalid input",
            });
        }

        const { email, securityQuestion, securityAnswer, newPassword } = parsed.data;
        const userInfo = await User.findOne({ email }).select(
            "+password +securityAnswer +activeSessions"
        );

        if (!userInfo || userInfo.securityQuestion !== securityQuestion) {
            logSecurityEvent("password_reset_failed", { ip: req.ip, reason: "invalid_details" });
            return res.status(401).json({
                error: true,
                message: "Invalid email or security question/answer",
            });
        }

        const isAnswerValid = await bcrypt.compare(
            normalizeSecurityAnswer(securityAnswer),
            userInfo.securityAnswer
        );

        if (!isAnswerValid) {
            logSecurityEvent("password_reset_failed", {
                ip: req.ip,
                userId: userInfo._id.toString(),
                reason: "invalid_answer",
            });
            return res.status(401).json({
                error: true,
                message: "Invalid email or security question/answer",
            });
        }

        userInfo.password = await bcrypt.hash(newPassword, 12);
        userInfo.activeSessions = [];
        await userInfo.save();

        res.clearCookie("accessToken", getCookieOptions(true));
        res.clearCookie("csrfToken", getCookieOptions(false));

        return res.json({
            error: false,
            message: "Password reset successful. All active sessions have been logged out.",
        });
    } catch (error) {
        next(error);
    }
});

app.post("/logout", authenticateToken, csrfProtection, async (req, res, next) => {
    try {
        await User.updateOne(
            { _id: req.user.user._id },
            { $pull: { activeSessions: { sessionId: req.user.sessionId } } }
        );

        res.clearCookie("accessToken", getCookieOptions(true));
        res.clearCookie("csrfToken", getCookieOptions(false));
        return res.json({ error: false, message: "Logged out successfully" });
    } catch (error) {
        next(error);
    }
});

app.get("/session", async (req, res, next) => {
    try {
        const token = req.cookies?.accessToken;
        if (!token) {
            return res.json({ authenticated: false, user: null });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] });
        } catch {
            return res.json({ authenticated: false, user: null });
        }

        if (!decoded?.user?._id || !decoded?.sessionId) {
            return res.json({ authenticated: false, user: null });
        }

        const isUser = await User.findById(decoded.user._id).select("+activeSessions").lean();
        const now = new Date();
        const hasValidSession =
            Array.isArray(isUser?.activeSessions) &&
            isUser.activeSessions.some(
                (session) =>
                    session.sessionId === decoded.sessionId &&
                    new Date(session.expiresAt) > now
            );

        if (!isUser || !hasValidSession) {
            res.clearCookie("accessToken", getCookieOptions(true));
            res.clearCookie("csrfToken", getCookieOptions(false));
            return res.json({ authenticated: false, user: null });
        }

        let csrfToken = req.cookies?.csrfToken;
        if (!csrfToken) {
            csrfToken = generateCsrfToken();
            res.cookie("csrfToken", csrfToken, getCookieOptions(false));
        }

        return res.json({
            authenticated: true,
            user: {
                _id: isUser._id,
                fullName: isUser.fullName,
                email: isUser.email,
                createdOn: isUser.createdOn,
            },
            csrfToken,
        });
    } catch (error) {
        next(error);
    }
});

app.get("/get-user", authenticateToken, async (req, res, next) => {
    try {
        const isUser = req.dbUser;

        if (!isUser) {
            return res.status(401).json({ error: true, message: "Unauthorized" });
        }

        let csrfToken = req.cookies?.csrfToken;
        if (!csrfToken) {
            csrfToken = generateCsrfToken();
            res.cookie("csrfToken", csrfToken, getCookieOptions(false));
        }

        return res.json({
            user: {
                _id: isUser._id,
                fullName: isUser.fullName,
                email: isUser.email,
                createdOn: isUser.createdOn,
            },
            csrfToken,
            message: "",
        });
    } catch (error) {
        next(error);
    }
});

app.post("/add-note", authenticateToken, csrfProtection, async (req, res, next) => {
    try {
        const parsed = addNoteSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: true,
                message: parsed.error.issues[0]?.message || "Invalid note data",
            });
        }

        const { title, content, tags, bgColor } = parsed.data;
        const { user } = req.user;

        const existingNotes = await Note.find({ userId: user._id }).select("title").lean();
        const normalizedTitle = title.toLowerCase();
        const isDuplicateTitle = existingNotes.some(
            (existing) => decryptText(existing.title).trim().toLowerCase() === normalizedTitle
        );

        if (isDuplicateTitle) {
            return res.status(409).json({
                error: true,
                message: "A note with this title already exists.",
            });
        }

        const note = await Note.create({
            title: encryptText(title),
            content: encryptText(content),
            tags: encryptTags(tags),
            bgColor,
            userId: user._id,
        });

        return res.status(201).json({
            error: false,
            note: decryptNote(note),
            message: "Note added successfully",
        });
    } catch (error) {
        next(error);
    }
});

app.put("/edit-note/:noteId", authenticateToken, csrfProtection, validateObjectId, async (req, res, next) => {
    try {
        const parsed = editNoteSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: true,
                message: parsed.error.issues[0]?.message || "Invalid note update data",
            });
        }

        const { title, content, tags, isPinned, bgColor } = parsed.data;
        const { user } = req.user;

        if (
            typeof title === "undefined" &&
            typeof content === "undefined" &&
            typeof tags === "undefined" &&
            typeof isPinned === "undefined" &&
            typeof bgColor === "undefined"
        ) {
            return res.status(400).json({ error: true, message: "No changes provided" });
        }

        const note = await Note.findOne({ _id: req.params.noteId, userId: user._id });

        if (!note) {
            return res.status(404).json({ error: true, message: "Note not found" });
        }

        const currentDecrypted = decryptNote(note);
        let updated = false;

        if (typeof title !== "undefined" && currentDecrypted.title !== title) {
            note.title = encryptText(title);
            updated = true;
        }
        if (typeof content !== "undefined" && currentDecrypted.content !== content) {
            note.content = encryptText(content);
            updated = true;
        }
        if (
            typeof tags !== "undefined" &&
            JSON.stringify(currentDecrypted.tags) !== JSON.stringify(tags)
        ) {
            note.tags = encryptTags(tags);
            updated = true;
        }
        if (typeof isPinned !== "undefined" && note.isPinned !== isPinned) {
            note.isPinned = isPinned;
            updated = true;
        }
        if (typeof bgColor !== "undefined" && note.bgColor !== bgColor) {
            note.bgColor = bgColor;
            updated = true;
        }

        if (!updated) {
            return res.status(400).json({ error: true, message: "No changes provided" });
        }

        await note.save();
        return res.json({
            error: false,
            note: decryptNote(note),
            message: "Note updated successfully",
        });
    } catch (error) {
        next(error);
    }
});

app.get("/get-all-notes", authenticateToken, async (req, res, next) => {
    try {
        const { user } = req.user;
        const parsedPage = Number.parseInt(req.query.page, 10);
        const parsedLimit = Number.parseInt(req.query.limit, 10);

        const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
        const limit =
            Number.isInteger(parsedLimit) && parsedLimit > 0
                ? Math.min(parsedLimit, 100)
                : 20;
        const skip = (page - 1) * limit;

        const rawNotes = await Note.find({ userId: user._id })
            .sort({ isPinned: -1, createdOn: -1, _id: -1 })
            .skip(skip)
            .limit(limit + 1)
            .lean();

        const hasMore = rawNotes.length > limit;
        const pageNotes = hasMore ? rawNotes.slice(0, limit) : rawNotes;

        return res.json({
            error: false,
            notes: pageNotes.map(decryptNote),
            hasMore,
            page,
            message: "All notes retrieved successfully",
        });
    } catch (error) {
        next(error);
    }
});

app.delete("/delete-note/:noteId", authenticateToken, csrfProtection, validateObjectId, async (req, res, next) => {
    try {
        const { user } = req.user;
        const result = await Note.deleteOne({ _id: req.params.noteId, userId: user._id });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: true, message: "Note not found" });
        }

        return res.json({
            error: false,
            message: "Note deleted successfully",
        });
    } catch (error) {
        next(error);
    }
});

app.put("/update-note-pinned/:noteId", authenticateToken, csrfProtection, validateObjectId, async (req, res, next) => {
    try {
        const parsed = pinNoteSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: true, message: "isPinned must be a boolean" });
        }

        const { isPinned } = parsed.data;
        const { user } = req.user;

        const note = await Note.findOne({ _id: req.params.noteId, userId: user._id });
        if (!note) {
            return res.status(404).json({ error: true, message: "Note not found" });
        }

        if (note.isPinned === isPinned) {
            return res.status(400).json({ error: true, message: "No changes provided" });
        }

        note.isPinned = isPinned;
        await note.save();

        return res.json({
            error: false,
            note: decryptNote(note),
            message: isPinned ? "Note pinned successfully" : "Note unpinned successfully",
        });
    } catch (error) {
        next(error);
    }
});

app.get("/search-notes", authenticateToken, async (req, res, next) => {
    try {
        const { user } = req.user;
        const rawQuery = typeof req.query.query === "string" ? req.query.query.trim() : "";

        if (!rawQuery) {
            return res.status(400).json({ error: true, message: "Search query is required" });
        }
        if (rawQuery.length > 100) {
            return res.status(400).json({ error: true, message: "Search query is too long" });
        }

        const notes = await Note.find({ userId: user._id })
            .sort({ isPinned: -1, createdOn: -1 })
            .lean();

        const term = rawQuery.toLowerCase();
        const matchingNotes = notes
            .map(decryptNote)
            .filter(
                (note) =>
                    note.title.toLowerCase().includes(term) ||
                    note.content.toLowerCase().includes(term) ||
                    note.tags.some((tag) => tag.toLowerCase().includes(term))
            );

        return res.json({
            error: false,
            notes: matchingNotes,
            message: "Notes matching the search query retrieved successfully",
        });
    } catch (error) {
        next(error);
    }
});

app.get("/ping", (req, res) => {
    res.status(200).send("Ping");
});

app.use((err, req, res, _next) => {
    if (err.message === "Not allowed by CORS") {
        return res.status(403).json({ error: true, message: "Origin not allowed" });
    }
    console.error(`[${new Date().toISOString()}] Error on ${req.originalUrl}: ${err.message}`);
    return res.status(500).json({ error: true, message: "Internal Server Error" });
});

mongoose
    .connect(process.env.CONNECTION_STRING)
    .then(() => {
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Service listening on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error(`Database connection failed: ${err.message}`);
        process.exit(1);
    });

module.exports = app;