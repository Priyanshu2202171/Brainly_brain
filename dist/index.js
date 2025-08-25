"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const zod_1 = require("zod");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("./db");
const middleware_1 = require("./middleware");
const utils_1 = require("./utils");
const cors_1 = __importDefault(require("cors"));
const JWT_USER_SECRET = 'qwechismbdid';
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.use((0, cors_1.default)());
app.post('/api/v1/signup', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const reqbody = zod_1.z.object({
        username: zod_1.z.string().min(3).max(20),
        password: zod_1.z.string().min(5).max(20)
            .refine((password) => /[a-z]/.test(password), {
            message: "password must contain a small alphabhet"
        })
            .refine((password) => /[A-Z]/.test(password), {
            message: "password must contain a capital alphabhet"
        })
            .refine((password) => /[0-9]/.test(password), {
            message: "password must contain a digit"
        })
            .refine((password) => /[!@#$%^&*]/.test(password), {
            message: "password must contain a small special character"
        })
    });
    const bodyparse = reqbody.safeParse(req.body);
    if (!bodyparse.success) {
        res.status(411).json({
            message: "invalid data given",
            error: bodyparse.error.issues[0].message,
        });
        return;
    }
    try {
        const username = req.body.username;
        const password = req.body.password;
        if (!username) {
            res.status(400).json({ error: "Username is required." });
            return;
        }
        const findone = yield db_1.userModel.findOne({ username });
        if (findone) {
            res.status(400).json({ error: "Username already exist" });
            return;
        }
        const hashpass = yield bcrypt_1.default.hash(password, 5); // hashed the password
        db_1.userModel.create({
            username: username,
            password: hashpass
        });
        res.status(200).json({
            message: "user signed up"
        });
    }
    catch (e) {
        res.status(411).json({
            message: "use already exist or something wrong happens"
        });
    }
}));
app.post('/api/v1/signin', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            res.status(400).json({ error: 'Username and password are required.' });
            return;
        }
        const findone = yield db_1.userModel.findOne({ username });
        if (!findone) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        const isMatch = yield bcrypt_1.default.compare(password, findone.password);
        if (!isMatch) {
            res.status(401).json({ error: 'Invalid credentials.' });
            return;
        }
        // Success response
        let token = jsonwebtoken_1.default.sign({
            _id: findone._id.toString()
        }, JWT_USER_SECRET);
        res.send({
            token: token
        });
        //   res.status(200).json({ message: 'Login successful.' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error.' });
    }
}));
app.post('/api/v1/content', middleware_1.userMiddleware, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { link, title, type } = req.body;
    console.log(req.body);
    yield db_1.ContentModel.create({
        link, title,
        //@ts-ignore
        userId: req.userId,
        tags: [],
        type: type
    });
    res.json({ message: "content added" });
}));
app.get('/api/v1/content', middleware_1.userMiddleware, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    //@ts-ignore
    const userId = req.userId;
    const content = yield db_1.ContentModel.find({ userId: userId }).populate("userId", 'username'); //look in the db.ts i have used ref:'user'
    res.json({ content }); //i.e i can populte in user data
}));
app.delete('/api/v1/content', middleware_1.userMiddleware, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const _id = req.query._id;
    //@ts-ignore
    const result = yield db_1.ContentModel.deleteOne({ _id, userId: req.userId });
    if (result.deletedCount === 0) {
        res.status(404).json({ message: "Content not found or not authorized" });
        return;
    }
    res.json({ message: "Deleted successfully" });
}));
app.post('/api/v1/brain/share', middleware_1.userMiddleware, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const share = req.body.share;
    if (share) {
        //@ts-ignore
        const existinglink = yield db_1.LinkModel.findOne({ userId: req.userId });
        if (existinglink) {
            res.json({ hash: existinglink.hash });
            return;
        }
        const hash = (0, utils_1.random)(10);
        yield db_1.LinkModel.create({
            //@ts-ignore
            userId: req.userId, hash
        });
        res.json({ hash });
    }
    else {
        //@ts-ignore
        yield db_1.LinkModel.deleteOne({ userId: req.userId });
        res.json({ message: "Removed link" });
    }
}));
app.get('/api/v1/brain/:sharelink', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const hash = req.params.sharelink;
    const link = yield db_1.LinkModel.findOne({ hash });
    if (!link) {
        res.status(404).json({
            messahe: "Invalid share link"
        });
        return;
    }
    const content = yield db_1.ContentModel.find({ userId: link.userId });
    const user = yield db_1.userModel.findOne({ _id: link.userId });
    if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
    }
    res.json({
        username: user.username,
        content
    });
}));
app.listen(3000, () => {
    console.log('server started');
});
